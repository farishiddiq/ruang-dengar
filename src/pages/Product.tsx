import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Curve } from '../components/Curve'
import { Illo } from '../components/Illo'
import { CompareToggle, Grade, NotFound, ProductRow, ScoreBars, ShopLinks, Term, useTitle } from '../components/ui'
import { guideOf } from '../content/categories'
import { illustrativeFor, sigOf } from '../content/signatures'
import { DRIVER_LABELS, fmtIDR, gradeNum, LISTENING, SCORE_LABELS, TECH_KEYS, TONAL_KEYS, tierOf, useCases, useCatalog } from '../lib/catalog'
import { alternatives, idealFor, strengthsWeaknesses } from '../lib/insights'
import type { Product } from '../lib/types'

type Line = { label: ReactNode; value: ReactNode; hint?: ReactNode }

function friendly(p: Product): Line[] {
  const out: Line[] = []
  if (p.conn) out.push({ label: 'Cara tersambung', value: p.conn.wireless && p.conn.wired ? 'Bisa nirkabel dan kabel' : p.conn.wireless ? 'Nirkabel (Bluetooth)' : 'Pakai kabel', hint: p.conn.wired && !p.conn.wireless ? 'Tidak perlu dicas, latensi nol. Cek colokan HP-mu.' : undefined })
  if (p.battery) {
    const b = p.battery
    out.push({ label: 'Baterai', value: b.single ? `Sekitar ${b.single} jam sekali pakai${b.withCase ? `, total ${b.withCase} jam dengan case` : ''}` : b.text, hint: 'Angka dari catatan reviewer; pemakaian ANC dan volume tinggi menguranginya.' })
  }
  const anc = p.features.anc
  if (anc) out.push({ label: <Term id="anc">Peredam bising (ANC)</Term>, value: anc.has === false ? 'Tidak ada' : `Ada${anc.grade ? `, nilai ${anc.grade}` : ''}`, hint: anc.has === false ? 'Suara luar hanya diredam oleh bentuknya.' : 'Efektif untuk dengung mesin, AC, dan kendaraan.' })
  const tr = p.features.transparency
  if (tr) out.push({ label: <Term id="transparency">Mode transparan</Term>, value: tr.has === false ? 'Tidak ada' : `Ada${tr.detail ? ` (${tr.detail})` : ''}` })
  const mic = p.features.micGrade
  if (mic && mic.has !== false) out.push({ label: 'Mic untuk telepon', value: `Nilai ${mic.grade}`, hint: (gradeNum(mic.grade) ?? 0) >= 9 ? 'Sangat baik di kelasnya.' : undefined })
  if (p.features.multipoint) out.push({ label: <Term id="multipoint">Multipoint</Term>, value: p.features.multipoint.has === false ? 'Tidak' : 'Ya, bisa ke 2 perangkat' })
  if (p.features.eq) out.push({ label: <Term id="eq">Atur nada (EQ)</Term>, value: p.features.eq.has === false ? 'Tidak ada' : (p.features.eq.detail || 'Ada') })
  if (p.features.gamingMode) out.push({ label: <Term id="latency">Mode gaming</Term>, value: p.features.gamingMode.has === false ? 'Tidak ada' : p.features.gamingMode.has === 'partial' ? `Terbatas${p.features.gamingMode.detail ? `: ${p.features.gamingMode.detail}` : ''}` : 'Ada' })
  if (p.codecs.length) out.push({ label: <Term id="codec">Codec Bluetooth</Term>, value: p.codecs.join(', '), hint: p.codecs.includes('LDAC') ? 'LDAC terpakai di Android yang mendukung. Di iPhone tetap AAC.' : p.codecs.includes('AAC') ? 'AAC sudah ideal untuk iPhone.' : undefined })
  const ip = p.specs.find(s => s.key === 'ip')?.value
  if (ip && !/^-|no$/i.test(ip)) out.push({ label: <Term id="ip">Tahan air/debu</Term>, value: ip })
  if (p.driver) out.push({ label: <Term id="driver">Driver</Term>, value: p.driver.text, hint: p.driver.types.length ? p.driver.types.map(t => DRIVER_LABELS[t]).join(' + ') : undefined })
  if (p.impedance?.ohm) out.push({ label: <Term id="impedance">Mudah digerakkan?</Term>, value: `${p.impedance.ohm} Ω${p.impedance.db ? `, ${p.impedance.db} dB` : ''}`, hint: p.impedance.ohm >= 150 ? 'Butuh DAC/amp yang bertenaga agar maksimal.' : p.impedance.ohm >= 60 ? 'Dongle DAC yang cukup kuat disarankan.' : 'Cukup dari dongle DAC atau colokan laptop.' })
  if (p.back) out.push({ label: <Term id="openback">Desain</Term>, value: `${p.back === 'open' ? 'Open-back' : p.back === 'closed' ? 'Closed-back' : 'Semi-open'}${p.wear === 'on-ear' ? ', on-ear' : ', over-ear'}`, hint: p.back === 'open' ? 'Suara lega tapi bocor dan tidak meredam bising.' : 'Suara tidak bocor ke sekitar.' })
  if (p.plugs?.length) out.push({ label: <Term id="balanced">Colokan</Term>, value: p.plugs.join(', ') })
  return out
}

function techSpecs(p: Product): [string, string][] {
  const rows: [string, string][] = []
  if (p.price) rows.push(['Harga', fmtIDR(p.price) + (p.priceNote ? ` (${p.priceNote})` : '')])
  for (const [k, g] of Object.entries(p.grades)) rows.push([{ gradeTier: 'Tier', gradeValue: 'Value for money', gradeSound: 'Nilai suara', clamp: 'Rasa jepit samping', headband: 'Nyaman headband', padSpace: 'Ruang earpad' }[k] || k, g])
  for (const [k, v] of Object.entries(p.scores)) rows.push([SCORE_LABELS[k] || k, k === 'preference' || k === 'coherence' ? `${Math.round(v * 100)}%` : String(v)])
  for (const [k, f] of Object.entries(p.features)) rows.push([{ anc: 'ANC', transparency: 'Transparansi', eq: 'Equalizer', multipoint: 'Multipoint', gamingMode: 'Mode gaming', micGrade: 'Mic', portable: 'Mudah dibawa', stereoMode: 'Mode stereo', app: 'Aplikasi', spatial: 'Spatial/surround', android: 'Android', subOut: 'Sub out', hpOut: 'Headphone out' }[k] || k, [f.has === false ? 'Tidak' : f.has === 'partial' ? 'Terbatas' : 'Ya', f.grade, f.detail].filter(Boolean).join(' · ')])
  if (p.codecs.length) rows.push(['Codec', p.codecs.join(', ')])
  if (p.battery) rows.push(['Baterai', p.battery.text])
  if (p.driver) rows.push(['Driver', p.driver.text])
  if (p.impedance?.text) rows.push(['Impedansi & sensitivitas', p.impedance.text])
  if (p.signature) rows.push(['Tuning (kata reviewer)', p.signature.text])
  for (const s of p.specs) if (!rows.some(r => r[0] === s.label)) rows.push([s.label, s.value])
  return rows
}

export default function ProductPage() {
  const { id } = useParams()
  const { byId, cats, stats, catalog } = useCatalog()
  const [mode, setMode] = useState<'pemula' | 'teknis'>('pemula')
  const p = byId.get(id || '')
  useTitle(p?.name || 'Produk')
  if (!p) return <NotFound what="Produk" />
  const cat = cats.get(p.cat)!, st = stats[p.cat], guide = guideOf(p.cat)
  const sw = strengthsWeaknesses(p, st), ideal = idealFor(p, st), alt = alternatives(p, catalog!.products), uses = useCases(p)
  const sigKey = p.signature ? illustrativeFor(p.signature.tags) : null
  const sig = sigKey ? sigOf(sigKey) : null
  const tonal = TONAL_KEYS.filter(k => p.scores[k] != null), tech = TECH_KEYS.filter(k => p.scores[k] != null)
  const lines = friendly(p)

  return <article className="wrap section-tight">
    <nav className="small muted" style={{ marginBottom: 20 }}><Link to="/katalog">Katalog</Link> / <Link to={`/katalog?cat=${p.cat}`}>{cat.label}</Link></nav>
    <div className="prod-head" style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 340px) minmax(0, 1fr)', gap: 'clamp(24px, 5vw, 64px)', alignItems: 'start' }}>
      <figure style={{ margin: 0 }}>
        <div className="panel" style={{ display: 'grid', placeItems: 'center', aspectRatio: '1', color: 'var(--ink-2)', position: 'relative' }}>
          <Illo kind={p.cat} size={220} />
          <span className="mono" style={{ position: 'absolute', top: 14, left: 16, fontSize: 40, lineHeight: 1, letterSpacing: '-0.04em', opacity: .12, fontWeight: 600 }}>{p.brand}</span>
        </div>
        <figcaption className="tiny muted" style={{ marginTop: 8 }}>Ilustrasi jenis produk ({cat.label}), bukan foto produk.</figcaption>
      </figure>
      <div className="stack" style={{ ['--gap' as string]: '18px' }}>
        <div className="row"><span className="eyebrow">{p.brand} · {cat.label}</span>{p.isNew && <span className="tag signal">Baru di kitab</span>}</div>
        <h1 className="h1">{p.name}</h1>
        {guide && <p className="lede" style={{ fontSize: 17 }}>{guide.short} <Link to={`/kenali/${p.cat}`} className="small">Pelajari jenis ini →</Link></p>}
        <div className="row" style={{ gap: 28, alignItems: 'flex-end' }}>
          <div><div className="eyebrow">Harga di katalog</div><div className="mono" style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em' }}>{p.price ? fmtIDR(p.price) : '—'}</div>{!p.price && <div className="tiny muted">Harga tidak tercantum</div>}{p.priceNote && <div className="tiny" style={{ color: 'var(--warn)' }}>Catatan: {p.priceNote}</div>}</div>
          <div className="row" style={{ gap: 14 }}>
            <Grade g={tierOf(p)} label={p.grades.gradeSound && !p.grades.gradeTier ? 'Suara' : 'Tier'} />
            <Grade g={p.grades.gradeValue} label="Value" />
          </div>
          <div className="tiny muted" style={{ maxWidth: 260 }}><Term id="tier">Tier</Term> = kualitas keseluruhan, <Term id="value">Value</Term> = sepadan dengan harga. Hanya dibandingkan dengan sesama {cat.label}.</div>
        </div>
        <ShopLinks p={p} />
        <div className="row">
          <CompareToggle id={p.id} />
          {p.links.video && <a className="btn ghost sm" href={p.links.video} target="_blank" rel="noopener">▶ Tonton review</a>}
          {p.resources.filter(r => r.kind !== 'tokopedia' && r.kind !== 'shopee').slice(0, 3).map(r => <a key={r.url} className="btn ghost sm" href={r.url} target="_blank" rel="noopener">{/eq/i.test(r.label) ? 'File EQ reviewer' : /mic/i.test(r.label) ? 'Tes mic' : r.label} ↗</a>)}
        </div>
      </div>
    </div>
    <style>{`@media (max-width: 760px){ .prod-head{ grid-template-columns: 1fr !important; } .prod-head figure .panel{ aspect-ratio: 16/9 !important } }`}</style>

    <div className="row between" style={{ margin: '48px 0 8px', borderBottom: '1px solid var(--ink)', paddingBottom: 12 }}>
      <h2 className="h2" style={{ fontSize: 32 }}>Ringkasan</h2>
      <div className="toggle" role="tablist" aria-label="Mode informasi">
        <button className={mode === 'pemula' ? 'on' : ''} onClick={() => setMode('pemula')} role="tab" aria-selected={mode === 'pemula'}>Mode pemula</button>
        <button className={mode === 'teknis' ? 'on' : ''} onClick={() => setMode('teknis')} role="tab" aria-selected={mode === 'teknis'}>Mode teknis</button>
      </div>
    </div>

    {uses.length > 0 && <section className="section-tight" style={{ paddingTop: 20 }}>
      <div className="eyebrow" style={{ marginBottom: 10 }}>Cocok dipakai untuk</div>
      <div className="row">{uses.map(u => <span key={u.key} className="chip" title={u.why}><b style={{ fontWeight: 600 }}>{u.label}</b><span className="muted tiny">· {u.why}</span></span>)}</div>
    </section>}

    <section className="two section-tight">
      <div className="stack"><h3 className="h3">Kelebihan</h3>{sw.strong.length ? <ul className="list-dash plus">{sw.strong.map((s, i) => <li key={i}>{s.text}</li>)}</ul> : <p className="muted small">Tidak ada aspek yang menonjol jauh di atas produk sejenis menurut data.</p>}</div>
      <div className="stack"><h3 className="h3">Kekurangan</h3>{sw.weak.length ? <ul className="list-dash minus">{sw.weak.map((s, i) => <li key={i}>{s.text}</li>)}</ul> : <p className="muted small">Tidak ada aspek yang jauh di bawah produk sejenis menurut data.</p>}</div>
    </section>
    <p className="tiny muted">Kelebihan & kekurangan dihitung dari nilai reviewer dibanding produk lain di kategori {cat.label}.</p>

    <section className="two section-tight">
      <div className="panel stack"><h3 className="h3">Cocok untukmu kalau…</h3>{ideal.yes.length ? <ul className="list-dash">{ideal.yes.map(x => <li key={x}>{x}</li>)}</ul> : <p className="muted small">Belum cukup data untuk menyimpulkan.</p>}</div>
      <div className="panel stack"><h3 className="h3">Sebaiknya hindari kalau…</h3>{ideal.no.length ? <ul className="list-dash">{ideal.no.map(x => <li key={x}>{x}</li>)}</ul> : <p className="muted small">Tidak ada peringatan khusus dari data.</p>}</div>
    </section>

    {(LISTENING.has(p.cat) || tonal.length > 0 || p.signature) && <section className="section-tight">
      <h2 className="h2" style={{ fontSize: 32, marginBottom: 6 }}>Karakter suara</h2>
      <p className="muted small" style={{ maxWidth: '70ch' }}>Dua hal berbeda: <b>tipe suara</b> (bagian mana yang menonjol) dan <b>skor kualitas</b> (seberapa bagus tiap bagian). <Term id="score">Skor bass 9 bukan berarti bass-nya banyak.</Term></p>
      <div className="two" style={{ marginTop: 20, alignItems: 'start' }}>
        <div className="stack">
          <div className="eyebrow">Tipe suara menurut reviewer</div>
          {p.signature ? <>
            <p style={{ fontSize: 20, fontFamily: 'var(--serif)' }}>“{p.signature.text}”</p>
            {sig ? <>
              <Curve gains={sig.gains} compare={sigKey !== 'neutral' ? sigOf('neutral')!.gains : null} height={240} label={`Ilustrasi ${sig.label}`} compareLabel="netral" />
              <p className="tiny muted">Bentuk umum tipe “{sig.label}” untuk membantu membayangkan, <b>bukan pengukuran {p.name}</b>. Katalog tidak memuat data frequency response terukur. <Link to={`/lab?sig=${sigKey}`}>Dengarkan tipe ini di lab →</Link></p>
            </> : <p className="tiny muted">Deskripsi ini tidak bisa dipetakan ke satu bentuk umum.</p>}
          </> : <p className="muted small">Reviewer tidak mencantumkan tipe suara untuk produk ini.</p>}
        </div>
        <div className="stack">
          <div className="eyebrow">Skor kualitas (0–10) · garis oranye = rata-rata {cat.label}</div>
          {mode === 'pemula'
            ? <ScoreBars p={p} keys={['overall', 'soundRate', ...tonal, 'soundstage', 'detail'].filter((k, i, a) => a.indexOf(k) === i)} st={st} />
            : <><ScoreBars p={p} keys={['overall', 'soundRate', ...tonal]} st={st} /><div style={{ height: 16 }} /><ScoreBars p={p} keys={[...tech, 'comfort', 'fit']} st={st} /></>}
        </div>
      </div>
    </section>}

    <section className="section-tight">
      <h2 className="h2" style={{ fontSize: 32, marginBottom: 16 }}>{mode === 'pemula' ? 'Yang perlu kamu tahu' : 'Spesifikasi lengkap'}</h2>
      {mode === 'pemula' ? (lines.length ? <dl className="spec-dl">{lines.map((l, i) => <div key={i}><dt>{l.label}</dt><dd>{l.value}{l.hint && <span className="tiny muted" style={{ display: 'block' }}>{l.hint}</span>}</dd></div>)}</dl> : <p className="muted">Katalog hanya memuat nilai dan harga untuk produk ini. Pindah ke mode teknis untuk semua data.</p>)
        : <table className="ctable"><tbody>{techSpecs(p).map(([k, v], i) => <tr key={i}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>}
      <p className="tiny muted" style={{ marginTop: 12 }}>Data yang tidak tercantum di katalog tidak ditampilkan dan tidak ditebak.</p>
    </section>

    {(alt.cheaper || alt.upgrade || alt.near.length > 0) && <section className="section-tight">
      <h2 className="h2" style={{ fontSize: 32, marginBottom: 16 }}>Alternatif</h2>
      <div className="three" style={{ marginBottom: 24 }}>
        {alt.cheaper && <AltCard title="Lebih hemat, kualitas mirip" p={alt.cheaper} base={p} />}
        {alt.upgrade && <AltCard title="Kalau mau naik kelas" p={alt.upgrade} base={p} />}
        {alt.near[0] && <AltCard title="Rival di harga yang sama" p={alt.near[0]} base={p} />}
      </div>
      {alt.near.length > 1 && <><div className="eyebrow" style={{ marginBottom: 8 }}>Harga mirip (±30%)</div><div className="plist">{alt.near.slice(1).map(x => <ProductRow key={x.id} p={x} />)}</div></>}
    </section>}
    <style>{`.spec-dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:0 32px;margin:0}.spec-dl>div{border-top:1px solid var(--line);padding:12px 0}.spec-dl dt{font-size:13px;color:var(--muted);margin-bottom:3px}.spec-dl dd{margin:0;font-weight:500}`}</style>
  </article>
}

function AltCard({ title, p, base }: { title: string; p: Product; base: Product }) {
  const diff = p.price && base.price ? p.price - base.price : null
  return <div className="panel stack" style={{ ['--gap' as string]: '10px' }}>
    <div className="eyebrow">{title}</div>
    <Link to={`/produk/${p.id}`} style={{ fontWeight: 600, fontSize: 18, textDecoration: 'none' }}>{p.name}</Link>
    <div className="row"><Grade g={tierOf(p)} /><Grade g={p.grades.gradeValue} /><span className="mono small">{fmtIDR(p.price)}</span></div>
    {diff != null && <span className="small" style={{ color: diff < 0 ? 'var(--ok)' : 'var(--warn)' }}>{diff < 0 ? 'Hemat ' : 'Tambah '}{fmtIDR(Math.abs(diff))}</span>}
    <Link className="small" to={`/bandingkan?ids=${base.id},${p.id}`} style={{ fontWeight: 600 }}>Bandingkan langsung →</Link>
  </div>
}
