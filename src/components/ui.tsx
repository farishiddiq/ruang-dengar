import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { termOf } from '../content/glossary'
import { fmtIDR, tierOf, useCatalog, useCompare, SCORE_LABELS, type CatStats } from '../lib/catalog'
import type { Product } from '../lib/types'
import { Illo } from './Illo'

export function useTitle(t: string) { useEffect(() => { document.title = t ? `${t} · Ruang Dengar` : 'Ruang Dengar: pemandu memilih perangkat audio' }, [t]) }

export function Grade({ g, label }: { g?: string | null; label?: string }) {
  const letter = g ? (g.match(/^S/) ? 'S' : g[0]) : 'none'
  return <div style={{ display: 'grid', gap: 3, justifyItems: 'center' }}>
    <span className={`grade g-${letter}`} title={label ? `${label}: ${g ?? 'tidak ada data'}` : undefined}>{g ?? '–'}</span>
    {label && <span className="gradelbl">{label}</span>}
  </div>
}

/** Inline glossary term: tap/hover for a simple explanation without leaving the page. */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const t = termOf(id)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close)
  }, [open])
  if (!t) return <>{children}</>
  return <span ref={ref} style={{ position: 'relative' }} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button type="button" className="term" aria-expanded={open} onClick={() => setOpen(o => !o)}>{children ?? t.term}</button>
    {open && <span className="term-pop" role="tooltip"><b>{t.term}</b>{t.simple}<br /><Link to={`/kamus#${t.id}`} onClick={() => setOpen(false)}>Penjelasan lengkap →</Link></span>}
  </span>
}

export function CompareToggle({ id, compact }: { id: string; compact?: boolean }) {
  const { ids, toggle } = useCompare()
  const on = ids.includes(id)
  return <button type="button" className={`cmp-check ${on ? 'on' : ''}`} onClick={e => { e.preventDefault(); e.stopPropagation(); toggle(id) }} aria-pressed={on}>
    {on ? '✓' : '+'} {compact ? '' : on ? 'Dibandingkan' : 'Bandingkan'}
  </button>
}

export function ProductRow({ p, index, showCat, extra }: { p: Product; index?: number; showCat?: boolean; extra?: ReactNode }) {
  const { cats } = useCatalog()
  const facts: string[] = []
  if (p.signature?.text && p.signature.tags.length) facts.push(p.signature.text)
  if (p.features.anc?.has === true) facts.push('ANC')
  if (p.codecs.includes('LDAC')) facts.push('LDAC')
  if (p.features.multipoint?.has === true) facts.push('Multipoint')
  if (p.battery?.max) facts.push(`${p.battery.max} jam`)
  if (p.driver?.text && p.cat === 'iem') facts.push(p.driver.text)
  if (p.back) facts.push(p.back === 'open' ? 'Open-back' : p.back === 'closed' ? 'Closed-back' : 'Semi-open')
  if (p.impedance?.ohm) facts.push(`${p.impedance.ohm} Ω`)
  return <div className="prow">
    <div className="ill" style={{ color: 'var(--ink-2)' }}>{index != null ? <span className="rank">{String(index + 1).padStart(2, '0')}</span> : <Illo kind={p.cat} size={48} />}</div>
    <div style={{ minWidth: 0 }}>
      <div className="row" style={{ gap: 8 }}>
        <Link to={`/produk/${p.id}`} className="prow-name prow-link">{p.name}</Link>
        {p.isNew && <span className="tag signal">Baru</span>}
      </div>
      <div className="prow-meta">
        {showCat && <span className="tag teal">{cats.get(p.cat)?.label}</span>}
        {facts.slice(0, 4).map(f => <span key={f} className="tag">{f}</span>)}
      </div>
      {extra}
    </div>
    <div className="prow-right">
      <div className="prow-grades">
        <Grade g={tierOf(p)} label={p.grades.gradeTier ? 'Tier' : p.grades.gradeSound ? 'Suara' : 'Tier'} />
        <Grade g={p.grades.gradeValue} label="Value" />
      </div>
      <div className="prow-price">{p.price ? fmtIDR(p.price) : <span className="muted small">Harga belum ada</span>}</div>
      <CompareToggle id={p.id} compact />
    </div>
  </div>
}

export function ScoreBars({ p, keys, st }: { p: Product; keys: string[]; st?: CatStats }) {
  const ks = keys.filter(k => p.scores[k] != null)
  if (!ks.length) return <p className="muted small">Reviewer tidak memberi skor rinci untuk produk ini.</p>
  return <div className="bars">
    {ks.map(k => {
      const v = p.scores[k], avg = st?.avg[k]
      return <div className="bar" key={k}>
        <span>{SCORE_LABELS[k] || k}</span>
        <div className="bar-track" title={avg ? `Rata-rata kategori ${avg.toFixed(1)}` : undefined}>
          <div className="bar-fill" style={{ width: `${Math.min(100, v * 10)}%` }} />
          {avg != null && <div className="bar-avg" style={{ left: `${Math.min(100, avg * 10)}%` }} />}
        </div>
        <span className="bar-val">{v.toFixed(1)}</span>
      </div>
    })}
  </div>
}

export function ShopLinks({ p }: { p: Product }) {
  const l = p.links
  const items = [['Tokopedia', l.tokopedia], ['Shopee', l.shopee], ['TikTok Shop', l.tiktok]].filter(([, u]) => u) as [string, string][]
  if (!items.length) return <span className="muted small">Link toko belum tersedia di katalog.</span>
  return <div className="row">{items.map(([n, u], i) => <a key={n} className={`btn ${i === 0 ? '' : 'ghost'} sm`} href={u} target="_blank" rel="noopener sponsored">{n} ↗</a>)}</div>
}

export function Header() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc.pathname])
  const links = [['/pilih', 'Bantu pilih'], ['/kenali', 'Kenali jenisnya'], ['/katalog', 'Katalog'], ['/lab', 'Lab suara'], ['/kamus', 'Kamus']]
  return <header className="hdr">
    <div className="wrap hdr-in">
      <Link to="/" className="logo"><b>Ruang Dengar</b><i>PEMANDU AUDIO</i></Link>
      <nav className={`nav ${open ? 'open' : ''}`}>{links.map(([to, l]) => <NavLink key={to} to={to}>{l}</NavLink>)}<NavLink to="/bandingkan" className="cmp-nav">Bandingkan</NavLink></nav>
      <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-expanded={open}>{open ? 'Tutup' : 'Menu'}</button>
    </div>
  </header>
}

export function CompareTray() {
  const { ids, clear } = useCompare()
  const loc = useLocation()
  if (!ids.length || loc.pathname.startsWith('/bandingkan')) return null
  return <div className="tray" role="region" aria-label="Produk yang dibandingkan">
    <div className="dots">{[0, 1, 2, 3].map(i => <span key={i} className={i < ids.length ? 'f' : ''}>{i < ids.length ? i + 1 : ''}</span>)}</div>
    <span className="small" style={{ whiteSpace: 'nowrap' }}>{ids.length < 2 ? 'Pilih 1 lagi' : `${ids.length} produk`}</span>
    <Link className="btn signal sm" to={`/bandingkan?ids=${ids.join(',')}`} aria-disabled={ids.length < 2} style={ids.length < 2 ? { opacity: .5, pointerEvents: 'none' } : undefined}>Bandingkan</Link>
    <button className="btn sm" style={{ background: 'transparent', borderColor: '#4a4840' }} onClick={clear} aria-label="Kosongkan">✕</button>
  </div>
}

export function Footer() {
  const { catalog } = useCatalog()
  return <footer className="footer">
    <div className="wrap two">
      <div className="stack" style={{ ['--gap' as string]: '10px' }}>
        <div className="logo"><b>Ruang Dengar</b></div>
        <p className="muted small" style={{ maxWidth: '52ch' }}>Pemandu memilih perangkat audio untuk pemula. Penilaian, harga, dan link toko berasal dari <a href="https://www.instagram.com/fernandagunsan/" target="_blank" rel="noopener">Kitab Audio karya Fernanda Gunsan</a>, yang merupakan opini subjektif reviewer. Situs ini tidak berafiliasi resmi dengan beliau. Penjelasan edukasi dan simulasi suara dibuat untuk situs ini.</p>
      </div>
      <div className="stack small" style={{ ['--gap' as string]: '6px' }}>
        <div><Link to="/tentang-data">Tentang data & cara membaca nilai</Link></div>
        {catalog && <div className="muted">Data diperbarui {new Date(catalog.generatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} · {catalog.products.length} produk</div>}
        {catalog && <div><a href={catalog.source.sheetUrl} target="_blank" rel="noopener">Buka Kitab Audio asli ↗</a></div>}
        <div className="muted">Harga bisa berubah sewaktu-waktu; cek di toko sebelum membeli.</div>
      </div>
    </div>
  </footer>
}

export function Loading() {
  return <div className="wrap section-tight stack">
    <div className="skeleton" style={{ height: 60, width: '60%' }} />
    {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton" style={{ height: 64 }} />)}
  </div>
}

export function NotFound({ what = 'Halaman' }: { what?: string }) {
  return <div className="wrap section stack"><h1 className="h1">{what} tidak ditemukan.</h1><p className="lede">Mungkin namanya berubah di katalog terbaru.</p><div><Link className="btn" to="/katalog">Ke katalog</Link></div></div>
}
