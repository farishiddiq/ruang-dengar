import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Picker, ProductRow, Sheet, Term, useTitle } from '../components/ui'
import { DRIVER_LABELS, fmtShort, has, LISTENING, metric, SIG_LABELS, tierScore, deriveUseCases, useCatalog, USE_LABELS } from '../lib/catalog'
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
  { key: 'ip', label: 'Tahan air (IPX4+)', term: 'ip', test: p => deriveUseCases(p).some(u => u.key === 'sport' && /IP/i.test(u.why)) },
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
      if (selUse.length && !selUse.every(u => deriveUseCases(p).some(x => x.key === u))) return false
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
    const uses = Object.keys(USE_LABELS).map(k => [k, count(p => deriveUseCases(p).some(u => u.key === k))] as const).filter(([, n]) => n > 0)
    const drv = Object.keys(DRIVER_LABELS).map(k => [k, count(p => !!p.driver?.types.includes(k))] as const).filter(([, n]) => n > 0)
    const wl = count(p => !!p.conn?.wireless), wd = count(p => !!p.conn?.wired)
    const backs = (['open', 'closed', 'semi-open'] as const).map(k => [k, count(p => p.back === k)] as const).filter(([, n]) => n > 0)
    return { brands: [...brands].sort((a, b) => b[1] - a[1]), sig, feats, uses, drv, wl, wd, backs, sigOnly: scope.every(p => !LISTENING.has(p.cat)) }
  }, [scope])

  const activeCount = [selBrands.length, selFeat.length, selSig.length, selUse.length, selDrv.length, conn ? 1 : 0, back ? 1 : 0, min || max < Infinity ? 1 : 0].reduce((a, b) => a + b, 0)
  const multiCat = new Set(results.map(p => p.cat)).size > 1
  const groupByCat = multiCat && !sort.startsWith('price')

  const setPrice = (a: number, b: number) => { const n = new URLSearchParams(sp); if (a) n.set('min', String(a)); else n.delete('min'); if (b < Infinity) n.set('max', String(b)); else n.delete('max'); setSp(n, { replace: true }); setLimit(60) }
  const priceKey = PRICE_PRESETS.find(([, a, b]) => min === a && max === b)?.[0] ?? (min || max < Infinity ? 'custom' : '')
  const Radio = ({ name, on, onPick, children, n }: { name: string; on: boolean; onPick: () => void; children: React.ReactNode; n?: number }) =>
    <label className="check"><input type="radio" name={name} checked={on} onChange={onPick} />{children}{n != null && <span className="n">{n}</span>}</label>

  const FilterBody = <>
    <div className="fgroup">
      <h4>Budget</h4>
      <Radio name="price" on={!priceKey} onPick={() => setPrice(0, Infinity)}>Semua harga</Radio>
      {PRICE_PRESETS.map(([l, a, b]) => <Radio key={l} name="price" on={priceKey === l} onPick={() => setPrice(a, b)}>{l}</Radio>)}
      <div className="row" style={{ marginTop: 8, flexWrap: 'nowrap' }}>
        <input className="input" inputMode="numeric" placeholder="Min (Rp)" aria-label="Harga minimum" value={min || ''} onChange={e => set('min', e.target.value.replace(/\D/g, '') || null)} />
        <input className="input" inputMode="numeric" placeholder="Maks (Rp)" aria-label="Harga maksimum" value={max < Infinity ? max : ''} onChange={e => set('max', e.target.value.replace(/\D/g, '') || null)} />
      </div>
      <p className="tiny muted" style={{ marginTop: 6 }}>Produk tanpa harga disembunyikan saat budget dipilih.</p>
    </div>
    {facet.wl > 0 && facet.wd > 0 && <div className="fgroup"><h4>Koneksi</h4>
      <Radio name="conn" on={!conn} onPick={() => set('conn', null)}>Semua</Radio>
      <Radio name="conn" on={conn === 'wireless'} onPick={() => set('conn', 'wireless')} n={facet.wl}>Nirkabel</Radio>
      <Radio name="conn" on={conn === 'wired'} onPick={() => set('conn', 'wired')} n={facet.wd}>Kabel</Radio>
    </div>}
    {facet.uses.length > 1 && <div className="fgroup"><h4>Cocok untuk</h4>{facet.uses.map(([k, n]) => <label key={k} className="check"><input type="checkbox" checked={selUse.includes(k)} onChange={() => toggleIn('use', selUse, k)} />{USE_LABELS[k]}<span className="n">{n}</span></label>)}
      <p className="tiny muted">Disimpulkan dari data produk (ANC, IP rating, nilai mic).</p></div>}
    {facet.sig.length > 0 && <div className="fgroup"><h4><span><Term id="signature">Tipe suara</Term></span></h4>{facet.sig.map(([k, n]) => <label key={k} className="check"><input type="checkbox" checked={selSig.includes(k)} onChange={() => toggleIn('sig', selSig, k)} />{SIG_LABELS[k]}<span className="n">{n}</span></label>)}
      <p className="tiny muted">Dari deskripsi tuning reviewer. Tidak semua produk punya.</p></div>}
    {facet.feats.length > 0 && <div className="fgroup"><h4>Fitur</h4>{facet.feats.map(([f, n]) => <label key={f.key} className="check"><input type="checkbox" checked={selFeat.includes(f.key)} onChange={() => toggleIn('feat', selFeat, f.key)} />{f.term ? <Term id={f.term}>{f.label}</Term> : f.label}<span className="n">{n}</span></label>)}</div>}
    {facet.drv.length > 1 && <div className="fgroup"><h4><span>Jenis <Term id="driver">driver</Term></span></h4>{facet.drv.map(([k, n]) => <label key={k} className="check"><input type="checkbox" checked={selDrv.includes(k)} onChange={() => toggleIn('drv', selDrv, k)} />{DRIVER_LABELS[k]}<span className="n">{n}</span></label>)}</div>}
    {facet.backs.length > 1 && <div className="fgroup"><h4><span><Term id="openback">Open / closed-back</Term></span></h4>
      <Radio name="back" on={!back} onPick={() => set('back', null)}>Semua</Radio>
      {facet.backs.map(([k, n]) => <Radio key={k} name="back" on={back === k} onPick={() => set('back', k)} n={n}>{k === 'open' ? 'Open-back' : k === 'closed' ? 'Closed-back' : 'Semi-open'}</Radio>)}
    </div>}
    <div className="fgroup">
      <h4>Merek <span className="tiny muted">{facet.brands.length}</span></h4>
      {facet.brands.length > 10 && <input className="input" placeholder="Cari merek" aria-label="Cari merek" value={brandQ} onChange={e => setBrandQ(e.target.value)} style={{ marginBottom: 8 }} />}
      {facet.brands.filter(([b]) => !brandQ || b.toLowerCase().includes(brandQ.toLowerCase())).slice(0, brandQ ? 50 : 12).map(([b, n]) => <label key={b} className="check"><input type="checkbox" checked={selBrands.includes(b)} onChange={() => toggleIn('brand', selBrands, b)} />{b}<span className="n">{n}</span></label>)}
    </div>
  </>
  const clearAll = () => { const n = new URLSearchParams(); if (selCats.length) n.set('cat', selCats.join(',')); if (q) n.set('q', q); setSp(n) }
  const catOpts = catalog!.categories.map(c => ({ value: c.key, label: c.label, n: c.count }))

  const groups = groupByCat ? catalog!.categories.map(c => ({ c, list: results.filter(p => p.cat === c.key) })).filter(g => g.list.length) : []

  return <div className="wrap section-tight">
    <div className="rd-catalog-head stack">
      <div className="rd-catalog-top"><div><span className="rd-kicker">Pilih dengan data / Katalog</span><h1 className="h1">{selCats.length === 1 ? cats.get(selCats[0])?.label : 'Temukan perangkatmu.'}</h1><p className="muted">Cari, saring, dan bandingkan produk sesuai kebutuhanmu.</p></div><div className="rd-catalog-stat"><span>{results.length.toLocaleString('id-ID')}</span><small>Produk ditemukan</small></div></div>
      <div className="search"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg><input type="search" value={q} onChange={e => set('q', e.target.value || null)} placeholder="Cari nama, merek, atau fitur (LDAC, planar)" aria-label="Cari produk" /></div>
      <div className="row cat-tools">
        <Picker label="Kategori" values={selCats} onToggle={v => toggleIn('cat', selCats, v)} onClear={() => set('cat', null)} options={catOpts} placeholder="Semua" />
        <Picker label="Urutkan" value={sort} onChange={v => set('sort', v === 'rank' ? null : v)} options={SORTS.map(s => ({ value: s.key, label: s.label }))} />
        <button className="btn ghost filter-toggle" onClick={() => setOpen(true)}>Filter{activeCount ? <span className="cnt">{activeCount}</span> : null}</button>
      </div>
    </div>
    <Sheet open={open} onClose={() => setOpen(false)} title="Filter" foot={<div className="row" style={{ flexWrap: 'nowrap' }}>{activeCount > 0 && <button className="btn ghost" onClick={clearAll}>Reset</button>}<button className="btn block" onClick={() => setOpen(false)}>Lihat {results.length} produk</button></div>}>{FilterBody}</Sheet>
    <div className="cat-layout">
      <aside className="filters" aria-label="Filter">{FilterBody}{activeCount > 0 && <button className="btn ghost sm" onClick={clearAll}>Hapus semua filter</button>}</aside>
      <div>
        <p className="rd-catalog-results" aria-live="polite"><b>{results.length}</b> produk{selCats.length === 1 && stats[selCats[0]] ? <span className="muted">, Rp{fmtShort(stats[selCats[0]].priceMin || 0)} sampai {fmtShort(stats[selCats[0]].priceMax || 0)}</span> : null}{activeCount > 0 && <> · <button className="linkish" onClick={clearAll}>hapus filter</button></>}</p>
        {multiCat && groupByCat && <p className="notice" style={{ marginBottom: 18 }}>Dikelompokkan per kategori, karena nilai reviewer hanya bisa dibandingkan dengan produk sejenis.</p>}
        {sort === 'sound' && <p className="tiny muted" style={{ marginBottom: 12 }}>Skor suara: rata-rata nilai kualitas dari reviewer (bukan seberapa banyak bass atau treble).</p>}
        {!results.length && <div className="panel stack"><h3 className="h3">Tidak ada yang cocok.</h3><p>Coba longgarkan budget atau hapus beberapa filter.</p><div><button className="btn ghost" onClick={clearAll}>Hapus filter</button></div></div>}
        {groupByCat ? groups.map(g => <section key={g.c.key} style={{ marginBottom: 40 }}>
          <div className="row between" style={{ marginBottom: 12 }}><h2 className="h2" style={{ fontSize: 'clamp(24px, 2.6vw, 32px)' }}>{g.c.label}</h2><button className="btn ghost sm" onClick={() => set('cat', g.c.key)}>Lihat {g.list.length} →</button></div>
          <div className="plist">{g.list.slice(0, 6).map(p => <ProductRow key={p.id} p={p} />)}</div>
        </section>) : <>
          <div className="plist">{results.slice(0, limit).map(p => <ProductRow key={p.id} p={p} showCat={multiCat} />)}</div>
          {results.length > limit && <div style={{ textAlign: 'center', marginTop: 24 }}><button className="btn ghost" onClick={() => setLimit(l => l + 60)}>Tampilkan {Math.min(60, results.length - limit)} lagi</button></div>}
        </>}
        <p className="tiny muted" style={{ marginTop: 24 }}>Tier = kualitas keseluruhan, Value = sepadan dengan harga (S tertinggi, E terendah). <Link to="/tentang-data">Cara membaca nilai</Link></p>
      </div>
    </div>
    <style>{`.cat-tools .pick-wrap { min-width: 220px; } @media (max-width: 760px) { .cat-tools { display: grid; grid-template-columns: 1fr 1fr; } .cat-tools .pick-wrap { min-width: 0; } .cat-tools .pick-wrap:first-child { grid-column: 1 / -1; } .cat-tools .pick { font-size: 15px; padding: 0 12px; } }`}</style>
  </div>
}
