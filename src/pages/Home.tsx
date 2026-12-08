import { Link } from 'react-router'
import { Curve } from '../components/Curve'
import { Illo } from '../components/Illo'
import { Term, useTitle } from '../components/ui'
import { guideOf } from '../content/categories'
import { sigOf } from '../content/signatures'
import { fmtShort, GROUPS, useCatalog } from '../lib/catalog'

export default function Home() {
  useTitle('')
  const { catalog, stats } = useCatalog()
  const n = catalog?.products.length
  const cats = catalog?.categories || []
  return <>
    <section className="wrap" style={{ paddingTop: 'clamp(40px, 7vw, 96px)', paddingBottom: 'clamp(40px, 6vw, 72px)' }}>
      <div className="eyebrow fade-in">Pemandu audio untuk pemula{n ? ` · ${n} produk sudah dinilai` : ''}</div>
      <h1 className="h-display fade-in" style={{ marginTop: 18, maxWidth: '13ch' }}>Jangan cuma lihat produknya. <em style={{ color: 'var(--signal)' }}>Pahami</em> cara memilihnya.</h1>
      <div className="two" style={{ marginTop: 28, alignItems: 'end' }}>
        <p className="lede fade-in">Bingung bedanya TWS, IEM, dan headphone? Tidak tahu LDAC atau impedansi itu penting atau tidak? Jawab beberapa pertanyaan, dan kami tunjukkan pilihan yang cocok beserta alasannya, termasuk apa yang kamu korbankan.</p>
        <div className="row fade-in" style={{ justifyContent: 'flex-end' }}>
          <Link to="/pilih" className="btn signal">Bantu aku memilih →</Link>
          <Link to="/katalog" className="btn ghost">Lihat semua produk</Link>
        </div>
      </div>
      <div className="lineup" aria-label="Jenis perangkat audio" style={{ marginTop: 'clamp(36px, 6vw, 64px)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(118px, 1fr))', borderTop: '1px solid var(--ink)', borderBottom: '1px solid var(--line)' }}>
        {['tws', 'ows', 'iem', 'headphone-wireless', 'headphone-wired', 'gaming', 'speaker-bt', 'dac-dongle'].map((k, i) => {
          const c = cats.find(x => x.key === k)
          return <Link key={k} to={`/kenali/${k}`} className="lineup-item" style={{ textDecoration: 'none', padding: '18px 12px 16px', borderLeft: i ? '1px solid var(--line)' : 0, display: 'grid', gap: 10, justifyItems: 'start' }}>
            <span className="kbd-num">{String(i + 1).padStart(2, '0')}</span>
            <Illo kind={k} size={72} />
            <span style={{ fontWeight: 600, fontSize: 14.5, lineHeight: 1.2 }}>{c?.label.replace(/\s*\(.*\)/, '') ?? k}</span>
            {stats[k]?.priceMin != null && <span className="mono tiny muted">dari Rp{fmtShort(stats[k].priceMin!)}</span>}
          </Link>
        })}
      </div>
    </section>

    <section className="wrap section-tight">
      <div className="three">
        {[
          ['01', 'Bantu pilih', 'Lima pertanyaan sederhana: untuk apa, berapa budget, apa yang paling penting. Hasilnya rekomendasi dengan alasan dan kompromi yang jelas.', '/pilih', 'Mulai bertanya'],
          ['02', 'Kenali jenisnya', 'Bandingkan bentuk perangkat secara visual: mana yang meredam bising, mana yang aman untuk lari, mana yang terbaik untuk detail musik.', '/kenali', 'Lihat perbedaannya'],
          ['03', 'Dengarkan bedanya', 'Lab suara interaktif: geser grafik, dengar sendiri apa itu bass tebal, suara terang, soundstage lebar, dan ANC.', '/lab', 'Buka lab suara'],
        ].map(([num, t, d, to, cta]) => <div key={num} className="stack" style={{ borderTop: '1px solid var(--ink)', paddingTop: 18, ['--gap' as string]: '10px' }}>
          <span className="kbd-num">{num}</span>
          <h2 className="h2" style={{ fontSize: 34 }}>{t}</h2>
          <p className="muted">{d}</p>
          <Link to={to} className="small" style={{ fontWeight: 600 }}>{cta} →</Link>
        </div>)}
      </div>
    </section>

    <section className="wrap section">
      <div className="row between" style={{ alignItems: 'end', marginBottom: 28 }}>
        <div><div className="eyebrow">Semua kategori di katalog</div><h2 className="h1" style={{ marginTop: 10 }}>Mulai dari bentuknya.</h2></div>
        <Link to="/kenali" className="btn ghost sm">Panduan lengkap tiap jenis</Link>
      </div>
      {GROUPS.map(g => {
        const list = cats.filter(c => c.group === g.key)
        if (!list.length) return null
        return <div key={g.key} style={{ display: 'grid', gridTemplateColumns: 'minmax(160px, 220px) 1fr', gap: 24, borderTop: '1px solid var(--line)', padding: '22px 0' }} className="group-row">
          <div><h3 className="h3">{g.label}</h3><p className="muted small">{g.blurb}</p></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '6px 18px' }}>
            {list.map(c => <Link key={c.key} to={`/kenali/${c.key}`} style={{ display: 'flex', gap: 12, alignItems: 'center', textDecoration: 'none', padding: '8px 0' }}>
              <span style={{ color: 'var(--ink-2)' }}><Illo kind={c.key} size={44} /></span>
              <span><span style={{ fontWeight: 600, display: 'block', lineHeight: 1.25 }}>{c.label}</span><span className="tiny muted">{c.count} produk{stats[c.key]?.priceMin ? ` · Rp${fmtShort(stats[c.key].priceMin!)}–${fmtShort(stats[c.key].priceMax!)}` : ''}</span></span>
            </Link>)}
          </div>
        </div>
      })}
      <style>{`@media (max-width: 700px){ .group-row{ grid-template-columns: 1fr !important; gap: 8px !important; } }`}</style>
    </section>

    <section className="lab section">
      <div className="wrap two" style={{ alignItems: 'center' }}>
        <div className="stack">
          <div className="eyebrow">Lab suara</div>
          <h2 className="h1">Apa sih maksudnya “V-shape”?</h2>
          <p className="lede" style={{ color: 'var(--lab-ink)', opacity: .85 }}>Garis putih: suara netral. Garis putus-putus: <Term id="v-shape">V-shape</Term>, bass dan treble dinaikkan, vokal sedikit mundur. Di lab, kamu bisa menggeser grafik ini sambil mendengar musik demo yang berubah secara langsung.</p>
          <div><Link to="/lab" className="btn signal">Dengarkan di lab →</Link></div>
          <p className="tiny muted">Grafik ini ilustrasi konsep, bukan hasil pengukuran produk.</p>
        </div>
        <Curve gains={sigOf('neutral')!.gains} compare={sigOf('v-shape')!.gains} dark height={300} label="Netral" compareLabel="V-shape" />
      </div>
    </section>

    <section className="wrap section">
      <div className="eyebrow">Sebelum membeli</div>
      <h2 className="h1" style={{ margin: '10px 0 32px', maxWidth: '18ch' }}>Tiga hal yang sering bikin salah beli.</h2>
      <div className="three">
        <div className="stack" style={{ borderTop: '1px solid var(--ink)', paddingTop: 16 }}><span className="kbd-num">A</span><h3 className="h3">Nilai tidak bisa dibandingkan antar kategori</h3><p className="muted">Tier S di TWS dan tier S di IEM punya standar berbeda. Bandingkan TWS dengan TWS. <Term id="tier">Apa itu tier?</Term></p></div>
        <div className="stack" style={{ borderTop: '1px solid var(--ink)', paddingTop: 16 }}><span className="kbd-num">B</span><h3 className="h3">LDAC tidak berguna di iPhone</h3><p className="muted">iPhone hanya memakai <Term id="aac">AAC</Term>. <Term id="ldac">LDAC</Term> baru terpakai di HP Android yang mendukungnya.</p></div>
        <div className="stack" style={{ borderTop: '1px solid var(--ink)', paddingTop: 16 }}><span className="kbd-num">C</span><h3 className="h3">Headphone “berat” butuh tenaga</h3><p className="muted">Headphone ber-<Term id="impedance">impedansi</Term> tinggi terdengar pelan dan lemas kalau dicolok langsung ke HP. Siapkan <Term id="dac">DAC</Term>/amp.</p></div>
      </div>
      {guideOf('tws') && <p className="small muted" style={{ marginTop: 32 }}>Istilah bergaris titik-titik bisa diketuk untuk penjelasan singkat. Semua istilah ada di <Link to="/kamus">kamus audio</Link>.</p>}
    </section>
  </>
}
