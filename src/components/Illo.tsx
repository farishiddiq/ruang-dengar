// Line-art schematic of each product type. Generic shapes, not pictures of real products.
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
const A = 'var(--signal)'

function Headphone({ open, boom }: { open?: boolean; boom?: boolean }) {
  return <g {...S}>
    <path d="M26 70 V58 a34 34 0 0 1 68 0 V70" />
    <path d="M32 56 a28 28 0 0 1 56 0" strokeOpacity=".35" />
    <rect x="16" y="64" width="20" height="34" rx="9" />
    <rect x="84" y="64" width="20" height="34" rx="9" />
    {open && <g strokeWidth="1.6">{[72, 78, 84, 90].map(y => <path key={y} d={`M88 ${y} h12`} />)}{[72, 78, 84, 90].map(y => <path key={'l' + y} d={`M20 ${y} h12`} />)}</g>}
    {boom && <><path d="M22 92 C 22 108, 44 112, 54 106" /><circle cx="57" cy="104" r="3.5" fill={A} stroke="none" /></>}
    {!open && !boom && <circle cx="94" cy="81" r="3" fill={A} stroke="none" />}
  </g>
}

export const ILLOS: Record<string, () => React.ReactElement> = {
  tws: () => <g {...S}><circle cx="54" cy="48" r="20" /><ellipse cx="36" cy="44" rx="7" ry="9" fill="var(--paper)" /><path d="M64 64 L70 98 a5 5 0 0 0 10 -2 L72 62" /><circle cx="58" cy="44" r="3" fill={A} stroke="none" />
    <g strokeOpacity=".35"><circle cx="84" cy="40" r="14" /><path d="M90 52 l4 22" /></g></g>,
  'tws-half': () => <g {...S}><path d="M40 34 c10 -12 34 -10 38 6 c3 12 -6 22 -16 24 L60 98 a5 5 0 0 1 -10 0 L50 62 c-10 -4 -16 -16 -10 -28z" /><path d="M46 38 h14" strokeOpacity=".5" /><circle cx="66" cy="44" r="3" fill={A} stroke="none" /></g>,
  ows: () => <g {...S}><path d="M44 30 c22 -14 50 0 46 28 c-3 20 -14 30 -22 46" /><circle cx="44" cy="44" r="14" /><circle cx="44" cy="44" r="5" fill={A} stroke="none" /><path d="M26 74 q-8 14 2 26" strokeOpacity=".35" /><path d="M18 70 q-12 20 2 36" strokeOpacity=".2" /></g>,
  iem: () => <g {...S}><path d="M42 30 c18 -8 40 2 42 22 c2 18 -14 30 -32 28 c-14 -2 -22 -12 -24 -24 c-1 -10 4 -22 14 -26z" /><path d="M36 46 l-12 -6 l-3 6 l12 6" /><path d="M70 30 c10 -10 18 -12 22 -6" /><path d="M92 24 C 98 50, 88 80, 70 104" /><circle cx="58" cy="54" r="4" fill={A} stroke="none" /></g>,
  'earbuds-wired': () => <g {...S}><circle cx="50" cy="46" r="20" /><circle cx="50" cy="46" r="11" strokeOpacity=".4" /><path d="M58 64 l6 16" /><path d="M64 80 C 70 96, 80 100, 96 108" /><circle cx="78" cy="96" r="3" fill={A} stroke="none" /></g>,
  'headphone-wireless': () => <Headphone />,
  'headphone-wired': () => <g><Headphone open /><path {...S} d="M26 98 C 26 108, 40 112, 60 112" /></g>,
  gaming: () => <Headphone boom />,
  'dac-dongle': () => <g {...S}><rect x="44" y="46" width="32" height="20" rx="5" /><path d="M44 56 H18" /><path d="M76 56 C 92 56, 96 70, 98 92" /><rect x="12" y="52" width="8" height="8" rx="2" /><circle cx="68" cy="56" r="2.5" fill={A} stroke="none" /></g>,
  'dac-portable': () => <g {...S}><rect x="34" y="28" width="52" height="66" rx="8" /><circle cx="60" cy="58" r="12" /><path d="M60 46 v6" /><path d="M44 84 h8 M58 84 h8" /><circle cx="76" cy="38" r="2.5" fill={A} stroke="none" /></g>,
  'dac-desktop': () => <g {...S}><rect x="14" y="40" width="92" height="38" rx="5" /><circle cx="88" cy="59" r="10" /><path d="M24 54 h26 M24 62 h18" strokeOpacity=".5" /><circle cx="60" cy="59" r="2.5" fill={A} stroke="none" /><path d="M22 78 v6 M98 78 v6" /></g>,
  amp: () => <g {...S}><rect x="14" y="40" width="92" height="38" rx="5" /><circle cx="60" cy="59" r="13" /><path d="M60 47 v8" /><circle cx="28" cy="59" r="4" /><circle cx="92" cy="59" r="2.5" fill={A} stroke="none" /></g>,
  dap: () => <g {...S}><rect x="38" y="18" width="44" height="84" rx="8" /><rect x="44" y="26" width="32" height="40" rx="3" strokeOpacity=".5" /><circle cx="60" cy="82" r="9" /><circle cx="60" cy="82" r="2.5" fill={A} stroke="none" /></g>,
  'speaker-bt': () => <g {...S}><rect x="16" y="40" width="88" height="40" rx="20" /><g strokeOpacity=".45">{[34, 44, 54, 64, 74, 84].map(x => <path key={x} d={`M${x} 48 v24`} />)}</g><circle cx="98" cy="60" r="2.5" fill={A} stroke="none" /></g>,
  'speaker-stereo': () => <g {...S}><rect x="14" y="24" width="38" height="72" rx="4" /><circle cx="33" cy="72" r="12" /><circle cx="33" cy="42" r="5" /><rect x="68" y="24" width="38" height="72" rx="4" /><circle cx="87" cy="72" r="12" /><circle cx="87" cy="42" r="5" /><circle cx="33" cy="72" r="3" fill={A} stroke="none" /></g>,
  soundbar: () => <g {...S}><rect x="8" y="50" width="104" height="22" rx="8" /><g strokeOpacity=".45">{Array.from({ length: 12 }, (_, i) => 18 + i * 7).map(x => <circle key={x} cx={x} cy="61" r="1" />)}</g><path d="M24 36 h72" strokeOpacity=".3" /><circle cx="104" cy="61" r="2.5" fill={A} stroke="none" /></g>,
  mic: () => <g {...S}><rect x="46" y="14" width="28" height="52" rx="14" /><g strokeOpacity=".45">{[26, 34, 42, 50].map(y => <path key={y} d={`M50 ${y} h20`} />)}</g><path d="M38 52 a22 22 0 0 0 44 0" /><path d="M60 74 v22 M44 100 h32" /><circle cx="60" cy="60" r="2.5" fill={A} stroke="none" /></g>,
  'mic-clip': () => <g {...S}><rect x="40" y="34" width="40" height="46" rx="10" /><path d="M48 34 v-10 h24 v10" /><circle cx="60" cy="54" r="7" /><circle cx="60" cy="54" r="2.5" fill={A} stroke="none" /><path d="M86 46 q8 8 0 16 M92 40 q14 14 0 28" strokeOpacity=".4" /></g>,
  soundcard: () => <g {...S}><rect x="16" y="38" width="88" height="44" rx="6" /><circle cx="36" cy="60" r="9" /><circle cx="62" cy="60" r="9" /><circle cx="90" cy="60" r="5" /><circle cx="36" cy="60" r="2.5" fill={A} stroke="none" /></g>,
  eartips: () => <g {...S}><path d="M36 62 c0 -22 48 -22 48 0 c0 6 -6 8 -10 8 H46 c-4 0 -10 -2 -10 -8z" /><path d="M52 70 v24 h16 v-24" /><ellipse cx="60" cy="56" rx="6" ry="3" fill={A} stroke="none" /></g>,
  cable: () => <g {...S}><path d="M20 30 C 60 30, 30 70, 60 70 S 100 70, 96 100" /><rect x="14" y="24" width="10" height="12" rx="2" /><rect x="90" y="98" width="12" height="10" rx="2" /><circle cx="60" cy="70" r="3" fill={A} stroke="none" /></g>,
  charger: () => <g {...S}><rect x="36" y="40" width="48" height="52" rx="8" /><path d="M50 40 v-14 M70 40 v-14" /><path d="M58 58 l-6 12 h10 l-6 12" stroke={A} /></g>,
}

export function Illo({ kind, size = 120, className }: { kind: string; size?: number; className?: string }) {
  const draw = ILLOS[kind] || ILLOS.tws
  return <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden="true">{draw()}</svg>
}
