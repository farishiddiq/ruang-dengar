import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { useTitle } from '../components/ui'
import { CARE_LABEL, GLOSSARY, type Care } from '../content/glossary'

export default function Glossary() {
  useTitle('Kamus audio')
  const { hash } = useLocation()
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [care, setCare] = useState<Care | ''>('')
  const [mode, setMode] = useState<'simple' | 'all'>('all')
  const groups = [...new Set(GLOSSARY.map(t => t.group))]
  useEffect(() => { if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300) }, [hash])
  const list = useMemo(() => GLOSSARY.filter(t => (!group || t.group === group) && (!care || t.care === care) && (!q || `${t.term} ${t.simple} ${t.technical}`.toLowerCase().includes(q.toLowerCase()))), [q, group, care])
  return <div className="wrap section-tight">
    <div className="eyebrow">Kamus audio · {GLOSSARY.length} istilah</div>
    <h1 className="h1" style={{ margin: '10px 0 12px' }}>Istilah audio, dalam bahasa manusia.</h1>
    <p className="lede">Tiap istilah punya penjelasan sederhana, penjelasan teknis, contoh, dan seberapa penting kamu perlu peduli saat membeli.</p>
    <div className="search" style={{ margin: '24px 0 14px' }}><span aria-hidden="true" style={{ fontSize: 22 }}>⌕</span><input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari istilah, misal “ANC” atau “impedansi”" aria-label="Cari istilah" /></div>
    <div className="row between" style={{ marginBottom: 24 }}>
      <div className="row"><button className={`chip ${!group ? 'on' : ''}`} onClick={() => setGroup('')}>Semua</button>{groups.map(g => <button key={g} className={`chip ${group === g ? 'on' : ''}`} onClick={() => setGroup(group === g ? '' : g)}>{g}</button>)}</div>
      <div className="row">
        <select className="select" value={care} onChange={e => setCare(e.target.value as Care | '')} aria-label="Tingkat kepentingan"><option value="">Semua tingkat</option>{(Object.keys(CARE_LABEL) as Care[]).map(c => <option key={c} value={c}>{CARE_LABEL[c]}</option>)}</select>
        <div className="toggle"><button className={mode === 'simple' ? 'on' : ''} onClick={() => setMode('simple')}>Singkat</button><button className={mode === 'all' ? 'on' : ''} onClick={() => setMode('all')}>Lengkap</button></div>
      </div>
    </div>
    <div style={{ borderTop: '1px solid var(--ink)' }}>
      {list.map(t => <article key={t.id} id={t.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 280px) minmax(0, 1fr)', gap: 24, padding: '24px 0', borderBottom: '1px solid var(--line)', scrollMarginTop: 80 }} className="g-item">
        <div className="stack" style={{ ['--gap' as string]: '8px' }}>
          <h2 className="h2" style={{ fontSize: 30 }}>{t.term}</h2>
          <div className="row"><span className="tag">{t.group}</span><span className={`tag ${t.care === 'penting' ? 'signal' : t.care === 'berguna' ? 'teal' : ''}`}>{CARE_LABEL[t.care]}</span></div>
        </div>
        <div className="stack" style={{ ['--gap' as string]: '12px' }}>
          <p style={{ fontSize: 19, margin: 0 }}>{t.simple}</p>
          {mode === 'all' && <div className="two" style={{ gap: 20 }}>
            <div><div className="eyebrow" style={{ marginBottom: 4 }}>Teknisnya</div><p className="small">{t.technical}</p></div>
            <div><div className="eyebrow" style={{ marginBottom: 4 }}>Contoh</div><p className="small">{t.example}</p></div>
          </div>}
          <p className="small" style={{ margin: 0, color: 'var(--teal)' }}><b>Saat membeli:</b> {t.why}</p>
        </div>
      </article>)}
      {!list.length && <p className="muted" style={{ padding: '24px 0' }}>Tidak ada istilah yang cocok.</p>}
    </div>
    <style>{`@media (max-width: 720px){ .g-item{ grid-template-columns: 1fr !important; gap: 10px !important; } }`}</style>
  </div>
}
