import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Catalog, Category, Product } from './types'

export const GROUPS: { key: string; label: string; blurb: string }[] = [
  { key: 'earphone', label: 'Earphone', blurb: 'Masuk atau menempel di telinga' },
  { key: 'headphone', label: 'Headphone', blurb: 'Menutup atau menempel di luar telinga' },
  { key: 'speaker', label: 'Speaker', blurb: 'Suara untuk satu ruangan' },
  { key: 'source', label: 'Sumber & Penguat', blurb: 'DAC, amplifier, dan pemutar musik' },
  { key: 'creator', label: 'Rekam & Konten', blurb: 'Mikrofon dan audio interface' },
  { key: 'accessory', label: 'Aksesori', blurb: 'Eartips, kabel, charger' },
]

/** Categories whose products are "things you listen with" (sound signature applies). */
export const LISTENING = new Set(['tws', 'tws-half', 'ows', 'iem', 'earbuds-wired', 'headphone-wireless', 'headphone-wired', 'gaming', 'speaker-bt', 'speaker-stereo', 'soundbar'])
export const SOURCE_CATS = new Set(['dac-dongle', 'dac-portable', 'dac-desktop', 'amp', 'dap'])

export const SCORE_LABELS: Record<string, string> = {
  overall: 'Skor suara keseluruhan', bass: 'Bass', lowMid: 'Low-mid', highMid: 'High-mid', treble: 'Treble', vocal: 'Vokal',
  soundstage: 'Soundstage', separation: 'Separasi', imaging: 'Imaging', timbre: 'Timbre', punch: 'Punch', detail: 'Detail',
  technicality: 'Teknikalitas', driverQuality: 'Kualitas driver', dynamics: 'Dinamika', soundRate: 'Skor suara', power: 'Tenaga',
  comfort: 'Kenyamanan', fit: 'Fitting', musicianFit: 'Fit untuk musisi (bintang)', coherence: 'Koherensi driver', preference: 'Cocok selera reviewer',
}
export const TONAL_KEYS = ['bass', 'lowMid', 'highMid', 'treble', 'vocal']
export const TECH_KEYS = ['soundstage', 'separation', 'imaging', 'timbre', 'punch', 'detail', 'technicality', 'driverQuality', 'dynamics', 'power']

export const SIG_LABELS: Record<string, string> = {
  neutral: 'Netral', balanced: 'Seimbang', warm: 'Hangat (warm)', bright: 'Terang (bright)', 'v-shape': 'V-shape', 'u-shape': 'U-shape',
  'bass-heavy': 'Bass tebal', 'mid-forward': 'Vokal/mid maju', muddy: 'Kurang jernih (muddy)', punchy: 'Punchy', analog: 'Analog/organik',
  spacious: 'Lega/luas', detailed: 'Detail',
}
export const DRIVER_LABELS: Record<string, string> = {
  dynamic: 'Dynamic', ba: 'Balanced armature', planar: 'Planar magnetic', est: 'Electrostatic (EST)', bone: 'Bone conduction', piezo: 'Piezoelectric', radiator: 'Passive radiator',
}

export const fmtIDR = (n: number | null | undefined) => (n == null ? 'Harga tidak tercantum' : 'Rp' + n.toLocaleString('id-ID'))
export const fmtShort = (n: number) => (n >= 1e6 ? `${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt` : `${Math.round(n / 1000)} rb`)

export function tierOf(p: Product): string | null { return p.grades.gradeTier || p.grades.gradeSound || null }
export function tierScore(p: Product): number | null { return p.gradeScores.gradeTier ?? p.gradeScores.gradeSound ?? null }
export function soundScore(p: Product): number | null { return p.scores.overall ?? p.scores.soundRate ?? null }
export function has(p: Product, k: string): boolean { const f = p.features[k]; return !!f && f.has === true }

export type CatStats = {
  n: number; priceMin: number | null; priceMax: number | null; priceMedian: number | null
  avg: Record<string, number>; coverage: Record<string, number>
  rankOf: (p: Product, key: string) => number | null // percentile 0..1, 1 = best
}

function median(a: number[]) { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }

export function buildStats(products: Product[]): Record<string, CatStats> {
  const by: Record<string, Product[]> = {}
  for (const p of products) (by[p.cat] ||= []).push(p)
  const out: Record<string, CatStats> = {}
  for (const [cat, list] of Object.entries(by)) {
    const prices = list.map(p => p.price).filter((x): x is number => x != null)
    const values: Record<string, number[]> = {}
    const push = (k: string, v: number | null | undefined) => { if (v != null && !Number.isNaN(v)) (values[k] ||= []).push(v) }
    for (const p of list) {
      for (const [k, v] of Object.entries(p.scores)) push(k, v)
      push('tier', tierScore(p)); push('value', p.gradeScores.gradeValue); push('sound', soundScore(p)); push('battery', p.battery?.max)
      push('price', p.price); push('anc', gradeNum(p.features.anc?.grade)); push('mic', gradeNum(p.features.micGrade?.grade))
    }
    const avg: Record<string, number> = {}; const coverage: Record<string, number> = {}
    const sorted: Record<string, number[]> = {}
    for (const [k, arr] of Object.entries(values)) {
      avg[k] = arr.reduce((a, b) => a + b, 0) / arr.length
      coverage[k] = arr.length / list.length
      sorted[k] = [...arr].sort((a, b) => a - b)
    }
    for (const fk of ['anc', 'multipoint', 'eq', 'gamingMode', 'transparency']) coverage['has_' + fk] = list.filter(p => has(p, fk)).length / list.length
    coverage.ldac = list.filter(p => p.codecs.includes('LDAC')).length / list.length
    out[cat] = {
      n: list.length, priceMin: prices.length ? Math.min(...prices) : null, priceMax: prices.length ? Math.max(...prices) : null,
      priceMedian: median(prices), avg, coverage,
      rankOf(p, key) {
        const v = metric(p, key); const s = sorted[key]
        if (v == null || !s || s.length < 3) return null
        let below = 0; for (const x of s) if (x < v) below++
        return below / (s.length - 1 || 1)
      },
    }
  }
  return out
}

/** Grades like "SS+" or numbers like "9.7" -> 0..12-ish numbers for comparison. */
export function gradeNum(g?: string | null): number | null {
  if (!g) return null
  const n = Number(g)
  if (!Number.isNaN(n)) return n
  const m = g.toUpperCase().match(/^(S{1,3}|[A-F])([+\-]*)/)
  if (!m) return null
  const base: Record<string, number> = { F: 0, E: 1, D: 2, C: 4, B: 6, A: 8, S: 10, SS: 11, SSS: 12 }
  return base[m[1]] + Math.max(-1, Math.min(2, [...m[2]].reduce((a, c) => a + (c === '+' ? 0.34 : -0.34), 0)))
}

export function metric(p: Product, key: string): number | null {
  switch (key) {
    case 'tier': return tierScore(p)
    case 'value': return p.gradeScores.gradeValue ?? null
    case 'sound': return soundScore(p)
    case 'battery': return p.battery?.max ?? null
    case 'price': return p.price
    case 'anc': return gradeNum(p.features.anc?.grade)
    case 'mic': return gradeNum(p.features.micGrade?.grade)
    default: return p.scores[key] ?? null
  }
}

/** Use cases a product plausibly serves, each with the data-backed reason. Never guessed beyond the data. */
export function deriveUseCases(p: Product): { key: string; label: string; why: string }[] {
  const out: { key: string; label: string; why: string }[] = []
  const add = (key: string, label: string, why: string) => { if (!out.some(o => o.key === key)) out.push({ key, label, why }) }
  const needs = (p.specs.find(s => s.key === 'needs')?.list || []).join(' ').toLowerCase()
  if (has(p, 'anc')) add('commute', 'Perjalanan & tempat bising', 'Punya ANC (peredam bising aktif)')
  if (p.cat === 'ows') add('sport', 'Olahraga & tetap waspada', 'Desain open-ear: telinga tetap mendengar sekitar')
  const ip = p.specs.find(s => s.key === 'ip')?.value || ''
  const ipN = Number((ip.match(/IP[X\d](\d)/i) || [])[1])
  if (ipN >= 4) add('sport', 'Olahraga & tetap waspada', `Tahan cipratan/keringat (${ip.toUpperCase()})`)
  const mic = gradeNum(p.features.micGrade?.grade)
  if (mic != null && mic >= 8) add('calls', 'Telepon & meeting', `Nilai mic dari reviewer: ${p.features.micGrade?.grade}`)
  if (has(p, 'gamingMode') || p.cat === 'gaming') add('gaming', 'Gaming', p.cat === 'gaming' ? 'Headset khusus gaming' : 'Ada mode gaming / latensi rendah')
  if (/mixing|monitor|studio|record/.test(needs) || (p.scores.musicianFit ?? 0) >= 4) add('studio', 'Rekaman & monitoring', needs ? `Disebut cocok untuk: ${needs}` : 'Fit untuk musisi ≥ 4 bintang')
  if (/audiophile|listening/.test(needs) || ((p.cat === 'iem' || p.cat === 'headphone-wired') && (soundScore(p) ?? tierScore(p) ?? 0) >= 8)) add('critical', 'Dengar musik serius', 'Kategori & nilai suara mendukung')
  if (/game/.test(needs)) add('gaming', 'Gaming', `Disebut cocok untuk: ${needs}`)
  if (p.cat === 'soundbar') add('movie', 'Nonton film & TV', 'Soundbar dirancang untuk TV')
  if (p.cat === 'speaker-bt') add('party', 'Kumpul & outdoor', 'Speaker portabel')
  if (p.cat === 'speaker-stereo') add('critical', 'Dengar musik serius', 'Speaker stereo untuk ruangan')
  if (p.cat === 'mic' || p.cat === 'mic-clip' || p.cat === 'soundcard') add('creator', 'Konten & rekaman suara', 'Perangkat rekam')
  if (['tws', 'tws-half', 'earbuds-wired'].includes(p.cat)) add('daily', 'Harian & santai', 'Ringkas, mudah dibawa')
  return out
}

export const USE_LABELS: Record<string, string> = {
  commute: 'Perjalanan & tempat bising', sport: 'Olahraga', calls: 'Telepon & meeting', gaming: 'Gaming', studio: 'Rekaman & monitoring',
  critical: 'Dengar musik serius', movie: 'Film & TV', party: 'Kumpul & outdoor', creator: 'Konten & rekaman', daily: 'Harian & santai',
}

type Ctx = { catalog: Catalog | null; error: string | null; byId: Map<string, Product>; cats: Map<string, Category>; stats: Record<string, CatStats> }
const CatalogCtx = createContext<Ctx>({ catalog: null, error: null, byId: new Map(), cats: new Map(), stats: {} })

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    const load = (attempt = 0) => fetch('/api/catalog').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .then(d => alive && setCatalog(d))
      .catch(() => { if (attempt < 4) setTimeout(() => load(attempt + 1), 1500 * (attempt + 1)); else if (alive) setError('Katalog gagal dimuat. Coba muat ulang halaman.') })
    load()
    return () => { alive = false }
  }, [])
  const value = useMemo<Ctx>(() => {
    if (!catalog) return { catalog, error, byId: new Map(), cats: new Map(), stats: {} }
    return { catalog, error, byId: new Map(catalog.products.map(p => [p.id, p])), cats: new Map(catalog.categories.map(c => [c.key, c])), stats: buildStats(catalog.products) }
  }, [catalog, error])
  return <CatalogCtx.Provider value={value}>{children}</CatalogCtx.Provider>
}
export const useCatalog = () => useContext(CatalogCtx)

/** Compare tray stored in localStorage, shared across pages. */
const KEY = 'rd-compare'
type CompareCtx = { ids: string[]; toggle: (id: string) => void; clear: () => void; set: (ids: string[]) => void }
const CmpCtx = createContext<CompareCtx>({ ids: [], toggle: () => {}, clear: () => {}, set: () => {} })
export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(ids)) }, [ids])
  const v = useMemo<CompareCtx>(() => ({
    ids,
    toggle: id => setIds(cur => cur.includes(id) ? cur.filter(x => x !== id) : cur.length >= 4 ? [...cur.slice(1), id] : [...cur, id]),
    clear: () => setIds([]),
    set: next => setIds(next.slice(0, 4)),
  }), [ids])
  return <CmpCtx.Provider value={v}>{children}</CmpCtx.Provider>
}
export const useCompare = () => useContext(CmpCtx)
