import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Illo } from '../components/Illo'
import { AudioIcon } from '../components/AudioIcon'
import { CompareToggle, Grade, useTitle } from '../components/ui'
import { fmtIDR, tierOf, tierScore, useCatalog } from '../lib/catalog'
import type { Product } from '../lib/types'

const CATEGORIES = [
  ['tws', 'TWS'], ['iem', 'IEM'], ['headphone-wireless', 'Headphone'],
  ['headphone-wired', 'Kabel'], ['ows', 'Open-ear'], ['gaming', 'Gaming'],
  ['speaker-bt', 'Speaker'], ['dac-dongle', 'DAC'],
] as const
const BUDGETS = [
  ['< 500rb', 'max=500000'], ['500rb–1jt', 'min=500000&max=1000000'],
  ['1–2jt', 'min=1000000&max=2000000'], ['2jt+', 'min=2000000'],
] as const
const sortRank = (a: Product, b: Product) => (tierScore(b) ?? -1) - (tierScore(a) ?? -1) || (b.gradeScores.gradeValue ?? -1) - (a.gradeScores.gradeValue ?? -1) || a.order - b.order

function ScorePreview({ product }: { product: Product }) {
  const keys: [string,string][] = [['bass','Bass'],['vocal','Vokal'],['treble','Treble'],['overall','Suara'],['soundRate','Suara'],['detail','Detail'],['power','Tenaga']]
  const rows = keys.filter(([k],i) => Number.isFinite(product.scores[k]) && !(k==='soundRate' && Number.isFinite(product.scores.overall)) && i>=0).slice(0,3)
  if (!rows.length) return <Illo kind={product.cat} size={94}/>
  return <div className="audio-score-preview"><div className="audio-score-top"><Illo kind={product.cat} size={29}/><span>SKOR</span></div>
    {rows.map(([k,label]) => <div className="audio-score-mini" key={k}><span>{label}</span><i aria-hidden="true"><i style={{width:Math.max(0,Math.min(100,product.scores[k]*10))+'%'}}/></i><b>{product.scores[k].toLocaleString('id-ID',{maximumFractionDigits:1})}</b></div>)}
  </div>
}
export default function Home() {
  useTitle('')
  const { catalog } = useCatalog()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState('tws')
  const categories = catalog?.categories ?? []
  const featured = useMemo(() => {
    const list = (catalog?.products ?? []).filter(p => p.cat === active)
    return [...list].sort(sortRank).slice(0, 6)
  }, [catalog, active])
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const q = query.trim()
    navigate('/katalog' + (q ? '?' + new URLSearchParams({ q }).toString() : ''))
  }
  return <div className="wrap audio-discover">
    <section className="audio-find" aria-label="Temukan perangkat audio">
      <div className="audio-find-main">
        <div className="audio-find-title"><h1>Cari audio<span>.</span></h1><span>{catalog ? catalog.products.length.toLocaleString('id-ID') + ' produk' : 'Katalog audio'}<span className="audio-find-meta"> · {categories.length || '—'} jenis</span></span></div>
        <form className="audio-search" onSubmit={submit}>
          <AudioIcon kind="search" />
          <input type="search" id="home-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari Sony, IEM, ANC…" aria-label="Cari perangkat audio" />
          <button type="submit" aria-label="Cari" className="btn">Cari <AudioIcon kind="arrow" size={17} /></button>
        </form>
        <div className="audio-budget"><span>Budget</span>{BUDGETS.map(([label, q]) => <Link key={q} to={'/katalog?' + q}>{label}</Link>)}</div>
      </div>
      <Link to="/pilih" className="audio-assistant">
        <div className="audio-assistant-copy"><span className="audio-assistant-icon"><AudioIcon kind="guide" /></span><div><strong>Bingung pilih?</strong><small>5 pertanyaan</small></div><AudioIcon kind="arrow" /></div>
        <img src="/img/hero-headphones.webp" alt="" loading="lazy" />
      </Link>
    </section>
    <section className="audio-block" aria-labelledby="audio-categories">
      <div className="audio-section-top"><h2 id="audio-categories">Kategori</h2><Link to="/kenali">Lihat semua <AudioIcon kind="arrow" size={15} /></Link></div>
      <div className="audio-categories">
        {CATEGORIES.map(([key, label]) => {
          const category = categories.find(c => c.key === key)
          return <Link to={'/katalog?cat=' + key} className="audio-category" key={key} aria-label={'Katalog ' + label}>
            <div className="audio-category-icon"><Illo kind={key} size={76} /></div><b>{label}</b><small>{category?.count != null ? category.count + ' produk' : ''}</small>
          </Link>
        })}
      </div>
    </section>
    <section className="audio-block" aria-labelledby="audio-picks">
      <div className="audio-section-top"><h2 id="audio-picks">Tier tertinggi</h2><Link to={'/katalog?cat=' + active}>Semua <AudioIcon kind="arrow" size={15} /></Link></div>
      <div className="audio-tabs" aria-label="Kategori pilihan">
        {CATEGORIES.map(([key, label]) => <button key={key} aria-pressed={active === key} className={active === key ? 'on' : ''} onClick={() => setActive(key)}>{label}</button>)}
      </div>
      <div className="audio-pick-grid" aria-live="polite">
        {featured.length > 0 ? featured.map(p => <article className="audio-pick" key={p.id}>
          <div className="audio-pick-art"><Link to={'/produk/' + p.id} aria-label={'Detail ' + p.name}><ScorePreview product={p} /></Link><CompareToggle id={p.id} compact /></div>
          <Link className="audio-pick-name" to={'/produk/' + p.id}>{p.name}</Link>
          <div className="audio-pick-bottom"><strong>{p.price != null ? fmtIDR(p.price) : '—'}</strong><div className="audio-pick-ratings"><Grade g={tierOf(p)} label="Tier" /><Grade g={p.grades.gradeValue} label="Value" /></div></div>
        </article>) : <div className="audio-empty">{catalog ? 'Belum ada produk.' : 'Memuat katalog…'}</div>}
      </div>
      <small className="audio-caption">Skor kualitas reviewer, bukan jumlah bass. Bandingkan sesama jenis.</small>
    </section>
    <section className="audio-block audio-tool-block" aria-label="Alat bantu audio">
      <div className="audio-tools">
        <Link to="/lab" className="audio-tool"><AudioIcon kind="wave" size={26}/><b>Lab suara</b><AudioIcon kind="arrow" size={16}/></Link>
        <Link to="/bandingkan" className="audio-tool"><AudioIcon kind="compare" size={26}/><b>Bandingkan</b><AudioIcon kind="arrow" size={16}/></Link>
        <Link to="/kenali" className="audio-tool"><AudioIcon kind="grid" size={26}/><b>Kenali jenis</b><AudioIcon kind="arrow" size={16}/></Link>
        <Link to="/kamus" className="audio-tool"><AudioIcon kind="book" size={26}/><b>Kamus audio</b><AudioIcon kind="arrow" size={16}/></Link>
      </div>
    </section>
  </div>
}
