import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Illo } from '../components/Illo'
import { Grade, ProductRow, Term, useTitle } from '../components/ui'
import { guideOf } from '../content/categories'
import { fmtIDR, fmtShort, tierOf, useCatalog, useCompare } from '../lib/catalog'
import { candidateCats, PRIORITIES, recommend, type Answers, type Rec } from '../lib/insights'

const TYPES = [
  { key: 'earphone', label: 'Earphone', d: 'Kecil, masuk atau menempel di telinga', illo: 'tws' },
  { key: 'headphone', label: 'Headphone', d: 'Besar, menutup telinga', illo: 'headphone-wireless' },
  { key: 'speaker', label: 'Speaker', d: 'Untuk satu ruangan atau ramai-ramai', illo: 'speaker-bt' },
  { key: 'creator', label: 'Mic & rekam', d: 'Podcast, vlog, streaming', illo: 'mic' },
  { key: 'upgrade', label: 'Upgrade gear', d: 'DAC, amp, kabel, eartips', illo: 'dac-dongle' },
  { key: 'unsure', label: 'Belum tahu', d: 'Bantu aku menentukan dari kebutuhanku', illo: 'ows' },
]
const USES: Record<string, { key: string; label: string; d: string }[]> = {
  default: [
    { key: 'commute', label: 'Perjalanan', d: 'KRL, bus, ojek, pesawat' }, { key: 'sport', label: 'Olahraga', d: 'Lari, gym, sepeda' },
    { key: 'calls', label: 'Telepon & meeting', d: 'Kerja, kuliah online' }, { key: 'gaming', label: 'Gaming', d: 'Mobile atau PC' },
    { key: 'critical', label: 'Dengar musik serius', d: 'Ingin detail dan kualitas' }, { key: 'studio', label: 'Rekaman & mixing', d: 'Bikin musik, monitoring' },
    { key: 'daily', label: 'Santai sehari-hari', d: 'YouTube, musik, podcast' }, { key: 'movie', label: 'Nonton film', d: 'Series, film, TV' },
  ],
  speaker: [{ key: 'party', label: 'Kumpul & outdoor', d: 'Dibawa ke mana-mana' }, { key: 'critical', label: 'Dengar musik di rumah', d: 'Meja kerja atau ruang tamu' }, { key: 'movie', label: 'Film & TV', d: 'Di bawah TV' }],
  creator: [{ key: 'creator', label: 'Video & vlog', d: 'Konten sambil bergerak' }, { key: 'studio', label: 'Podcast & vokal', d: 'Rekam di meja' }],
  upgrade: [{ key: 'critical', label: 'Suara lebih bagus', d: 'Untuk IEM/headphone kabel' }, { key: 'studio', label: 'Studio & mixing', d: 'Setup meja kerja' }, { key: 'gaming', label: 'Gaming', d: 'Latensi rendah dengan kabel' }],
}
const BUDGETS: [string, number, number][] = [['Di bawah 300rb', 0, 300_000], ['300–700rb', 300_000, 700_000], ['700rb–1,5jt', 700_000, 1_500_000], ['1,5–3jt', 1_500_000, 3_000_000], ['3–6jt', 3_000_000, 6_000_000], ['Bebas / di atas 6jt', 0, Infinity]]
const KEY = 'rd-guide'

export default function Guide() {
  useTitle('Bantu pilih')
  const { catalog, stats, cats } = useCatalog()
  const { set: setCompare } = useCompare()
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null') } catch { return null } })()
  const [a, setA] = useState<Answers>(saved?.a || { type: '', uses: [], budget: [0, Infinity], conn: 'any', priorities: [] })
  const [step, setStep] = useState<number>(saved?.step ?? 0)
  const [custom, setCustom] = useState(false)
  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify({ a: { ...a, budget: [a.budget[0], a.budget[1] === Infinity ? 1e12 : a.budget[1]] }, step })) }, [a, step])
  useEffect(() => { if (a.budget[1] >= 1e12) setA(x => ({ ...x, budget: [x.budget[0], Infinity] })) }, [])

  const skipConn = ['speaker', 'creator', 'upgrade'].includes(a.type)
  const steps = ['type', 'uses', 'budget', ...(skipConn ? [] : ['conn']), 'priorities', 'result']
  const cur = steps[step]
  const next = () => { setStep(s => Math.min(steps.length - 1, s + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const back = () => setStep(s => Math.max(0, s - 1))
  const useList = USES[a.type] || USES.default
  const prioList = PRIORITIES.filter(p => (['earphone', 'headphone', 'unsure', ''].includes(a.type) ? true : ['sound', 'value', 'bass', 'vocal'].includes(p.key)))
  const preview = useMemo(() => candidateCats(a), [a])
  const priceRange = useMemo(() => {
    const ps = preview.cats.map(c => stats[c]).filter(Boolean)
    const mins = ps.map(s => s.priceMin).filter((x): x is number => x != null), maxs = ps.map(s => s.priceMax).filter((x): x is number => x != null)
    return mins.length ? [Math.min(...mins), Math.max(...maxs)] : null
  }, [preview.cats.join()])
  const result = useMemo(() => cur === 'result' ? recommend(a, catalog!.products, stats) : null, [cur, a])

  const Opt = ({ on, onClick, title, desc, illo }: { on: boolean; onClick: () => void; title: string; desc: string; illo?: string }) =>
    <button className={`opt ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on}>{illo && <Illo kind={illo} size={56} />}<b>{title}</b><span className="small muted">{desc}</span></button>

  if (cur === 'result' && result) return <Results a={a} recs={result.recs} catsUsed={result.cats} why={result.why} onEdit={() => setStep(0)} onBack={back} onCompare={ids => setCompare(ids)} catLabel={k => cats.get(k)?.label || k} />

  return <div className="wrap section-tight" style={{ maxWidth: 980 }}>
    <div className="progress" aria-hidden="true">{steps.slice(0, -1).map((s, i) => <span key={s} className={i <= step ? 'on' : ''} />)}</div>
    <div className="row between" style={{ margin: '18px 0 26px' }}>
      <span className="eyebrow">Pertanyaan {step + 1} dari {steps.length - 1}</span>
      <Link to="/katalog" className="small muted">Lewati, langsung ke katalog →</Link>
    </div>

    {cur === 'type' && <section className="stack fade-in" key="type">
      <h1 className="h1">Kamu sedang mencari apa?</h1>
      <p className="lede">Belum tahu bedanya? Pilih “Belum tahu”, kami tentukan dari kebutuhanmu. Atau <Link to="/kenali">lihat perbedaan tiap jenis</Link>.</p>
      <div className="wiz-opts">{TYPES.map(t => <Opt key={t.key} on={a.type === t.key} onClick={() => { setA({ ...a, type: t.key, uses: [], conn: 'any', priorities: [] }); setTimeout(next, 160) }} title={t.label} desc={t.d} illo={t.illo} />)}</div>
    </section>}

    {cur === 'uses' && <section className="stack fade-in" key="uses">
      <h1 className="h1">Paling sering dipakai untuk apa?</h1>
      <p className="lede">Pilih sampai dua.</p>
      <div className="wiz-opts">{useList.map(u => <Opt key={u.key} on={a.uses.includes(u.key)} onClick={() => setA({ ...a, uses: a.uses.includes(u.key) ? a.uses.filter(x => x !== u.key) : [...a.uses, u.key].slice(-2) })} title={u.label} desc={u.d} />)}</div>
      {a.uses.length > 0 && preview.cats.length > 0 && <p className="small muted">Jenis yang cocok: {preview.cats.slice(0, 4).map(c => <span key={c}><b style={{ color: 'var(--ink)' }}>{cats.get(c)?.label}</b> ({preview.why[c]}); </span>)}</p>}
    </section>}

    {cur === 'budget' && <section className="stack fade-in" key="budget">
      <h1 className="h1">Berapa budget-mu?</h1>
      {priceRange && <p className="lede">Di katalog, pilihan yang cocok berkisar <b>Rp{fmtShort(priceRange[0])}</b> sampai <b>Rp{fmtShort(priceRange[1])}</b>.</p>}
      <div className="wiz-opts">{BUDGETS.map(([l, lo, hi]) => <Opt key={l} on={!custom && a.budget[0] === lo && a.budget[1] === hi} onClick={() => { setCustom(false); setA({ ...a, budget: [lo, hi] }) }} title={l} desc={hi === Infinity && lo === 0 ? 'Tampilkan yang terbaik' : `${preview.cats.reduce((n, c) => n + catalog!.products.filter(p => p.cat === c && p.price != null && p.price >= lo && p.price <= hi).length, 0)} pilihan`} />)}</div>
      <div className="panel" style={{ marginTop: 8 }}>
        <label className="small" style={{ fontWeight: 600 }}>Atau tulis budget maksimal</label>
        <div className="row" style={{ marginTop: 8, flexWrap: 'nowrap' }}><span className="mono">Rp</span><input className="input" inputMode="numeric" placeholder="misal 1500000" value={custom && a.budget[1] < Infinity ? a.budget[1] : ''} onChange={e => { const v = Number(e.target.value.replace(/\D/g, '')); setCustom(true); setA({ ...a, budget: [0, v || Infinity] }) }} /></div>
        <p className="tiny muted" style={{ marginTop: 6 }}>Kami juga menunjukkan pilihan sampai 15% di atas budget, ditandai jelas.</p>
      </div>
    </section>}

    {cur === 'conn' && <section className="stack fade-in" key="conn">
      <h1 className="h1">Nirkabel atau pakai kabel?</h1>
      <p className="lede">Nirkabel lebih praktis. Kabel memberi suara lebih bagus per rupiah dan tanpa jeda, tapi HP tanpa colokan 3.5 mm butuh <Term id="dac">dongle DAC</Term>.</p>
      <div className="wiz-opts">
        <Opt on={a.conn === 'wireless'} onClick={() => { setA({ ...a, conn: 'wireless' }); setTimeout(next, 160) }} title="Nirkabel" desc="Bluetooth, tanpa kabel" illo="tws" />
        <Opt on={a.conn === 'wired'} onClick={() => { setA({ ...a, conn: 'wired' }); setTimeout(next, 160) }} title="Kabel" desc="Kualitas maksimal, tanpa baterai" illo="iem" />
        <Opt on={a.conn === 'any'} onClick={() => { setA({ ...a, conn: 'any' }); setTimeout(next, 160) }} title="Terserah" desc="Tunjukkan yang paling cocok" illo="headphone-wireless" />
      </div>
    </section>}

    {cur === 'priorities' && <section className="stack fade-in" key="prio">
      <h1 className="h1">Apa yang paling penting?</h1>
      <p className="lede">Pilih sampai tiga. Urutannya tidak masalah.</p>
      <div className="wiz-opts">{prioList.map(p => <Opt key={p.key} on={a.priorities.includes(p.key)} onClick={() => setA({ ...a, priorities: a.priorities.includes(p.key) ? a.priorities.filter(x => x !== p.key) : [...a.priorities, p.key].slice(-3) })} title={p.label} desc={`Dinilai dari ${p.note}`} />)}</div>
    </section>}

    <div className="row between" style={{ marginTop: 32, borderTop: '1px solid var(--line)', paddingTop: 20 }}>
      <button className="btn ghost" onClick={back} disabled={step === 0}>← Kembali</button>
      {cur !== 'type' && cur !== 'conn' && <button className="btn signal" onClick={next} disabled={cur === 'uses' && !a.uses.length}>{steps[step + 1] === 'result' ? 'Lihat rekomendasi →' : 'Lanjut →'}</button>}
    </div>
  </div>
}

function Results({ a, recs, catsUsed, why, onEdit, onBack, onCompare, catLabel }: { a: Answers; recs: Rec[]; catsUsed: string[]; why: Record<string, string>; onEdit: () => void; onBack: () => void; onCompare: (ids: string[]) => void; catLabel: (k: string) => string }) {
  const inBudget = recs.filter(r => r.budgetState === 'in')
  const top = inBudget[0] || recs[0]
  const rest = recs.filter(r => r !== top)
  // a cheaper pick with decent quality and a stretch option
  const cheaper = top?.p.price ? rest.find(r => r.budgetState === 'in' && r.p.price && r.p.price < top.p.price! * 0.75 && r.score > top.score * 0.8) : undefined
  const stretch = recs.find(r => r.budgetState === 'stretch' && r.score > (top?.score ?? 0))
  const others = rest.filter(r => r !== cheaper && r !== stretch && r.budgetState !== 'unknown').slice(0, 10)
  const compareIds = [top, cheaper, stretch, ...others].filter(Boolean).slice(0, 3).map(r => r!.p.id)
  const budgetTxt = a.budget[1] === Infinity ? (a.budget[0] ? `di atas ${fmtIDR(a.budget[0])}` : 'tanpa batas') : `${a.budget[0] ? fmtIDR(a.budget[0]) + '–' : 'sampai '}${fmtIDR(a.budget[1])}`

  return <div className="wrap section-tight">
    <div className="row between"><span className="eyebrow">Rekomendasi untukmu</span><div className="row"><button className="btn ghost sm" onClick={onBack}>← Ubah prioritas</button><button className="btn ghost sm" onClick={onEdit}>Mulai ulang</button></div></div>
    <h1 className="h1" style={{ margin: '14px 0 10px', maxWidth: '20ch' }}>{top ? 'Ini pilihan yang paling cocok.' : 'Belum ada yang cocok.'}</h1>
    <p className="lede">Budget {budgetTxt}. Jenis yang kami pertimbangkan: {catsUsed.slice(0, 4).map((c, i) => <span key={c}>{i ? ', ' : ''}<Link to={`/kenali/${c}`}>{catLabel(c)}</Link> <span className="muted">({why[c]})</span></span>)}.</p>
    {!top && <div className="panel stack" style={{ marginTop: 24 }}><p>Tidak ada produk di katalog untuk kombinasi ini. Coba naikkan budget atau pilih “Terserah” untuk koneksi.</p><div><button className="btn" onClick={onBack}>Ubah jawaban</button></div></div>}
    {top && <>
      <section className="panel ink fade-in" style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 32 }}>
        <div className="stack">
          <span className="eyebrow" style={{ color: '#f6a27f' }}>Pilihan utama · {catLabel(top.p.cat)}</span>
          <Link to={`/produk/${top.p.id}`} className="h1" style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>{top.p.name}</Link>
          <div className="row" style={{ gap: 14 }}><Grade g={tierOf(top.p)} label="Tier" /><Grade g={top.p.grades.gradeValue} label="Value" /><span className="mono" style={{ fontSize: 22 }}>{fmtIDR(top.p.price)}</span></div>
          <div className="row"><Link to={`/produk/${top.p.id}`} className="btn signal">Lihat detail</Link><Link className="btn ghost" style={{ color: 'var(--paper)', borderColor: '#4a4840' }} to={`/bandingkan?ids=${compareIds.join(',')}`} onClick={() => onCompare(compareIds)}>Bandingkan dengan alternatif</Link></div>
        </div>
        <div className="stack">
          <div><div className="eyebrow" style={{ color: '#a9a597' }}>Kenapa ini</div><ul className="list-dash plus" style={{ marginTop: 8 }}>{top.reasons.map(r => <li key={r}>{r}</li>)}</ul></div>
          {top.tradeoffs.length > 0 && <div><div className="eyebrow" style={{ color: '#a9a597' }}>Yang kamu korbankan</div><ul className="list-dash minus" style={{ marginTop: 8 }}>{top.tradeoffs.map(r => <li key={r}>{r}</li>)}</ul></div>}
        </div>
      </section>
      <style>{`@media (max-width: 760px){ .panel.ink{ grid-template-columns: 1fr !important; } }`}</style>
      {(cheaper || stretch) && <div className="two" style={{ marginTop: 20 }}>
        {cheaper && <RecCard title="Lebih hemat, masih bagus" r={cheaper} />}
        {stretch && <RecCard title="Kalau bisa tambah sedikit" r={stretch} />}
      </div>}
      {others.length > 0 && <section className="section-tight">
        <h2 className="h2" style={{ fontSize: 30, marginBottom: 12 }}>Pilihan lain yang cocok</h2>
        <div className="plist">{others.map(r => <ProductRow key={r.p.id} p={r.p} showCat={catsUsed.length > 1} extra={<div className="tiny" style={{ marginTop: 6, color: 'var(--teal)' }}>{r.reasons[0]}{r.tradeoffs[0] ? <span style={{ color: 'var(--muted)' }}> · {r.tradeoffs[0]}</span> : null}</div>} />)}</div>
      </section>}
      <p className="tiny muted">Rekomendasi dihitung dari nilai reviewer, fitur, dan harga di katalog, relatif terhadap produk sejenis. Data yang tidak ada tidak dianggap bagus atau buruk, tapi disebut di bagian kompromi. {guideOf(top.p.cat) && <Link to={`/kenali/${top.p.cat}`}>Pelajari {catLabel(top.p.cat)} →</Link>}</p>
    </>}
  </div>
}

function RecCard({ title, r }: { title: string; r: Rec }) {
  return <div className="panel stack" style={{ ['--gap' as string]: '10px' }}>
    <div className="eyebrow">{title}</div>
    <Link to={`/produk/${r.p.id}`} style={{ fontWeight: 600, fontSize: 20, textDecoration: 'none' }}>{r.p.name}</Link>
    <div className="row"><Grade g={tierOf(r.p)} /><Grade g={r.p.grades.gradeValue} /><span className="mono">{fmtIDR(r.p.price)}</span></div>
    <ul className="list-dash plus small">{r.reasons.slice(0, 2).map(x => <li key={x}>{x}</li>)}</ul>
    {r.tradeoffs[0] && <ul className="list-dash minus small">{r.tradeoffs.slice(0, 2).map(x => <li key={x}>{x}</li>)}</ul>}
  </div>
}
