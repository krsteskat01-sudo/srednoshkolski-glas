// SchoolSelect — пребарувачки избор на училиште (combobox).
// Корисникот пишува; ако училиштето е во списокот, веднаш се појавува за избор.
// Ако не е во списокот, внесениот текст се користи како слободен внес.

import { useState, useRef, useEffect } from 'react'
import { SCHOOLS } from '../lib/schools'

export default function SchoolSelect({ value, onChange, placeholder = 'Пребарај или внеси училиште...' }) {
  // Полето го прикажува или избраната вредност или тоа што корисникот го пишува
  const [query, setQuery] = useState(value || '')
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const wrapRef = useRef(null)

  // Ако вредноста се смени однадвор (пр. при вчитување профил), синхронизирај
  useEffect(() => { setQuery(value || '') }, [value])

  // Затвори го паѓачкото мени при клик надвор
  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const q = query.trim().toLowerCase()
  const matches = q
    ? SCHOOLS.filter(s => s.toLowerCase().includes(q)).slice(0, 8)
    : SCHOOLS.slice(0, 8)

  // Точно совпаѓање? (за да знаеме дали внесот е „слободен текст")
  const exactInList = SCHOOLS.some(s => s.toLowerCase() === q)

  function pick(school) {
    setQuery(school)
    onChange(school)
    setOpen(false)
  }

  function handleInput(e) {
    const v = e.target.value
    setQuery(v)
    onChange(v)          // слободниот внес исто се зачувува веднаш
    setOpen(true)
    setHighlight(0)
  }

  function handleKeyDown(e) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { setOpen(true); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(h + 1, matches.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)) }
    else if (e.key === 'Enter' && open && matches[highlight]) { e.preventDefault(); pick(matches[highlight]) }
    else if (e.key === 'Escape') { setOpen(false) }
  }

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <input
        className="form-input"
        type="text"
        value={query}
        placeholder={placeholder}
        onChange={handleInput}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
      />

      {open && (
        <div className="school-dropdown">
          {matches.length > 0 ? (
            matches.map((s, i) => (
              <button
                key={s}
                type="button"
                className={`school-option${i === highlight ? ' highlight' : ''}${value === s ? ' selected' : ''}`}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => pick(s)}
              >
                {value === s && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                    style={{ width: 13, height: 13, flexShrink: 0 }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
                <span>{s}</span>
              </button>
            ))
          ) : (
            <div className="school-option-empty">Нема резултати во списокот</div>
          )}

          {/* Ако внесеното не е во списокот — понуди да се користи како слободен текст */}
          {q && !exactInList && (
            <button type="button" className="school-option school-option-custom" onClick={() => pick(query.trim())}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                style={{ width: 13, height: 13, flexShrink: 0 }}>
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Користи „{query.trim()}"</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
