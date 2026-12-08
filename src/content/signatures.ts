// ILLUSTRATIVE tonal shapes, relative to a neutral reference. Not measurements of any product.
export type Band = { key: string; label: string; from: number; to: number; center: number; desc: string; hear: string }
export const BANDS: Band[] = [
  { key: 'sub', label: 'Sub-bass', from: 20, to: 60, center: 40, desc: 'Getaran paling dalam, lebih terasa daripada terdengar.', hear: 'Dentuman 808 hip-hop, gemuruh di film, getaran organ pipa.' },
  { key: 'mid', label: 'Mid-bass', from: 60, to: 250, center: 120, desc: 'Hentakan dan "tebal"-nya musik.', hear: 'Pukulan kick drum, gitar bass, kehangatan suara pria.' },
  { key: 'low', label: 'Lower mids', from: 250, to: 1000, center: 500, desc: 'Badan dari hampir semua alat musik dan vokal.', hear: 'Badan gitar akustik, piano, vokal. Terlalu banyak: keruh. Terlalu sedikit: tipis.' },
  { key: 'upper', label: 'Upper mids', from: 1000, to: 4000, center: 2200, desc: 'Area paling sensitif telinga, menentukan kejelasan vokal.', hear: 'Kejelasan lirik, petikan gitar, suara terompet. Terlalu banyak: teriak (shouty).' },
  { key: 'treble', label: 'Treble', from: 4000, to: 20000, center: 8000, desc: 'Kilau, detail halus, dan "udara".', hear: 'Cymbal, hi-hat, napas penyanyi, huruf "s". Terlalu banyak: tajam dan melelahkan.' },
]

export type Signature = { key: string; label: string; gains: Record<string, number>; summary: string; good: string; bad: string; genres: string }
export const SIGNATURES: Signature[] = [
  { key: 'neutral', label: 'Netral', gains: { sub: 0, mid: 0, low: 0, upper: 0, treble: 0 }, summary: 'Semua bagian sama rata, tidak ada yang ditonjolkan.', good: 'Jujur dan akurat; cocok mixing dan dengar detail.', bad: 'Bisa terasa "kurang seru" atau kurang bass bagi pemula.', genres: 'Semua genre, akustik, klasik' },
  { key: 'balanced', label: 'Seimbang', gains: { sub: 3, mid: 1, low: 0, upper: 1, treble: -1 }, summary: 'Hampir netral dengan sedikit tambahan bass agar enak didengar.', good: 'Aman untuk hampir semua orang dan genre.', bad: 'Tidak menonjol di satu hal tertentu.', genres: 'Pop, semua genre' },
  { key: 'warm', label: 'Hangat', gains: { sub: 3, mid: 4, low: 2, upper: -1, treble: -3 }, summary: 'Tebal dan lembut, treble ditahan.', good: 'Santai, tidak melelahkan, vokal pria terdengar kaya.', bad: 'Detail treble berkurang, bisa terasa "gelap".', genres: 'Jazz, akustik, R&B, lo-fi' },
  { key: 'bright', label: 'Terang', gains: { sub: -1, mid: -1, low: -1, upper: 2, treble: 5 }, summary: 'Treble menonjol, detail kecil terdengar jelas.', good: 'Terasa detail dan "jernih".', bad: 'Bisa tajam, desis, dan melelahkan.', genres: 'Klasik, akustik, untuk yang suka detail' },
  { key: 'v-shape', label: 'V-shape', gains: { sub: 6, mid: 5, low: -2, upper: 0, treble: 4 }, summary: 'Bass dan treble naik, vokal sedikit mundur.', good: 'Seru, energik, langsung terasa "wah".', bad: 'Vokal kurang maju; bisa capek kalau dengar lama.', genres: 'EDM, pop, hip-hop, game' },
  { key: 'u-shape', label: 'U-shape', gains: { sub: 5, mid: 3, low: -1, upper: 1, treble: 3 }, summary: 'Mirip V tapi lebih landai, vokal tidak terlalu mundur.', good: 'Seru tapi tetap rapi.', bad: 'Masih bukan pilihan paling akurat.', genres: 'Pop, rock, film' },
  { key: 'bass-heavy', label: 'Bass tebal', gains: { sub: 9, mid: 6, low: 1, upper: -1, treble: -1 }, summary: 'Bass jauh lebih menonjol dari bagian lain.', good: 'Dentuman terasa di kepala.', bad: 'Mid bisa tertutup, terdengar keruh.', genres: 'Hip-hop, EDM, dangdut koplo, trap' },
  { key: 'mid-forward', label: 'Vokal maju', gains: { sub: -2, mid: -1, low: 2, upper: 4, treble: -1 }, summary: 'Bagian tengah, terutama vokal, dimajukan.', good: 'Lirik jelas, vokal intim.', bad: 'Bass kurang; bisa shouty di volume tinggi.', genres: 'Ballad, podcast, akustik, vokal wanita' },
]
export const sigOf = (k: string) => SIGNATURES.find(s => s.key === k)

/** Map catalog tags to an illustrative signature (first strong match wins). */
export function illustrativeFor(tags: string[]): string | null {
  const order = ['v-shape', 'u-shape', 'bass-heavy', 'bright', 'warm', 'mid-forward', 'neutral', 'balanced']
  for (const k of order) if (tags.includes(k)) return k
  return null
}

/** Smooth dB curve across 20 Hz–20 kHz from 5 band gains (log-frequency cosine interpolation). */
export function curveAt(gains: Record<string, number>, f: number) {
  const pts = BANDS.map(b => ({ x: Math.log10(b.center), y: gains[b.key] ?? 0 }))
  const x = Math.log10(f)
  if (x <= pts[0].x) return pts[0].y
  if (x >= pts[pts.length - 1].x) return pts[pts.length - 1].y
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]
    if (x >= a.x && x <= b.x) { const t = (x - a.x) / (b.x - a.x); const s = (1 - Math.cos(Math.PI * t)) / 2; return a.y + (b.y - a.y) * s }
  }
  return 0
}
