// All Firestore operations for the forums/threads collection.
// Imported by ManageThreads page and Sidebar (for reading forums).

import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'

const FORUMS_COL = 'forums'

// Convert an arbitrary name into a URL-safe slug.
// "General Discussion" → "general-discussion"
export function slugify(name) {
  return name
    .toLowerCase()
    .normalize('NFD')                    // decompose accented chars (е → е)
    .replace(/[̀-ͯ]/g, '')     // strip combining diacritics
    .replace(/[^a-z0-9\s-]/g, '')        // keep alphanum, spaces, hyphens
    .trim()
    .replace(/\s+/g, '-')               // spaces → hyphens
    .replace(/-+/g, '-')                 // collapse double hyphens
}

// Fetch all forums ordered by creation date ascending.
export async function getForums() {
  const q = query(collection(db, FORUMS_COL), orderBy('createdAt', 'asc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

// Return true if a forum with this slug already exists.
// Pass excludeId to ignore the document being edited (for edit flow).
export async function slugExists(slug, excludeId = null) {
  const q = query(collection(db, FORUMS_COL), where('slug', '==', slug))
  const snap = await getDocs(q)
  if (snap.empty) return false
  // When editing, the existing doc with the same slug is fine
  if (excludeId) return snap.docs.some(d => d.id !== excludeId)
  return true
}

// Create a new forum document and return it with its generated id.
export async function createForum({ name, description, slug, createdBy }) {
  const payload = {
    name: name.trim(),
    description: description.trim(),
    slug,
    createdBy,
    createdAt: serverTimestamp(),
    activity: 0,
  }
  const ref = await addDoc(collection(db, FORUMS_COL), payload)
  return { id: ref.id, ...payload, createdAt: new Date() }
}

// Update name and/or description (and optionally slug) of a forum.
export async function updateForum(id, { name, description, slug }) {
  const ref = doc(db, FORUMS_COL, id)
  const updates = { name: name.trim(), description: description.trim() }
  if (slug !== undefined) updates.slug = slug
  await updateDoc(ref, updates)
}

// Permanently delete a forum document.
export async function deleteForum(id) {
  await deleteDoc(doc(db, FORUMS_COL, id))
}

// Fetch a single forum by its slug field. Returns null if not found.
export async function getForumBySlug(slug) {
  const q = query(collection(db, FORUMS_COL), where('slug', '==', slug), limit(1))
  const snap = await getDocs(q)
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() }
}

// Fetch posts that belong to a specific forum slug.
// sortField is the Firestore field to order by; complex sorts (trending) are
// done client-side after fetching because Firestore can't compute weighted scores.
export async function getPostsByForum(forumSlug, { pageSize = 20 } = {}) {
  const q = query(
    collection(db, 'posts'),
    where('forum', '==', forumSlug),
    where('removed', '==', false),
    orderBy('createdAt', 'desc'),
    limit(pageSize),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}
