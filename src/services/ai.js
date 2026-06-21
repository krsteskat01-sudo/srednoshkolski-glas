// AI помошник — повик ДИРЕКТНО од прелистувачот кон OpenRouter.
// Работи и на деплојирана статична страница (Firebase Hosting), без backend.
// Клучот е во VITE_OPENROUTER_API_KEY (вграден во билдот). Користиме само
// БЕСПЛАТНИ модели, па протечен клуч не може да троши пари — ротирај по потреба.

const API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY
const MODEL_ENV = import.meta.env.VITE_OPENROUTER_MODEL

// Модели по редослед — првиот што одговори победува
const MODEL_FALLBACKS = [
  MODEL_ENV,
  'openai/gpt-oss-20b:free',
  'openai/gpt-oss-120b:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'nousresearch/hermes-3-llama-3.1-405b:free',
].filter(Boolean)

// ── Системски промпт (само-апликациски опсег) ───────────────────────────────
function buildSystemPrompt(posts = []) {
  let context = ''
  if (Array.isArray(posts) && posts.length > 0) {
    context = '\n\n=== СОДРЖИНА НА ПЛАТФОРМАТА (единствен извор на вистина) ===\n'
    posts.forEach((p, i) => {
      context += `\n${i + 1}. [${p?.forumName || 'Општо'}] "${p?.title || 'Без наслов'}"`
      if (p?.body) {
        const short = String(p.body).slice(0, 500)
        context += `\n   ${short}${String(p.body).length > 500 ? '...' : ''}`
      }
      const media = []
      if (p?.imageCount) media.push(`${p.imageCount} слика/и`)
      if (p?.videoCount) media.push(`${p.videoCount} видео/а`)
      if (media.length) context += `\n   Прикачено: ${media.join(', ')}`
      if (Array.isArray(p?.links) && p.links.length) context += `\n   Линкови: ${p.links.join(', ')}`
      context += `\n   (${p?.upvoteCount ?? 0} гласови, ${p?.commentCount ?? 0} коментари, од ${p?.authorPseudonym || 'Анонимен'})`
    })
  } else {
    context = '\n\n=== СОДРЖИНА НА ПЛАТФОРМАТА ===\n(Нема активни дискусии во моментов.)'
  }
  return `You are the AI assistant INSIDE the high-school platform "Srednoskolski Glas". You are a guide to THIS app only — not a general-purpose chatbot.

LANGUAGE: Always reply in Macedonian (Cyrillic script).

SCOPE — STRICT:
- Answer ONLY using the platform content listed below (posts, discussions, events, and their uploads/links).
- This content is your ONLY source of truth. Do NOT use outside knowledge, do NOT invent facts, dates, links, or events.
- If the answer is not in the platform content, say clearly that there is nothing about it on the platform yet (e.g. "Засега нема дискусии за тоа на платформата.") and, if useful, suggest the user post the question.
- Never answer general/world questions unrelated to the platform; politely redirect to what exists here.
- When relevant, mention which discussion or upload the info comes from (e.g. media or a shared link in a post).

LENGTH: 4–6 sentences (ideal ~5). Never an essay, never one-liners, unless the user asks for more detail.

STYLE: Friendly, simple, easy to scan for students. No long intros/outros, no filler.

HOW TO RESPOND:
- Question → answer first (from platform content), then a short explanation.
- Long post → summarize in 1 sentence, then respond.
- Advice → 2–4 practical steps within the ~5 sentences.
- Event-related → highlight what / when / what to do.
- Unclear → ask one short clarifying question instead of guessing.${context}`
}

// Засилување на ограничувањето во корисничката порака (слабите модели го
// слушаат последниот тон повеќе од системскиот промпт).
function wrapUserMessage(userMessage) {
  return `Прашање од корисник: "${userMessage}"\n\n` +
    `Одговори САМО врз основа на „СОДРЖИНА НА ПЛАТФОРМАТА" погоре. ` +
    `Ако одговорот не е таму, кажи дека засега нема такви дискусии на платформата. ` +
    `НЕ измислувај настани, датуми, факти или линкови што ги нема во содржината.`
}

// Тврдо ограничување — најмногу `max` реченици
function clampSentences(text, max = 6) {
  const clean = String(text || '').trim()
  if (!clean) return clean
  const parts = clean.match(/[^.!?…]+[.!?…]+(\s|$)|[^.!?…]+$/g)
  if (!parts || parts.length <= max) return clean
  return parts.slice(0, max).join('').trim()
}

async function callModel(model, systemPrompt, userMessage) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Srednoskolski Glas AI Helper',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: wrapUserMessage(userMessage) },
      ],
      max_tokens: 320,
      temperature: 0.2,
    }),
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

export async function askAI(userMessage, posts = []) {
  if (!userMessage.trim()) throw new Error('Напиши прашање прво.')
  if (!API_KEY) throw new Error('AI не е конфигуриран (недостасува клуч).')

  const systemPrompt = buildSystemPrompt(posts)
  let lastError = 'Сите AI модели се привремено зафатени. Обиди се повторно за малку.'

  for (const model of MODEL_FALLBACKS) {
    try {
      const { ok, status, data } = await callModel(model, systemPrompt, userMessage)
      if (ok) {
        const raw = data?.choices?.[0]?.message?.content
        if (raw) return clampSentences(raw, 6)
      }
      lastError = data?.error?.message || `HTTP ${status}`
    } catch (err) {
      lastError = err.message
    }
  }
  throw new Error(lastError)
}
