// TranslateButton — копче „Види превод" што преведува даден текст и го
// прикажува преводот под оригиналот (како Facebook). Се прикажува само
// кога избраниот јазик не е македонски (содржината е претежно на МК).

import { useState } from 'react'
import { usePrefs } from '../services/prefs'
import { translateText } from '../services/translate'

export default function TranslateButton({ text }) {
  const { t, lang } = usePrefs()
  const [translated, setTranslated] = useState(null)
  const [showing, setShowing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  const clean = String(text || '').trim()
  // Нема смисла да нудиме превод на МК (главниот јазик) или за празен текст
  if (lang === 'mk' || !clean) return null

  async function handleClick(e) {
    e.stopPropagation(); e.preventDefault()
    if (showing) { setShowing(false); return }
    if (translated) { setShowing(true); return }
    setLoading(true); setError(false)
    try {
      setTranslated(await translateText(clean, lang))
      setShowing(true)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="translate-block">
      <button type="button" className="translate-btn" onClick={handleClick} disabled={loading}>
        {loading ? t('Преведува...')
          : error ? t('Преводот не успеа')
          : showing ? t('Види оригинал')
          : t('Види превод')}
      </button>
      {showing && translated && (
        <p className="translate-result">
          {translated}
          <span className="translate-tag"> · {t('Преведено')}</span>
        </p>
      )}
    </div>
  )
}
