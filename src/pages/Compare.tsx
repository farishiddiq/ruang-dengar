import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Grade, IconX, Term, useTitle } from '../components/ui'
import { fmtIDR, tierOf, useCatalog, useCompare } from '../lib/catalog'
import { compareRows, verdicts } from '../lib/insights'

export default function Compare() {
  useTitle('Bandingkan')
  const { byId, cats, catalog } = useCatalog()
  const { ids: trayIds, set } = useCompare()
  const [sp, setSp] = useSearchParams()
  const urlIds = (sp.get('ids') || '').split(',').filter(id => byId.has(id))
  const ids = urlIds.length ? urlIds : trayIds.filter(id => byId.has(id))
  useEffect(() => { if (urlIds.length && urlIds.join() !== trayIds.join()) set(urlIds) }, [sp.get('ids')])
  const ps = ids.map(id => byId.get(id)!).slice(0, 4)
  const [onlyDiff, setOnlyDiff] = useState(true)
  const [q, setQ] = useState('')
  const setIds = (next: string[]) => { set(next); const n = new URLSearchParams(sp); if (next.length) n.set('ids', next.join(',')); else n.delete('ids'); setSp(n, { replace: true }) }

  const rows = useMemo(() => compareRows(ps), [ids.join()])
  const vds = useMemo(() => verdicts(ps), [ids.join()])
  const sameCat = new Set(ps.map(p => p.cat)).size <= 1
  const suggestions = useMemo(() => {
    if (!q.trim()) {
      // suggest rivals from the first product's category at similar price
      const b = ps[0]; if (!b) return []
      return catalog!.products.filter(p => p.cat === b.cat && !ids.includes(p.id) && p.price && b.price && Math.abs(p.price - b.price) / b.price < 0.35).slice(0, 6)
    }
    const t = q.toLowerCase().split(/\s+/)
    return catalog!.products.filter(p => !ids.includes(p.id) && t.every(x => `${p.name} ${p.brand} ${cats.get(p.cat)?.label}`.toLowerCase().includes(x))).slice(0, 8)
  }, [q, ids.join()])

  const shown = rows.filter(r => !onlyDiff || r.differs || ps.length < 2)
  const groups = [...new Set(shown.map(r => r.group))]
  const big = rows.filter(r => r.differs && r.note && /jelas terasa|Selisih Rp|Beda \d+ jam: terasa|LDAC|butuh DAC|tingkat penuh/.test(r.note)).slice(0, 4)

  return <div className="wrap section-tight">
    <h1 className="h1" style={{ margin: '0 0 12px' }}>{ps.length >= 2 ? 'Bedanya apa, dan bakal terasa nggak?' : 'Bandingkan 2–4 produk.'}</h1>
    <p className="lede" style={{ marginBottom: 24 }}>Tambahkan produk lewat pencarian di bawah, atau tombol + di katalog. Hanya data yang ada di katalog yang ditampilkan.</p>

    <div className="panel" style={{ marginBottom: 28 }}>
      <div className="row" style={{ marginBottom: ps.length ? 14 : 0 }}>
        {ps.map(p => <span key={p.id} className="pill">{p.name}<button onClick={() => setIds(ids.filter(x => x !== p.id))} aria-label={`Hapus ${p.name}`}><IconX /></button></span>)}
      </div>
      {ps.length < 4 && <>
        <input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder={ps.length ? 'Tambah produk… (ketik nama atau merek)' : 'Ketik nama produk, misal “Sony” atau “Buds”'} aria-label="Cari produk untuk dibandingkan" />
        {suggestions.length > 0 && <div style={{ marginTop: 10 }}>
          {!q && ps[0] && <p className="small" style={{ marginBottom: 8 }}>Saran: {cats.get(ps[0].cat)?.label} dengan harga mirip</p>}
          <div className="opts">{suggestions.map(p => <button key={p.id} onClick={() => { setIds([...ids, p.id]); setQ('') }}><span className="tick" style={{ background: 'var(--green)' }}>+</span><span>{p.name}</span><span className="n">{p.price ? fmtIDR(p.price) : ''}</span></button>)}</div>
        </div>}
      </>}
    </div>

    {ps.length >= 2 && <>
      {!sameCat && <p className="notice" style={{ marginBottom: 20 }}>Kamu membandingkan produk dari kategori berbeda ({[...new Set(ps.map(p => cats.get(p.cat)?.label))].join(', ')}). Harga dan fitur tetap bisa dibandingkan, tapi <Term id="tier">tier</Term> dan skor tidak, karena standar penilaian tiap kategori berbeda.</p>}

      {big.length > 0 && <section style={{ marginBottom: 32 }}>
        <h2 className="h2" style={{ marginBottom: 16 }}>Perbedaan yang paling terasa</h2>
        <div className="three">{big.map(r => <div key={r.label} className="panel stack" style={{ ['--gap' as string]: '8px' }}>
          <h3 className="h3">{r.label}</h3>
          <div className="small">{ps.map((p, i) => <div key={p.id}><b>{p.name}:</b> {r.values[i] ?? 'tidak ada data'}</div>)}</div>
          <div className="small" style={{ color: 'var(--green-deep)', fontWeight: 600 }}>{r.note}</div>
        </div>)}</div>
      </section>}

      <div className="row between" style={{ marginBottom: 8 }}>
        <h2 className="h2">Berdampingan</h2>
        <div className="toggle"><button className={onlyDiff ? 'on' : ''} onClick={() => setOnlyDiff(true)}>Yang berbeda</button><button className={onlyDiff ? '' : 'on'} onClick={() => setOnlyDiff(false)}>Semua</button></div>
      </div>
      <div className="cscroll">
        <table className="ctable">
          <thead><tr><th />{ps.map(p => <td key={p.id} style={{ borderBottom: '2px solid var(--forest)' }}>
            <div className="stack" style={{ ['--gap' as string]: '6px' }}>
              <span className="tiny muted">{cats.get(p.cat)?.label}</span>
              <Link to={`/produk/${p.id}`} style={{ fontWeight: 600, fontSize: 17 }}>{p.name}</Link>
              <div className="row" style={{ gap: 6 }}><Grade g={tierOf(p)} /><Grade g={p.grades.gradeValue} /></div>
            </div>
          </td>)}</tr></thead>
          <tbody>
            {groups.map(g => <GroupRows key={g} g={g} rows={shown.filter(r => r.group === g)} n={ps.length} sameCat={sameCat} />)}
          </tbody>
        </table>
      </div>
      {onlyDiff && rows.length > shown.length && <p className="tiny muted" style={{ marginTop: 8 }}>{rows.length - shown.length} baris yang sama disembunyikan.</p>}

      <section className="section-tight">
        <h2 className="h2" style={{ marginBottom: 8 }}>Jadi, pilih yang mana?</h2>
        <p style={{ marginBottom: 18 }}>Tergantung kebutuhanmu. Hanya kebutuhan yang datanya tersedia dan bedanya cukup jelas yang ditampilkan.</p>
        {vds.length ? <div className="three">{vds.map(v => <div key={v.need} className="panel stack" style={{ ['--gap' as string]: '6px' }}>
          <h3 className="h3">{v.need}</h3>
          <Link to={`/produk/${v.winner.id}`} style={{ fontWeight: 600, fontSize: 18 }}>{v.winner.name}</Link>
          <span className="small">{v.why}</span>
        </div>)}</div> : <p className="muted">Produk-produk ini sangat mirip berdasarkan data yang ada. Pilih berdasarkan harga, merek yang kamu percaya, atau ketersediaan.</p>}
      </section>
    </>}
    {ps.length === 1 && <p>Tambahkan satu produk lagi untuk mulai membandingkan.</p>}
    <style>{`.pill { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 6px 0 14px; border-radius: var(--r); background: var(--green); color: #fff; font-weight: 600; } .pill button { width: 30px; height: 30px; border: 0; border-radius: 4px; background: var(--green-deep); color: #fff; }`}</style>
  </div>
}

function GroupRows({ g, rows, n, sameCat }: { g: string; rows: ReturnType<typeof compareRows>; n: number; sameCat: boolean }) {
  return <>
    <tr className="group"><td colSpan={n + 1}>{g}</td></tr>
    {rows.map(r => {
      const nums = r.nums
      let best = -1
      const scoreish = r.group.startsWith('Kualitas') || r.group === 'Penilaian reviewer'
      if (nums && r.differs && (sameCat || !scoreish)) {
        const valid = nums.map((v, i) => ({ v, i })).filter((x): x is { v: number; i: number } => x.v != null)
        if (valid.length >= 2) best = valid.sort((a, b) => r.better === 'low' ? a.v - b.v : b.v - a.v)[0].i
      }
      return <tr key={r.label} className={r.differs ? '' : 'same'}>
        <th>{r.term ? <Term id={r.term}>{r.label}</Term> : r.label}{r.note && <span className="note">{r.note}</span>}</th>
        {r.values.map((v, i) => <td key={i} className={i === best ? 'best' : ''}>{v ?? <span className="muted">—</span>}</td>)}
      </tr>
    })}
  </>
}
