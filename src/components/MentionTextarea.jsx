import { useEffect, useMemo, useState } from 'react'
import { searchUsersByPseudonym } from '../services/db'

function activeMentionTerm(text, cursor) {
  const before = text.slice(0, cursor)
  const match = before.match(/@([\p{L}\p{N}_-]*)$/u)
  return match ? match[1] : null
}

export default function MentionTextarea({ value, onChange, className, rows = 3, placeholder, autoFocus }) {
  const [cursor, setCursor] = useState(0)
  const [suggestions, setSuggestions] = useState([])
  const term = useMemo(() => activeMentionTerm(value, cursor), [value, cursor])

  useEffect(() => {
    let cancelled = false
    if (term === null) {
      setSuggestions([])
      return undefined
    }
    searchUsersByPseudonym(term).then(users => {
      if (!cancelled) setSuggestions(users)
    }).catch(() => {
      if (!cancelled) setSuggestions([])
    })
    return () => { cancelled = true }
  }, [term])

  function handleSelect(user) {
    const before = value.slice(0, cursor).replace(/@[\p{L}\p{N}_-]*$/u, `@${user.pseudonym} `)
    const after = value.slice(cursor)
    onChange(before + after)
    setSuggestions([])
  }

  return (
    <div style={{ position: 'relative' }}>
      <textarea
        className={className}
        rows={rows}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        onChange={e => {
          setCursor(e.target.selectionStart)
          onChange(e.target.value)
        }}
        onSelect={e => setCursor(e.target.selectionStart)}
        onKeyUp={e => setCursor(e.currentTarget.selectionStart)}
      />
      {suggestions.length > 0 && (
        <div style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '100%',
          zIndex: 20,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          boxShadow: '0 12px 28px rgba(15, 23, 42, .14)',
          overflow: 'hidden',
        }}>
          {suggestions.map(user => (
            <button
              key={user.id}
              type="button"
              onClick={() => handleSelect(user)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                border: 0,
                background: 'transparent',
                color: 'var(--text)',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span className="avatar avatar-xs" style={{ '--av-bg': user.avatarColor || '#7c3aed' }}>
                {(user.pseudonym || '??').slice(0, 2).toUpperCase()}
              </span>
              @{user.pseudonym}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
