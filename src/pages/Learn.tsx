import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Illo } from '../components/Illo'
import { Picker, ProductRow, Term, useTitle } from '../components/ui'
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
  const [view, setView] = useState<'rank' | 'compare' | 'list'>('rank')
  const [pair, setPair] = useState<[string, string]>(['tws', 'iem'])

  if (sel) return <Detail k={sel} />

  const withTraits = CAT_GUIDES.filter(g => g.traits && LISTEN_KEYS.includes(g.key))
  const sorted = [...withTraits].sort((a, b) => b.traits![trait as keyof typeof a.traits] - a.traits![trait as keyof typeof a.traits])
  const A = guideOf(pair[0])!, B = guideOf(pair[1])!

  return <div className="audio-learn">
    <section className="wrap section-tight">
      <h1 className="h1">Jenis perangkat</h1>
      <div className="audio-tabs" style={{marginTop:14}} aria-label="Tampilan jenis">
        {([['rank','Ranking'],['compare','Bandingkan jenis'],['list','Semua jenis']] as const).map(([k,l])=><button key={k} aria-pressed={view===k} className={view===k?'on':''} onClick={()=>setView(k)}>{l}</button>)}
      </div>
    </section>

    {view==='rank' && <section className="wrap section-tight">
      <h2 className="h2" style={{ marginBottom: 8 }}>Mana yang paling unggul?</h2>
      <p style={{ marginBottom: 16 }}>Gambaran umum tiap jenis, bukan nilai produk tertentu.</p>
      <div style={{ marginBottom: 16, maxWidth: 420 }}><Picker block label="Urutkan menurut" value={trait} onChange={setTrait} options={Object.entries(TRAIT_LABELS).map(([k, l]) => ({ value: k, label: l }))} /></div>
      <div style={{ display: 'grid', gap: 4 }}>
        {sorted.map((g, i) => {
          const v = g.traits![trait as keyof typeof g.traits]
          return <Link key={g.key} to={`/kenali/${g.key}`} className="trait-row" style={{ display: 'grid', gridTemplateColumns: '56px minmax(140px, 260px) 1fr', gap: 16, alignItems: 'center', textDecoration: 'none', color: 'var(--ink)', padding: '10px 16px', background: i === 0 ? 'var(--mint-100)' : 'var(--soft)', borderRadius: 'var(--r)' }}>
            <span style={{ color: 'var(--forest)' }}><Illo kind={g.key} size={48} /></span>
            <span style={{ fontWeight: 600 }}>{cats.get(g.key)?.label}</span>
            <span style={{ display: 'flex', gap: 4 }} aria-label={`${v} dari 5`}>{[1, 2, 3, 4, 5].map(n => <span key={n} style={{ height: 12, flex: 1, maxWidth: 72, borderRadius: 3, background: n <= v ? 'var(--green)' : '#fff', transition: 'background .3s', transitionDelay: `${n * 40}ms` }} />)}</span>
          </Link>
        })}
      </div>
      <style>{`@media (max-width: 640px){ .trait-row{ grid-template-columns: 44px 1fr !important; gap: 8px 12px !important; } .trait-row > span:last-child{ grid-column: 1 / -1; } }`}</style>
    </section>}

    {view==='compare' && <section className="wrap section-tight">
      <h2 className="h2" style={{ marginBottom: 8 }}>Adu dua jenis</h2>
      <p style={{ marginBottom: 16 }}>Pilih dua jenis untuk melihat bedanya berdampingan.</p>
      <div className="two" style={{ marginBottom: 20, gap: 12 }}>
        {[0, 1].map(i => <Picker key={i} block label={i ? 'Lawan' : 'Jenis'} value={pair[i]} onChange={v => { const n = [...pair] as [string, string]; n[i] = v; setPair(n) }} options={CAT_GUIDES.map(g => ({ value: g.key, label: cats.get(g.key)?.label || g.key }))} />)}
      </div>
      <div className="two">
        {[A, B].map(g => <div key={g.key} className="panel stack">
          <div className="row" style={{ gap: 14, flexWrap: 'nowrap' }}><span style={{ color: 'var(--forest)' }}><Illo kind={g.key} size={72} /></span><div><h3 className="h3">{cats.get(g.key)?.label}</h3><span className="small muted">{stats[g.key]?.priceMin ? `Rp${fmtShort(stats[g.key].priceMin!)}–${fmtShort(stats[g.key].priceMax!)} di katalog` : ''}</span></div></div>
          <p>{g.short}</p>
          {g.traits && <div className="bars" style={{ gap: 6 }}>{Object.entries(TRAIT_LABELS).map(([k, l]) => { const v = g.traits![k as keyof typeof g.traits]; const o = (g === A ? B : A).traits?.[k as keyof typeof g.traits]; return <div key={k} className="bar" style={{ gridTemplateColumns: '140px 1fr 24px', fontSize: 15 }}><span>{l}</span><div className="bar-track" style={{ background: '#fff' }}><div className="bar-fill" style={{ width: `${v * 20}%`, background: o != null && v > o ? 'var(--green)' : 'var(--mint-200)' }} /></div><span className="bar-val">{v}</span></div> })}</div>}
          <details className="audio-disclosure"><summary>Kelebihan & kekurangan</summary><ul className="list-dash plus">{g.pros.map(x => <li key={x}>{x}</li>)}</ul><ul className="list-dash minus" style={{marginTop:10}}>{g.cons.map(x => <li key={x}>{x}</li>)}</ul></details>
          <Link to={`/kenali/${g.key}`} className="label">Penjelasan lengkap →</Link>
        </div>)}
      </div>
      {A.vs.find(v => v.other === B.key) && <p className="notice" style={{ marginTop: 16 }}>{A.vs.find(v => v.other === B.key)!.diff}</p>}
    </section>}

    {view==='list' && <section className="wrap section-tight">
      <h2 className="h2" style={{marginBottom:16}}>Semua jenis</h2>
      {GROUPS.map(gr => {
        const list = CAT_GUIDES.filter(g => cats.get(g.key)?.group === gr.key)
        if (!list.length) return null
        return <div key={gr.key} style={{ marginBottom: 32 }}>
          <h3 className="h3" style={{ marginBottom: 10, color: 'var(--forest)' }}>{gr.label}</h3>
          <div style={{ display: 'grid', gap: 4 }}>{list.map(g => <button key={g.key} className="kind-row" onClick={() => nav(`/kenali/${g.key}`)}>
            <span style={{ color: 'var(--forest)' }}><Illo kind={g.key} size={56} /></span>
            <span><b style={{ display: 'block', fontSize: 18 }}>{cats.get(g.key)?.label}</b></span>
            <span className="small muted num">{catalog!.products.filter(p => p.cat === g.key).length} produk</span>
          </button>)}</div>
        </div>
      })}
      <style>{`.kind-row { display: grid; grid-template-columns: 64px 1fr auto; gap: 16px; align-items: center; width: 100%; text-align: left; background: var(--soft); border: 0; border-radius: var(--r); padding: 12px 16px; color: var(--ink); transition: background-color .15s; } .kind-row:hover { background: var(--mint-100); } @media (max-width: 600px) { .kind-row { grid-template-columns: 48px 1fr; } .kind-row > span:last-child { grid-column: 2; } }`}</style>
    </section>}
  </div>
}

function Detail({ k }: { k: string }) {
  const { catalog, cats, stats } = useCatalog()
  const g = guideOf(k)!, cat = cats.get(k)!, st = stats[k]
  const top = catalog!.products.filter(p => p.cat === k).sort((a, b) => (tierScore(b) ?? b.gradeScores.gradeValue ?? 0) - (tierScore(a) ?? a.gradeScores.gradeValue ?? 0) || a.order - b.order).slice(0, 5)
  const valuePicks = catalog!.products.filter(p => p.cat === k && p.price && st?.priceMedian && p.price <= st.priceMedian && (p.gradeScores.gradeValue ?? 0) >= 10).slice(0, 3)
  return <article>
    <section className="wrap section-tight">
      <nav className="small" style={{ marginBottom: 20 }}><Link to="/kenali">Kenali jenisnya</Link> <span className="muted">/ {cat.label}</span></nav>
      <div className="two" style={{ alignItems: 'center' }}>
        <div className="stack">
          <h1 className="h1">{cat.label}</h1>
          <p className="small muted">{g.short}</p>
          <p className="small">{cat.count} produk di katalog{st?.priceMin ? `, dari ${fmtIDR(st.priceMin)} sampai ${fmtIDR(st.priceMax)}` : ''}.</p>
          <div className="row"><Link className="btn" to={`/katalog?cat=${k}`}>Lihat semua {cat.count} produk</Link><Link className="btn ghost" to="/pilih">Bantu aku memilih</Link></div>
        </div>
        <div className="panel" style={{ display: 'grid', placeItems: 'center', minHeight: 300, color: 'var(--forest)' }}><Illo kind={k} size={240} /></div>
      </div>
    </section>
    <div className="wrap"><details className="audio-overview-card audio-disclosure"><summary>Pelajari cara kerja, kelebihan & kekurangan</summary><p>{g.what}</p>
    <section>
      <div className="two">
        <div className="stack"><h2 className="h3">Cara kerjanya</h2><p style={{ fontSize: 16 }}>{g.how}</p></div>
        <div className="stack"><h2 className="h3">Biasa dipakai untuk</h2><div className="row">{g.uses.map(u => <span key={u} className="tag teal" style={{ fontSize: 16, padding: '4px 12px' }}>{u}</span>)}</div></div>
      </div>
    </section>
    <section className="two" style={{marginTop:16}}>
      <div className="stack"><h3 className="h3">Kelebihan</h3><ul className="list-dash plus">{g.pros.map(x => <li key={x}>{x}</li>)}</ul></div>
      <div className="stack"><h3 className="h3">Kekurangan</h3><ul className="list-dash minus">{g.cons.map(x => <li key={x}>{x}</li>)}</ul></div>
    </section>
    <section className="two" style={{marginTop:16}}>
      <div className="panel stack"><h3 className="h3">Beli kalau…</h3><ul className="list-dash">{g.buyIf.map(x => <li key={x}>{x}</li>)}</ul></div>
      <div className="panel stack"><h3 className="h3">Hindari kalau…</h3><ul className="list-dash">{g.avoidIf.map(x => <li key={x}>{x}</li>)}</ul></div>
    </section>
    {g.vs.length > 0 && <section style={{marginTop:16}}>
      <h2 className="h2" style={{ marginBottom: 16 }}>Bedanya dengan yang mirip</h2>
      <div style={{ display: 'grid', gap: 4 }}>{g.vs.map(v => <Link key={v.other} to={`/kenali/${v.other}`} style={{ display: 'grid', gridTemplateColumns: '56px 1fr', gap: 16, alignItems: 'center', padding: '14px 16px', background: 'var(--soft)', borderRadius: 'var(--r)', textDecoration: 'none', color: 'var(--ink)' }}>
        <span style={{ color: 'var(--forest)' }}><Illo kind={v.other} size={52} /></span><span><b>vs {cats.get(v.other)?.label}</b><span style={{ display: 'block' }}>{v.diff}</span></span>
      </Link>)}</div>
    </section>}
    </details></div>
    {top.length > 0 && <section className="wrap section-tight">
      <div className="row between" style={{ marginBottom: 16 }}><h2 className="h2">Nilai tertinggi menurut reviewer</h2><Link to={`/katalog?cat=${k}`} className="btn ghost sm">Semua {cat.count}</Link></div>
      <div className="plist">{top.map(p => <ProductRow key={p.id} p={p} />)}</div>
      {valuePicks.length > 0 && <><h3 className="h3" style={{ margin: '32px 0 12px' }}>Paling worth it, harga di bawah median kategori</h3><div className="plist">{valuePicks.map(p => <ProductRow key={p.id} p={p} />)}</div></>}
      <p className="tiny muted" style={{ marginTop: 12 }}><Term id="tier">Tier</Term> dan <Term id="value">value</Term> hanya berlaku di dalam kategori ini.</p>
    </section>}
  </article>
}
