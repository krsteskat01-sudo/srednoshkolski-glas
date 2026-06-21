// Известувања — кога некој одговара, те спомнува (@) или реагира на твоја објава.
// Се чуваат во колекцијата `notifications`; секое известување има еден примач.

import {
  collection, doc, addDoc, getDocs, updateDoc, writeBatch,
  query, where, orderBy, limit, onSnapshot, serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'

const COL = 'notifications'

// Типови: 'reply' | 'mention' | 'reaction'
// Креира известување (никогаш не известувај се самиот себе).
async function notify({ recipientId, type, actorId, actorPseudonym, postId, forumSlug, commentId = null, preview = '' }) {
  if (!recipientId || recipientId === actorId) return
  try {
    await addDoc(collection(db, COL), {
      recipientId,
      type,
      actorId: actorId ?? null,
      actorPseudonym: actorPseudonym ?? 'Некој',
      postId: postId ?? null,
      forumSlug: forumSlug ?? null,
      commentId,
      preview: String(preview).slice(0, 120),
      read: false,
      createdAt: serverTimestamp(),
    })
  } catch (e) {
    console.warn('Известување не успеа:', e?.message)
  }
}

// Кога е создаден коментар — извести: автор на постот, автор на родителскиот
// коментар, и сите спомнати корисници (@). Без дупликати, без само-известување.
export async function notifyOnComment({ actor, postAuthorId, parentCommentAuthorId, mentions = [], postId, forumSlug, commentId, preview }) {
  const sent = new Set([actor.uid]) // не известувај се себе
  const base = {
    actorId: actor.uid, actorPseudonym: actor.pseudonym,
    postId, forumSlug, commentId, preview,
  }

  // Спомнувања (@) имаат приоритет — тип 'mention'
  for (const m of mentions) {
    const uid = m?.userId
    if (!uid || sent.has(uid)) continue
    sent.add(uid)
    await notify({ ...base, recipientId: uid, type: 'mention' })
  }

  // Одговор на родителски коментар
  if (parentCommentAuthorId && !sent.has(parentCommentAuthorId)) {
    sent.add(parentCommentAuthorId)
    await notify({ ...base, recipientId: parentCommentAuthorId, type: 'reply' })
  }

  // Одговор на самата објава
  if (postAuthorId && !sent.has(postAuthorId)) {
    sent.add(postAuthorId)
    await notify({ ...base, recipientId: postAuthorId, type: 'reply' })
  }
}

// Кога некој реагира на објава — извести го авторот на објавата.
export async function notifyOnReaction({ actor, postAuthorId, postId, forumSlug, preview }) {
  await notify({
    recipientId: postAuthorId, type: 'reaction',
    actorId: actor.uid, actorPseudonym: actor.pseudonym,
    postId, forumSlug, preview,
  })
}

// Слуша во реално време ги известувањата на корисникот (најнови прво).
export function subscribeNotifications(userId, onUpdate, onError) {
  const q = query(
    collection(db, COL),
    where('recipientId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(30),
  )
  return onSnapshot(q, (snap) => {
    onUpdate(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  }, onError)
}

// Означи едно известување како прочитано.
export async function markRead(notifId) {
  try { await updateDoc(doc(db, COL, notifId), { read: true }) } catch {}
}

// Означи ги сите како прочитани.
export async function markAllRead(userId) {
  try {
    const snap = await getDocs(query(
      collection(db, COL),
      where('recipientId', '==', userId),
      where('read', '==', false),
      limit(100),
    ))
    const batch = writeBatch(db)
    snap.docs.forEach(d => batch.update(d.ref, { read: true }))
    await batch.commit()
  } catch (e) {
    console.warn('Означување прочитани:', e?.message)
  }
}
