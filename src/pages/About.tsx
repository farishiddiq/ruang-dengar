import { Link } from 'react-router'
import { Grade, Photo, useTitle } from '../components/ui'
import { PHOTOS } from '../content/photos'
import { useCatalog } from '../lib/catalog'

export default function About() {
  useTitle('Tentang data')
  const { catalog, stats } = useCatalog()
  const cols: [string, (k: string) => number][] = [
    ['Harga', k => stats[k]?.coverage.price ?? 0], ['Tier', k => stats[k]?.coverage.tier ?? 0], ['Value', k => stats[k]?.coverage.value ?? 0],
    ['Skor suara', k => stats[k]?.coverage.sound ?? 0], ['Skor bass/vokal', k => stats[k]?.coverage.bass ?? 0],
    ['Tipe suara', k => catalog!.products.filter(p => p.cat === k && p.signature?.tags.length).length / (stats[k]?.n || 1)],
    ['Baterai', k => stats[k]?.coverage.battery ?? 0], ['ANC', k => catalog!.products.filter(p => p.cat === k && p.features.anc).length / (stats[k]?.n || 1)],
    ['Codec', k => catalog!.products.filter(p => p.cat === k && p.codecs.length).length / (stats[k]?.n || 1)],
    ['Driver', k => catalog!.products.filter(p => p.cat === k && p.driver).length / (stats[k]?.n || 1)],
    ['Impedansi', k => catalog!.products.filter(p => p.cat === k && p.impedance?.ohm).length / (stats[k]?.n || 1)],
  ]
  return <div className="wrap section-tight">
    <h1 className="h1" style={{ margin: '0 0 12px', maxWidth: '18ch' }}>Dari mana datanya, dan cara membacanya.</h1>
    <div className="two section-tight">
      <div className="stack">
        <h2 className="h3">Sumber</h2>
        <p>Semua produk, harga, nilai, dan link toko berasal dari <a href={catalog!.source.sheetUrl} target="_blank" rel="noopener">Kitab Audio</a> karya <a href="https://www.instagram.com/fernandagunsan/" target="_blank" rel="noopener">Fernanda Gunsan</a>. Situs ini membaca ulang spreadsheet tersebut secara otomatis setiap beberapa jam, jadi perubahan di kitab ikut muncul di sini.</p>
        <p>Nilai di kitab adalah <b>opini subjektif reviewer</b> setelah mencoba produknya. Teks review asli tidak disalin ke situs ini; buka kitab atau video review untuk membaca pendapat lengkapnya.</p>
        <p className="small muted">Terakhir diperbarui: {new Date(catalog!.generatedAt).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })} · sumber: {catalog!.source.loadedFrom === 'live' ? 'langsung dari spreadsheet' : catalog!.source.loadedFrom === 'cache' ? 'salinan terakhir yang tersimpan' : 'salinan bawaan'}.</p>
      </div>
      <div className="stack">
        <h2 className="h3">Cara membaca nilai</h2>
        <div className="row" style={{ gap: 8 }}>{['SS', 'S', 'A', 'B', 'C', 'D', 'E'].map(g => <Grade key={g} g={g} />)}</div>
        <ul className="list-dash">
          <li><b>Tier</b>: kualitas keseluruhan (suara, build, mic, ANC, dll.). S tertinggi, E terendah. Tanda + dan − memberi gradasi.</li>
          <li><b>Value</b>: seberapa sepadan dengan harganya. Bisa berbeda jauh dari tier.</li>
          <li><b>Skor angka</b> (bass, vokal, dst.): menilai <b>kualitas</b>, bukan <b>jumlah</b>. Bass 10 = bass sangat bagus, bukan paling banyak.</li>
          <li><b>Jangan bandingkan antar kategori.</b> Tier S di TWS punya standar berbeda dari tier S di IEM.</li>
        </ul>
      </div>
    </div>
    <section className="section-tight">
      <h2 className="h2" style={{ fontSize: 32, marginBottom: 6 }}>Kelengkapan data per kategori</h2>
      <p className="muted small" style={{ marginBottom: 16 }}>Persentase produk yang punya data tersebut. Filter dan perbandingan hanya memakai data yang ada; yang kosong ditampilkan sebagai “tidak tersedia”, tidak pernah ditebak.</p>
      <div className="cscroll"><table className="ctable" style={{ minWidth: 900 }}>
        <thead><tr><th>Kategori</th><td className="small" style={{ fontWeight: 600 }}>Produk</td>{cols.map(([l]) => <td key={l} className="small" style={{ fontWeight: 600 }}>{l}</td>)}</tr></thead>
        <tbody>{catalog!.categories.map(c => <tr key={c.key}><th><Link to={`/katalog?cat=${c.key}`}>{c.label}</Link></th><td className="num">{c.count}</td>
          {cols.map(([l, f]) => { const v = f(c.key); return <td key={l} className="num" style={{ color: v === 0 ? 'var(--faint)' : v < 0.5 ? 'var(--warn)' : 'var(--ink)' }}>{v ? `${Math.round(v * 100)}%` : '—'}</td> })}</tr>)}</tbody>
      </table></div>
    </section>
    <section className="section-tight two">
      <div className="stack"><h2 className="h3">Yang tidak ada di data</h2><ul className="list-dash">
        <li>Foto produk: diganti ilustrasi jenis produk yang diberi label jelas.</li>
        <li>Grafik frequency response terukur: grafik di situs ini selalu diberi label “ilustrasi”.</li>
        <li>Data popularitas atau penjualan: urutan “pilihan reviewer” memakai tier dan urutan di kitab.</li>
        <li>Berat dan ukuran driver: tidak dicantumkan di kitab, jadi tidak ditampilkan.</li>
      </ul></div>
      <div className="stack"><h2 className="h3">Yang disimpulkan dari data</h2><ul className="list-dash">
        <li>“Cocok untuk” (misal olahraga) selalu disertai alasan dari data, misal IP rating atau desain open-ear.</li>
        <li>Kelebihan dan kekurangan: posisi nilai produk dibanding produk sejenis.</li>
        <li>Tipe suara: dibaca dari kata-kata tuning reviewer, misal “V Shape” atau “Balance Warm”.</li>
      </ul></div>
    </section>
    <section className="two section-tight" style={{ alignItems: 'start' }}>
      <Photo name="phonograph" ratio="4 / 5" alt="Thomas Edison duduk di samping fonograf buatannya, sekitar 1877" caption="Edison dan fonografnya, sekitar 1877." />
      <div className="stack">
        <h2 className="h3">Foto di situs ini</h2>
        <p>Produk di katalog digambar sebagai ilustrasi jenisnya, bukan foto produk. Foto suasana diambil dari koleksi terbuka dan ditampilkan hitam-putih. Lisensi share-alike tetap berlaku untuk versi yang diubah.</p>
        <ul className="list-dash">{PHOTOS.map(p => <li key={p.src}><a href={p.page} target="_blank" rel="noopener">{p.title}</a>, {p.creator}, <a href={p.licenseUrl} target="_blank" rel="noopener">{p.license}</a></li>)}</ul>
      </div>
    </section>
  </div>
}
