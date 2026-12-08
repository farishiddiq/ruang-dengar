import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Illo } from '../components/Illo'
import { ProductRow, Term, useTitle } from '../components/ui'
import { CAT_GUIDES, guideOf, TRAIT_LABELS } from '../content/categories'
import { fmtIDR, fmtShort, GROUPS, tierScore, useCatalog } from '../lib/catalog'

const LISTEN_KEYS = ['tws', 'tws-half', 'ows', 'iem', 'earbuds-wired', 'headphone-wireless', 'headphone-wired', 'gaming']

export default function Learn() {
  const { key } = useParams()
  const nav = useNavigate()
  const { catalog, cats, stats } = useCatalog()
  const sel = key && guideOf(key) ? key : null
  useTitle(sel ? `Mengenal ${cats.get(sel)?.label}` : 'Kenali jenisnya')
  const [trait, setTrait] = useState<string>('isolation')
  const [pair, setPair] = useState<[string, string]>(['tws', 'iem'])

  if (sel) return <Detail k={sel} />

  const withTraits = CAT_GUIDES.filter(g => g.traits && LISTEN_KEYS.includes(g.key))
  const sorted = [...withTraits].sort((a, b) => b.traits![trait as keyof typeof a.traits] - a.traits![trait as keyof typeof a.traits])
  const A = guideOf(pair[0])!, B = guideOf(pair[1])!

  return <div>
    <section className="wrap section-tight">
      <div className="eyebrow">Pusat belajar</div>
      <h1 className="h1" style={{ margin: '10px 0 12px', maxWidth: '16ch' }}>Kenali dulu jenisnya, baru pilih produknya.</h1>
      <p className="lede">Kebanyakan salah beli terjadi karena memilih jenis yang keliru, bukan produk yang jelek. Di sini kamu bisa melihat perbedaan tiap jenis secara visual.</p>
    </section>

    <section className="wrap section-tight">
      <h2 className="h2" style={{ marginBottom: 6 }}>Peta: mana yang paling…</h2>
      <p className="muted small" style={{ marginBottom: 16 }}>Gambaran umum tiap jenis (bukan nilai produk tertentu). Pilih satu sifat untuk mengurutkan.</p>
      <div className="row" style={{ marginBottom: 20 }}>{Object.entries(TRAIT_LABELS).map(([k, l]) => <button key={k} className={`chip ${trait === k ? 'on' : ''}`} onClick={() => setTrait(k)}>{l}</button>)}</div>
      <div style={{ display: 'grid', gap: 2 }}>
        {sorted.map((g, i) => {
          const v = g.traits![trait as keyof typeof g.traits]
          return <Link key={g.key} to={`/kenali/${g.key}`} className="trait-row" style={{ display: 'grid', gridTemplateColumns: '36px 56px minmax(140px, 240px) 1fr', gap: 14, alignItems: 'center', textDecoration: 'none', padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
            <span className="kbd-num">{String(i + 1).padStart(2, '0')}</span>
            <Illo kind={g.key} size={48} />
            <span style={{ fontWeight: 600 }}>{cats.get(g.key)?.label}</span>
            <span style={{ display: 'flex', gap: 4 }} aria-label={`${v} dari 5`}>{[1, 2, 3, 4, 5].map(n => <span key={n} style={{ height: 10, flex: 1, maxWidth: 70, borderRadius: 3, background: n <= v ? 'var(--ink)' : 'var(--paper-2)', transition: 'background .3s', transitionDelay: `${n * 40}ms` }} />)}</span>
          </Link>
        })}
      </div>
      <style>{`@media (max-width: 640px){ .trait-row{ grid-template-columns: 28px 40px 1fr !important; } .trait-row > span:last-child{ grid-column: 2 / -1; } }`}</style>
    </section>

    <section className="wrap section">
      <h2 className="h2" style={{ marginBottom: 6 }}>Adu dua jenis</h2>
      <p className="muted small" style={{ marginBottom: 16 }}>Pilih dua jenis untuk melihat bedanya berdampingan.</p>
      <div className="two" style={{ marginBottom: 20 }}>
        {[0, 1].map(i => <select key={i} className="select" value={pair[i]} onChange={e => { const n = [...pair] as [string, string]; n[i] = e.target.value; setPair(n) }} aria-label={`Jenis ${i + 1}`}>
          {CAT_GUIDES.map(g => <option key={g.key} value={g.key}>{cats.get(g.key)?.label}</option>)}
        </select>)}
      </div>
      <div className="two">
        {[A, B].map(g => <div key={g.key} className="panel stack">
          <div className="row" style={{ gap: 14 }}><Illo kind={g.key} size={72} /><div><h3 className="h3">{cats.get(g.key)?.label}</h3><span className="small muted">{stats[g.key]?.priceMin ? `Rp${fmtShort(stats[g.key].priceMin!)}–${fmtShort(stats[g.key].priceMax!)} di katalog` : ''}</span></div></div>
          <p>{g.short}</p>
          {g.traits && <div className="bars" style={{ gap: 6 }}>{Object.entries(TRAIT_LABELS).map(([k, l]) => { const v = g.traits![k as keyof typeof g.traits]; const o = (g === A ? B : A).traits?.[k as keyof typeof g.traits]; return <div key={k} className="bar" style={{ gridTemplateColumns: '150px 1fr 24px', fontSize: 13.5 }}><span>{l}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${v * 20}%`, background: o != null && v > o ? 'var(--signal)' : 'var(--ink)' }} /></div><span className="bar-val">{v}</span></div> })}</div>}
          <div><b className="small">Kelebihan</b><ul className="list-dash plus small">{g.pros.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><b className="small">Kekurangan</b><ul className="list-dash minus small">{g.cons.map(x => <li key={x}>{x}</li>)}</ul></div>
          <Link to={`/kenali/${g.key}`} className="small" style={{ fontWeight: 600 }}>Penjelasan lengkap →</Link>
        </div>)}
      </div>
      {A.vs.find(v => v.other === B.key) && <p className="notice" style={{ marginTop: 16 }}>{A.vs.find(v => v.other === B.key)!.diff}</p>}
    </section>

    <section className="wrap section-tight">
      <h2 className="h2" style={{ marginBottom: 20 }}>Semua jenis di katalog</h2>
      {GROUPS.map(gr => {
        const list = CAT_GUIDES.filter(g => cats.get(g.key)?.group === gr.key)
        if (!list.length) return null
        return <div key={gr.key} style={{ marginBottom: 32 }}>
          <div className="eyebrow" style={{ borderBottom: '1px solid var(--ink)', paddingBottom: 8, marginBottom: 4 }}>{gr.label}</div>
          {list.map(g => <button key={g.key} onClick={() => nav(`/kenali/${g.key}`)} style={{ display: 'grid', gridTemplateColumns: '64px 1fr auto', gap: 16, alignItems: 'center', width: '100%', textAlign: 'left', background: 'none', border: 0, borderBottom: '1px solid var(--line)', padding: '12px 0' }}>
            <Illo kind={g.key} size={56} />
            <span><b style={{ display: 'block', fontSize: 17 }}>{cats.get(g.key)?.label}</b><span className="small muted">{g.short}</span></span>
            <span className="mono tiny muted">{catalog!.products.filter(p => p.cat === g.key).length} produk →</span>
          </button>)}
        </div>
      })}
    </section>
  </div>
}

function Detail({ k }: { k: string }) {
  const { catalog, cats, stats } = useCatalog()
  const g = guideOf(k)!, cat = cats.get(k)!, st = stats[k]
  const top = catalog!.products.filter(p => p.cat === k).sort((a, b) => (tierScore(b) ?? b.gradeScores.gradeValue ?? 0) - (tierScore(a) ?? a.gradeScores.gradeValue ?? 0) || a.order - b.order).slice(0, 5)
  const valuePicks = catalog!.products.filter(p => p.cat === k && p.price && st?.priceMedian && p.price <= st.priceMedian && (p.gradeScores.gradeValue ?? 0) >= 10).slice(0, 3)
  return <article>
    <section className="wrap section-tight">
      <nav className="small muted" style={{ marginBottom: 20 }}><Link to="/kenali">Kenali jenisnya</Link> / {cat.label}</nav>
      <div className="two" style={{ alignItems: 'center' }}>
        <div className="stack">
          <div className="eyebrow">{cat.count} produk di katalog{st?.priceMin ? ` · ${fmtIDR(st.priceMin)} – ${fmtIDR(st.priceMax)}` : ''}</div>
          <h1 className="h1">{cat.label}</h1>
          <p className="lede">{g.what}</p>
          <div className="row"><Link className="btn" to={`/katalog?cat=${k}`}>Lihat semua {cat.count} produk</Link><Link className="btn ghost" to="/pilih">Bantu aku memilih</Link></div>
        </div>
        <div className="panel" style={{ display: 'grid', placeItems: 'center', minHeight: 280, color: 'var(--ink-2)' }}><Illo kind={k} size={240} /></div>
      </div>
    </section>
    <section className="wrap section-tight">
      <div className="two">
        <div className="stack"><div className="eyebrow">Cara kerjanya</div><p style={{ fontSize: 18 }}>{g.how}</p></div>
        <div className="stack"><div className="eyebrow">Biasa dipakai untuk</div><div className="row">{g.uses.map(u => <span key={u} className="tag">{u}</span>)}</div></div>
      </div>
    </section>
    <section className="wrap section-tight two">
      <div className="stack"><h3 className="h3">Kelebihan</h3><ul className="list-dash plus">{g.pros.map(x => <li key={x}>{x}</li>)}</ul></div>
      <div className="stack"><h3 className="h3">Kekurangan</h3><ul className="list-dash minus">{g.cons.map(x => <li key={x}>{x}</li>)}</ul></div>
    </section>
    <section className="wrap section-tight two">
      <div className="panel stack"><h3 className="h3">Beli kalau…</h3><ul className="list-dash">{g.buyIf.map(x => <li key={x}>{x}</li>)}</ul></div>
      <div className="panel stack"><h3 className="h3">Hindari kalau…</h3><ul className="list-dash">{g.avoidIf.map(x => <li key={x}>{x}</li>)}</ul></div>
    </section>
    {g.vs.length > 0 && <section className="wrap section-tight">
      <h2 className="h2" style={{ fontSize: 32, marginBottom: 12 }}>Bedanya dengan yang mirip</h2>
      {g.vs.map(v => <Link key={v.other} to={`/kenali/${v.other}`} style={{ display: 'grid', gridTemplateColumns: '56px 1fr', gap: 16, alignItems: 'center', padding: '14px 0', borderTop: '1px solid var(--line)', textDecoration: 'none' }}>
        <Illo kind={v.other} size={52} /><span><b>vs {cats.get(v.other)?.label}</b><span className="muted" style={{ display: 'block' }}>{v.diff}</span></span>
      </Link>)}
    </section>}
    {top.length > 0 && <section className="wrap section-tight">
      <div className="row between" style={{ marginBottom: 10 }}><h2 className="h2" style={{ fontSize: 32 }}>Nilai tertinggi menurut reviewer</h2><Link to={`/katalog?cat=${k}`} className="small">Semua →</Link></div>
      <div className="plist">{top.map((p, i) => <ProductRow key={p.id} p={p} index={i} />)}</div>
      {valuePicks.length > 0 && <><h3 className="h3" style={{ margin: '28px 0 8px' }}>Paling worth it, harga di bawah median kategori</h3><div className="plist">{valuePicks.map(p => <ProductRow key={p.id} p={p} />)}</div></>}
      <p className="tiny muted" style={{ marginTop: 12 }}><Term id="tier">Tier</Term> dan <Term id="value">value</Term> hanya berlaku di dalam kategori ini.</p>
    </section>}
  </article>
}
