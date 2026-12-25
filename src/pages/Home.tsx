import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Curve } from '../components/Curve'
import { Illo } from '../components/Illo'
import { Photo, Term, useTitle } from '../components/ui'
import { sigOf } from '../content/signatures'
import { fmtShort, useCatalog } from '../lib/catalog'

const MAIN = ['tws', 'iem', 'headphone-wireless', 'headphone-wired', 'ows', 'gaming', 'speaker-bt', 'dac-dongle']
const DESCRIPTIONS: Record<string, string> = {
  tws: 'Praktis untuk setiap hari', iem: 'Detail dengan kabel',
  'headphone-wireless': 'Nyaman tanpa kabel', 'headphone-wired': 'Untuk sesi dengar serius',
  ows: 'Telinga tetap terbuka', gaming: 'Komunikasi saat bermain',
  'speaker-bt': 'Suara untuk satu ruangan', 'dac-dongle': 'Upgrade dari sumber suara',
}
const WAYS = [
  { number: '01', title: 'Bantu pilih', text: 'Belum tahu harus mulai dari mana? Sesuaikan dengan kebutuhan, budget, dan prioritasmu.', to: '/pilih', cta: 'Mulai panduan', icon: 'compass' },
  { number: '02', title: 'Kenali perangkat', text: 'Pelajari perbedaan TWS, IEM, headphone, speaker, dan kapan tiap jenis masuk akal.', to: '/kenali', cta: 'Pelajari jenis', icon: 'headphones' },
  { number: '03', title: 'Bandingkan produk', text: 'Susun hingga empat pilihan dan bandingkan harga, fitur, serta penilaian berdampingan.', to: '/bandingkan', cta: 'Buka perbandingan', icon: 'compare' },
  { number: '04', title: 'Lab suara', text: 'Coba karakter suara dan EQ secara interaktif sebelum memutuskan selera dengarmu.', to: '/lab', cta: 'Dengar bedanya', icon: 'wave' },
] as const

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="19" height="19" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d={diagonal ? 'M5 15 15 5M5 5h10v10' : 'M3 10h13m-5-5 5 5-5 5'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
}
function WayIcon({ kind }: { kind: typeof WAYS[number]['icon'] }) {
  return <svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'compass' ? <><circle cx="16" cy="16" r="12" /><path d="m20 12-2.5 5.5L12 20l2.5-5.5L20 12Z" /></> : kind === 'headphones' ? <><path d="M6 18v-3a10 10 0 0 1 20 0v3" /><rect x="4" y="16" width="7" height="12" rx="3" /><rect x="21" y="16" width="7" height="12" rx="3" /></> : kind === 'compare' ? <><rect x="3" y="6" width="11" height="21" rx="2" /><rect x="18" y="6" width="11" height="21" rx="2" /><path d="M6 12h5m-5 5h5m10-5h5m-5 5h5" /></> : <><path d="M3 16h4l3-7 4 15 4-19 4 22 3-11h4" /></>}
  </svg>
}
function SectionHeading({ eyebrow, title, text, action, id }: { eyebrow: string; title: string; text?: string; action?: React.ReactNode; id?: string }) {
  return <div className="rd-section-head">
    <div><span className="rd-kicker">{eyebrow}</span><h2 id={id} className="rd-section-title">{title}</h2>{text && <p className="rd-section-copy">{text}</p>}</div>
    {action && <div className="rd-section-action">{action}</div>}
  </div>
}

export default function Home() {
  useTitle('')
  const { catalog, stats } = useCatalog()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const n = catalog?.products.length
  const brands = catalog ? new Set(catalog.products.map(p => p.brand).filter(Boolean)).size : null
  const cats = catalog?.categories || []
  const main = MAIN.map(k => cats.find(c => c.key === k)).filter((c): c is NonNullable<typeof c> => Boolean(c))
  const rest = cats.filter(c => !MAIN.includes(c.key))
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const text = query.trim()
    navigate('/katalog' + (text ? '?' + new URLSearchParams({ q: text }).toString() : ''))
  }

  return <div className="rd-home">
    <section className="wrap rd-hero" aria-labelledby="hero-title">
      <div className="rd-hero-main">
        <div className="rd-hero-copy">
          <span className="rd-kicker"><span className="rd-indicator" /> Panduan audio untuk semua</span>
          <h1 id="hero-title">Temukan suara<br className="rd-break" /> <em>yang cocok.</em></h1>
          <p>Perangkat audio terbaik bukan selalu yang termahal. Temukan pilihan sesuai selera, kebutuhan, dan budgetmu berdasarkan data <strong>Kitab Audio.</strong></p>
          <div className="rd-hero-actions">
            <Link to="/pilih" className="btn rd-primary">Bantu aku memilih <Arrow /></Link>
            <Link to="/katalog" className="btn ghost rd-secondary">Jelajahi katalog <Arrow diagonal /></Link>
          </div>
          <div className="rd-hero-proof" aria-label="Informasi katalog">
            <div><span>{n ? n.toLocaleString('id-ID') : '—'}</span><small>Produk terkurasi</small></div>
            <div><span>{cats.length || '—'}</span><small>Kategori perangkat</small></div>
            <div><span>{brands?.toLocaleString('id-ID') ?? '—'}</span><small>Merek perangkat</small></div>
          </div>
          {catalog && <p className="rd-data-note">Data terakhir: {new Date(catalog.generatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} <span>·</span> <Link to="/tentang-data">Sumber & metode</Link></p>}
        </div>
        <div className="rd-hero-visual" aria-label="Ilustrasi studio perangkat audio">
          <img className="rd-hero-image" src="/img/hero-headphones.webp" alt="Ilustrasi konseptual headphone over-ear berwarna grafit" fetchPriority="high" width="960" height="1200" />
          <div className="rd-art-top"><span>RUANG DENGAR<span className="rd-art-dot">.</span></span><span>FIELD NOTES / 01</span></div>
          <div className="rd-art-bottom"><div><span>LISTEN WITH INTENTION</span><p>Lebih dekat dengan suara.</p></div><svg width="82" height="38" viewBox="0 0 82 38" fill="none" aria-hidden="true">{[9, 20, 13, 28, 37, 19, 29, 12, 22, 8].map((h, i) => <rect key={i} x={i * 8 + 2} y={(38 - h) / 2} width="3.5" height={h} rx="1.75" fill="currentColor" />)}</svg></div>
          <span className="rd-art-disclosure">Ilustrasi konsep · bukan produk katalog</span>
        </div>
      </div>
      <form className="rd-discovery" onSubmit={submit} aria-label="Cari perangkat audio">
        <div className="rd-search-field">
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7"/><path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
          <div><label htmlFor="rd-home-search">Sudah punya incaran?</label><input id="rd-home-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari merek, produk, atau fitur..." /></div>
          <button type="submit" className="btn rd-search-submit">Cari <Arrow /></button>
        </div>
        <div className="rd-quick-budget" aria-label="Cari berdasarkan budget"><span>Budget populer</span><div><Link to="/katalog?max=500000">&lt; Rp500rb</Link><Link to={'/katalog?min=500000&max=1000000'}>Rp500rb–1jt</Link><Link to={'/katalog?min=1000000&max=2000000'}>Rp1–2jt</Link></div></div>
      </form>
    </section>

    <section className="wrap rd-section" aria-labelledby="ways-heading">
      <SectionHeading id="ways-heading" eyebrow="01 / Mulai dari sini" title="Seberapa jauh kamu ingin tahu?" text="Pilih langkah yang cocok denganmu. Tidak perlu paham istilah audio dulu." />
      <div className="rd-ways">
        {WAYS.map(w => <Link className="rd-way" to={w.to} key={w.to} data-rise>
          <div className="rd-way-top"><WayIcon kind={w.icon} /><span>{w.number}</span></div>
          <h3>{w.title}</h3><p>{w.text}</p><span className="rd-card-cta">{w.cta}<Arrow /></span>
        </Link>)}
      </div>
    </section>

    <section className="rd-categories" aria-labelledby="category-heading">
      <div className="wrap rd-section">
        <SectionHeading id="category-heading" eyebrow="02 / Jenis perangkat" title="Untuk setiap cara mendengar." text="Jelajahi jenisnya, pahami kelebihan dan kompromi, lalu lihat produk dalam kategori yang sama." action={<Link to="/kenali" className="rd-text-link">Semua jenis perangkat <Arrow /></Link>} />
        <div className="rd-cat-grid">
          {cats.length ? main.map(c => {
            const price = stats[c.key]
            return <article className="rd-cat" key={c.key} data-rise>
              <Link className="rd-cat-main" to={'/katalog?cat=' + encodeURIComponent(c.key)} aria-label={'Lihat katalog ' + c.label}>
                <div className="rd-cat-art"><Illo kind={c.key} size={112} /><span>{c.count} produk</span><Arrow diagonal /></div>
                <div className="rd-cat-name"><h3>{c.label.replace(/\s*\(.*\)/, '')}</h3><p>{DESCRIPTIONS[c.key] ?? 'Jelajahi pilihan produk'}</p></div>
              </Link>
              <div className="rd-cat-foot"><span>{price?.priceMin != null && price?.priceMax != null ? 'Rp' + fmtShort(price.priceMin) + '–' + fmtShort(price.priceMax) : 'Lihat harga di katalog'}</span><Link to={'/kenali/' + c.key}>Kenali <Arrow /></Link></div>
            </article>
          }) : MAIN.map(k => <Link key={k} to={'/katalog?cat=' + k} className="rd-cat rd-cat-fallback"><div className="rd-cat-art"><Illo kind={k} size={92} /><Arrow diagonal /></div><h3>{k === 'tws' ? 'TWS' : k === 'iem' ? 'IEM' : k.replace(/-/g, ' ')}</h3></Link>)}
        </div>
        {rest.length > 0 && <div className="rd-more-cats"><span>Kategori lainnya</span><div>{rest.map(c => <Link to={'/katalog?cat=' + encodeURIComponent(c.key)} key={c.key}>{c.label} <small>{c.count}</small></Link>)}</div></div>}
      </div>
    </section>

    <section className="wrap rd-section rd-feature" aria-labelledby="lab-heading">
      <div className="rd-lab-text">
        <span className="rd-kicker">03 / Ruang eksperimen</span>
        <h2 id="lab-heading">Karakter suara.<br /><em>Bukan sekadar angka.</em></h2>
        <p>Dengar perbedaan <Term id="v-shape">V-shape</Term>, netral, bass tebal, dan karakter suara lainnya. Ubah EQ secara langsung di lab untuk menemukan selera dengarmu.</p>
        <Link to="/lab" className="btn rd-lab-cta">Masuk Lab Suara <Arrow /></Link>
        <small>Grafik ilustrasi konsep, bukan pengukuran perangkat.</small>
      </div>
      <div className="rd-lab-viz">
        <div className="rd-lab-viz-top"><span><span className="rd-indicator" /> FREQUENCY RESPONSE</span><span>20 Hz — 20 kHz</span></div>
        <Curve gains={sigOf('neutral')!.gains} compare={sigOf('v-shape')!.gains} dark height={245} label="Netral" compareLabel="V-shape" />
        <div className="rd-lab-legend"><span><i /> Netral</span><span><i /> V-shape</span></div>
      </div>
    </section>

    <section className="wrap rd-section rd-faq-section">
      <div className="rd-faq-intro" data-rise>
        <span className="rd-kicker">04 / Dasar sebelum membeli</span><h2 className="rd-section-title">Biar tidak salah pilih.</h2>
        <p className="rd-section-copy">Enam hal kecil yang sering bikin orang membeli perangkat audio yang salah.</p>
        <Photo name="driver" ratio="4 / 3" alt="Driver speaker bulat dilihat dari depan" caption="Driver: bagian yang bergetar menghasilkan suara." />
      </div>
      <div className="faq rd-faq" data-rise>
        <details open><summary>Tier S di TWS sama dengan tier S di IEM?</summary><p>Tidak. Nilai hanya bisa dibandingkan dengan produk sejenis. TWS dibandingkan dengan TWS, IEM dengan IEM. <Term id="tier">Apa itu tier?</Term></p></details>
        <details><summary>LDAC berguna di iPhone?</summary><p>Tidak. iPhone menggunakan <Term id="aac">AAC</Term> atau SBC, bukan <Term id="ldac">LDAC</Term>. Jangan bayar lebih demi LDAC kalau perangkatmu tidak mendukungnya.</p></details>
        <details><summary>Kenapa headphone-ku pelan kalau dicolok ke HP?</summary><p>Tingkat suara dipengaruhi sensitivitas, <Term id="impedance">impedansi</Term>, dan tenaga sumber. Sebagian headphone perlu <Term id="dac">DAC/amp</Term> tambahan.</p></details>
        <details><summary>Skor bass 9 berarti bass-nya banyak?</summary><p>Bukan. Skor menilai kualitas, bukan jumlah. Bass yang banyak ditunjukkan oleh <Term id="signature">tipe suara</Term>.</p></details>
        <details><summary>ANC menghilangkan semua suara?</summary><p>Tidak. <Term id="anc">ANC</Term> paling kuat untuk dengung rendah seperti mesin, AC, dan pesawat; suara lain masih bisa terdengar.</p></details>
        <details><summary>Harga di sini pasti sama dengan di toko?</summary><p>Belum tentu. Harga adalah catatan reviewer dan dapat berubah. Selalu cek di toko sebelum membeli.</p></details>
        <Link to="/kamus" className="rd-text-link rd-faq-link">Buka kamus audio <Arrow /></Link>
      </div>
    </section>
  </div>
}
