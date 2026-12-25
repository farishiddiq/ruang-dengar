export function AudioIcon({ kind, size = 22 }: { kind: string; size?: number }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return <svg viewBox="0 0 24 24" width={size} height={size} {...p} aria-hidden="true">
    {kind === 'home' ? <><path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/></> :
    kind === 'grid' ? <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></> :
    kind === 'search' ? <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></> :
    kind === 'guide' ? <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/></> :
    kind === 'wave' ? <path d="M2 12h4l2-6 4 13 4-15 3 8h3"/> :
    kind === 'compare' ? <><rect x="3" y="5" width="8" height="15" rx="1.8"/><rect x="13" y="5" width="8" height="15" rx="1.8"/><path d="M5 10h4m6 0h4M5 15h4m6 0h4"/></> :
    kind === 'book' ? <><path d="M12 5v15M3 4h4c3 0 5 2 5 3 0-1 2-3 5-3h4v14h-4c-3 0-5 2-5 3-1-1-3-3-5-3H3z"/></> :
    <path d="M4 12h15m-6-6 6 6-6 6"/>}
  </svg>
}

