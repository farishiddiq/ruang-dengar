export type Feature = { has: boolean | 'partial' | null; grade?: string | null; detail?: string | null }
export type Spec = { key?: string; label: string; value: string; list?: string[] }
export type Product = {
  id: string; cat: string; name: string; brand: string; isNew: boolean; order: number
  price: number | null; priceNote: string | null
  links: { tokopedia?: string; shopee?: string; tiktok?: string; video?: string }
  resources: { label: string; url: string; kind: string }[]
  grades: Record<string, string>; gradeScores: Record<string, number>
  scores: Record<string, number>
  features: Record<string, Feature>
  codecs: string[]
  battery: { text: string; single?: number; max?: number; withCase?: number | null } | null
  driver: { text: string; types: string[] } | null
  impedance: { ohm?: number | null; db?: number | null; text: string | null } | null
  signature: { text: string; tags: string[] } | null
  specs: Spec[]
  back?: 'open' | 'closed' | 'semi-open' | null
  wear?: string | null
  plugs?: string[]
  conn?: { wireless: boolean; wired: boolean }
}
export type Category = { key: string; label: string; group: string; conn: string; sheet: string; count: number }
export type Catalog = {
  generatedAt: string; products: Product[]; categories: Category[]
  source: { sheetId: string; sheetUrl: string; loadedFrom: string }
}
