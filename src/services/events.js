// Настани (Event Feed) — секој корисник предлага настан, админ одобрува,
// само одобрените се јавни. Следи го истиот стил како другите db сервиси.

import {
  collection, doc, addDoc, getDocs, updateDoc,
  query, where, orderBy, limit, serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'

const COL = 'events'

// ── Создавање (предлог) ──────────────────────────────────────────────────────
// Се зачувува како 'pending'; не е јавно додека админ не одобри.
export async function submitEvent({ title, description, link, startAt, author }) {
  const cleanTitle = String(title ?? '').trim()
  const cleanDesc  = String(description ?? '').trim()
  const cleanLink  = String(link ?? '').trim()

  if (cleanTitle.length < 3 || cleanTitle.length > 120)
    throw new Error('Насловот мора да има 3–120 карактери.')
  if (!cleanDesc) throw new Error('Описот е задолжителен.')
  if (!cleanLink) throw new Error('Линкот е задолжителен (за проверка).')
  if (!/^https?:\/\/.+\..+/.test(cleanLink))
    throw new Error('Внеси валиден линк (пр. https://...).')
  if (!startAt || isNaN(new Date(startAt).getTime()))
    throw new Error('Внеси валиден датум и време.')

  const start = new Date(startAt)
  if (start.getTime() < Date.now() - 60_000)
    throw new Error('Датумот мора да биде во иднина.')

  const data = {
    title: cleanTitle,
    description: cleanDesc,
    link: cleanLink,
    startAt: start,                       // Firestore го чува како timestamp
    status: 'pending',                    // 'pending' | 'approved' | 'rejected'
    authorId: author.uid,
    authorPseudonym: author.pseudonym ?? 'Анонимен',
    authorSchoolName: author.school ?? '',
    reviewedBy: null,
    reviewedAt: null,
    createdAt: serverTimestamp(),
  }
  const ref = await addDoc(collection(db, COL), data)
  return { id: ref.id, ...data }
}

// ── Јавен фид — само одобрени, претстојни прво ──────────────────────────────
export async function getApprovedEvents() {
  const q = query(
    collection(db, COL),
    where('status', '==', 'approved'),
    orderBy('startAt', 'asc'),
    limit(100),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

// ── Админ: сите предлози (по статус) ────────────────────────────────────────
export async function getEventsByStatus(status = 'pending') {
  const q = query(
    collection(db, COL),
    where('status', '==', status),
    orderBy('createdAt', 'desc'),
    limit(200),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

// ── Админ: одобри / одбиј ───────────────────────────────────────────────────
export async function reviewEvent(eventId, decision, adminUid) {
  if (!['approved', 'rejected'].includes(decision))
    throw new Error('Невалидна одлука.')
  await updateDoc(doc(db, COL, eventId), {
    status: decision,
    reviewedBy: adminUid,
    reviewedAt: serverTimestamp(),
  })
}

// ── Помошници ───────────────────────────────────────────────────────────────

// Претвора Firestore timestamp / Date / string во Date
export function toDate(ts) {
  if (!ts) return null
  if (ts.toDate) return ts.toDate()
  return new Date(ts)
}

// Одбројување до почеток. Враќа { days, hours, minutes, seconds, started }
export function getCountdown(startAt, now = Date.now()) {
  const target = toDate(startAt)?.getTime() ?? 0
  let diff = Math.floor((target - now) / 1000)
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true }
  const days = Math.floor(diff / 86400); diff -= days * 86400
  const hours = Math.floor(diff / 3600); diff -= hours * 3600
  const minutes = Math.floor(diff / 60); diff -= minutes * 60
  return { days, hours, minutes, seconds: diff, started: false }
}

// Генерира линк за Google Calendar за даден настан (1 час времетраење по дефолт)
export function googleCalendarUrl(event, durationMinutes = 60) {
  const start = toDate(event.startAt)
  if (!start) return '#'
  const end = new Date(start.getTime() + durationMinutes * 60_000)
  const fmt = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title || 'Настан',
    dates: `${fmt(start)}/${fmt(end)}`,
    details: `${event.description || ''}\n\n${event.link || ''}`.trim(),
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
