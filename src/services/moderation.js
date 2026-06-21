import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase'

function contentRef(targetType, targetId) {
  return doc(db, targetType === 'comment' ? 'comments' : 'posts', targetId)
}

async function getContentContext(targetType, targetId) {
  if (!targetType || !targetId) return null
  const snap = await getDoc(contentRef(targetType, targetId))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

function reportWithContext(report, context) {
  return {
    ...report,
    target: context,
    targetAuthorId: context?.authorId ?? null,
    targetAuthorPseudonym: context?.authorPseudonym ?? '',
    targetTitle: context?.title ?? context?.postTitle ?? '',
    targetBody: context?.body ?? '',
    forumId: report.forumId ?? context?.forumId ?? null,
    forumSlug: report.forumSlug ?? context?.forumSlug ?? null,
    postId: report.postId ?? context?.postId ?? (report.targetType === 'post' ? report.targetId : null),
  }
}

export async function createReport({
  reporterId,
  reporterPseudonym = '',
  targetType,
  targetId,
  forumId = null,
  forumSlug = null,
  postId = null,
  reason,
  details = '',
}) {
  const data = {
    reporterId,
    reporterPseudonym,
    targetType,
    targetId,
    forumId,
    forumSlug,
    postId,
    reason,
    details: details.trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
    reviewedBy: null,
    reviewedAt: null,
  }
  const ref = await addDoc(collection(db, 'reports'), data)
  return { id: ref.id, ...data }
}

export async function getReports() {
  const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  const reports = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  const hydrated = await Promise.all(reports.map(async report => {
    const context = await getContentContext(report.targetType, report.targetId)
    return reportWithContext(report, context)
  }))
  return hydrated
}

export async function getPendingReports() {
  const q = query(collection(db, 'reports'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  const reports = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  return Promise.all(reports.map(async report => reportWithContext(report, await getContentContext(report.targetType, report.targetId))))
}

export async function dismissReport(reportId, reviewedBy, note = '') {
  await updateDoc(doc(db, 'reports', reportId), {
    status: 'ignored',
    action: 'ignore',
    note,
    reviewedBy,
    reviewedAt: serverTimestamp(),
  })
}

export async function resolveReport(reportId, { action, reviewedBy, note = '' }) {
  await updateDoc(doc(db, 'reports', reportId), {
    status: 'resolved',
    action,
    note,
    reviewedBy,
    reviewedAt: serverTimestamp(),
  })
}

export async function softRemoveContent(targetType, targetId, removedBy, deletedByRole = 'admin') {
  await updateDoc(contentRef(targetType, targetId), {
    isDeleted: true,
    deletedBy: removedBy,
    deletedByRole,
    deletedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function createWarning({ userId, issuedBy, reason, reportId = null, targetType = null, targetId = null }) {
  const data = {
    userId,
    issuedBy,
    reason,
    reportId,
    targetType,
    targetId,
    createdAt: serverTimestamp(),
  }
  const ref = await addDoc(collection(db, 'warnings'), data)
  return { id: ref.id, ...data }
}

export async function createBan({ userId, issuedBy, reason, reportId = null, targetType = null, targetId = null }) {
  const data = {
    userId,
    issuedBy,
    reason,
    reportId,
    targetType,
    targetId,
    active: true,
    createdAt: serverTimestamp(),
  }
  const ref = await addDoc(collection(db, 'bans'), data)
  await updateDoc(doc(db, 'users', userId), { isBanned: true })
  return { id: ref.id, ...data }
}

export async function logModerationAction({
  action,
  targetType,
  targetId,
  targetUser = null,
  performedBy,
  reportId = null,
  reason = '',
}) {
  const data = {
    action,
    targetType,
    targetId,
    targetUser,
    performedBy,
    reportId,
    reason,
    createdAt: serverTimestamp(),
  }
  const ref = await addDoc(collection(db, 'moderationActions'), data)
  return { id: ref.id, ...data }
}

export async function performReportAction(report, action, adminId, note = '') {
  const targetUser = report.targetAuthorId ?? report.target?.authorId ?? null
  const reason = note || report.reason || ''

  if (action === 'ignore') {
    await dismissReport(report.id, adminId, note)
    await logModerationAction({
      action: 'ignore_report',
      targetType: report.targetType,
      targetId: report.targetId,
      targetUser,
      performedBy: adminId,
      reportId: report.id,
      reason,
    })
    return
  }

  if (action === 'remove' || action === 'remove_warn' || action === 'ban') {
    await softRemoveContent(report.targetType, report.targetId, adminId, 'admin')
  }

  if (action === 'remove_warn' && targetUser) {
    await createWarning({
      userId: targetUser,
      issuedBy: adminId,
      reason,
      reportId: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
    })
  }

  if (action === 'ban' && targetUser) {
    await createBan({
      userId: targetUser,
      issuedBy: adminId,
      reason,
      reportId: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
    })
  }

  await resolveReport(report.id, { action, reviewedBy: adminId, note })
  await logModerationAction({
    action,
    targetType: report.targetType,
    targetId: report.targetId,
    targetUser,
    performedBy: adminId,
    reportId: report.id,
    reason,
  })
}

// Backwards-compatible wrappers for older admin pages.
export const logAction = logModerationAction
export const removePost = (postId, removedBy) => softRemoveContent('post', postId, removedBy, 'admin')
export const removeComment = (commentId, removedBy) => softRemoveContent('comment', commentId, removedBy, 'admin')

export async function addSanction(userId, { type, reason, issuedBy }) {
  if (type === 'ban') return createBan({ userId, issuedBy, reason })
  return createWarning({ userId, issuedBy, reason })
}

export async function getUserSanctions(userId) {
  const warnings = await getDocs(query(collection(db, 'warnings'), where('userId', '==', userId), orderBy('createdAt', 'desc')))
  const bans = await getDocs(query(collection(db, 'bans'), where('userId', '==', userId), orderBy('createdAt', 'desc')))
  return [
    ...warnings.docs.map(d => ({ id: d.id, type: 'warning', ...d.data() })),
    ...bans.docs.map(d => ({ id: d.id, type: 'ban', ...d.data() })),
  ]
}

export async function getUserActionLog(userId) {
  const q = query(collection(db, 'moderationActions'), where('targetUser', '==', userId), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function getAllActionLogs() {
  const q = query(collection(db, 'moderationActions'), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

// Доделување улога на корисник (од админ панелот, без терминал).
// Ја запишува улогата во Firestore профилот. Забелешка: правилата на
// безбедност проверуваат auth claim за дел од дејствата — оние остануваат
// ограничени на claim-backed админ (Cloud Function потребен за целосно).
export async function setUserRole(userId, role, changedBy) {
  if (!['user', 'moderator', 'admin'].includes(role)) {
    throw new Error('Невалидна улога.')
  }
  await updateDoc(doc(db, 'users', userId), { role, roleSetBy: changedBy ?? null })
  // Запис во дневникот на модерација
  try {
    await addDoc(collection(db, 'moderationActions'), {
      type: 'set_role', targetUserId: userId, role, changedBy: changedBy ?? null,
      createdAt: serverTimestamp(),
    })
  } catch {}
}
