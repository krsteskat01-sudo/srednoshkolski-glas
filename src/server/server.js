import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import crypto from 'node:crypto'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '.env') })

const app = express()
app.use(cors())
app.use(express.json())

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY
const PORT = Number(process.env.AI_SERVER_PORT || 8787)

// Cloudinary (за потпишано бришење на медиуми)
const CLOUDINARY_CLOUD_NAME  = process.env.CLOUDINARY_CLOUD_NAME  || 'dg6vvmma7'
const CLOUDINARY_API_KEY     = process.env.CLOUDINARY_API_KEY
const CLOUDINARY_API_SECRET  = process.env.CLOUDINARY_API_SECRET

// Models tried in order — first one that responds wins
const MODEL_FALLBACKS = [
  process.env.OPENROUTER_MODEL,
  'openai/gpt-oss-20b:free',
  'openai/gpt-oss-120b:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'nousresearch/hermes-3-llama-3.1-405b:free',
].filter(Boolean)

if (!OPENROUTER_API_KEY) {
  console.warn('[AI server] Missing OPENROUTER_API_KEY in src/server/.env')
}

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

// Reinforce the app-only constraint in the user turn — weak free models obey
// the latest message more than the system prompt.
function wrapUserMessage(userMessage) {
  return `Прашање од корисник: "${userMessage}"\n\n` +
    `Одговори САМО врз основа на „СОДРЖИНА НА ПЛАТФОРМАТА" погоре. ` +
    `Ако одговорот не е таму, кажи дека засега нема такви дискусии на платформата. ` +
    `НЕ измислувај настани, датуми, факти или линкови што ги нема во содржината.`
}

async function callOpenRouter(model, systemPrompt, userMessage, referer) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      'HTTP-Referer': referer || 'http://localhost:5173',
      'X-Title': 'Srednoskolski Glas AI Helper',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: wrapUserMessage(userMessage) },
      ],
      // Enforcement: cap length + low temperature to curb invention.
      max_tokens: 320,
      temperature: 0.2,
    }),
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

// Enforcement layer (2/2): hard backstop — keep at most `max` sentences.
// Models sometimes ignore the prompt's length rule, so we trim in code.
function clampSentences(text, max = 6) {
  const clean = String(text || '').trim()
  if (!clean) return clean
  // Split on sentence enders while keeping the punctuation.
  const parts = clean.match(/[^.!?…]+[.!?…]+(\s|$)|[^.!?…]+$/g)
  if (!parts || parts.length <= max) return clean
  return parts.slice(0, max).join('').trim()
}

app.post('/api/ai', async (req, res) => {
  if (!OPENROUTER_API_KEY) {
    return res.status(500).json({ error: 'Server key not configured' })
  }

  const userMessage = String(req.body?.userMessage || '').trim()
  const posts = Array.isArray(req.body?.posts) ? req.body.posts : []

  if (!userMessage) {
    return res.status(400).json({ error: 'Missing userMessage' })
  }

  const systemPrompt = buildSystemPrompt(posts)
  const referer = req.headers.origin || 'http://localhost:5173'
  let lastError = 'Сите AI модели се привремено зафатени. Обиди се повторно за малку.'

  for (const model of MODEL_FALLBACKS) {
    try {
      const { ok, status, data } = await callOpenRouter(model, systemPrompt, userMessage, referer)

      if (ok) {
        const raw = data?.choices?.[0]?.message?.content
        if (raw) {
          const reply = clampSentences(raw, 6)
          console.log(`[AI server] Responded with model: ${model}`)
          return res.json({ reply })
        }
      }

      // Rate-limited or provider error — try next model
      const errMsg = data?.error?.message || `HTTP ${status}`
      console.warn(`[AI server] ${model} failed: ${errMsg}`)
      lastError = errMsg
    } catch (err) {
      console.warn(`[AI server] ${model} threw: ${err.message}`)
      lastError = err.message
    }
  }

  res.status(503).json({ error: lastError })
})

// ── Потпишано бришење на медиуми од Cloudinary ──────────────────────────────
// Бара CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET во .env. Ако ги нема,
// враќа 200 со skipped:true за да не го прекине бришењето на постот.
async function destroyOne(publicId, resourceType) {
  const timestamp = Math.floor(Date.now() / 1000)
  // Cloudinary потпис: sha1 на сортираните параметри + api_secret
  const toSign = `public_id=${publicId}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`
  const signature = crypto.createHash('sha1').update(toSign).digest('hex')

  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: CLOUDINARY_API_KEY,
    signature,
  })
  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType === 'video' ? 'video' : 'image'}/destroy`
  const res = await fetch(url, { method: 'POST', body: form })
  return res.json().catch(() => ({}))
}

app.post('/api/delete-media', async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : []
  if (items.length === 0) return res.json({ ok: true, skipped: true })

  if (!CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.warn('[delete-media] Cloudinary credentials not set — skipping media deletion')
    return res.json({ ok: true, skipped: true, reason: 'no_credentials' })
  }

  const results = []
  for (const it of items) {
    try {
      results.push(await destroyOne(it.publicId, it.resourceType))
    } catch (err) {
      results.push({ error: err.message })
    }
  }
  res.json({ ok: true, results })
})

app.listen(PORT, () => {
  console.log(`[AI server] Listening on http://localhost:${PORT}`)
})
