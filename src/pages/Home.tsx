import { Link } from 'react-router'
import { Curve } from '../components/Curve'
import { Photo, Term, useTitle } from '../components/ui'
import { sigOf } from '../content/signatures'
import { fmtShort, useCatalog } from '../lib/catalog'

const MAIN = ['tws', 'iem', 'headphone-wireless', 'headphone-wired', 'ows', 'gaming', 'speaker-bt', 'dac-dongle']

const WAYS: [string, string, string, string][] = [
  ['Bantu pilih', 'Lima pertanyaan: untuk apa, berapa budget, apa yang paling penting. Hasilnya pilihan dengan alasan dan kompromi yang jelas.', '/pilih', 'Mulai bertanya'],
  ['Kenali jenisnya', 'Mana yang meredam bising, mana yang aman untuk lari, mana yang paling detail. Bedanya dijelaskan berdampingan.', '/kenali', 'Lihat perbedaannya'],
  ['Dengar bedanya', 'Lab suara memutar musik demo dan mengubahnya langsung: bass tebal, suara terang, soundstage lebar, ANC.', '/lab', 'Buka lab suara'],
  ['Cari sendiri', 'Semua produk dengan nilai reviewer, harga, dan link toko. Saring per budget, fitur, atau tipe suara.', '/katalog', 'Buka katalog'],
]

const STEPS: [string, string][] = [
  ['Jenis', 'Earphone, headphone, speaker, mic, atau upgrade. Belum tahu juga boleh: kami tentukan dari kebutuhanmu.'],
  ['Pemakaian', 'Perjalanan, olahraga, telepon, gaming, atau dengar serius. Ini menentukan fitur yang wajib ada.'],
  ['Budget', 'Pilihan di atas budget tetap muncul kalau selisihnya kecil, dan ditandai jelas.'],
  ['Koneksi', 'Nirkabel lebih praktis, kabel lebih bagus per rupiah. Kalau ragu, pilih terserah.'],
  ['Prioritas', 'Suara, baterai, mic, ANC, kenyamanan. Sampai tiga, urutan tidak penting.'],
  ['Hasil', 'Satu pilihan utama, satu yang lebih hemat, satu kalau bisa tambah sedikit. Semuanya dengan alasan dan kompromi.'],
]

export default function Home() {
  useTitle('')
  const { catalog, stats } = useCatalog()
  const n = catalog?.products.length
  const cats = catalog?.categories || []
  const main = MAIN.map(k => cats.find(c => c.key === k)).filter(Boolean) as typeof cats
  const rest = cats.filter(c => !MAIN.includes(c.key))

  return <>
    <section className="wrap" style={{ minHeight: 'min(78vh, 760px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 40, paddingTop: 'clamp(40px, 8vw, 112px)', paddingBottom: 'clamp(36px, 5vw, 64px)' }}>
      <h1 className="h-display hero-h">
        <span className="mask"><span style={{ ['--i' as string]: 0 }}>Pilih yang cocok,</span></span>
        <span className="mask"><span style={{ ['--i' as string]: 1, color: 'var(--green)' }}>bukan yang ramai.</span></span>
      </h1>
      <div className="hero-foot">
        <p className="lede fade-in" style={{ animationDelay: '.45s' }}>Bingung bedanya TWS, IEM, dan headphone? Jawab lima pertanyaan, dan kami tunjukkan pilihan dari {n ?? 'ratusan'} produk yang sudah dinilai reviewer, lengkap dengan alasan dan yang kamu korbankan.</p>
        <div className="row fade-in" style={{ animationDelay: '.55s' }}>
          <Link to="/pilih" className="btn">Bantu aku memilih</Link>
          <Link to="/katalog" className="btn ghost">Lihat katalog</Link>
        </div>
      </div>
    </section>

    <section className="wrap section-tight">
      <h2 className="h2" data-rise style={{ maxWidth: '22ch', marginBottom: 'clamp(24px, 4vw, 48px)' }}>Empat cara mulai, tergantung seberapa yakin kamu.</h2>
      <div className="ways">
        {WAYS.map(([t, d, to, cta], i) => <Link key={to} to={to} className="way" data-rise style={{ ['--d' as string]: i }}>
          <h3 className="h3">{t}</h3><p>{d}</p><span className="label">{cta} →</span>
        </Link>)}
      </div>
    </section>

    <section className="wrap section">
      <div className="poster-grid">
        <div>
          <h2 className="h1" data-rise style={{ marginBottom: 24 }}>Mulai dari bentuknya.</h2>
          <div className="poster">
            {main.map((c, i) => <Link key={c.key} to={`/kenali/${c.key}`} data-rise style={{ ['--d' as string]: i % 4 }}>
              <span className="pl">{c.label.replace(/\s*\(.*\)/, '')}</span>
              <span className="pm">{c.count} produk{stats[c.key]?.priceMin ? `, Rp${fmtShort(stats[c.key].priceMin!)}–${fmtShort(stats[c.key].priceMax!)}` : ''}</span>
            </Link>)}
          </div>
          {rest.length > 0 && <p style={{ marginTop: 24 }}>Juga ada: {rest.map((c, i) => <span key={c.key}>{i ? ', ' : ''}<Link to={`/kenali/${c.key}`}>{c.label}</Link></span>)}.</p>}
        </div>
        <div className="poster-pics">
          <Photo name="iem" ratio="4 / 5" alt="Sepasang in-ear monitor dengan kabel melingkar" caption="In-ear monitor, kecil tapi detail." rise />
          <Photo name="earphones" ratio="4 / 3" alt="Earphone kabel tergeletak di meja" caption="Earphone kabel, masih jadi pilihan hemat." rise d={1} />
        </div>
      </div>
    </section>

    <section className="wrap section-tight">
      <div className="slip-grid">
        <div className="panel slip" data-rise>
          <h2 className="h2" style={{ marginBottom: 20 }}>Cara rekomendasinya dihitung.</h2>
          <dl className="itin">{STEPS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div style={{ marginTop: 24 }}><Link to="/pilih" className="btn">Coba sekarang</Link></div>
        </div>
        <Photo name="chamber" ratio="3 / 4" alt="Headphone dipasang di kepala uji di dalam ruang kedap gema" caption="Pengujian headphone di ruang kedap gema." rise d={1} />
      </div>
    </section>

    <section className="lab section">
      <div className="wrap">
        <div className="duel" data-rise>
          <span>Netral</span><span style={{ color: 'var(--lime-2)' }}>V-shape</span>
        </div>
        <div className="two" style={{ alignItems: 'center', marginTop: 'clamp(24px, 4vw, 48px)' }}>
          <div className="panel" data-rise><Curve gains={sigOf('neutral')!.gains} compare={sigOf('v-shape')!.gains} dark height={280} label="Netral" compareLabel="V-shape" /></div>
          <div className="stack" data-rise style={{ ['--d' as string]: 1 }}>
            <p className="lede">Garis putih: suara netral. Garis putus-putus: <Term id="v-shape">V-shape</Term>, bass dan treble dinaikkan, vokal sedikit mundur. Di lab, kamu bisa mengubah grafik ini sambil mendengar musik demo yang ikut berubah.</p>
            <div><Link to="/lab" className="btn lime">Dengarkan di lab</Link></div>
            <p className="tiny muted">Grafik ini ilustrasi konsep, bukan hasil pengukuran produk.</p>
          </div>
        </div>
      </div>
    </section>

    <section className="wrap section">
      <h2 className="h1" data-rise style={{ maxWidth: '20ch', marginBottom: 'clamp(24px, 4vw, 48px)' }}>Yang sering bikin salah beli.</h2>
      <div className="faq-grid">
        <div className="faq" data-rise>
          <details open><summary>Tier S di TWS sama dengan tier S di IEM?</summary><p>Tidak. Nilai hanya bisa dibandingkan dengan produk sejenis. TWS dibandingkan dengan TWS, IEM dengan IEM. <Term id="tier">Apa itu tier?</Term></p></details>
          <details><summary>LDAC berguna di iPhone?</summary><p>Tidak. iPhone hanya memakai <Term id="aac">AAC</Term>. <Term id="ldac">LDAC</Term> baru terpakai di HP Android yang mendukungnya, jadi jangan bayar lebih demi LDAC kalau kamu pakai iPhone.</p></details>
          <details><summary>Kenapa headphone-ku pelan kalau dicolok ke HP?</summary><p>Headphone ber-<Term id="impedance">impedansi</Term> tinggi butuh tenaga lebih. Dicolok langsung ke HP, suaranya pelan dan lemas. Siapkan <Term id="dac">DAC/amp</Term>, atau pilih yang mudah digerakkan.</p></details>
          <details><summary>Skor bass 9 berarti bass-nya banyak?</summary><p>Bukan. Skor menilai kualitas, bukan jumlah. Bass yang banyak ditunjukkan oleh <Term id="signature">tipe suara</Term>, misalnya bass tebal atau V-shape.</p></details>
          <details><summary>ANC menghilangkan semua suara?</summary><p>Tidak. <Term id="anc">ANC</Term> paling kuat untuk dengung rendah seperti mesin KRL, AC, dan pesawat. Obrolan orang masih samar terdengar. Coba simulasinya di lab.</p></details>
          <details><summary>Harga di sini pasti sama dengan di toko?</summary><p>Belum tentu. Harga diambil dari catatan reviewer dan bisa berubah. Selalu cek di toko sebelum membeli.</p></details>
        </div>
        <div className="stack" style={{ ['--gap' as string]: '24px' }}>
          <Photo name="amp" ratio="4 / 3" alt="Amplifier headphone hybrid dengan tabung di atasnya" caption="Amplifier headphone untuk yang butuh tenaga." rise />
          <Photo name="driver" ratio="4 / 3" alt="Driver speaker bulat dilihat dari depan" caption="Driver: bagian yang benar-benar bergetar." rise d={1} />
        </div>
      </div>
    </section>

    <style>{`
      .hero-h { max-width: 15ch; }
      .hero-foot { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 32px; align-items: end; }
      .ways { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
      .ways { gap: clamp(24px, 3vw, 40px); }
      .way { display: flex; flex-direction: column; gap: 10px; color: var(--ink); text-decoration: none; }
      .way .h3 { color: var(--green-deep); font-size: 24px; transition: transform .25s var(--ease); }
      .way:hover { color: var(--ink); }
      .way:hover .h3 { transform: translateX(4px); }
      .way:hover .label { text-decoration: underline; }
      .way p { flex: 1; }
      .poster-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(260px, 380px); gap: clamp(24px, 5vw, 72px); align-items: start; }
      .poster-pics { display: grid; gap: 24px; position: sticky; top: 92px; }
      .poster { display: grid; }
      .poster a { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; padding: 10px 12px; margin-inline: -12px; border-radius: var(--r); text-decoration: none; color: var(--ink); transition: background-color .2s; }
      .poster a:hover { background: var(--mint-100); color: var(--forest); }
      .poster .pl { font-size: clamp(30px, 4.4vw, 58px); font-weight: 500; letter-spacing: -.03em; line-height: 1.05; }
      .poster .pm { color: var(--muted); font-size: 16px; text-align: right; white-space: nowrap; }
      .slip-grid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); align-items: end; }
      .slip { padding: clamp(24px, 4vw, 48px); }
      .itin { margin: 0; display: grid; gap: 2px; }
      .itin div { display: grid; grid-template-columns: 150px 1fr; gap: 20px; padding: 14px 0; }
      .itin div + div { border-top: 2px solid #fff; }
      .itin dt { font-weight: 700; color: var(--forest); font-size: 19px; }
      .itin dd { margin: 0; }
      .duel { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 .35em; font-size: clamp(52px, 11vw, 168px); font-weight: 500; letter-spacing: -.04em; line-height: .95; }
      .faq-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(240px, 1fr); gap: clamp(24px, 5vw, 72px); align-items: start; }
      @media (max-width: 960px) { .ways { grid-template-columns: 1fr 1fr; } .poster-grid, .faq-grid { grid-template-columns: 1fr; } .poster-pics { position: static; grid-template-columns: 1fr 1fr; } }
      @media (max-width: 760px) {
        .hero-h { font-size: clamp(40px, 11.4vw, 60px); }
        .hero-foot { grid-template-columns: 1fr; }
        .hero-foot .row .btn { flex: 1 1 100%; }
        .ways { grid-template-columns: 1fr; }
        .slip-grid { grid-template-columns: 1fr; }
        .itin div { grid-template-columns: 1fr; gap: 4px; }
        .poster .pm { font-size: 14px; }
        .poster-pics { grid-template-columns: 1fr; }
      }
    `}</style>
  </>
}
