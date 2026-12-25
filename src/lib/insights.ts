// Data-derived strengths, weaknesses, recommendations and comparisons. Everything here is computed
// from catalog values relative to the product's own category. Nothing is invented.
import { has, metric, gradeNum, soundScore, tierOf, tierScore, deriveUseCases, SCORE_LABELS, fmtIDR, type CatStats } from './catalog'
import type { Product } from './types'

export type Point = { text: string; key?: string }

const pct = (r: number) => Math.round(r * 100)

export function strengthsWeaknesses(p: Product, st: CatStats | undefined) {
  const strong: Point[] = [], weak: Point[] = []
  if (!st) return { strong, weak }
  const keys = ['tier', 'value', 'sound', 'bass', 'vocal', 'treble', 'soundstage', 'separation', 'imaging', 'timbre', 'punch', 'detail', 'technicality', 'comfort', 'anc', 'mic', 'battery', 'dynamics', 'power']
  const ranked: { key: string; r: number }[] = []
  for (const k of keys) { const r = st.rankOf(p, k); if (r != null && (st.coverage[k] ?? 0) > 0.4) ranked.push({ key: k, r }) }
  const label = (k: string) => k === 'tier' ? 'Kualitas keseluruhan (tier)' : k === 'value' ? 'Value for money' : k === 'sound' ? 'Kualitas suara' : k === 'anc' ? 'Peredam bising (ANC)' : k === 'mic' ? 'Mic' : k === 'battery' ? 'Daya tahan baterai' : SCORE_LABELS[k] || k
  for (const x of [...ranked].sort((a, b) => b.r - a.r).filter(x => x.r >= 0.75).slice(0, 4)) {
    const v = metric(p, x.key)
    strong.push({ key: x.key, text: `${label(x.key)} termasuk ${100 - pct(x.r) <= 5 ? '5' : 100 - pct(x.r)}% teratas di kategorinya${x.key === 'battery' && v ? ` (${v} jam)` : ''}` })
  }
  for (const x of [...ranked].sort((a, b) => a.r - b.r).filter(x => x.r <= 0.25).slice(0, 3)) {
    const v = metric(p, x.key)
    weak.push({ key: x.key, text: `${label(x.key)} di bawah kebanyakan produk sejenis${x.key === 'battery' && v ? ` (${v} jam)` : ''}` })
  }
  // feature presence vs category norm
  const feat: [string, string][] = [['anc', 'ANC'], ['multipoint', 'multipoint (2 perangkat)'], ['eq', 'aplikasi EQ'], ['transparency', 'mode transparan']]
  for (const [k, l] of feat) {
    const cov = st.coverage['has_' + k] ?? 0
    const f = p.features[k]
    if (!f) continue
    if (f.has === true && cov < 0.5) strong.push({ key: k, text: `Punya ${l}, yang jarang di kategori ini` })
    if (f.has === false && cov >= 0.5) weak.push({ key: k, text: `Tidak ada ${l}, padahal ${pct(cov)}% produk sejenis punya` })
  }
  if (p.codecs.includes('LDAC') && (st.coverage.ldac ?? 0) < 0.5) strong.push({ text: 'Mendukung LDAC (berguna untuk HP Android)' })
  if (p.impedance?.ohm && p.impedance.ohm >= 150) weak.push({ text: `Impedansi ${p.impedance.ohm} Ω: butuh DAC/amp yang bertenaga` })
  if (p.priceNote === 'habis') weak.push({ text: 'Stok di link tercatat habis' })
  return { strong: strong.slice(0, 5), weak: weak.slice(0, 4) }
}

export function idealFor(p: Product, st: CatStats | undefined) {
  const yes: string[] = [], no: string[] = []
  const uc = deriveUseCases(p)
  for (const u of uc.slice(0, 3)) yes.push(`${u.label}: ${u.why.charAt(0).toLowerCase() + u.why.slice(1)}`)
  const tags = p.signature?.tags || []
  if (tags.includes('bass-heavy') || tags.includes('v-shape')) { yes.push('Kamu suka bass yang terasa dan suara yang seru'); no.push('Kamu ingin suara yang akurat/netral') }
  if (tags.includes('neutral')) { yes.push('Kamu ingin mendengar musik apa adanya'); no.push('Kamu mencari bass yang menggelegar') }
  if (tags.includes('bright')) no.push('Telingamu sensitif terhadap suara tajam')
  if (tags.includes('warm')) yes.push('Kamu dengar musik berjam-jam dan ingin yang tidak melelahkan')
  if (p.back === 'open') no.push('Kamu akan memakainya di tempat ramai atau dekat orang lain (suara bocor)')
  if (p.back === 'closed') yes.push('Kamu butuh suara tidak bocor, misal untuk rekaman')
  if (p.cat === 'ows') no.push('Kamu sering di kereta/pesawat yang bising')
  if (p.features.anc?.has === false) no.push('Kamu butuh peredam bising')
  const mic = gradeNum(p.features.micGrade?.grade)
  if (mic != null && st) { const r = st.rankOf(p, 'mic'); if (r != null && r < 0.3) no.push('Kamu sering telepon atau meeting (mic-nya lemah di kelasnya)') }
  if (p.price && st?.priceMedian && p.price > st.priceMedian * 2.2) no.push('Budget-mu terbatas: ada pilihan jauh lebih murah di kategori ini')
  if (p.impedance?.ohm && p.impedance.ohm >= 150) no.push('Kamu tidak punya DAC/amp')
  return { yes: [...new Set(yes)].slice(0, 5), no: [...new Set(no)].slice(0, 4) }
}

export function alternatives(p: Product, pool: Product[]) {
  const same = pool.filter(x => x.cat === p.cat && x.id !== p.id)
  const ts = tierScore(p) ?? 0
  const near = same.filter(x => p.price && x.price && Math.abs(x.price - p.price) / p.price <= 0.3)
    .sort((a, b) => Math.abs((tierScore(a) ?? 0) - ts) - Math.abs((tierScore(b) ?? 0) - ts)).slice(0, 4)
  const cheaper = p.price ? same.filter(x => x.price && x.price < p.price! * 0.8 && (tierScore(x) ?? 0) >= ts - 1.2)
    .sort((a, b) => (b.gradeScores.gradeValue ?? 0) - (a.gradeScores.gradeValue ?? 0) || (a.price! - b.price!))[0] : undefined
  const upgrade = p.price ? same.filter(x => x.price && x.price > p.price! && x.price <= p.price! * 2 && (tierScore(x) ?? 0) > ts)
    .sort((a, b) => (tierScore(b) ?? 0) - (tierScore(a) ?? 0) || (a.price! - b.price!))[0] : undefined
  return { near, cheaper, upgrade }
}

// ----------------------------------------------------------------------------- guided recommendation
export type Answers = { type: string; uses: string[]; budget: [number, number]; conn: 'wireless' | 'wired' | 'any'; priorities: string[] }

export const TYPE_CATS: Record<string, string[]> = {
  earphone: ['tws', 'tws-half', 'ows', 'iem', 'earbuds-wired'],
  headphone: ['headphone-wireless', 'headphone-wired', 'gaming'],
  speaker: ['speaker-bt', 'speaker-stereo', 'soundbar'],
  creator: ['mic', 'mic-clip', 'soundcard'],
  upgrade: ['dac-dongle', 'dac-portable', 'dac-desktop', 'amp', 'dap', 'eartips', 'cable'],
}
const USE_CATS: Record<string, string[]> = {
  commute: ['tws', 'headphone-wireless'], sport: ['ows', 'tws'], calls: ['tws', 'headphone-wireless', 'gaming', 'tws-half'],
  gaming: ['gaming', 'iem', 'tws'], critical: ['iem', 'headphone-wired', 'speaker-stereo'], studio: ['headphone-wired', 'iem'],
  daily: ['tws', 'tws-half'], movie: ['soundbar', 'headphone-wireless'], party: ['speaker-bt'], creator: ['mic-clip', 'mic'],
}

export function candidateCats(a: Answers): { cats: string[]; why: Record<string, string> } {
  let cats = a.type && a.type !== 'unsure' ? [...TYPE_CATS[a.type]] : [...new Set(a.uses.flatMap(u => USE_CATS[u] || []))]
  if (!cats.length) cats = ['tws', 'iem', 'headphone-wireless']
  const wirelessCats = new Set(['tws', 'tws-half', 'ows', 'headphone-wireless', 'speaker-bt', 'mic-clip'])
  const wiredCats = new Set(['iem', 'earbuds-wired', 'headphone-wired'])
  if (a.conn === 'wireless') cats = cats.filter(c => !wiredCats.has(c))
  if (a.conn === 'wired') cats = cats.filter(c => !wirelessCats.has(c))
  // order by how many chosen uses point to them
  const score = (c: string) => a.uses.reduce((s, u) => s + ((USE_CATS[u] || []).indexOf(c) === 0 ? 2 : (USE_CATS[u] || []).includes(c) ? 1 : 0), 0)
  cats.sort((x, y) => score(y) - score(x))
  if (a.type === 'earphone' && a.uses.length && !a.uses.includes('sport')) cats = cats.filter(c => c !== 'ows' || score(c) > 0)
  const why: Record<string, string> = {}
  for (const c of cats) {
    const hits = a.uses.filter(u => (USE_CATS[u] || []).includes(c))
    why[c] = hits.length ? `cocok untuk ${hits.map(h => USE_NAMES[h]).join(' & ')}` : 'sesuai jenis yang kamu pilih'
  }
  return { cats, why }
}
const USE_NAMES: Record<string, string> = { commute: 'perjalanan', sport: 'olahraga', calls: 'telepon & meeting', gaming: 'gaming', critical: 'dengar musik serius', studio: 'rekaman/monitoring', daily: 'harian', movie: 'film & TV', party: 'kumpul', creator: 'konten' }

export const PRIORITIES: { key: string; label: string; metric: string[]; note: string }[] = [
  { key: 'sound', label: 'Kualitas suara', metric: ['sound', 'tier'], note: 'skor suara keseluruhan' },
  { key: 'bass', label: 'Bass mantap', metric: ['bass', 'punch'], note: 'kualitas bass & punch' },
  { key: 'vocal', label: 'Vokal jernih', metric: ['vocal', 'highMid'], note: 'skor vokal & high-mid' },
  { key: 'comfort', label: 'Nyaman lama', metric: ['comfort', 'fit', 'musicianFit'], note: 'skor kenyamanan/fit' },
  { key: 'anc', label: 'Peredam bising', metric: ['anc'], note: 'nilai ANC' },
  { key: 'mic', label: 'Mic telepon', metric: ['mic'], note: 'nilai mic' },
  { key: 'battery', label: 'Baterai awet', metric: ['battery'], note: 'jam baterai' },
  { key: 'gaming', label: 'Gaming / latensi', metric: [], note: 'mode gaming' },
  { key: 'value', label: 'Paling worth it', metric: ['value'], note: 'value for money' },
]

export type Rec = { p: Product; score: number; reasons: string[]; tradeoffs: string[]; budgetState: 'in' | 'stretch' | 'unknown' }

export function recommend(a: Answers, products: Product[], stats: Record<string, CatStats>): { recs: Rec[]; cats: string[]; why: Record<string, string> } {
  const { cats, why } = candidateCats(a)
  const [lo, hi] = a.budget
  const recs: Rec[] = []
  for (const p of products) {
    if (!cats.includes(p.cat)) continue
    const st = stats[p.cat]
    let budgetState: Rec['budgetState'] = 'in'
    if (p.price == null) budgetState = 'unknown'
    else if (p.price > hi * 1.15 || p.price < lo * 0.5) continue
    else if (p.price > hi) budgetState = 'stretch'
    const reasons: string[] = [], tradeoffs: string[] = []
    const rk = (k: string) => st?.rankOf(p, k) ?? null
    // base quality
    const tq = rk('tier') ?? rk('sound') ?? 0.5
    let score = tq * 40
    const tier = tierOf(p)
    if (tier && tq >= 0.7) reasons.push(`Tier ${tier}, termasuk ${Math.max(5, 100 - Math.round(tq * 100))}% teratas di ${catShort(p.cat)}`)
    // value
    const vr = rk('value')
    const valueWeight = a.priorities.includes('value') ? 25 : 12
    if (vr != null) { score += vr * valueWeight; if (vr >= 0.75) reasons.push(`Value for money ${p.grades.gradeValue}: sepadan dengan harganya`); else if (vr < 0.3) tradeoffs.push(`Value ${p.grades.gradeValue}: kamu membayar lebih untuk kualitasnya`) }
    else score += 0.5 * valueWeight
    // priorities
    const pw = a.priorities.length ? 36 / a.priorities.length : 0
    for (const pk of a.priorities) {
      if (pk === 'value') continue
      const pr = PRIORITIES.find(x => x.key === pk)!
      if (pk === 'gaming') {
        if (has(p, 'gamingMode') || p.cat === 'gaming' || p.conn?.wired) { score += pw; reasons.push(p.conn?.wired && !p.conn.wireless ? 'Pakai kabel: latensi nol untuk game' : 'Punya mode gaming / latensi rendah') }
        else if (p.features.gamingMode?.has === false) tradeoffs.push('Tidak ada mode gaming (ada jeda suara di game)')
        continue
      }
      let best: number | null = null
      for (const m of pr.metric) { const r = rk(m); if (r != null) best = Math.max(best ?? 0, r) }
      if (pk === 'anc' && p.features.anc?.has === false) { tradeoffs.push('Tidak ada ANC'); continue }
      if (best == null) {
        if (pk === 'anc' && has(p, 'anc')) { score += pw * 0.6; reasons.push('Punya ANC'); continue }
        tradeoffs.push(`Data ${pr.note} tidak tersedia untuk produk ini`); score += pw * 0.35; continue
      }
      score += best * pw
      if (best >= 0.7) reasons.push(`${pr.label}: ${pr.note} di atas ${Math.round(best * 100)}% produk sejenis${pk === 'battery' && p.battery?.max ? ` (${p.battery.max} jam)` : ''}`)
      else if (best < 0.35) tradeoffs.push(`${pr.label} bukan keunggulannya (${pr.note} di bawah rata-rata)`)
    }
    // use-specific features
    for (const u of a.uses) {
      if (u === 'commute' && ['tws', 'headphone-wireless', 'tws-half'].includes(p.cat)) { if (has(p, 'anc')) { score += 6; if (!a.priorities.includes('anc')) reasons.push('Punya ANC untuk perjalanan') } else tradeoffs.push('Tanpa ANC: kurang ideal di KRL/bus') }
      if (u === 'sport') { const uc = deriveUseCases(p).find(x => x.key === 'sport'); if (uc) { score += 6; reasons.push(uc.why) } }
      if (u === 'calls') { const mr = rk('mic'); if (mr != null) { score += mr * 6; if (mr < 0.3) tradeoffs.push('Mic lemah untuk telepon') } }
      if (u === 'studio') { const uc = deriveUseCases(p).find(x => x.key === 'studio'); if (uc) { score += 6; reasons.push(uc.why) } if (p.back === 'open') tradeoffs.push('Open-back: suara bocor, kurang cocok untuk rekam vokal') }
    }
    if (has(p, 'multipoint') && a.uses.includes('calls')) reasons.push('Multipoint: tersambung ke HP dan laptop sekaligus')
    if (p.impedance?.ohm && p.impedance.ohm >= 150) tradeoffs.push(`Butuh DAC/amp (impedansi ${p.impedance.ohm} Ω)`)
    if (budgetState === 'stretch') { score -= 8; tradeoffs.push(`Sedikit di atas budget (${fmtIDR(p.price)})`) }
    if (budgetState === 'unknown') { score -= 12; tradeoffs.push('Harga tidak tercantum di katalog') }
    if (budgetState === 'in' && p.price && hi < Infinity) reasons.push(`${fmtIDR(p.price)}, masih dalam budget`)
    // category preference from uses
    const ci = cats.indexOf(p.cat); score += Math.max(0, 6 - ci * 2)
    recs.push({ p, score, reasons: [...new Set(reasons)].slice(0, 4), tradeoffs: [...new Set(tradeoffs)].slice(0, 3), budgetState })
  }
  recs.sort((x, y) => y.score - x.score)
  return { recs, cats, why }
}
const CAT_SHORT: Record<string, string> = { tws: 'TWS', 'tws-half': 'TWS half in-ear', ows: 'OWS', iem: 'IEM', 'earbuds-wired': 'earphone kabel', 'headphone-wireless': 'headphone wireless', 'headphone-wired': 'headphone kabel', gaming: 'headset gaming' }
export const catShort = (c: string) => CAT_SHORT[c] || 'kategorinya'

// ----------------------------------------------------------------------------- comparison
export type Row = { group: string; label: string; term?: string; values: (string | null)[]; nums?: (number | null)[]; better?: 'high' | 'low'; note?: string; differs: boolean }

const feel = (d: number) => d < 0.3 ? 'hampir tidak terasa' : d < 0.8 ? 'terasa kalau didengar berdampingan' : 'kemungkinan besar terasa jelas'

export function compareRows(ps: Product[]): Row[] {
  const rows: Row[] = []
  const sameCat = new Set(ps.map(p => p.cat)).size === 1
  const add = (r: Omit<Row, 'differs'>) => {
    if (r.values.every(v => v == null || v === '')) return
    const vs = r.values.map(v => v ?? '—')
    rows.push({ ...r, differs: new Set(vs).size > 1 })
  }
  const featVal = (p: Product, k: string) => { const f = p.features[k]; if (!f) return null; if (f.has === false) return 'Tidak'; if (f.has === 'partial') return 'Terbatas' + (f.detail ? ` (${f.detail})` : ''); return [f.grade ? (k === 'anc' || k === 'micGrade' ? `Ya · nilai ${f.grade}` : f.grade) : 'Ya', f.detail].filter(Boolean).join(' · ') }
  add({ group: 'Dasar', label: 'Harga', values: ps.map(p => p.price ? fmtIDR(p.price) : null), nums: ps.map(p => p.price), better: 'low' })
  add({ group: 'Dasar', label: 'Koneksi', values: ps.map(p => p.conn ? [p.conn.wireless && 'Nirkabel', p.conn.wired && 'Kabel'].filter(Boolean).join(' + ') : null) })
  add({ group: 'Penilaian reviewer', label: 'Tier', term: 'tier', values: ps.map(p => tierOf(p)), nums: ps.map(p => tierScore(p)), better: 'high' })
  add({ group: 'Penilaian reviewer', label: 'Value for money', term: 'value', values: ps.map(p => p.grades.gradeValue || null), nums: ps.map(p => p.gradeScores.gradeValue ?? null), better: 'high' })
  add({ group: 'Penilaian reviewer', label: 'Skor suara', term: 'score', values: ps.map(p => soundScore(p)?.toFixed(1) ?? null), nums: ps.map(p => soundScore(p)), better: 'high' })
  add({ group: 'Karakter suara', label: 'Tipe suara (kata reviewer)', term: 'signature', values: ps.map(p => p.signature?.text || null) })
  for (const k of ['bass', 'lowMid', 'highMid', 'treble', 'vocal', 'soundstage', 'separation', 'imaging', 'timbre', 'punch', 'detail', 'technicality', 'dynamics', 'power']) {
    add({ group: 'Kualitas per aspek (0–10)', label: SCORE_LABELS[k], term: ({ soundstage: 'soundstage', imaging: 'imaging', separation: 'separation', timbre: 'timbre', punch: 'punch', detail: 'detail' } as Record<string, string>)[k], values: ps.map(p => p.scores[k]?.toFixed(1) ?? null), nums: ps.map(p => p.scores[k] ?? null), better: 'high' })
  }
  add({ group: 'Fitur', label: 'ANC', term: 'anc', values: ps.map(p => featVal(p, 'anc')), nums: ps.map(p => p.features.anc?.has === false ? 0 : gradeNum(p.features.anc?.grade)), better: 'high' })
  add({ group: 'Fitur', label: 'Mode transparan', term: 'transparency', values: ps.map(p => featVal(p, 'transparency')) })
  add({ group: 'Fitur', label: 'Multipoint', term: 'multipoint', values: ps.map(p => featVal(p, 'multipoint')) })
  add({ group: 'Fitur', label: 'Equalizer', term: 'eq', values: ps.map(p => featVal(p, 'eq')) })
  add({ group: 'Fitur', label: 'Mode gaming', term: 'latency', values: ps.map(p => featVal(p, 'gamingMode')) })
  add({ group: 'Fitur', label: 'Mic', values: ps.map(p => featVal(p, 'micGrade')), nums: ps.map(p => gradeNum(p.features.micGrade?.grade)), better: 'high' })
  add({ group: 'Fitur', label: 'Codec Bluetooth', term: 'codec', values: ps.map(p => p.codecs.length ? p.codecs.join(', ') : null) })
  add({ group: 'Fitur', label: 'Baterai', values: ps.map(p => p.battery?.text || null), nums: ps.map(p => p.battery?.max ?? null), better: 'high' })
  add({ group: 'Fitur', label: 'Tahan air/debu', term: 'ip', values: ps.map(p => p.specs.find(s => s.key === 'ip')?.value || null) })
  add({ group: 'Fisik & teknis', label: 'Driver', term: 'driver', values: ps.map(p => p.driver?.text || null) })
  add({ group: 'Fisik & teknis', label: 'Impedansi', term: 'impedance', values: ps.map(p => p.impedance?.ohm ? `${p.impedance.ohm} Ω` : null) })
  add({ group: 'Fisik & teknis', label: 'Sensitivitas', term: 'sensitivity', values: ps.map(p => p.impedance?.db ? `${p.impedance.db} dB` : null) })
  add({ group: 'Fisik & teknis', label: 'Desain', term: 'openback', values: ps.map(p => p.back ? `${p.back === 'open' ? 'Open-back' : p.back === 'closed' ? 'Closed-back' : 'Semi-open'}${p.wear === 'on-ear' ? ', on-ear' : ''}` : (p.specs.find(s => s.key === 'formFactor')?.value || null)) })
  add({ group: 'Fisik & teknis', label: 'Kenyamanan (0–10)', values: ps.map(p => p.scores.comfort?.toFixed(1) ?? p.scores.fit?.toFixed(1) ?? null), nums: ps.map(p => p.scores.comfort ?? p.scores.fit ?? null), better: 'high' })
  add({ group: 'Fisik & teknis', label: 'Colokan', values: ps.map(p => p.plugs?.length ? p.plugs.join(', ') : null) })
  // explanations
  for (const r of rows) {
    if (!r.nums || !r.differs) continue
    const ns = r.nums.filter((n): n is number => n != null)
    if (ns.length < 2) continue
    const d = Math.max(...ns) - Math.min(...ns)
    if (r.label === 'Harga') { const lo = Math.min(...ns); r.note = `Selisih ${fmtIDR(d)} (${Math.round(d / lo * 100)}% dari yang termurah).`; continue }
    if (r.label === 'Baterai') { r.note = d >= 4 ? `Beda ${d} jam: terasa kalau kamu sering pakai seharian tanpa mengecas.` : `Beda ${d} jam: jarang terasa di pemakaian biasa.`; continue }
    if (!sameCat && (r.group.startsWith('Kualitas') || r.group === 'Penilaian reviewer')) { r.note = 'Beda kategori: skor ini tidak bisa dibandingkan langsung.'; continue }
    if (r.group.startsWith('Kualitas') || r.label === 'Skor suara') r.note = `Selisih ${d.toFixed(1)} poin: ${feel(d)}.`
    if (r.label === 'Tier' || r.label === 'Value for money') r.note = d >= 2 ? 'Beda satu tingkat penuh atau lebih.' : 'Masih satu tingkat yang berdekatan.'
  }
  const codecRow = rows.find(r => r.label === 'Codec Bluetooth')
  if (codecRow?.differs) codecRow.note = 'LDAC/aptX hanya terpakai di HP Android yang mendukung. Di iPhone, semuanya memakai AAC.'
  const impRow = rows.find(r => r.label === 'Impedansi')
  if (impRow) { const hi = ps.filter(p => (p.impedance?.ohm ?? 0) >= 150); if (hi.length) impRow.note = `${hi.map(p => p.name).join(', ')} butuh DAC/amp yang kuat.` }
  return rows
}

export function verdicts(ps: Product[]): { need: string; winner: Product; why: string }[] {
  const out: { need: string; winner: Product; why: string }[] = []
  const sameCat = new Set(ps.map(p => p.cat)).size === 1
  const pick = (need: string, val: (p: Product) => number | null, why: (p: Product, v: number) => string, lowBetter = false, minGap = 0.2) => {
    const xs = ps.map(p => ({ p, v: val(p) })).filter((x): x is { p: Product; v: number } => x.v != null)
    if (xs.length < 2) return
    xs.sort((a, b) => lowBetter ? a.v - b.v : b.v - a.v)
    if (Math.abs(xs[0].v - xs[1].v) < minGap) return
    out.push({ need, winner: xs[0].p, why: why(xs[0].p, xs[0].v) })
  }
  pick('Budget paling hemat', p => p.price, (_p, v) => `paling murah (${fmtIDR(v)})`, true, 1)
  pick('Paling sepadan dengan harganya', p => p.gradeScores.gradeValue ?? null, p => `value for money ${p.grades.gradeValue}`)
  if (sameCat) {
    pick('Kualitas suara terbaik', p => soundScore(p) ?? tierScore(p), (p, v) => `skor suara ${v.toFixed(1)}${tierOf(p) ? `, tier ${tierOf(p)}` : ''}`)
    pick('Pencinta bass', p => p.scores.bass ?? null, (_p, v) => `kualitas bass ${v.toFixed(1)}/10`, false, 0.3)
    pick('Fokus vokal', p => p.scores.vocal ?? null, (_p, v) => `skor vokal ${v.toFixed(1)}/10`, false, 0.3)
    pick('Suara lega (film, game)', p => p.scores.soundstage ?? null, (_p, v) => `soundstage ${v.toFixed(1)}/10`, false, 0.3)
  }
  pick('Peredam bising di perjalanan', p => p.features.anc ? (p.features.anc.has === false ? 0 : gradeNum(p.features.anc.grade) ?? 5) : null, p => p.features.anc?.grade ? `nilai ANC ${p.features.anc.grade}` : 'punya ANC')
  pick('Telepon & meeting', p => gradeNum(p.features.micGrade?.grade), p => `nilai mic ${p.features.micGrade?.grade}`)
  pick('Pemakaian seharian', p => p.battery?.max ?? null, (_p, v) => `baterai hingga ${v} jam`, false, 2)
  pick('Nyaman dipakai lama', p => p.scores.comfort ?? p.scores.fit ?? null, (_p, v) => `skor kenyamanan ${v.toFixed(1)}`, false, 0.3)
  return out
}
