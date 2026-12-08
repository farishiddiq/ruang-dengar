import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ProductRow, Term, useTitle } from '../components/ui'
import { DRIVER_LABELS, fmtShort, GROUPS, has, LISTENING, metric, SIG_LABELS, tierScore, useCases, useCatalog, USE_LABELS } from '../lib/catalog'
import type { Product } from '../lib/types'

const SORTS: { key: string; label: string; needs?: string }[] = [
  { key: 'rank', label: 'Pilihan reviewer (tier tertinggi)' },
  { key: 'value', label: 'Paling worth it (value)' },
  { key: 'price-asc', label: 'Harga termurah' },
  { key: 'price-desc', label: 'Harga termahal' },
  { key: 'sound', label: 'Skor suara tertinggi', needs: 'sound' },
  { key: 'battery', label: 'Baterai terlama', needs: 'battery' },
  { key: 'new', label: 'Baru ditambahkan' },
]
const PRICE_PRESETS: [string, number, number][] = [['< 500rb', 0, 500_000], ['500rb–1jt', 500_000, 1_000_000], ['1–2jt', 1_000_000, 2_000_000], ['2–5jt', 2_000_000, 5_000_000], ['> 5jt', 5_000_000, Infinity]]
const FEATURES: { key: string; label: string; term?: string; test: (p: Product) => boolean }[] = [
  { key: 'anc', label: 'ANC', term: 'anc', test: p => has(p, 'anc') },
  { key: 'transparency', label: 'Mode transparan', term: 'transparency', test: p => has(p, 'transparency') },
  { key: 'multipoint', label: 'Multipoint', term: 'multipoint', test: p => has(p, 'multipoint') },
  { key: 'eq', label: 'Bisa EQ', term: 'eq', test: p => has(p, 'eq') },
  { key: 'gaming', label: 'Mode gaming', term: 'latency', test: p => has(p, 'gamingMode') },
  { key: 'ldac', label: 'LDAC', term: 'ldac', test: p => p.codecs.includes('LDAC') },
  { key: 'aptx', label: 'aptX', term: 'aptx', test: p => p.codecs.some(c => c.startsWith('aptX')) },
  { key: 'ip', label: 'Tahan air (IPX4+)', term: 'ip', test: p => useCases(p).some(u => u.key === 'sport' && /IP/i.test(u.why)) },
  { key: 'balanced', label: 'Output/colokan 4.4 mm', term: 'balanced', test: p => (p.plugs || []).includes('4.4') || /4\.4/.test(p.specs.find(s => s.key === 'output')?.value || '') },
  { key: 'mic', label: 'Mic bagus (≥ A)', test: p => (metric(p, 'mic') ?? 0) >= 8 },
]

const split = (v: string | null) => (v ? v.split(',').filter(Boolean) : [])

export default function CatalogPage() {
  const { catalog, cats, stats } = useCatalog()
  const [sp, setSp] = useSearchParams()
  const [open, setOpen] = useState(false)
  const [limit, setLimit] = useState(60)
  const [brandQ, setBrandQ] = useState('')
  const selCats = split(sp.get('cat')), selBrands = split(sp.get('brand')), selFeat = split(sp.get('feat')), selSig = split(sp.get('sig')), selUse = split(sp.get('use')), selDrv = split(sp.get('drv'))
  const q = sp.get('q') || '', sort = sp.get('sort') || 'rank', conn = sp.get('conn') || '', back = sp.get('back') || ''
  const min = Number(sp.get('min') || 0), max = sp.get('max') ? Number(sp.get('max')) : Infinity
  useTitle(selCats.length === 1 ? cats.get(selCats[0])?.label || 'Katalog' : 'Katalog')

  const set = (k: string, v: string | string[] | null) => {
    const next = new URLSearchParams(sp)
    const val = Array.isArray(v) ? v.join(',') : v
    if (val) next.set(k, val); else next.delete(k)
    setSp(next, { replace: true }); setLimit(60)
  }
  const toggleIn = (k: string, cur: string[], v: string) => set(k, cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v])

  const all = catalog!.products
  const scope = useMemo(() => selCats.length ? all.filter(p => selCats.includes(p.cat)) : all, [all, selCats.join()])
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean)
  const hay = useMemo(() => new Map(all.map(p => [p.id, [p.name, p.brand, cats.get(p.cat)?.label, p.signature?.text, p.driver?.text, p.codecs.join(' '), ...p.specs.map(s => s.value), p.back ? `${p.back} back` : ''].join(' ').toLowerCase()])), [all, cats])

  const results = useMemo(() => {
    let r = scope.filter(p => {
      if (tokens.length && !tokens.every(t => hay.get(p.id)!.includes(t))) return false
      if ((min > 0 || max < Infinity) && (p.price == null || p.price < min || p.price > max)) return false
      if (selBrands.length && !selBrands.includes(p.brand)) return false
      if (conn === 'wireless' && !p.conn?.wireless) return false
      if (conn === 'wired' && !p.conn?.wired) return false
      if (selFeat.length && !selFeat.every(f => FEATURES.find(x => x.key === f)?.test(p))) return false
      if (selSig.length && !selSig.some(s => p.signature?.tags.includes(s))) return false
      if (selUse.length && !selUse.every(u => useCases(p).some(x => x.key === u))) return false
      if (selDrv.length && !selDrv.some(d => p.driver?.types.includes(d))) return false
      if (back && p.back !== back) return false
      return true
    })
    const by = (f: (p: Product) => number | null, desc = true) => (a: Product, b: Product) => {
      const x = f(a), y = f(b); if (x == null && y == null) return a.order - b.order; if (x == null) return 1; if (y == null) return -1
      return desc ? y - x || a.order - b.order : x - y || a.order - b.order
    }
    const cmp: Record<string, (a: Product, b: Product) => number> = {
      rank: by(p => tierScore(p) ?? p.gradeScores.gradeValue ?? null), value: by(p => p.gradeScores.gradeValue ?? null),
      'price-asc': by(p => p.price, false), 'price-desc': by(p => p.price), sound: by(p => metric(p, 'sound')), battery: by(p => p.battery?.max ?? null),
      new: (a, b) => Number(b.isNew) - Number(a.isNew) || a.order - b.order,
    }
    return r.sort(cmp[sort] || cmp.rank)
  }, [scope, q, min, max, selBrands.join(), conn, selFeat.join(), selSig.join(), selUse.join(), selDrv.join(), back, sort])

  // facets from current scope
  const facet = useMemo(() => {
    const count = (f: (p: Product) => boolean) => scope.filter(f).length
    const brands = new Map<string, number>(); scope.forEach(p => brands.set(p.brand, (brands.get(p.brand) || 0) + 1))
    const sig = Object.keys(SIG_LABELS).map(k => [k, count(p => !!p.signature?.tags.includes(k))] as const).filter(([, n]) => n > 0)
    const feats = FEATURES.map(f => [f, count(f.test)] as const).filter(([, n]) => n > 0 && n < scope.length)
    const uses = Object.keys(USE_LABELS).map(k => [k, count(p => useCases(p).some(u => u.key === k))] as const).filter(([, n]) => n > 0)
    const drv = Object.keys(DRIVER_LABELS).map(k => [k, count(p => !!p.driver?.types.includes(k))] as const).filter(([, n]) => n > 0)
    const wl = count(p => !!p.conn?.wireless), wd = count(p => !!p.conn?.wired)
    const backs = (['open', 'closed', 'semi-open'] as const).map(k => [k, count(p => p.back === k)] as const).filter(([, n]) => n > 0)
    return { brands: [...brands].sort((a, b) => b[1] - a[1]), sig, feats, uses, drv, wl, wd, backs, sigOnly: scope.every(p => !LISTENING.has(p.cat)) }
  }, [scope])

  const activeCount = [selBrands.length, selFeat.length, selSig.length, selUse.length, selDrv.length, conn ? 1 : 0, back ? 1 : 0, min || max < Infinity ? 1 : 0].reduce((a, b) => a + b, 0)
  const multiCat = new Set(results.map(p => p.cat)).size > 1
  const groupByCat = multiCat && !sort.startsWith('price')

  const Filters = <aside className={`filters ${open ? 'open' : ''}`} aria-label="Filter">
    <div className="filters-head"><b className="h3">Filter{activeCount ? ` (${activeCount})` : ''}</b><button className="btn sm" onClick={() => setOpen(false)}>Lihat {results.length} hasil</button></div>
    <div className="fgroup">
      <h4>Kategori {selCats.length > 0 && <button className="tiny" style={{ border: 0, background: 'none', color: 'var(--signal)' }} onClick={() => set('cat', null)}>reset</button>}</h4>
      {GROUPS.map(g => {
        const list = catalog!.categories.filter(c => c.group === g.key)
        return <div key={g.key} style={{ marginBottom: 8 }}>
          <div className="tiny muted" style={{ margin: '6px 0 2px' }}>{g.label}</div>
          {list.map(c => <label key={c.key} className="check"><input type="checkbox" checked={selCats.includes(c.key)} onChange={() => toggleIn('cat', selCats, c.key)} />{c.label}<span className="n">{c.count}</span></label>)}
        </div>
      })}
    </div>
    <div className="fgroup">
      <h4>Budget</h4>
      <div className="chips">{PRICE_PRESETS.map(([l, a, b]) => {
        const on = min === a && max === b
        return <button key={l} className={`chip ${on ? 'on' : ''}`} onClick={() => { const n = new URLSearchParams(sp); if (on) { n.delete('min'); n.delete('max') } else { if (a) n.set('min', String(a)); else n.delete('min'); if (b < Infinity) n.set('max', String(b)); else n.delete('max') } setSp(n, { replace: true }) }}>{l}</button>
      })}</div>
      <div className="row" style={{ marginTop: 10, flexWrap: 'nowrap' }}>
        <input className="input" inputMode="numeric" placeholder="Min (Rp)" value={min || ''} onChange={e => set('min', e.target.value.replace(/\D/g, '') || null)} />
        <input className="input" inputMode="numeric" placeholder="Maks (Rp)" value={max < Infinity ? max : ''} onChange={e => set('max', e.target.value.replace(/\D/g, '') || null)} />
      </div>
      <p className="tiny muted" style={{ marginTop: 6 }}>Produk tanpa harga disembunyikan saat filter budget aktif.</p>
    </div>
    {facet.wl > 0 && facet.wd > 0 && <div className="fgroup"><h4>Koneksi</h4><div className="chips">
      {[['', 'Semua'], ['wireless', `Nirkabel · ${facet.wl}`], ['wired', `Kabel · ${facet.wd}`]].map(([k, l]) => <button key={k} className={`chip ${conn === k ? 'on' : ''}`} onClick={() => set('conn', k || null)}>{l}</button>)}
    </div></div>}
    {facet.uses.length > 1 && <div className="fgroup"><h4>Cocok untuk</h4>{facet.uses.map(([k, n]) => <label key={k} className="check"><input type="checkbox" checked={selUse.includes(k)} onChange={() => toggleIn('use', selUse, k)} />{USE_LABELS[k]}<span className="n">{n}</span></label>)}
      <p className="tiny muted">Disimpulkan dari data produk (misal ada ANC, IP rating, nilai mic).</p></div>}
    {facet.sig.length > 0 && <div className="fgroup"><h4><span>Tipe suara (<Term id="signature">?</Term>)</span></h4><div className="chips">{facet.sig.map(([k, n]) => <button key={k} className={`chip ${selSig.includes(k) ? 'on' : ''}`} onClick={() => toggleIn('sig', selSig, k)}>{SIG_LABELS[k]}<span className="n">{n}</span></button>)}</div>
      <p className="tiny muted" style={{ marginTop: 6 }}>Dari deskripsi tuning reviewer. Tidak semua produk punya.</p></div>}
    {facet.feats.length > 0 && <div className="fgroup"><h4>Fitur</h4>{facet.feats.map(([f, n]) => <label key={f.key} className="check"><input type="checkbox" checked={selFeat.includes(f.key)} onChange={() => toggleIn('feat', selFeat, f.key)} />{f.term ? <Term id={f.term}>{f.label}</Term> : f.label}<span className="n">{n}</span></label>)}</div>}
    {facet.drv.length > 1 && <div className="fgroup"><h4><span>Jenis <Term id="driver">driver</Term></span></h4>{facet.drv.map(([k, n]) => <label key={k} className="check"><input type="checkbox" checked={selDrv.includes(k)} onChange={() => toggleIn('drv', selDrv, k)} />{DRIVER_LABELS[k]}<span className="n">{n}</span></label>)}</div>}
    {facet.backs.length > 1 && <div className="fgroup"><h4><span><Term id="openback">Open / closed-back</Term></span></h4><div className="chips">{[['', 'Semua'], ...facet.backs.map(([k, n]) => [k, `${k === 'open' ? 'Open' : k === 'closed' ? 'Closed' : 'Semi-open'} · ${n}`])].map(([k, l]) => <button key={k} className={`chip ${back === k ? 'on' : ''}`} onClick={() => set('back', k || null)}>{l}</button>)}</div></div>}
    <div className="fgroup">
      <h4>Merek <span>{facet.brands.length}</span></h4>
      {facet.brands.length > 10 && <input className="input" placeholder="Cari merek…" value={brandQ} onChange={e => setBrandQ(e.target.value)} style={{ marginBottom: 8, padding: '7px 10px', fontSize: 14 }} />}
      <div style={{ maxHeight: 260, overflow: 'auto' }}>
        {facet.brands.filter(([b]) => !brandQ || b.toLowerCase().includes(brandQ.toLowerCase())).slice(0, brandQ ? 50 : 14).map(([b, n]) => <label key={b} className="check"><input type="checkbox" checked={selBrands.includes(b)} onChange={() => toggleIn('brand', selBrands, b)} />{b}<span className="n">{n}</span></label>)}
      </div>
    </div>
    {activeCount > 0 && <div style={{ padding: '16px 0' }}><button className="btn ghost sm" onClick={() => { const n = new URLSearchParams(); if (selCats.length) n.set('cat', selCats.join(',')); setSp(n) }}>Hapus semua filter</button></div>}
  </aside>

  const groups = groupByCat ? catalog!.categories.map(c => ({ c, list: results.filter(p => p.cat === c.key) })).filter(g => g.list.length) : []

  return <div className="wrap section-tight">
    <div className="stack" style={{ marginBottom: 24 }}>
      <div className="eyebrow">Katalog · {all.length} produk</div>
      <div className="search"><span aria-hidden="true" style={{ fontSize: 22 }}>⌕</span><input value={q} onChange={e => set('q', e.target.value || null)} placeholder="Cari nama, merek, atau spesifikasi (misal: LDAC, planar, 4.4)…" aria-label="Cari produk" /></div>
    </div>
    <div className="cat-layout">
      {Filters}
      <div>
        <div className="row between" style={{ marginBottom: 14 }}>
          <div className="row">
            <button className="btn ghost sm filter-toggle" onClick={() => setOpen(true)}>Filter{activeCount ? ` (${activeCount})` : ''}</button>
            <span className="small"><b>{results.length}</b> produk{selCats.length === 1 && stats[selCats[0]] ? <span className="muted"> · Rp{fmtShort(stats[selCats[0]].priceMin || 0)}–{fmtShort(stats[selCats[0]].priceMax || 0)}</span> : null}</span>
          </div>
          <select className="select" value={sort} onChange={e => set('sort', e.target.value === 'rank' ? null : e.target.value)} aria-label="Urutkan">
            {SORTS.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
        {multiCat && sort !== 'price-asc' && sort !== 'price-desc' && <p className="notice" style={{ marginBottom: 18 }}>Hasil dikelompokkan per kategori karena nilai reviewer hanya bisa dibandingkan dengan produk sejenis.</p>}
        {sort === 'sound' && <p className="tiny muted">Skor suara: rata-rata nilai kualitas dari reviewer (bukan seberapa banyak bass/treble).</p>}
        {!results.length && <div className="panel stack"><h3 className="h3">Tidak ada yang cocok.</h3><p className="muted">Coba longgarkan budget atau hapus beberapa filter.</p></div>}
        {groupByCat ? groups.map(g => <section key={g.c.key} style={{ marginBottom: 36 }}>
          <div className="row between" style={{ marginBottom: 8 }}><h2 className="h2" style={{ fontSize: 30 }}>{g.c.label}</h2><button className="btn ghost sm" onClick={() => set('cat', g.c.key)}>Lihat {g.list.length} →</button></div>
          <div className="plist">{g.list.slice(0, 6).map(p => <ProductRow key={p.id} p={p} />)}</div>
        </section>) : <>
          <div className="plist">{results.slice(0, limit).map(p => <ProductRow key={p.id} p={p} showCat={multiCat} />)}</div>
          {results.length > limit && <div style={{ textAlign: 'center', marginTop: 24 }}><button className="btn ghost" onClick={() => setLimit(l => l + 60)}>Tampilkan lebih banyak ({results.length - limit} lagi)</button></div>}
        </>}
        <p className="tiny muted" style={{ marginTop: 24 }}>Tier = kualitas keseluruhan, Value = sepadan dengan harga (S tertinggi, E terendah). <Link to="/tentang-data">Cara membaca nilai →</Link></p>
      </div>
    </div>
  </div>
}
