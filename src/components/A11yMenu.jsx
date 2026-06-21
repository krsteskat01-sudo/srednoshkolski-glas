// A11yMenu — мени за пристапност и јазик во навбарот.
// Содржи: дислексичен режим (toggle) + избор на јазик (MK/EN/SQ).

import { useEffect, useRef, useState } from 'react'
import { usePrefs } from '../services/prefs'

export default function A11yMenu() {
  const { t, lang, setLang, dyslexic, toggleDyslexic, languages } = usePrefs()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    function onClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div className="a11y-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`a11y-btn${(dyslexic || lang !== 'mk') ? ' active' : ''}`}
        onClick={() => setOpen(o => !o)}
        title={t('Пристапност и јазик')}
        aria-label={t('Пристапност и јазик')}
        aria-expanded={open}
      >
        {/* Икона: глобус + „A" за пристапност/јазик */}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" />
        </svg>
      </button>

      {open && (
        <div className="a11y-menu" role="menu">
          {/* Дислексичен режим */}
          <div className="a11y-section-label">{t('Пристапност')}</div>
          <div className="a11y-row">
            <span>
              {t('Дислексичен режим')}
              <span style={{ display: 'block', fontSize: 11, color: 'var(--text-dim)', fontWeight: 400 }}>
                {t('Полесно читање за дислексија')}
              </span>
            </span>
            <button
              type="button"
              className={`pref-switch${dyslexic ? ' on' : ''}`}
              onClick={toggleDyslexic}
              role="switch"
              aria-checked={dyslexic}
              aria-label={t('Дислексичен режим')}
            />
          </div>

          {/* Јазик */}
          <div className="a11y-section-label" style={{ marginTop: 4 }}>{t('Јазик')}</div>
          <div className="lang-options">
            {languages.map(l => (
              <button
                key={l.code}
                type="button"
                className={`lang-option${lang === l.code ? ' active' : ''}`}
                onClick={() => setLang(l.code)}
              >
                <span className="lang-flag">{l.flag}</span>
                <span>{l.label}</span>
                {lang === l.code && (
                  <svg className="lang-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 14, height: 14 }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
