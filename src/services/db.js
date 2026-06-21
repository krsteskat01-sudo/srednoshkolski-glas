// Овој фајл содржи сите функции за читање и зачувување податоци во Firebase базата.
// Постови, коментари, гласови - сè поминува низ овде.

import {
  collection, doc,
  getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit,
  serverTimestamp, increment,
  runTransaction, onSnapshot, writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'
import { deleteMedia } from './cloudinary'
import { notifyOnComment } from './notifications'

// Претвора Firebase временска ознака во нормален JavaScript датум
export function tsToDate(ts) {
  if (!ts) return null
  return ts.toDate ? ts.toDate() : new Date(ts)
}

// Бара корисници по псевдоним (за @ споменување)
export async function searchUsersByPseudonym(term) {
  if (!term.trim()) return []
  const snap = await getDocs(query(collection(db, 'users'), orderBy('pseudonym'), limit(50)))
  const lower = term.toLowerCase()
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(u => u.pseudonym?.toLowerCase().startsWith(lower))
    .slice(0, 8)
}

// Ги наоѓа корисниците споменати со @ во текстот
export async function resolveMentions(text = '') {
  // Го наоѓаме секое @некој во текстот
  const matches = String(text).match(/@[\p{L}\p{N}_-]+/gu) ?? []
  const names = [...new Set(matches.map(m => m.slice(1).toLowerCase()))]
  if (names.length === 0) return []

  const snap = await getDocs(query(collection(db, 'users'), orderBy('pseudonym'), limit(200)))
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(u => names.includes(String(u.pseudonym || '').toLowerCase()))
    .map(u => ({ userId: u.id, pseudonym: u.pseudonym }))
}

// ── СЛУШАЊЕ ВО РЕАЛНО ВРЕМЕ ──────────────────────────────────────────────────

// Ги слуша сите јавни постови за почетната страна.
// ВАЖНО: филтерот `visibility == 'public'` мора да биде во самото барање
// за да поминат правилата за гости (Firestore не дозволува листа ако
// барањето не гарантира дека сите документи се јавни).
export function subscribeHomePosts(onUpdate, onError) {
  const q = query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    orderBy('lastActivityAt', 'desc'),
    limit(100),
  )
  return onSnapshot(q, (snapshot) => {
    const posts = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => !p.isDeleted)
    onUpdate(posts)
  }, onError)
}

// Ги слуша постовите за еден форум
export function subscribeForumPosts(forumSlug, onUpdate, onError) {
  const q = query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    orderBy('lastActivityAt', 'desc'),
    limit(200),
  )
  return onSnapshot(q, (snapshot) => {
    const posts = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.forumSlug === forumSlug && !p.isDeleted)
    onUpdate(posts)
  }, onError)
}

// Ги слуша постовите на еден корисник (за профил страна)
export function subscribeUserPosts(authorId, onUpdate, onError) {
  const q = query(collection(db, 'posts'), where('authorId', '==', authorId))
  return onSnapshot(q, (snapshot) => {
    const posts = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt ?? 0)
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt ?? 0)
        return dateB - dateA
      })
    onUpdate(posts)
  }, onError)
}

// ── ЈАВЕН ПРОФИЛ ─────────────────────────────────────────────────────────────

const byNewest = (a, b) => {
  const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt ?? 0)
  const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt ?? 0)
  return dateB - dateA
}

// Го чита јавниот профил на корисник (документ од users).
export async function getUserProfile(userId) {
  const snap = await getDoc(doc(db, 'users', userId))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

// Ги враќа јавните објави + коментари на корисникот и пресметана карма.
// Карма = збир од score-овите на објавите и коментарите (како на Reddit).
export async function getUserContent(userId) {
  // visibility во самото барање — за да поминат правилата и за гости.
  const [postsSnap, commentsSnap] = await Promise.all([
    getDocs(query(collection(db, 'posts'),
      where('authorId', '==', userId), where('visibility', '==', 'public'), limit(100))),
    getDocs(query(collection(db, 'comments'),
      where('authorId', '==', userId), where('visibility', '==', 'public'), limit(100))),
  ])
  const posts = postsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    .filter(p => !p.isDeleted).sort(byNewest)
  const comments = commentsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    .filter(c => !c.isDeleted).sort(byNewest)

  const postKarma = posts.reduce((s, p) => s + (p.score ?? p.upvoteCount ?? 0), 0)
  const commentKarma = comments.reduce((s, c) => s + (c.score ?? c.upvoteCount ?? 0), 0)

  return { posts, comments, karma: postKarma + commentKarma }
}

// Го слуша еден конкретен пост во реално време
export function subscribePost(postId, onUpdate, onError) {
  const ref = doc(db, 'posts', postId)
  return onSnapshot(ref, (snapshot) => {
    if (!snapshot.exists()) {
      onUpdate(null)
      return
    }
    const data = { id: snapshot.id, ...snapshot.data() }
    // Само ако е јавен го прикажуваме
    const isPublic = data.visibility === 'public' || data.isPublic === true
    onUpdate(isPublic ? data : null)
  }, onError)
}

// Ги слуша коментарите за еден пост
export function subscribeComments(postId, onUpdate, onError) {
  const q = query(
    collection(db, 'comments'),
    where('threadId', '==', postId),
    where('visibility', '==', 'public'),
  )
  return onSnapshot(q, (snapshot) => {
    const comments = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(c => !c.isDeleted)
      .sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt ?? 0)
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt ?? 0)
        return dateA - dateB
      })
    onUpdate(comments)
  }, onError)
}

// Ги слуша последните коментари на платформата
export function subscribeRecentComments(onUpdate, onError) {
  const q = query(
    collection(db, 'comments'),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(50),
  )
  return onSnapshot(q, (snapshot) => {
    const comments = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(c => !c.isDeleted)
    onUpdate(comments)
  }, onError)
}

// ── ПОСТОВИ ──────────────────────────────────────────────────────────────────

// Оваа функција го зачувува новиот пост во Firebase базата
export async function createPost({ forumId, forumSlug, forumName, title, body, author, mentions = [], images = [], hasPoll = false }) {
  const cleanTitle = String(title ?? '').trim()
  const cleanBody = String(body ?? '').trim()
  const cleanSlug = String(forumSlug ?? '').trim()
  const cleanForumId = String(forumId ?? cleanSlug).trim()

  if (!cleanForumId || !cleanSlug) throw new Error('Изберете форум и обидете се повторно.')
  if (cleanTitle.length < 3 || cleanTitle.length > 200) throw new Error('Насловот мора да има 3-200 карактери.')
  if (!cleanBody) throw new Error('Содржината е задолжителна.')

  const postRef = doc(collection(db, 'posts'))

  // Ги зачувуваме само безбедните полиња од секоја слика/видео/документ
  const allowedTypes = ['image', 'video', 'raw']
  const cleanImages = images.map(img => ({
    publicId:     img.publicId,
    secureUrl:    img.secureUrl,
    width:        img.width  ?? 0,
    height:       img.height ?? 0,
    format:       img.format ?? '',
    resourceType: allowedTypes.includes(img.resourceType) ? img.resourceType : 'image',
    duration:     img.duration ?? 0,
    fileName:     img.fileName ?? '',
  }))

  const postData = {
    id: postRef.id,
    forumId: cleanForumId,
    forumSlug: cleanSlug,
    forumName: String(forumName ?? '').trim(),
    title: cleanTitle,
    body: cleanBody,
    images: cleanImages,
    hasPoll,
    authorId: author.uid,
    authorPseudonym: author.pseudonym,
    authorAvatarUrl: author.avatarUrl ?? '',
    authorSchool: author.school ?? '',
    authorSchoolName: author.school ?? '',
    authorAvatarColor: author.avatarColor ?? '#7c3aed',
    attachments: [],
    embeds: [],
    links: [],
    mentions,
    commentCount: 0,
    upvoteCount: 0,
    viewCount: 0,
    score: 0,
    isFeatured: false,
    isPinned: false,
    isLocked: false,
    isDeleted: false,
    deletedBy: null,
    deletedByRole: null,
    deletedAt: null,
    editedAt: null,
    editedBy: null,
    isPublic: true,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastActivityAt: serverTimestamp(),
  }

  await setDoc(postRef, postData)

  // Потврдуваме дека постот е зачуван
  const saved = await getDoc(postRef)
  if (!saved.exists()) throw new Error('Постот не е зачуван. Обиди се повторно.')

  // Го зголемуваме бројачот на постови во форумот
  try {
    await updateDoc(doc(db, 'forums', cleanForumId), {
      postCount: increment(1),
      activityScore: increment(1),
      updatedAt: serverTimestamp(),
    })
  } catch {
    // Форумот можеби не постои во базата - тоа е во ред
  }

  return { id: postRef.id, ...saved.data() }
}

// Го зголемува бројачот на прегледи за еден пост
export async function incrementPostView(postId) {
  await updateDoc(doc(db, 'posts', postId), {
    viewCount: increment(1),
    updatedAt: serverTimestamp(),
  })
}

// Го брише постот (само го означува, не го вади од базата)
// Трајно бришење на пост: ги брише и сите негови коментари (каскадно),
// самиот документ од Firestore, и прикачените медиуми од Cloudinary.
export async function deletePost(postId /*, deletedBy, deletedByRole */) {
  const postRef = doc(db, 'posts', postId)

  // 1) Земи ги медиумите пред бришење (за да ги тргнеме од Cloudinary)
  let media = []
  try {
    const snap = await getDoc(postRef)
    if (snap.exists()) media = Array.isArray(snap.data().images) ? snap.data().images : []
  } catch {}

  // 2) Каскадно бриши ги коментарите на постот (на серии од 400)
  try {
    const commentsSnap = await getDocs(query(collection(db, 'comments'), where('threadId', '==', postId)))
    const docs = commentsSnap.docs
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db)
      docs.slice(i, i + 400).forEach(d => batch.delete(d.ref))
      await batch.commit()
    }
  } catch (e) {
    console.warn('Каскадно бришење коментари не успеа целосно:', e?.message)
  }

  // 3) Бриши го самиот пост
  await deleteDoc(postRef)

  // 4) Тргни ги прикачените слики/видеа од Cloudinary (ако е достапно)
  if (media.length) {
    deleteMedia(media).catch(err => console.warn('Бришење медиуми:', err?.message))
  }
}

// Го ажурира текстот на постот
export async function updatePostText(postId, { title, body, editedBy }) {
  await updateDoc(doc(db, 'posts', postId), {
    title: title.trim(),
    body: body.trim(),
    editedAt: serverTimestamp(),
    editedBy: editedBy ?? null,
    updatedAt: serverTimestamp(),
  })
}

// ── КОМЕНТАРИ ────────────────────────────────────────────────────────────────

// Оваа функција го зачувува новиот коментар во Firebase базата
export async function createComment({ threadId, postId, forumId, forumSlug, forumName, postTitle, parentCommentId = null, body, author, mentions = [] }) {
  const targetId = String(threadId ?? postId ?? '').trim()
  const cleanBody = String(body ?? '').trim()

  if (!targetId) throw new Error('Невалиден ID на дискусијата.')
  if (!cleanBody) throw new Error('Коментарот не може да биде празен.')

  const commentRef = doc(collection(db, 'comments'))

  const commentData = {
    id: commentRef.id,
    threadId: targetId,
    postId: targetId,
    postTitle: postTitle ?? '',
    forumId: forumId ?? null,
    forumSlug: forumSlug ?? null,
    forumName: forumName ?? '',
    parentCommentId,
    body: cleanBody,
    authorId: author.uid,
    authorPseudonym: author.pseudonym,
    authorAvatarUrl: author.avatarUrl ?? '',
    authorSchool: author.school ?? '',
    authorSchoolName: author.school ?? '',
    authorAvatarColor: author.avatarColor ?? '#7c3aed',
    attachments: [],
    embeds: [],
    links: [],
    mentions,
    upvoteCount: 0,
    score: 0,
    isDeleted: false,
    deletedBy: null,
    deletedByRole: null,
    deletedAt: null,
    editedAt: null,
    editedBy: null,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  await setDoc(commentRef, commentData)

  const saved = await getDoc(commentRef)
  if (!saved.exists()) throw new Error('Коментарот не е зачуван. Обиди се повторно.')

  // Го зголемуваме бројачот на коментари во постот
  await updateDoc(doc(db, 'posts', targetId), {
    commentCount: increment(1),
    lastActivityAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  // Го зголемуваме и активноста на форумот
  if (forumId) {
    try {
      await updateDoc(doc(db, 'forums', forumId), {
        commentCount: increment(1),
        activityScore: increment(0.5),
        updatedAt: serverTimestamp(),
      })
    } catch {
      // Форумот можеби не постои - тоа е во ред
    }
  }

  // Известувања: автор на постот, автор на родителскиот коментар, спомнати (@)
  try {
    let postAuthorId = null
    const postSnap = await getDoc(doc(db, 'posts', targetId))
    if (postSnap.exists()) postAuthorId = postSnap.data().authorId ?? null

    let parentCommentAuthorId = null
    if (parentCommentId) {
      const pc = await getDoc(doc(db, 'comments', parentCommentId))
      if (pc.exists()) parentCommentAuthorId = pc.data().authorId ?? null
    }

    await notifyOnComment({
      actor: { uid: author.uid, pseudonym: author.pseudonym },
      postAuthorId, parentCommentAuthorId, mentions,
      postId: targetId, forumSlug: forumSlug ?? null,
      commentId: commentRef.id, preview: cleanBody,
    })
  } catch (e) {
    console.warn('Известувања (коментар):', e?.message)
  }

  return { id: commentRef.id, ...saved.data() }
}

// Го ажурира текстот на коментарот
export async function updateCommentText(commentId, { body, editedBy }) {
  await updateDoc(doc(db, 'comments', commentId), {
    body: body.trim(),
    editedAt: serverTimestamp(),
    editedBy: editedBy ?? null,
    updatedAt: serverTimestamp(),
  })
}

// Трајно бришење на коментар од Firestore, заедно со неговите одговори (каскадно).
export async function deleteComment(commentId /*, deletedBy, deletedByRole */) {
  // Најди ги директните одговори на овој коментар и избриши ги исто
  try {
    const repliesSnap = await getDocs(query(collection(db, 'comments'), where('parentCommentId', '==', commentId)))
    const docs = repliesSnap.docs
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db)
      docs.slice(i, i + 400).forEach(d => batch.delete(d.ref))
      await batch.commit()
    }
  } catch (e) {
    console.warn('Бришење одговори не успеа целосно:', e?.message)
  }
  await deleteDoc(doc(db, 'comments', commentId))
}

// ── ГЛАСАЊЕ ──────────────────────────────────────────────────────────────────

// Прави уникатен ID за гласот (userId_post_postId)
function makeVoteId(userId, targetType, targetId) {
  return `${userId}_${targetType}_${targetId}`
}

// Проверуваме дали корисникот веќе гласал
export async function getVote(userId, targetType, targetId) {
  const snap = await getDoc(doc(db, 'votes', makeVoteId(userId, targetType, targetId)))
  if (!snap.exists()) return null
  return snap.data()
}

// Го менува гласот - ако веќе гласал исто го вади, ако гласал спротивно го менува
export async function castVote(userId, targetType, targetId, voteType) {
  const voteRef = doc(db, 'votes', makeVoteId(userId, targetType, targetId))
  const itemRef = doc(db, targetType === 'post' ? 'posts' : 'comments', targetId)

  return await runTransaction(db, async (tx) => {
    const existing = await tx.get(voteRef)

    if (!existing.exists()) {
      // Нема глас - додаваме нов
      tx.set(voteRef, { userId, targetType, targetId, voteType, createdAt: serverTimestamp() })
      if (voteType === 'upvote') {
        tx.update(itemRef, { upvoteCount: increment(1), score: increment(1), updatedAt: serverTimestamp() })
      } else {
        tx.update(itemRef, { upvoteCount: increment(-1), score: increment(-1), updatedAt: serverTimestamp() })
      }
      return voteType
    }

    const prevType = existing.data().voteType

    if (prevType === voteType) {
      // Ист глас - го вадиме (toggle off)
      tx.delete(voteRef)
      if (voteType === 'upvote') {
        tx.update(itemRef, { upvoteCount: increment(-1), score: increment(-1), updatedAt: serverTimestamp() })
      } else {
        tx.update(itemRef, { upvoteCount: increment(1), score: increment(1), updatedAt: serverTimestamp() })
      }
      return null
    }

    // Спротивен глас - го менуваме (±2 на score, ±1 на upvoteCount)
    tx.update(voteRef, { voteType, createdAt: serverTimestamp() })
    if (voteType === 'upvote') {
      tx.update(itemRef, { upvoteCount: increment(2), score: increment(2), updatedAt: serverTimestamp() })
    } else {
      tx.update(itemRef, { upvoteCount: increment(-2), score: increment(-2), updatedAt: serverTimestamp() })
    }
    return voteType
  })
}

// Backwards-compatible wrapper
export async function toggleUpvote(userId, targetType, targetId) {
  const result = await castVote(userId, targetType, targetId, 'upvote')
  return result === 'upvote'
}

// ── РЕАКЦИИ (како Facebook) ───────────────────────────────────────────────────
// Секој корисник има една реакција по пост; може да ја смени или тргне.
// Бројачите се чуваат во `reactionCounts` мапа на самиот пост.

export const REACTION_TYPES = ['like', 'love', 'haha', 'wow', 'sad', 'angry']

// Ја чита тековната реакција на корисникот за даден пост ('like'... | null)
export async function getReaction(userId, postId) {
  const snap = await getDoc(doc(db, 'reactions', `${userId}_${postId}`))
  return snap.exists() ? (snap.data().type ?? null) : null
}

// Поставува/менува/тргнува реакција. Ако се избере истата → се тргнува (toggle).
// Враќа новата реакција ('like'... | null).
export async function setReaction(userId, postId, type) {
  const reactRef = doc(db, 'reactions', `${userId}_${postId}`)
  const postRef  = doc(db, 'posts', postId)

  return await runTransaction(db, async (tx) => {
    const existing = await tx.get(reactRef)
    const prev = existing.exists() ? existing.data().type : null

    if (prev === type) {
      // Иста реакција — toggle off
      tx.delete(reactRef)
      tx.update(postRef, { [`reactionCounts.${type}`]: increment(-1), updatedAt: serverTimestamp() })
      return null
    }

    if (!prev) {
      tx.set(reactRef, { userId, postId, type, createdAt: serverTimestamp() })
      tx.update(postRef, { [`reactionCounts.${type}`]: increment(1), updatedAt: serverTimestamp() })
      return type
    }

    // Менуваме од една во друга реакција
    tx.set(reactRef, { userId, postId, type, createdAt: serverTimestamp() })
    tx.update(postRef, {
      [`reactionCounts.${prev}`]: increment(-1),
      [`reactionCounts.${type}`]: increment(1),
      updatedAt: serverTimestamp(),
    })
    return type
  })
}

// ── СЛЕДЕЊЕ НА ТЕМИ ───────────────────────────────────────────────────────────

// Проверуваме дали корисникот ја следи оваа тема
export async function isThreadFollowed(userId, threadId) {
  const snap = await getDoc(doc(db, 'followedThreads', `${userId}_${threadId}`))
  return snap.exists()
}

// Ја вклучува/исклучува опцијата за следење на тема
export async function toggleThreadFollow(userId, thread) {
  const followRef = doc(db, 'followedThreads', `${userId}_${thread.id}`)

  return await runTransaction(db, async (tx) => {
    const existing = await tx.get(followRef)
    if (existing.exists()) {
      tx.delete(followRef)
      return false
    }
    tx.set(followRef, {
      userId,
      threadId: thread.id,
      forumSlug: thread.forumSlug ?? '',
      followedAt: serverTimestamp(),
    })
    return true
  })
}

// ── ПРИЈАВУВАЊЕ СОДРЖИНА ─────────────────────────────────────────────────────

// Го праќа репортот до администраторите
export async function submitReport({ reporterId, targetType, targetId, reason, details = '' }) {
  const reportData = {
    reporterId,
    targetType,
    targetId,
    reason,
    details,
    status: 'pending',
    createdAt: serverTimestamp(),
    reviewedBy: null,
    reviewedAt: null,
  }
  const ref = await addDoc(collection(db, 'reports'), reportData)
  return { id: ref.id, ...reportData }
}

// Го ажурира статусот на репортот (само за администратори)
export async function reviewReport(reportId, { reviewedBy, status }) {
  await updateDoc(doc(db, 'reports', reportId), {
    status,
    reviewedBy,
    reviewedAt: serverTimestamp(),
  })
}

// ── АНКЕТИ (POLLS) ────────────────────────────────────────────────────────────

// Гласање во анкета — еден корисник може да гласа само еднаш
// Се чува во subcollection: polls/{postId}/votes/{userId}
export async function votePoll(postId, optionIndex, userId) {
  const voteRef  = doc(db, 'polls', postId, 'votes', userId)
  const pollRef  = doc(db, 'polls', postId)

  return await runTransaction(db, async (tx) => {
    const existing = await tx.get(voteRef)

    if (existing.exists()) {
      const prev = existing.data().optionIndex
      if (prev === optionIndex) return null // ист глас - не правиме ништо

      // Менуваме глас: -1 на стариот, +1 на новиот
      tx.update(pollRef, {
        [`options.${prev}.votes`]:        increment(-1),
        [`options.${optionIndex}.votes`]: increment(1),
        totalVotes: increment(0), // totalVotes не се менува
      })
      tx.update(voteRef, { optionIndex, votedAt: serverTimestamp() })
      return optionIndex
    }

    // Прв глас
    tx.update(pollRef, {
      [`options.${optionIndex}.votes`]: increment(1),
      totalVotes: increment(1),
    })
    tx.set(voteRef, { userId, optionIndex, votedAt: serverTimestamp() })
    return optionIndex
  })
}

// Го читаме гласот на корисникот за одредена анкета
export async function getPollVote(postId, userId) {
  if (!userId) return null
  const snap = await getDoc(doc(db, 'polls', postId, 'votes', userId))
  return snap.exists() ? snap.data().optionIndex : null
}

// Ги слушаме резултатите на анкетата во реално време
export function subscribePoll(postId, onUpdate, onError) {
  return onSnapshot(doc(db, 'polls', postId), snap => {
    if (!snap.exists()) { onUpdate(null); return }
    onUpdate({ id: snap.id, ...snap.data() })
  }, onError)
}

// Создава анкета поврзана со пост (се повикува веднаш по createPost)
export async function createPoll(postId, options) {
  const pollData = {
    postId,
    totalVotes: 0,
    options: options.reduce((acc, text, i) => {
      acc[i] = { text, votes: 0 }
      return acc
    }, {}),
    createdAt: serverTimestamp(),
  }
  await setDoc(doc(db, 'polls', postId), pollData)
  return pollData
}

// ── ЗАЧУВАНИ ПОСТОВИ (SAVED) ──────────────────────────────────────────────────

// Проверуваме дали постот е зачуван
export async function isPostSaved(userId, postId) {
  const snap = await getDoc(doc(db, 'savedPosts', `${userId}_${postId}`))
  return snap.exists()
}

// Вклучи/исклучи зачуван пост
export async function toggleSavePost(userId, postId) {
  const ref = doc(db, 'savedPosts', `${userId}_${postId}`)
  return await runTransaction(db, async (tx) => {
    const existing = await tx.get(ref)
    if (existing.exists()) {
      tx.delete(ref)
      return false
    }
    tx.set(ref, { userId, postId, savedAt: serverTimestamp() })
    return true
  })
}

// Ги вчитуваме сите зачувани постови на корисникот
export async function getSavedPosts(userId) {
  const snap = await getDocs(
    query(collection(db, 'savedPosts'), where('userId', '==', userId), orderBy('savedAt', 'desc'))
  )
  const ids = snap.docs.map(d => d.data().postId)
  if (ids.length === 0) return []

  // Ги вчитуваме постовите по ID
  const posts = await Promise.all(
    ids.map(id => getDoc(doc(db, 'posts', id)).then(s => s.exists() ? { id: s.id, ...s.data() } : null))
  )
  return posts.filter(p => p && !p.isDeleted && p.visibility === 'public')
}

// ── ТАБЕЛА НА УЧИЛИШТА (LEADERBOARD) ─────────────────────────────────────────

// Пресметува топ училишта по број на постови и гласови
export async function getSchoolLeaderboard() {
  const snap = await getDocs(query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    orderBy('lastActivityAt', 'desc'),
    limit(500)
  ))
  const posts = snap.docs
    .map(d => d.data())
    .filter(p => !p.isDeleted && p.authorSchoolName)

  const map = {}
  posts.forEach(p => {
    const school = p.authorSchoolName
    if (!map[school]) map[school] = { school, posts: 0, votes: 0 }
    map[school].posts++
    map[school].votes += p.upvoteCount ?? 0
  })

  return Object.values(map)
    .sort((a, b) => (b.posts + b.votes) - (a.posts + a.votes))
    .slice(0, 10)
}
