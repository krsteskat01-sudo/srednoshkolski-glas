// FlyingOwl — мала силуета на був во лет со мавтачки крилја.
// Се користи во позадината (.app-bg). Крилјата се анимираат преку CSS.

export default function FlyingOwl() {
  return (
    <svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* Тело */}
      <ellipse cx="32" cy="28" rx="11" ry="13" fill="currentColor" />
      {/* Глава */}
      <circle cx="32" cy="16" r="9" fill="currentColor" />
      {/* Уши (туфери) */}
      <path d="M25 9 L23 3 L28 7 Z" fill="currentColor" />
      <path d="M39 9 L41 3 L36 7 Z" fill="currentColor" />
      {/* Очи */}
      <circle cx="28.5" cy="15" r="2.6" fill="#fff" />
      <circle cx="35.5" cy="15" r="2.6" fill="#fff" />
      <circle cx="28.8" cy="15.2" r="1.1" fill="#1a1a1a" />
      <circle cx="35.2" cy="15.2" r="1.1" fill="#1a1a1a" />
      {/* Клун */}
      <path d="M30.5 18 L32 21 L33.5 18 Z" fill="#f59e0b" />

      {/* Лево крило (мавта) */}
      <g className="owl-wing owl-wing-l">
        <path d="M22 24 C 10 18 2 22 0 28 C 8 28 16 30 22 32 Z" fill="currentColor" />
      </g>
      {/* Десно крило (мавта) */}
      <g className="owl-wing owl-wing-r">
        <path d="M42 24 C 54 18 62 22 64 28 C 56 28 48 30 42 32 Z" fill="currentColor" />
      </g>

      {/* Нозе */}
      <path d="M29 40 L28 45 M35 40 L36 45" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
