// MaturaTicker - движечки банер со одбројување до матурата
// Се прикажува под навбарот на сите страни

import { useEffect, useState } from 'react'

// Датум на државната матура (прилагоди ако е поинаку)
// Формат: YYYY-MM-DD - ова е типичниот датум за македонска матура
const MATURA_DATE = new Date('2026-05-25T08:00:00')

function getCountdown() {
  const now  = new Date()
  const diff = MATURA_DATE - now

  if (diff <= 0) return null // матурата помина

  const days    = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours   = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)

  return { days, hours, minutes, seconds }
}

// Еден сегмент: број + единица
function Seg({ n, label }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13, fontWeight: 800 }}>
        {String(n).padStart(2, '0')}
      </span>
      <span style={{ fontSize: 10, opacity: 0.85, fontWeight: 600 }}>{label}</span>
    </span>
  )
}

export default function MaturaTicker() {
  const [cd, setCd] = useState(getCountdown)

  // Ажурирање секоја секунда
  useEffect(() => {
    const id = setInterval(() => setCd(getCountdown()), 1000)
    return () => clearInterval(id)
  }, [])

  if (!cd) return null

  // Текстот кој се повторува во тикерот
  const item = (
    <span className="matura-ticker-item">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 13, height: 13, flexShrink: 0 }}>
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
      </svg>
      Државна матура
      <span style={{ margin: '0 6px', opacity: 0.5 }}>·</span>
      <Seg n={cd.days}    label="ден" />
      <span style={{ opacity: 0.5, margin: '0 3px' }}>:</span>
      <Seg n={cd.hours}   label="час" />
      <span style={{ opacity: 0.5, margin: '0 3px' }}>:</span>
      <Seg n={cd.minutes} label="мин" />
      <span style={{ opacity: 0.5, margin: '0 3px' }}>:</span>
      <Seg n={cd.seconds} label="сек" />
      <span style={{ margin: '0 16px', opacity: 0.4 }}>★</span>
    </span>
  )

  return (
    <div className="matura-ticker" role="marquee" aria-label="Одбројување до матура">
      {/* Го дуплираме содржината за беспрекорно движење */}
      <div className="matura-ticker-inner">
        {Array(8).fill(null).map((_, i) => (
          <span key={i}>{item}</span>
        ))}
      </div>
    </div>
  )
}
