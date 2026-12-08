import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Curve } from '../components/Curve'
import { Picker, Term, useTitle } from '../components/ui'
import { BANDS, SIGNATURES, sigOf } from '../content/signatures'
import { DEFAULT_PARAMS, engine, type Params } from '../lib/audio'

let version = 0
engine.onChange(() => { version++ })
const useEngine = () => { useSyncExternalStore(cb => engine.onChange(cb), () => version); return engine }

function PlayBar() {
  const e = useEngine()
  return <div className="row" style={{ gap: 14 }}>
    <button className={`btn ${e.playing ? 'ghost' : 'lime'}`} onClick={() => e.toggle()}>{e.playing ? '■ Hentikan musik' : '▶ Putar musik demo'}</button>
    <span className="small muted" style={{ maxWidth: 380 }}>Pelankan volume dulu. Paling terasa dengan earphone/headphone. Musik demo disintesis langsung di browser.</span>
  </div>
}

const BASE: Partial<Params> = { solo: null, spread: DEFAULT_PARAMS.spread, width: 1, reverb: DEFAULT_PARAMS.reverb, vocal: 0, congestion: 0, noise: 'none', music: 1 }

export default function Lab() {
  useTitle('Lab suara')
  const [sp, setSp] = useSearchParams()
  const tab = sp.get('t') || 'tipe'
  useEffect(() => () => engine.stop(), [])
  return <div className="lab" style={{ minHeight: '100vh' }}>
    <section className="wrap section-tight">
      <h1 className="h1" style={{ margin: '0 0 16px', maxWidth: '18ch' }}>Dengar sendiri apa maksud istilah audio.</h1>
      <p className="lede">Semua demo memakai musik sintetis yang dibuat langsung di browser-mu, lalu diolah untuk memperagakan konsepnya. Ini alat belajar, bukan tiruan suara produk tertentu.</p>
      <div style={{ marginTop: 20 }}><PlayBar /></div>
    </section>
    <div className="wrap"><div className="toggle" role="tablist">
      {[['tipe', 'Penjelajah tipe suara'], ['sim', 'Simulasi pengalaman']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { const n = new URLSearchParams(sp); n.set('t', k); setSp(n, { replace: true }); engine.set({ ...BASE, eq: DEFAULT_PARAMS.eq }) }}>{l}</button>)}
    </div></div>
    {tab === 'tipe' ? <Explorer initial={sp.get('sig')} /> : <Sims />}
    <div style={{ height: 60 }} />
  </div>
}

function Explorer({ initial }: { initial: string | null }) {
  const e = useEngine()
  const [preset, setPreset] = useState<string>(initial && sigOf(initial) ? initial : 'neutral')
  const [cmp, setCmp] = useState<string>(initial && initial !== 'neutral' ? 'neutral' : 'v-shape')
  const [ab, setAb] = useState<'A' | 'B'>('A')
  const [band, setBand] = useState<string | null>('mid')
  const [gains, setGains] = useState<Record<string, number>>(() => sigOf(preset)!.gains)
  useEffect(() => { engine.set({ ...BASE, eq: gains }) }, [])
  const apply = (g: Record<string, number>) => { setGains(g); setAb('A'); engine.set({ eq: g }) }
  const s = sigOf(preset), c = sigOf(cmp)!
  const b = BANDS.find(x => x.key === band)
  const listen = (which: 'A' | 'B') => { setAb(which); engine.set({ eq: which === 'A' ? gains : c.gains }); if (!e.playing) e.start() }

  return <section className="wrap section-tight">
    <div className="row" style={{ marginBottom: 18, gap: 12 }}>
      <Picker label="Tipe suara" value={preset} onChange={v => { setPreset(v); apply(sigOf(v)!.gains) }} options={[...SIGNATURES.map(x => ({ value: x.key, label: x.label })), ...(preset === 'custom' ? [{ value: 'custom', label: 'Kustom (ubahanmu)' }] : [])]} />
      <Picker label="Pembanding" value={cmp} onChange={v => { setCmp(v); if (ab === 'B') engine.set({ eq: sigOf(v)!.gains }) }} options={SIGNATURES.map(x => ({ value: x.key, label: x.label }))} />
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 28 }} className="lab-grid">
      <div className="panel" style={{ padding: '18px 14px 8px' }}>
        <Curve gains={ab === 'A' ? gains : c.gains} compare={ab === 'A' ? c.gains : gains} dark analyser={e.playing ? e.analyser : null} active={band} onBand={setBand}
          label={ab === 'A' ? (s?.label || 'Kustom') : c.label} compareLabel={ab === 'A' ? c.label : (s?.label || 'kustom')} />
        <div className="row between" style={{ padding: '12px 6px 4px', gap: 12 }}>
          <div className="toggle" role="group" aria-label="Yang didengar"><button className={ab === 'A' ? 'on' : ''} onClick={() => listen('A')}>Dengar A: {s?.label || 'Kustom'}</button><button className={ab === 'B' ? 'on' : ''} onClick={() => listen('B')}>B: {c.label}</button></div>
          <span className="tiny muted" style={{ maxWidth: 360 }}>Garis putus-putus = pembanding. Batang hijau muda = spektrum musik yang sedang diputar.</span>
        </div>
        <div className="steps" style={{ marginTop: 12 }}>
          <p className="small" style={{ marginBottom: 8 }}>Ubah tiap bagian dengan tombol + dan −:</p>
          {BANDS.map(x => { const v = gains[x.key] ?? 0; const bump = (d: number) => { setPreset('custom'); setBand(x.key); apply({ ...gains, [x.key]: Math.max(-12, Math.min(12, v + d)) }) }
            return <div key={x.key} className={`step-row ${band === x.key ? 'on' : ''}`} style={{ marginBottom: 4 }}>
              <button className="lbl" onClick={() => setBand(x.key)}>{x.label}</button>
              <button className="s" onClick={() => bump(-1)} aria-label={`Turunkan ${x.label}`}>−</button>
              <output aria-live="polite">{v > 0 ? '+' : ''}{v} dB</output>
              <button className="s" onClick={() => bump(1)} aria-label={`Naikkan ${x.label}`}>+</button>
            </div> })}
        </div>
      </div>
      <aside className="stack">
        {b && <div className="panel stack" style={{ ['--gap' as string]: '8px' }}>
          <h3 className="h2">{b.label}</h3>
          <p className="small muted">{b.from} sampai {b.to >= 1000 ? `${b.to / 1000}k` : b.to} Hz</p>
          <p>{b.desc}</p>
          <p className="small muted">Contoh yang terdengar: {b.hear}</p>
          <button className={`btn sm ${e.p.solo === b.key ? 'lime' : 'ghost'}`} onClick={() => { engine.set({ solo: e.p.solo === b.key ? null : b.key }); if (!e.playing) e.start() }}>{e.p.solo === b.key ? 'Kembali ke semua frekuensi' : `Dengar ${b.label} saja`}</button>
        </div>}
        {s && <div className="panel stack" style={{ ['--gap' as string]: '8px' }}>
          <h3 className="h2">{s.label}</h3>
          <p>{s.summary}</p>
          <p className="small"><b>Enaknya:</b> {s.good}</p>
          <p className="small"><b>Kurangnya:</b> {s.bad}</p>
          <p className="small muted">Cocok untuk: {s.genres}</p>
          <Link className="small" to={`/katalog?sig=${s.key}`}>Produk yang disebut reviewer “{s.label}” →</Link>
        </div>}
      </aside>
    </div>
    <style>{`@media (max-width: 900px){ .lab-grid{ grid-template-columns: 1fr !important; } }`}</style>
    <div className="notice" style={{ marginTop: 24 }}>
      Grafik di sini adalah <b>ilustrasi bentuk umum</b>, bukan hasil pengukuran produk. Katalog tidak memuat data <Term id="fr">frequency response</Term> terukur. Ingat juga: grafik frekuensi tidak menceritakan semuanya. <Term id="timbre">Timbre</Term>, <Term id="soundstage">soundstage</Term>, fit, dan kenyamanan tidak terlihat di grafik.
    </div>
  </section>
}

type Scene = { key: string; title: string; term?: string; intro: string; states: { key: string; label: string; desc: string; p: Partial<Params> }[]; Visual: (props: { s: string }) => React.ReactElement; note: string }

const Head = ({ children, w = 360 }: { children?: React.ReactNode; w?: number }) => <svg viewBox="0 0 360 220" width="100%" style={{ maxWidth: w }}>
  <ellipse cx="180" cy="170" rx="34" ry="38" fill="none" stroke="currentColor" strokeWidth="2" />
  <path d="M146 170 h-8 M214 170 h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  <path d="M172 133 l8 -10 l8 10" fill="none" stroke="currentColor" strokeWidth="2" />
  {children}
</svg>

const INSTR: [string, number, number][] = [['Vokal', 0, 60], ['Bass', 0.0, 95], ['Drum', 0.05, 80], ['Synth kiri', -0.85, 70], ['Synth kanan', 0.85, 70], ['Hi-hat', 0.6, 48], ['Shaker', -0.7, 52]]
function Stage({ spread, blur, depth = 1 }: { spread: number; blur?: boolean; depth?: number }) {
  return <Head>{INSTR.map(([n, x, y], i) => {
    const cx = 180 + x * spread * 150, cy = 20 + y * depth
    return <g key={n} style={{ transition: 'transform .5s cubic-bezier(.2,.8,.2,1)', transform: `translate(${cx}px, ${cy}px)` }}>
      <circle r={blur ? 20 : 9} fill={i === 0 ? 'var(--lime-2)' : 'var(--lab-ink)'} opacity={blur ? .22 : .9} style={{ transition: 'all .5s' }} />
      <text y={blur ? 4 : -14} textAnchor="middle" fontSize="11" fill="var(--lab-muted)" fontFamily="var(--mono)" opacity={blur ? .5 : 1}>{n}</text>
    </g>
  })}</Head>
}

const SCENES: Scene[] = [
  { key: 'anc', title: 'ANC vs mode transparan', term: 'anc', intro: 'Bayangkan musik di dalam KRL: ada gemuruh mesin (frekuensi rendah) dan obrolan orang (frekuensi menengah).',
    states: [
      { key: 'open', label: 'Tanpa earphone', desc: 'Semua bising masuk.', p: { noise: 'open', noiseLevel: 0.7 } },
      { key: 'passive', label: 'Tersumbat saja', desc: 'Eartips meredam suara tinggi, tapi gemuruh rendah masih tembus.', p: { noise: 'passive', noiseLevel: 0.7 } },
      { key: 'anc', label: 'ANC menyala', desc: 'Gemuruh rendah hampir hilang. Obrolan masih samar terdengar: ANC paling kuat di frekuensi rendah.', p: { noise: 'anc', noiseLevel: 0.7 } },
      { key: 'transparency', label: 'Mode transparan', desc: 'Suara sekitar sengaja dimasukkan agar kamu tetap waspada.', p: { noise: 'transparency', noiseLevel: 0.7 } },
    ],
    Visual: ({ s }) => { const lv: Record<string, [number, number]> = { open: [1, 1], passive: [.55, .22], anc: [.06, .14], transparency: [.95, 1] }; const [r, b] = lv[s] || [0, 0]
      return <div className="stack"><Head>{[60, 90, 120].map((rad, i) => <circle key={rad} cx="180" cy="170" r={rad} fill="none" stroke="var(--lime-2)" strokeWidth="2" strokeDasharray="4 8" opacity={(r + b) / 2 * (1 - i * .25)} style={{ transition: 'opacity .4s' }} />)}</Head>
        <div className="bars" style={{ gap: 8 }}>{[['Gemuruh mesin (rendah)', r], ['Obrolan (menengah)', b]].map(([l, v]) => <div key={l as string} className="bar" style={{ gridTemplateColumns: '170px 1fr 44px' }}><span className="small">{l}</span><div className="bar-track" style={{ background: 'var(--lab-line)' }}><div className="bar-fill" style={{ width: `${(v as number) * 100}%`, background: 'var(--lime-2)' }} /></div><span className="bar-val">{Math.round((v as number) * 100)}%</span></div>)}</div></div> },
    note: 'Angka peredaman di simulasi ini ilustratif. Kekuatan ANC asli berbeda-beda; lihat nilai ANC dari reviewer di halaman produk.' },
  { key: 'stage', title: 'Soundstage sempit vs lebar', term: 'soundstage', intro: 'Soundstage adalah kesan seberapa luas “panggung” musik di kepalamu.',
    states: [
      { key: 'narrow', label: 'Sempit', desc: 'Semua suara berkumpul di tengah kepala.', p: { spread: 0.08, width: 0.45, reverb: 0.02 } },
      { key: 'wide', label: 'Lebar', desc: 'Instrumen menyebar ke kiri-kanan dengan kesan ruang.', p: { spread: 1, width: 1.45, reverb: 0.35 } },
    ], Visual: ({ s }) => <Stage spread={s === 'wide' ? 1 : 0.1} depth={s === 'wide' ? 1 : .7} />, note: 'Open-back headphone dan tuning tertentu cenderung terasa lebih lega. Rekaman juga sangat berpengaruh.' },
  { key: 'sep', title: 'Separasi instrumen', term: 'separation', intro: 'Di lagu yang ramai, apakah tiap instrumen terdengar rapi atau menumpuk jadi satu?',
    states: [
      { key: 'mud', label: 'Menumpuk', desc: 'Suara keruh, sulit membedakan synth, hi-hat, dan vokal.', p: { spread: 0.05, width: 0.6, congestion: 0.85, eq: { sub: 2, mid: 5, low: 4, upper: -3, treble: -5 } } },
      { key: 'clean', label: 'Terpisah', desc: 'Setiap instrumen punya tempat dan terdengar jelas.', p: { spread: 0.9, width: 1.15, congestion: 0, eq: { sub: 0, mid: 0, low: 0, upper: 0, treble: 0 } } },
    ], Visual: ({ s }) => <Stage spread={s === 'clean' ? .9 : .06} blur={s === 'mud'} />, note: 'Separasi dipengaruhi tuning, kualitas driver, dan distorsi. Lihat skor “Separasi” di halaman produk.' },
  { key: 'back', title: 'Open-back vs closed-back', term: 'openback', intro: 'Headphone open-back punya cangkang berlubang. Closed-back tertutup rapat.',
    states: [
      { key: 'closed', label: 'Closed-back', desc: 'Bass lebih terasa, suara lebih “di dalam kepala”, tidak bocor.', p: { spread: 0.55, width: 0.85, reverb: 0.05, eq: { sub: 3, mid: 2, low: 1, upper: 0, treble: -1 } } },
      { key: 'open', label: 'Open-back', desc: 'Lebih lega dan berudara, bass sedikit lebih ringan, suara bocor keluar.', p: { spread: 0.95, width: 1.35, reverb: 0.28, eq: { sub: -3, mid: -1, low: 0, upper: 0, treble: 1.5 } } },
    ], Visual: ({ s }) => <Head>
      <rect x="128" y="146" width="22" height="48" rx="8" fill={s === 'closed' ? 'var(--lab-ink)' : 'none'} stroke="var(--lab-ink)" strokeWidth="2" />
      <rect x="210" y="146" width="22" height="48" rx="8" fill={s === 'closed' ? 'var(--lab-ink)' : 'none'} stroke="var(--lab-ink)" strokeWidth="2" />
      {s === 'open' && [0, 1, 2].map(i => <g key={i} opacity={.7 - i * .2}><path d={`M${118 - i * 16} 150 q-12 20 0 40`} fill="none" stroke="var(--lime-2)" strokeWidth="2" /><path d={`M${242 + i * 16} 150 q12 20 0 40`} fill="none" stroke="var(--lime-2)" strokeWidth="2" /></g>)}
      <text x="180" y="30" textAnchor="middle" fill="var(--lab-muted)" fontSize="12" fontFamily="var(--mono)">{s === 'open' ? 'Suara bocor keluar, bising luar masuk' : 'Suara tertahan di dalam'}</text>
    </Head>, note: 'Open-back ideal untuk dengar di ruang tenang atau mixing. Closed-back untuk rekaman, kantor, dan perjalanan.' },
  { key: 'vocal', title: 'Vokal maju vs mundur', term: 'signature', intro: 'Posisi vokal: seolah penyanyi berdiri di depanmu, atau di belakang band?',
    states: [
      { key: 'back', label: 'Vokal mundur', desc: 'Khas tuning V-shape: bass dan treble lebih menonjol dari vokal.', p: { vocal: -7, eq: { sub: 5, mid: 4, low: -2, upper: -1, treble: 3 } } },
      { key: 'fwd', label: 'Vokal maju', desc: 'Vokal jelas dan intim, lirik mudah ditangkap.', p: { vocal: 5, eq: { sub: -1, mid: 0, low: 1, upper: 3, treble: -1 } } },
    ], Visual: ({ s }) => <Head><g style={{ transition: 'transform .5s', transform: `translate(180px, ${s === 'fwd' ? 105 : 40}px)` }}><circle r={s === 'fwd' ? 16 : 9} fill="var(--lime-2)" style={{ transition: 'r .5s' }} /><text y="-22" textAnchor="middle" fill="var(--lab-muted)" fontSize="11" fontFamily="var(--mono)">Vokal</text></g>{[-120, -60, 60, 120].map(x => <circle key={x} cx={180 + x} cy={s === 'fwd' ? 50 : 70} r="8" fill="var(--lab-ink)" opacity=".7" />)}</Head>,
    note: 'Lihat “tipe suara” dan skor vokal di halaman produk untuk gambaran ini.' },
  { key: 'tone', title: 'Hangat vs terang', term: 'warm', intro: 'Dua kepribadian suara yang paling sering disebut reviewer.',
    states: [
      { key: 'warm', label: 'Hangat', desc: 'Tebal, lembut, tidak melelahkan.', p: { eq: sigOf('warm')!.gains } },
      { key: 'neutral', label: 'Netral', desc: 'Pembanding, apa adanya.', p: { eq: sigOf('neutral')!.gains } },
      { key: 'bright', label: 'Terang', desc: 'Detail jelas, tapi bisa tajam.', p: { eq: sigOf('bright')!.gains } },
    ], Visual: ({ s }) => <Curve gains={sigOf(s)!.gains} compare={s === 'neutral' ? null : sigOf('neutral')!.gains} dark height={220} label={sigOf(s)!.label} compareLabel="netral" />, note: 'Tipe suara adalah selera. Tidak ada yang paling benar.' },
  { key: 'bass', title: 'Bass tebal vs netral', term: 'neutral', intro: 'Bass tebal itu seru, tapi apa yang hilang?',
    states: [
      { key: 'bass-heavy', label: 'Bass tebal', desc: 'Dentuman besar, tapi vokal bisa tertutup.', p: { eq: sigOf('bass-heavy')!.gains } },
      { key: 'neutral', label: 'Netral', desc: 'Bass secukupnya, semua bagian seimbang.', p: { eq: sigOf('neutral')!.gains } },
    ], Visual: ({ s }) => <Curve gains={sigOf(s)!.gains} compare={s === 'neutral' ? sigOf('bass-heavy')!.gains : sigOf('neutral')!.gains} dark height={220} label={sigOf(s)!.label} compareLabel={s === 'neutral' ? 'bass tebal' : 'netral'} />, note: 'Ingat: skor bass di katalog menilai kualitas, bukan jumlah.' },
]

function Sims() {
  const e = useEngine()
  const [scene, setScene] = useState(SCENES[0].key)
  const sc = SCENES.find(x => x.key === scene)!
  const [state, setState] = useState(sc.states[0].key)
  const choose = (k: string, scn = sc) => { setState(k); const st = scn.states.find(x => x.key === k)!; engine.set({ ...BASE, eq: DEFAULT_PARAMS.eq, ...st.p }); if (!e.playing) e.start() }
  useEffect(() => { const st = sc.states[0]; setState(st.key); engine.set({ ...BASE, eq: DEFAULT_PARAMS.eq, ...st.p }) }, [scene])
  const st = sc.states.find(x => x.key === state)!
  return <section className="wrap section-tight">
    <div style={{ display: 'grid', gridTemplateColumns: '280px minmax(0, 1fr)', gap: 28 }} className="lab-grid">
      <nav className="scene-list" aria-label="Pilih simulasi">
        {SCENES.map(x => <button key={x.key} onClick={() => setScene(x.key)} aria-current={scene === x.key}>{x.title}</button>)}
      </nav>
      <div className="scene-pick"><Picker block label="Simulasi" value={scene} onChange={setScene} options={SCENES.map(x => ({ value: x.key, label: x.title }))} /></div>
      <div className="panel stack fade-in" key={sc.key}>
        <h2 className="h2">{sc.title}</h2>
        <p>{sc.intro} {sc.term && <Term id={sc.term}>Apa artinya?</Term>}</p>
        <div className="toggle" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>{sc.states.map(x => <button key={x.key} className={state === x.key ? 'on' : ''} onClick={() => choose(x.key)} aria-pressed={state === x.key}>{x.label}</button>)}</div>
        <div style={{ color: 'var(--lab-ink)', display: 'grid', placeItems: 'center', padding: '10px 0' }}><sc.Visual s={state} /></div>
        <p style={{ fontSize: 18 }}><b>{st.label}.</b> {st.desc}</p>
        {!e.playing && <div><button className="btn lime sm" onClick={() => e.start()}>▶ Putar untuk mendengar</button></div>}
        <p className="tiny muted">{sc.note}</p>
      </div>
    </div>
    <style>{`.scene-list { display: grid; gap: 4px; align-content: start; } .scene-list button { text-align: left; background: var(--forest-2); border: 0; border-radius: var(--r); padding: 14px 16px; color: #fff; font-size: 16px; } .scene-list button[aria-current='true'] { background: var(--lime-2); color: var(--ink); font-weight: 600; } .scene-pick { display: none; } @media (max-width: 900px) { .scene-list { display: none; } .scene-pick { display: block; } }`}</style>
  </section>
}
