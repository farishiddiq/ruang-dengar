import { useEffect, useRef, useState } from 'react'
import { BANDS, curveAt } from '../content/signatures'

type Props = {
  gains: Record<string, number>
  compare?: Record<string, number> | null
  onChange?: (band: string, db: number) => void
  active?: string | null
  onBand?: (band: string | null) => void
  analyser?: AnalyserNode | null
  dark?: boolean
  height?: number
  label?: string
  compareLabel?: string
}
const W = 800, PADL = 40, PADR = 12, PADT = 30, PADB = 28, RANGE = 12
const fx = (f: number) => PADL + (Math.log10(f) - Math.log10(20)) / (Math.log10(20000) - Math.log10(20)) * (W - PADL - PADR)

export function Curve({ gains, compare, onChange, active, onBand, analyser, dark, height = 320, label = 'Ilustrasi', compareLabel }: Props) {
  const H = height
  const fy = (db: number) => PADT + (RANGE - db) / (2 * RANGE) * (H - PADT - PADB)
  const svg = useRef<SVGSVGElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const ink = dark ? '#ece9df' : '#16150f', faint = dark ? '#2d2e27' : '#d8d1c2', muted = dark ? '#8f8b80' : '#6f6a60'

  const path = (g: Record<string, number>) => {
    let d = ''
    for (let i = 0; i <= 160; i++) { const f = 20 * Math.pow(1000, i / 160); d += `${i ? 'L' : 'M'}${fx(f).toFixed(1)} ${fy(curveAt(g, f)).toFixed(1)}` }
    return d
  }

  // live spectrum behind the curve
  useEffect(() => {
    if (!analyser || !canvas.current) return
    const c = canvas.current, ctx = c.getContext('2d')!
    const data = new Uint8Array(analyser.frequencyBinCount)
    const sr = analyser.context.sampleRate
    let raf = 0
    const draw = () => {
      const w = c.width = c.clientWidth * devicePixelRatio, h = c.height = c.clientHeight * devicePixelRatio
      ctx.clearRect(0, 0, w, h)
      analyser.getByteFrequencyData(data)
      ctx.fillStyle = dark ? 'rgba(224,82,29,0.28)' : 'rgba(224,82,29,0.18)'
      const cols = 96
      for (let i = 0; i < cols; i++) {
        const f0 = 20 * Math.pow(1000, i / cols), f1 = 20 * Math.pow(1000, (i + 1) / cols)
        const b0 = Math.floor(f0 / (sr / 2) * data.length), b1 = Math.max(b0 + 1, Math.floor(f1 / (sr / 2) * data.length))
        let m = 0; for (let b = b0; b < b1 && b < data.length; b++) m = Math.max(m, data[b])
        const x0 = fx(f0) / W * w, x1 = fx(f1) / W * w, bh = (m / 255) * (h * (H - PADT - PADB) / H)
        ctx.fillRect(x0 + 1, h - PADB / H * h - bh, Math.max(1, x1 - x0 - 2), bh)
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [analyser, dark, H])

  const toDb = (clientY: number) => {
    const r = svg.current!.getBoundingClientRect()
    const y = (clientY - r.top) / r.height * H
    return Math.max(-RANGE, Math.min(RANGE, Math.round((RANGE - (y - PADT) / (H - PADT - PADB) * 2 * RANGE) * 2) / 2))
  }

  return <div style={{ position: 'relative', userSelect: 'none', touchAction: onChange ? 'none' : 'auto' }}>
    {analyser && <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />}
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ position: 'relative', overflow: 'visible' }} role="img" aria-label={`Grafik ${label}`}
      onPointerMove={e => { if (drag && onChange) onChange(drag, toDb(e.clientY)) }}
      onPointerUp={() => setDrag(null)} onPointerLeave={() => { setDrag(null) }}>
      {BANDS.map((b, i) => {
        const x0 = fx(Math.max(20, b.from)), x1 = fx(Math.min(20000, b.to)), on = active === b.key
        return <g key={b.key} onPointerEnter={() => onBand?.(b.key)} onClick={() => onBand?.(b.key)} style={{ cursor: onBand ? 'pointer' : undefined }}>
          <rect x={x0} y={PADT} width={x1 - x0} height={H - PADT - PADB} fill={on ? (dark ? 'rgba(224,82,29,.12)' : 'rgba(224,82,29,.08)') : i % 2 ? (dark ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.022)') : 'transparent'} />
          <text x={(x0 + x1) / 2} y={18} textAnchor="middle" fontSize="12" fontFamily="var(--mono)" fill={on ? 'var(--signal)' : muted}>{b.label}</text>
        </g>
      })}
      {[-12, -6, 0, 6, 12].map(db => <g key={db}>
        <line x1={PADL} x2={W - PADR} y1={fy(db)} y2={fy(db)} stroke={db === 0 ? muted : faint} strokeDasharray={db === 0 ? '0' : '3 5'} strokeWidth={db === 0 ? 1 : .8} />
        <text x={PADL - 8} y={fy(db) + 4} textAnchor="end" fontSize="11" fontFamily="var(--mono)" fill={muted}>{db > 0 ? '+' : ''}{db}</text>
      </g>)}
      {[20, 100, 1000, 10000, 20000].map(f => <text key={f} x={fx(f)} y={H - 8} textAnchor="middle" fontSize="11" fontFamily="var(--mono)" fill={muted}>{f >= 1000 ? `${f / 1000}k` : f}Hz</text>)}
      {compare && <path d={path(compare)} fill="none" stroke="var(--teal)" strokeWidth="2.5" strokeDasharray="7 6" opacity=".9" />}
      <path d={path(gains)} fill="none" stroke={ink} strokeWidth="3" style={{ transition: 'd .35s ease' }} />
      {onChange && BANDS.map(b => <g key={b.key} style={{ cursor: 'ns-resize' }} onPointerDown={e => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(b.key); onBand?.(b.key) }}>
        <circle cx={fx(b.center)} cy={fy(gains[b.key] ?? 0)} r="22" fill="transparent" />
        <circle cx={fx(b.center)} cy={fy(gains[b.key] ?? 0)} r={drag === b.key ? 10 : 8} fill={active === b.key ? 'var(--signal)' : (dark ? '#12130f' : '#f2efe7')} stroke={active === b.key ? 'var(--signal)' : ink} strokeWidth="2.5" />
      </g>)}
      <text x={W - PADR} y={PADT + 16} textAnchor="end" fontSize="11" fontFamily="var(--mono)" fill={muted}>{label.toUpperCase()}{compare && compareLabel ? ` · - - ${compareLabel.toUpperCase()}` : ''}</text>
    </svg>
  </div>
}
