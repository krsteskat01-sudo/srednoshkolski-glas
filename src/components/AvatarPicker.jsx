// AvatarPicker - компонента за избор на аватар
// Корисникот избира еден од готовите цртани аватари

import { useState } from 'react'

// Сите достапни аватари — 6 бувови во бои на брендот (/public/avatars/).
// Бувот е маскотата на платформата (како роботот на Reddit, но був).
const AVATARS = [
  '/avatars/owl1.svg',
  '/avatars/owl2.svg',
  '/avatars/owl3.svg',
  '/avatars/owl4.svg',
  '/avatars/owl5.svg',
  '/avatars/owl6.svg',
]

// Оваа функција го прикажува еден аватар со можност за избор
function AvatarOption({ src, selected, onClick }) {
  const [hovered, setHovered] = useState(false)

  return (
    <button
      type="button"
      onClick={() => onClick(src)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: 'none',
        border: selected
          ? '3px solid #2563eb'
          : hovered
          ? '3px solid #93c5fd'
          : '3px solid transparent',
        borderRadius: '50%',
        padding: 3,
        cursor: 'pointer',
        transition: 'border-color 0.15s, transform 0.15s',
        transform: hovered && !selected ? 'scale(1.08)' : selected ? 'scale(1.05)' : 'scale(1)',
        outline: 'none',
      }}
    >
      <img
        src={src}
        alt="аватар"
        style={{
          width: 72,
          height: 72,
          borderRadius: '50%',
          display: 'block',
        }}
      />
    </button>
  )
}

// Оваа компонента ја прикажува решетката со сите аватари
export default function AvatarPicker({ selected, onSelect }) {
  return (
    <div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
        gap: 12,
        justifyItems: 'center',
      }}>
        {AVATARS.map(src => (
          <AvatarOption
            key={src}
            src={src}
            selected={selected === src}
            onClick={onSelect}
          />
        ))}
      </div>

      {selected && (
        <p style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'center', marginTop: 10 }}>
          Избран аватар ✓
        </p>
      )}
    </div>
  )
}
