// Кориснички преференци: јазик, дислексичен режим, зум.
// Се чуваат во localStorage и се применуваат на <html> преку data-атрибути.

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { translations, LANGUAGES, DEFAULT_LANG } from '../lib/i18n'

const PrefsContext = createContext(null)

const read = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}

export function PreferencesProvider({ children }) {
  const [lang,     setLang]     = useState(() => read('lang', DEFAULT_LANG))
  const [dyslexic, setDyslexic] = useState(() => read('dyslexic', 'off') === 'on')

  // Применувај ги преференциите на документот
  useEffect(() => {
    const safeLang = LANGUAGES.some(l => l.code === lang) ? lang : DEFAULT_LANG
    document.documentElement.setAttribute('lang', safeLang)
    document.documentElement.setAttribute('data-dyslexic', dyslexic ? 'on' : 'off')
    try {
      localStorage.setItem('lang', safeLang)
      localStorage.setItem('dyslexic', dyslexic ? 'on' : 'off')
    } catch {}
  }, [lang, dyslexic])

  // Функција за преведување: t('key') → текст на тековниот јазик
  const t = useCallback((key, vars) => {
    const dict = translations[lang] || translations[DEFAULT_LANG]
    let str = dict[key] ?? translations[DEFAULT_LANG][key] ?? key
    if (vars) for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, v)
    return str
  }, [lang])

  return (
    <PrefsContext.Provider value={{
      lang, setLang,
      dyslexic, setDyslexic,
      toggleDyslexic: () => setDyslexic(d => !d),
      t, languages: LANGUAGES,
    }}>
      {children}
    </PrefsContext.Provider>
  )
}

export function usePrefs() {
  const ctx = useContext(PrefsContext)
  if (!ctx) throw new Error('usePrefs мора да се користи внатре во PreferencesProvider')
  return ctx
}

// Кратенка само за преведување
export function useT() {
  return usePrefs().t
}
