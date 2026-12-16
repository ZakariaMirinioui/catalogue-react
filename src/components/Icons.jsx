// Jeu d'icônes maison : SVG inline, même épaisseur de trait partout.
// Aucune librairie d'icônes, aucun emoji : un seul vocabulaire visuel.
const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
}

export function HeartIcon({ filled = false, size = 18 }) {
  return (
    <svg {...base} width={size} height={size} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20.4 4.8 13.2a4.5 4.5 0 0 1 0-6.4 4.5 4.5 0 0 1 6.4 0l.8.8.8-.8a4.5 4.5 0 0 1 6.4 0 4.5 4.5 0 0 1 0 6.4Z" />
    </svg>
  )
}

export function BagIcon({ size = 18 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M5.6 8h12.8l-.9 11.2a1.6 1.6 0 0 1-1.6 1.5H8.1a1.6 1.6 0 0 1-1.6-1.5L5.6 8Z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </svg>
  )
}

export function SearchIcon({ size = 18 }) {
  return (
    <svg {...base} width={size} height={size}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  )
}

export function StarIcon({ size = 16 }) {
  return (
    <svg {...base} width={size} height={size} fill="currentColor" stroke="none">
      <path d="M12 3.6l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8Z" />
    </svg>
  )
}

export function ChevronLeftIcon({ size = 18 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="m14.5 5-7 7 7 7" />
    </svg>
  )
}

export function ChevronRightIcon({ size = 18 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="m9.5 5 7 7-7 7" />
    </svg>
  )
}

export function ArrowRightIcon({ size = 18 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

export function PlusIcon({ size = 16 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function MinusIcon({ size = 16 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M5 12h14" />
    </svg>
  )
}

export function TrashIcon({ size = 16 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M4 7h16" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6.5 7l.8 12a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.8-12" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  )
}

export function CheckIcon({ size = 16 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  )
}

export function AlertIcon({ size = 16 }) {
  return (
    <svg {...base} width={size} height={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5" />
      <path d="M12 16.5h.01" />
    </svg>
  )
}

export function CloseIcon({ size = 14 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export function LogOutIcon({ size = 16 }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M14 4h3.5A1.5 1.5 0 0 1 19 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </svg>
  )
}

// Marque du projet : une étagère de catalogue dans un carré arrondi.
export function LogoMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3" y="3" width="18" height="18" rx="5.5" fill="var(--accent)" />
      <path
        d="M8 9.5h8M8 12.5h8M8 15.5h5"
        stroke="#fff"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}
