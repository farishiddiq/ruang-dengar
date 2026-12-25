import { useEffect, useRef, useState } from 'react'
import { BANDS, curveAt } from '../content/signatures'

type Props = {
  gains: Record<string, number>
  compare?: Record<string, number> | null
  active?: string | null
  onBand?: (band: string | null) => void
  analyser?: AnalyserNode | null
  dark?: boolean
  height?: number
  label?: string
  compareLabel?: string
}
const W = 800, PADL = 40, PADR = 12, PADT = 44, PADB = 28, RANGE = 12
const fx = (f: number) => PADL + (Math.log10(f) - Math.log10(20)) / (Math.log10(20000) - Math.log10(20)) * (W - PADL - PADR)

/** Illustrative frequency curve. Bands are chosen by tapping; levels change with the steppers beside it, never by dragging. */
export function Curve({ gains, compare, active, onBand, analyser, dark, height = 320, label = 'Ilustrasi', compareLabel }: Props) {
  // keep labels readable on narrow screens: scale type up and the chart taller as the box shrinks
  const box = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(1)
  useEffect(() => {
    if (!box.current || !('ResizeObserver' in window)) return
    const ro = new ResizeObserver(([e]) => setK(Math.min(2.3, Math.max(1, 720 / Math.max(300, e.contentRect.width)))))
    ro.observe(box.current); return () => ro.disconnect()
  }, [])
  const H = Math.round(height * Math.min(1.5, k))
  const fs = (n: number) => Math.round(n * k)
  const fy = (db: number) => PADT + (RANGE - db) / (2 * RANGE) * (H - PADT - PADB)
  const canvas = useRef<HTMLCanvasElement>(null)
  const ink = dark ? '#ffffff' : '#202522', faint = dark ? '#52615a' : '#dcdcd4', muted = dark ? '#c7cbc2' : '#606862'
  const accent = dark ? '#ffbd8b' : '#a7472f'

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
      ctx.fillStyle = dark ? 'rgba(255,189,139,0.22)' : 'rgba(167,71,47,0.16)'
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

  return <div ref={box} style={{ position: 'relative' }}>
    {analyser && <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />}
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ position: 'relative', overflow: 'visible', fontFamily: 'var(--sans)' }} role="img" aria-label={`Grafik ${label}${compareLabel ? ` dibanding ${compareLabel}` : ''}`}>
      {BANDS.map((b, i) => {
        const x0 = fx(Math.max(20, b.from)), x1 = fx(Math.min(20000, b.to)), on = active === b.key
        return <g key={b.key} onClick={() => onBand?.(b.key)} style={{ cursor: onBand ? 'pointer' : undefined }}>
          <rect x={x0} y={PADT} width={x1 - x0} height={H - PADT - PADB} fill={on ? (dark ? 'rgba(255,189,139,.12)' : 'rgba(167,71,47,.08)') : i % 2 ? (dark ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.025)') : 'transparent'} />
          <text x={(x0 + x1) / 2} y={fs(18)} textAnchor="middle" fontSize={fs(14)} fontWeight={on ? 700 : 500} fill={on ? accent : muted}>{k > 1.4 ? b.label.split(/[s-]/)[0] : b.label}</text>
        </g>
      })}
      {[-12, -6, 0, 6, 12].map(db => <g key={db}>
        <line x1={PADL} x2={W - PADR} y1={fy(db)} y2={fy(db)} stroke={db === 0 ? muted : faint} strokeDasharray={db === 0 ? '0' : '3 5'} strokeWidth={db === 0 ? 1.2 : 1} />
        <text x={PADL - 8} y={fy(db) + 4} textAnchor="end" fontSize={fs(12)} fill={muted}>{db > 0 ? '+' : ''}{db}</text>
      </g>)}
      {(k > 1.4 ? [20, 100, 1000, 10000] : [20, 100, 1000, 10000, 20000]).map(f => <text key={f} x={fx(f)} y={H - 8} textAnchor="middle" fontSize={fs(12)} fill={muted}>{f >= 1000 ? `${f / 1000}k` : f} Hz</text>)}
      {compare && <path d={path(compare)} fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="7 6" />}
      <path d={path(gains)} fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" style={{ transition: 'd .35s ease' }} />
      {onBand && BANDS.map(b => <circle key={b.key} cx={fx(b.center)} cy={fy(gains[b.key] ?? 0)} r={active === b.key ? 9 : 6} fill={active === b.key ? accent : ink} style={{ transition: 'cy .35s ease, r .2s' }} />)}
      <text x={W - PADR} y={PADT + fs(18)} textAnchor="end" fontSize={fs(14)} fontWeight="600" fill={ink}>{label}{compare && compareLabel ? <tspan fill={accent} fontWeight="500">{k > 1.4 ? ` / ${compareLabel}` : `  ·  putus-putus: ${compareLabel}`}</tspan> : null}</text>
    </svg>
  </div>
}
