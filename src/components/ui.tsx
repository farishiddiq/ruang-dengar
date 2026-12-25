import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router'
import { termOf } from '../content/glossary'
import { PHOTOS, photo } from '../content/photos'
import { fmtIDR, tierOf, useCatalog, useCompare, SCORE_LABELS, type CatStats } from '../lib/catalog'
import type { Product } from '../lib/types'
import { Illo } from './Illo'

/** Two small drawn icons, so no emoji carries meaning. */
export const IconX = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
export const IconCheck = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7.5l3.2 3.2L12 3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>

export function useTitle(t: string) { useEffect(() => { document.title = t ? `${t} · Ruang Dengar` : 'Ruang Dengar: pemandu memilih perangkat audio' }, [t]) }

const isPhone = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches
function useLockScroll(on: boolean, always = false) {
  useEffect(() => {
    if (!on || (!always && !isPhone())) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [on, always])
}
function useEscape(on: boolean, close: () => void) {
  useEffect(() => {
    if (!on) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [on, close])
}

/** Bottom sheet, opened by a tap. Used for the menu and the catalog filters. */
export function Sheet({ open, onClose, title, children, foot }: { open: boolean; onClose: () => void; title: string; children: ReactNode; foot?: ReactNode }) {
  useLockScroll(open, true)
  useEscape(open, onClose)
  if (!open) return null
  return createPortal(<>
    <div className="scrim" onClick={onClose} />
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-head"><b className="h3">{title}</b><button className="x" onClick={onClose} aria-label="Tutup"><IconX /></button></div>
      {children}
      {foot && <div className="sheet-foot">{foot}</div>}
    </div>
  </>, document.body)
}

export type Opt = { value: string; label: ReactNode; text?: string; hint?: ReactNode; n?: number }
type PickerProps = {
  label: string; options: Opt[]; block?: boolean; right?: boolean; placeholder?: string
} & ({ value: string; onChange: (v: string) => void; values?: never; onToggle?: never; onClear?: never }
  | { values: string[]; onToggle: (v: string) => void; onClear?: () => void; value?: never; onChange?: never })

/** One tap opens the choices: a bottom sheet on phones, a list under the button on desktop. Never a wheel or slider. */
export function Picker(props: PickerProps) {
  const { label, options, block, right, placeholder = 'Semua' } = props
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  useLockScroll(open)
  useEscape(open, close)
  const multi = props.values != null
  const sel = multi ? props.values! : [props.value!]
  const txt = (o?: Opt) => o ? (o.text ?? (typeof o.label === 'string' ? o.label : o.value)) : placeholder
  const current = multi ? (sel.length === 0 ? placeholder : sel.length === 1 ? txt(options.find(o => o.value === sel[0])) : `${sel.length} dipilih`) : txt(options.find(o => o.value === props.value))
  return <div className={`pick-wrap ${block ? 'block' : ''} ${right ? 'right' : ''}`}>
    <button type="button" className="pick" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${current}`} onClick={() => setOpen(o => !o)}>
      <span><span className="lbl">{label}: </span><b>{current}</b></span><span className="chev" aria-hidden="true" />
    </button>
    {open && <>
      <div className="scrim" onClick={close} />
      <div className="sheet" role="dialog" aria-label={label}>
        <div className="sheet-head"><b className="h3">{label}</b><button className="x" onClick={close} aria-label="Tutup"><IconX /></button></div>
        <div className="opts" role="listbox" aria-multiselectable={multi}>
          {options.map(o => {
            const on = sel.includes(o.value)
            return <button key={o.value} type="button" role="option" aria-selected={on} onClick={() => { if (multi) props.onToggle!(o.value); else { props.onChange!(o.value); close() } }}>
              {multi && <span className="tick" aria-hidden="true">{on ? <IconCheck /> : null}</span>}
              <span>{o.label}{o.hint && <span className="hint">{o.hint}</span>}</span>
              {o.n != null && <span className="n">{o.n}</span>}
            </button>
          })}
        </div>
        {multi && <div className="sheet-foot row" style={{ flexWrap: 'nowrap' }}>
          {props.onClear && sel.length > 0 && <button className="btn ghost" onClick={() => props.onClear!()}>Reset</button>}
          <button className="btn block" onClick={close}>Selesai</button>
        </div>}
      </div>
    </>}
  </div>
}

/** Scroll entrances: marks [data-rise] elements as they enter. Content stays visible without script. */
export function Motion() {
  const loc = useLocation()
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    document.documentElement.classList.add('js-motion')
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -3% 0px', threshold: .06 })
    const scan = () => document.querySelectorAll('[data-rise]:not(.in):not([data-seen])').forEach(el => { el.setAttribute('data-seen', ''); io.observe(el) })
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect() }
  }, [loc.pathname])
  return null
}

export function Grade({ g, label }: { g?: string | null; label?: string }) {
  const letter = g ? (g.match(/^S/) ? 'S' : g[0]) : 'none'
  return <div style={{ display: 'grid', gap: 4, justifyItems: 'center' }}>
    <span className={`grade g-${letter}`} title={label ? `${label}: ${g ?? 'tidak ada data'}` : undefined}>{g ?? '–'}</span>
    {label && <span className="gradelbl">{label}</span>}
  </div>
}

/** Inline glossary term: tap or hover for a plain explanation without leaving the page. */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const t = termOf(id)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close); return () => document.removeEventListener('pointerdown', close)
  }, [open])
  if (!t) return <>{children}</>
  return <span ref={ref} style={{ position: 'relative' }} onMouseEnter={() => !isPhone() && setOpen(true)} onMouseLeave={() => !isPhone() && setOpen(false)}>
    <button type="button" className="term" aria-expanded={open} onClick={() => setOpen(o => !o)}>{children ?? t.term}</button>
    {open && <span className="term-pop" role="tooltip"><b>{t.term}</b>{t.simple}<br /><Link to={`/kamus#${t.id}`} onClick={() => setOpen(false)}>Penjelasan lengkap</Link></span>}
  </span>
}

export function CompareToggle({ id, compact }: { id: string; compact?: boolean }) {
  const { ids, toggle } = useCompare()
  const on = ids.includes(id)
  return <button type="button" className={`cmp-check ${on ? 'on' : ''}`} onClick={e => { e.preventDefault(); e.stopPropagation(); toggle(id) }} aria-pressed={on} title={on ? 'Hapus dari perbandingan' : 'Tambah ke perbandingan'} aria-label={compact ? (on ? 'Hapus dari perbandingan' : 'Tambah ke perbandingan') : undefined}>
    {on ? <IconCheck /> : '+'}{compact ? '' : on ? ' Dibandingkan' : ' Bandingkan'}
  </button>
}

export function ProductRow({ p, showCat, extra }: { p: Product; index?: number; showCat?: boolean; extra?: ReactNode }) {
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
    <div className="ill"><Illo kind={p.cat} size={48} /></div>
    <div style={{ minWidth: 0 }}>
      <div className="row" style={{ gap: 8 }}>
        <Link to={`/produk/${p.id}`} className="prow-name prow-link">{p.name}</Link>
        {p.isNew && <span className="tag signal">Baru</span>}
      </div>
      <div className="prow-meta">
        {showCat && <span className="tag teal">{cats.get(p.cat)?.label}</span>}
        {facts.slice(0, 3).map(f => <span key={f} className="tag">{f}</span>)}
      </div>
      {extra}
    </div>
    <div className="prow-right">
      <div className="prow-price">{p.price ? fmtIDR(p.price) : <span className="muted small">Harga belum ada</span>}</div>
      <div className="prow-grades">
        <Grade g={tierOf(p)} label={p.grades.gradeTier ? 'Tier' : p.grades.gradeSound ? 'Suara' : 'Tier'} />
        <Grade g={p.grades.gradeValue} label="Value" />
      </div>
      <CompareToggle id={p.id} compact />
    </div>
  </div>
}

export function ScoreBars({ p, keys, st }: { p: Product; keys: string[]; st?: CatStats }) {
  const ks = keys.filter(k => p.scores[k] != null)
  if (!ks.length) return <p className="muted small">Reviewer tidak memberi skor rinci untuk produk ini.</p>
  return <div className="bars">
    {ks.map((k, i) => {
      const v = p.scores[k], avg = st?.avg[k]
      return <div className="bar" key={k}>
        <span>{SCORE_LABELS[k] || k}</span>
        <div className="bar-track" title={avg ? `Rata-rata kategori ${avg.toFixed(1)}` : undefined}>
          <div className="bar-fill" style={{ width: `${Math.min(100, v * 10)}%`, animationDelay: `${i * 50}ms` }} />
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
  return <div className="row">{items.map(([n, u], i) => <a key={n} className={`btn ${i === 0 ? '' : 'ghost'}`} href={u} target="_blank" rel="noopener sponsored">Cek di {n} ↗</a>)}</div>
}

const LINKS: [string, string, string][] = [
  ['/pilih', 'Bantu pilih', 'Lima pertanyaan, langsung rekomendasi'],
  ['/kenali', 'Kenali jenisnya', 'TWS, IEM, headphone, dan lainnya'],
  ['/katalog', 'Katalog', 'Semua produk dengan nilai reviewer'],
  ['/lab', 'Lab suara', 'Dengar sendiri bedanya'],
  ['/kamus', 'Kamus', 'Istilah audio, bahasa sehari-hari'],
]

export function Header() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const { ids } = useCompare()
  useEffect(() => setOpen(false), [loc.pathname, loc.search])
  return <header className="hdr">
    <div className="wrap hdr-in">
      <Link to="/" className="logo" aria-label="Ruang Dengar, beranda"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span>Ruang Dengar</Link>
      <nav className="nav" aria-label="Utama">
        {LINKS.map(([to, l]) => <NavLink key={to} to={to}>{l}</NavLink>)}
        <NavLink to="/bandingkan">Bandingkan{ids.length > 0 && <span className="cnt">{ids.length}</span>}</NavLink>
      </nav>
      <button className="btn ghost sm menu-btn" onClick={() => setOpen(true)} aria-expanded={open}>Menu{ids.length > 0 && <span className="cnt">{ids.length}</span>}</button>
    </div>
    <Sheet open={open} onClose={() => setOpen(false)} title="Menu">
      <nav className="mnav" aria-label="Utama">
        {LINKS.map(([to, l, d]) => <NavLink key={to} to={to}>{l}<span>{d}</span></NavLink>)}
        <NavLink to="/bandingkan">Bandingkan<span>{ids.length ? `${ids.length} produk dipilih` : 'Belum ada produk'}</span></NavLink>
      </nav>
    </Sheet>
  </header>
}

export function CompareTray() {
  const { ids, clear } = useCompare()
  const loc = useLocation()
  if (!ids.length || loc.pathname.startsWith('/bandingkan') || loc.pathname.startsWith('/pilih')) return null
  return <div className="tray" role="region" aria-label="Produk yang dibandingkan">
    <div className="dots" aria-hidden="true">{[0, 1, 2, 3].map(i => <span key={i} className={i < ids.length ? 'f' : ''}>{i < ids.length ? i + 1 : ''}</span>)}</div>
    <span className="small" style={{ whiteSpace: 'nowrap' }}>{ids.length < 2 ? 'Pilih 1 lagi' : `${ids.length} produk`}</span>
    <Link className="btn lime sm" to={`/bandingkan?ids=${ids.join(',')}`} aria-disabled={ids.length < 2}>Bandingkan</Link>
    <button className="x" style={{ background: 'var(--forest-2)', color: '#fff' }} onClick={clear} aria-label="Kosongkan perbandingan"><IconX /></button>
  </div>
}

export function Photo({ name, alt, ratio = '4 / 3', caption, rise, d }: { name: string; alt: string; ratio?: string; caption?: ReactNode; rise?: boolean; d?: number }) {
  const p = photo(name)
  return <figure className="photo" {...(rise ? { 'data-rise': '' } : {})} style={d ? { ['--d' as string]: d } : undefined}>
    <div className="zoom-in" style={{ aspectRatio: ratio }} {...(rise ? {} : {})}><img src={p.src} alt={alt} loading="lazy" decoding="async" /></div>
    <figcaption>{caption && <>{caption} </>}Foto: <a href={p.page} target="_blank" rel="noopener">{p.creator}</a>, {p.license}.</figcaption>
  </figure>
}

export function Footer() {
  const { catalog } = useCatalog()
  return <footer className="footer">
    <div className="wrap section-tight" style={{ paddingBottom: 0 }}>
      <div className="row between" style={{ alignItems: 'end', gap: 24, paddingBottom: 'clamp(28px, 5vw, 56px)' }}>
        <h2 className="h1" style={{ maxWidth: '14ch' }}>Masih ragu mau beli yang mana?</h2>
        <Link to="/pilih" className="btn lime">Jawab lima pertanyaan</Link>
      </div>
      <div className="three" style={{ gap: 32 }}>
        <div className="stack" style={{ ['--gap' as string]: '10px' }}>
          <p className="small">Penilaian, harga, dan link toko berasal dari <a href="https://www.instagram.com/fernandagunsan/" target="_blank" rel="noopener">Kitab Audio karya Fernanda Gunsan</a>, opini subjektif reviewer. Situs ini tidak berafiliasi resmi dengan beliau.</p>
          <p className="small muted">Harga bisa berubah; cek di toko sebelum membeli.</p>
        </div>
        <div className="stack small" style={{ ['--gap' as string]: '8px' }}>
          {LINKS.map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}
          <Link to="/tentang-data">Tentang data & cara membaca nilai</Link>
          {catalog && <a href={catalog.source.sheetUrl} target="_blank" rel="noopener">Buka Kitab Audio asli ↗</a>}
          {catalog && <span className="muted">Data diperbarui {new Date(catalog.generatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}, {catalog.products.length} produk.</span>}
        </div>
        <div className="stack" style={{ ['--gap' as string]: '8px' }}>
          <span className="small">Foto dari koleksi terbuka, ditampilkan hitam-putih:</span>
          <ul className="credits">{PHOTOS.map(p => <li key={p.src}><a href={p.page} target="_blank" rel="noopener">{p.title}</a>, {p.creator}, <a href={p.licenseUrl} target="_blank" rel="noopener">{p.license}</a></li>)}</ul>
        </div>
      </div>
      <div className="footer-name" aria-hidden="true">Ruang Dengar</div>
    </div>
  </footer>
}

export function Loading() {
  return <div className="wrap section-tight stack">
    <div className="skeleton" style={{ height: 60, width: '60%' }} />
    {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton" style={{ height: 72 }} />)}
  </div>
}

export function NotFound({ what = 'Halaman' }: { what?: string }) {
  return <div className="wrap section stack"><h1 className="h1">{what} tidak ditemukan.</h1><p className="lede">Mungkin namanya berubah di katalog terbaru.</p><div><Link className="btn" to="/katalog">Ke katalog</Link></div></div>
}
