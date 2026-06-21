/**
 * seedFirestore.js
 * Seeds the Firestore database with the initial forums and mock posts.
 * Run ONCE from the project root:
 *   node scripts/seedFirestore.js
 *
 * Requires scripts/serviceAccountKey.json (never commit this file).
 * Already-existing documents are skipped (merge: true on forums, skip on posts).
 */

import { createRequire } from 'module'
import { fileURLToPath }  from 'url'
import { dirname, join }  from 'path'

const require   = createRequire(import.meta.url)
const __dirname = dirname(fileURLToPath(import.meta.url))

const admin          = require('firebase-admin')
const serviceAccount = require(join(__dirname, 'serviceAccountKey.json'))

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
const db = admin.firestore()

// ── Forum seed data ───────────────────────────────────────────────────────────

const TOPIC_FORUMS = [
  { slug: 'matura',  name: 'Државна матура',         description: 'Подготовка, совети и искуства за државната матура.', color: '#f59e0b', activityScore: 142 },
  { slug: 'uni',     name: 'Факултети и упис',        description: 'Прашања за упис, факултети и студентски живот.',      color: '#22c55e', activityScore: 98  },
  { slug: 'ai',      name: 'Вештачка интелигенција',  description: 'AI алатки, ChatGPT, Claude и технологија на иднината.', color: '#8b5cf6', activityScore: 87  },
  { slug: 'tech',    name: 'Технологија',              description: 'Гаџети, програмирање, препораки за опрема.',          color: '#ec4899', activityScore: 74  },
  { slug: 'lang',    name: 'Странски јазици',          description: 'Учење јазици, сертификати, ресурси.',                 color: '#0ea5e9', activityScore: 61  },
  { slug: 'mental',  name: 'Ментално здравје',         description: 'Стрес, анксиозност, мотивација и добросостојба.',    color: '#10b981', activityScore: 55  },
  { slug: 'sport',   name: 'Спорт',                   description: 'Спортски активности, резултати и тренинзи.',          color: '#f97316', activityScore: 43  },
  { slug: 'general', name: 'Општо',                   description: 'Сè друго — разговори кои не одат во друга категорија.', color: '#6b7280', activityScore: 29 },
]

const SCHOOL_FORUMS = [
  { slug: 'sugs-gimnazija',    name: 'СУГС Гимназија',          city: 'Скопје',   color: '#ef4444' },
  { slug: 'orce-nikolov',      name: 'Орце Николов',            city: 'Скопје',   color: '#3b82f6' },
  { slug: 'matematicka',       name: 'Математичка гимназија',   city: 'Скопје',   color: '#22c55e' },
  { slug: 'josip-broz-tito',   name: 'СУ Јосип Броз Тито',     city: 'Скопје',   color: '#f59e0b' },
  { slug: 'josip-broz-bitola', name: 'СУ Јосип Броз Тито',     city: 'Битола',   color: '#8b5cf6' },
  { slug: 'sv-kliment',        name: 'Св. Климент Охридски',    city: 'Битола',   color: '#06b6d4' },
  { slug: 'sv-naum-ohridski',  name: 'Св. Наум Охридски',      city: 'Охрид',    color: '#10b981' },
  { slug: 'gjorgji-naumov',    name: 'Ѓорги Наумов',            city: 'Куманово', color: '#f43f5e' },
]

// ── Post seed data (the 7 mock posts) ────────────────────────────────────────

const SEED_POSTS = [
  {
    forumSlug: 'matura', forumName: 'Државна матура',
    title: 'Кои теми најчесто излегуваат на математика за матура?',
    body:  'Се подготвувам за матурата и не знам од каде да почнам. Дали некој ги знае темите кои најчесто се прашуваат на писмениот испит? Некои претходни искуства би биле многу корисни.',
    authorPseudonym: 'АлексМк', authorAvatarColor: '#7c3aed',
    upvoteCount: 47, commentCount: 23, isFeatured: true, isPinned: true,
    hoursAgo: 0.58,
  },
  {
    forumSlug: 'ai', forumName: 'Вештачка интелигенција',
    title: 'ChatGPT vs Claude — кој е подобар за домашни задачи?',
    body:  'Пробував двата AI алатки за помош со есеи и математика. Имам искуства и со двата, ќе споделам детали во коментарите. Кого вие го користите?',
    authorPseudonym: 'Технофан99', authorAvatarColor: '#0ea5e9',
    upvoteCount: 34, commentCount: 41, isFeatured: false, isPinned: false,
    hoursAgo: 1.5,
  },
  {
    forumSlug: 'uni', forumName: 'Факултети и упис',
    title: 'Упис на ФИНКИ 2025 — кој е минималниот број бодови?',
    body:  'Знае ли некој колку бодови треба за да се запише на Факултетот за информатички науки и компјутерско инженерство оваа година? Ме интересира и дали постои разлика помеѓу насоките.',
    authorPseudonym: 'БудучОрце', authorAvatarColor: '#22c55e',
    upvoteCount: 28, commentCount: 17, isFeatured: true, isPinned: false,
    hoursAgo: 3,
  },
  {
    forumSlug: 'mental', forumName: 'Ментално здравје',
    title: 'Совети за справување со стрес пред испити',
    body:  'Секоја испитна сесија ме совладува. Дали некој има совети или техники кои навистина помагаат? Дишење, медитација, нешто друго? Би сакал да слушнам конкретни искуства.',
    authorPseudonym: 'МирнаД', authorAvatarColor: '#f43f5e',
    upvoteCount: 62, commentCount: 35, isFeatured: false, isPinned: false,
    hoursAgo: 5,
  },
  {
    forumSlug: 'tech', forumName: 'Технологија',
    title: 'Препорака за лаптоп за програмирање до 600€',
    body:  'Треба ми лаптоп за средно/факултет, главно за Python и веб развој. Кој е вашиот избор во оваа ценовна класа? Дали препорачувате Windows или Linux?',
    authorPseudonym: 'GeekZone', authorAvatarColor: '#f59e0b',
    upvoteCount: 19, commentCount: 28, isFeatured: false, isPinned: false,
    hoursAgo: 8,
  },
  {
    forumSlug: 'lang', forumName: 'Странски јазици',
    title: 'Дуолинго навистина ли помага за учење јазик?',
    body:  'Го користам Duolingo за шпански веќе 3 месеци. Дали има подобра алтернатива? Сакам B2 ниво до крај на годината. Некој пробал Pimsleur или Babbel?',
    authorPseudonym: 'Лингвист23', authorAvatarColor: '#8b5cf6',
    upvoteCount: 15, commentCount: 12, isFeatured: false, isPinned: false,
    hoursAgo: 12,
  },
  {
    forumSlug: 'sport', forumName: 'Спорт',
    title: 'Организираме интерсколска кошаркарска лига — се приклучувате?',
    body:  'Сакаме да организираме турнир помеѓу скопски средни училишта. Потребни ни се 6 тима. Пишете во коментари ако сте заинтересирани. Играме во сала во Центар.',
    authorPseudonym: 'КошМВП', authorAvatarColor: '#f97316',
    upvoteCount: 88, commentCount: 54, isFeatured: true, isPinned: false,
    hoursAgo: 20,
  },
]

// ── Seed functions ────────────────────────────────────────────────────────────

async function seedForums() {
  console.log('\n── Seeding forums ──')
  const batch = db.batch()

  for (const f of TOPIC_FORUMS) {
    const ref = db.collection('forums').doc(f.slug)
    batch.set(ref, {
      id:            f.slug,
      name:          f.name,
      slug:          f.slug,
      description:   f.description,
      type:          'topic',
      city:          null,
      schoolId:      null,
      icon:          null,
      color:         f.color,
      postCount:     0,
      commentCount:  0,
      activityScore: f.activityScore,
      createdBy:     'seed',
      createdAt:     admin.firestore.FieldValue.serverTimestamp(),
      updatedAt:     admin.firestore.FieldValue.serverTimestamp(),
      isActive:      true,
    }, { merge: true })
    console.log(`  ✓ topic forum: ${f.slug}`)
  }

  for (const s of SCHOOL_FORUMS) {
    const ref = db.collection('forums').doc(s.slug)
    batch.set(ref, {
      id:            s.slug,
      name:          s.name,
      slug:          s.slug,
      description:   `Форум за учениците на ${s.name}.`,
      type:          'school',
      city:          s.city,
      schoolId:      s.slug,
      icon:          null,
      color:         s.color,
      postCount:     0,
      commentCount:  0,
      activityScore: 0,
      createdBy:     'seed',
      createdAt:     admin.firestore.FieldValue.serverTimestamp(),
      updatedAt:     admin.firestore.FieldValue.serverTimestamp(),
      isActive:      true,
    }, { merge: true })
    console.log(`  ✓ school forum: ${s.slug} (${s.city})`)
  }

  await batch.commit()
  console.log('Forums seeded.')
}

async function seedPosts() {
  console.log('\n── Seeding posts ──')

  // Check if posts already exist to avoid duplicates
  const existing = await db.collection('posts').limit(1).get()
  if (!existing.empty) {
    console.log('Posts already exist — skipping post seed. Delete the posts collection to re-seed.')
    return
  }

  for (const p of SEED_POSTS) {
    const createdAt = new Date(Date.now() - p.hoursAgo * 3600 * 1000)
    const score     = p.upvoteCount * 2 + p.commentCount - p.hoursAgo * 0.5

    // Look up the forum doc id
    const forumDoc = await db.collection('forums').doc(p.forumSlug).get()
    const forumId  = forumDoc.exists ? p.forumSlug : null

    const ref = await db.collection('posts').add({
      forumId,
      forumSlug:         p.forumSlug,
      forumName:         p.forumName,
      title:             p.title,
      body:              p.body,
      authorId:          'seed',
      authorPseudonym:   p.authorPseudonym,
      authorAvatarColor: p.authorAvatarColor,
      commentCount:      p.commentCount,
      upvoteCount:       p.upvoteCount,
      downvoteCount:     0,
      score,
      isFeatured:        p.isFeatured,
      isPinned:          p.isPinned,
      isLocked:          false,
      isDeleted:         false,
      createdAt,
      updatedAt:         createdAt,
      lastActivityAt:    createdAt,
    })

    // Update forum postCount
    if (forumId) {
      await db.collection('forums').doc(forumId).update({
        postCount:     admin.firestore.FieldValue.increment(1),
        activityScore: admin.firestore.FieldValue.increment(1),
      })
    }

    console.log(`  ✓ post in ${p.forumSlug}: "${p.title.slice(0, 50)}…" (${ref.id})`)
  }

  console.log('Posts seeded.')
}

// ── Run ───────────────────────────────────────────────────────────────────────

async function main() {
  try {
    await seedForums()
    await seedPosts()
    console.log('\n✅ Seed complete. Open Firebase console to verify.')
  } catch (err) {
    console.error('\n❌ Seed failed:', err.message)
    process.exit(1)
  }
  process.exit(0)
}

main()
