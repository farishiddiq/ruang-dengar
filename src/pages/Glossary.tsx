import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { Picker, useTitle } from '../components/ui'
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
    <h1 className="h1" style={{ margin: '0 0 16px' }}>Istilah audio, dalam bahasa manusia.</h1>
    <p className="lede">{GLOSSARY.length} istilah. Tiap istilah punya penjelasan sederhana, penjelasan teknis, contoh, dan seberapa penting kamu perlu peduli saat membeli.</p>
    <div className="search" style={{ margin: '24px 0 14px' }}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Cari istilah, misal “ANC” atau “impedansi”" aria-label="Cari istilah" /></div>
    <div className="row gl-tools" style={{ marginBottom: 24, gap: 12 }}>
      <Picker label="Topik" value={group} onChange={setGroup} options={[{ value: '', label: 'Semua' }, ...groups.map(g => ({ value: g, label: g, n: GLOSSARY.filter(t => t.group === g).length }))]} />
      <Picker label="Seberapa penting" value={care} onChange={v => setCare(v as Care | '')} options={[{ value: '', label: 'Semua' }, ...(Object.keys(CARE_LABEL) as Care[]).map(c => ({ value: c, label: CARE_LABEL[c] }))]} />
      <div className="row">
        <div className="toggle"><button className={mode === 'simple' ? 'on' : ''} onClick={() => setMode('simple')}>Singkat</button><button className={mode === 'all' ? 'on' : ''} onClick={() => setMode('all')}>Lengkap</button></div>
      </div>
    </div>
    <div style={{ display: 'grid', gap: 4 }}>
      {list.map(t => <article key={t.id} id={t.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 280px) minmax(0, 1fr)', gap: 24, padding: 'clamp(18px, 3vw, 28px)', background: 'var(--soft)', borderRadius: 'var(--r)', scrollMarginTop: 80 }} className="g-item">
        <div className="stack" style={{ ['--gap' as string]: '8px' }}>
          <h2 className="h2" style={{ fontSize: 'clamp(24px, 2.4vw, 30px)' }}>{t.term}</h2>
          <div className="row"><span className="tag">{t.group}</span><span className={`tag ${t.care === 'penting' ? 'signal' : t.care === 'berguna' ? 'teal' : ''}`}>{CARE_LABEL[t.care]}</span></div>
        </div>
        <div className="stack" style={{ ['--gap' as string]: '12px' }}>
          <p style={{ fontSize: 19, margin: 0 }}>{t.simple}</p>
          {mode === 'all' && <div className="two" style={{ gap: 20 }}>
            <p className="small"><b>Teknisnya:</b> {t.technical}</p>
            <p className="small"><b>Contoh:</b> {t.example}</p>
          </div>}
          <p className="small" style={{ margin: 0, padding: '10px 14px', background: 'var(--mint-100)', borderRadius: 'var(--r)' }}><b>Saat membeli:</b> {t.why}</p>
        </div>
      </article>)}
      {!list.length && <p style={{ padding: '24px 0' }}>Tidak ada istilah yang cocok.</p>}
    </div>
    <style>{`@media (max-width: 720px){ .g-item{ grid-template-columns: 1fr !important; gap: 10px !important; } .gl-tools { display: grid !important; grid-template-columns: 1fr; } }`}</style>
  </div>
}
