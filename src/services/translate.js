// Превод на корисничка содржина (постови/коментари) на барање — како на Facebook.
// Користи бесплатен MyMemory API (без клуч, работи на статички хостинг).
// Резултатите се кешираат во меморија за да не се повикува повеќепати.

const cache = new Map() // `${target}:${hash}` → преведен текст

// Едноставен хеш за клуч на кешот
function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) | 0 }
  return h
}

// Содржината на платформата е претежно на македонски, па изворот е „mk".
// MyMemory бара ISO кодови, пр. "mk|en" (Autodetect не враќа резултат).
const SOURCE_LANG = 'mk'

export async function translateText(text, targetLang) {
  const clean = String(text || '').trim()
  if (!clean) return ''
  if (targetLang === SOURCE_LANG) return clean
  if (clean.length > 4500) return clean // MyMemory лимит — премногу долго

  const key = `${targetLang}:${hash(clean)}`
  if (cache.has(key)) return cache.get(key)

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${SOURCE_LANG}|${targetLang}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('translate_failed')
  const data = await res.json()

  const translated = data?.responseData?.translatedText
  if (!translated || data?.responseStatus >= 400) throw new Error('translate_failed')

  const result = String(translated)
  cache.set(key, result)
  return result
}
