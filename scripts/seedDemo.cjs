/**
 * seedDemo.cjs — создава демо форуми, дискусии, коментари и корисници.
 * Се третираат како вистински (исти полиња како апликацијата).
 * Сите се означени со demoSeed:true за лесно бришење подоцна.
 *   node scripts/seedDemo.cjs         # seed
 *   node scripts/seedDemo.cjs --clean # избриши demo
 */
const admin = require('firebase-admin')
admin.initializeApp({ credential: admin.credential.cert(require('./serviceAccountKey.json')) })
const db = admin.firestore()
const FV = admin.firestore.FieldValue
const TS = admin.firestore.Timestamp

const OWL = i => `/avatars/owl${i}.svg`
const ago = mins => TS.fromDate(new Date(Date.now() - mins * 60000))

// ── Демо корисници ──────────────────────────────────────────────────────────
const USERS = [
  { id: 'demo_ana',    pseudonym: 'АнаМатура',   school: 'СУГС „Орце Николов" - Скопје',  avatarColor: '#7c3aed', avatar: OWL(1) },
  { id: 'demo_marko',  pseudonym: 'Марко_К',      school: 'Гимназија „Кочо Рацин" - Велес', avatarColor: '#2563eb', avatar: OWL(2) },
  { id: 'demo_elena',  pseudonym: 'ЕленаКодер',   school: 'СУГС „Никола Карев" - Скопје',   avatarColor: '#0891b2', avatar: OWL(3) },
  { id: 'demo_bojan',  pseudonym: 'BojanFizika',  school: 'ДСУ „Искра" - Штип',             avatarColor: '#db2777', avatar: OWL(4) },
  { id: 'demo_sara',   pseudonym: 'sara_xo',      school: 'СУГС „Орце Николов" - Скопје',   avatarColor: '#d97706', avatar: OWL(5) },
  { id: 'demo_ilija',  pseudonym: 'IlijaTech',    school: 'СОУ „Јане Сандански" - Штип',    avatarColor: '#16a34a', avatar: OWL(6) },
]
const U = id => USERS.find(u => u.id === id)

// ── Демо форуми ─────────────────────────────────────────────────────────────
const FORUMS = [
  { slug: 'drzavna-matura', label: 'Државна матура', name: 'Државна матура' },
  { slug: 'fakulteti',      label: 'Факултети и упис', name: 'Факултети и упис' },
  { slug: 'tehnologija-i-programiranje', label: 'Технологија и програмирање', name: 'Технологија и програмирање' },
  { slug: 'pomos-pri-ucenje', label: 'Заедничко учење', name: 'Заедничко учење' },
  { slug: 'zabava-i-kultura', label: 'Забава и култура', name: 'Забава и култура' },
]
const F = slug => FORUMS.find(f => f.slug === slug)

// ── Демо дискусии (+ коментари) ─────────────────────────────────────────────
const POSTS = [
  { forum: 'drzavna-matura', author: 'demo_ana', mins: 90, votes: 24, views: 210,
    title: 'Кога точно почнува пријавувањето за матура 2026?',
    body: 'Слушнав дека роковите се поместени. Дали некој има официјална информација кога е крајниот рок за пријавување и кои предмети се задолжителни оваа година?',
    comments: [
      { author: 'demo_marko', mins: 80, votes: 8, body: 'Пријавувањето е до крајот на февруари. Македонски и математика се задолжителни, плус два изборни.' },
      { author: 'demo_sara',  mins: 70, votes: 3, body: 'Јас ќе земам историја како изборен, полесно е од физика 😅' },
      { author: 'demo_ana',   mins: 60, votes: 2, body: 'Фала! А знае ли некој дали англискиот се брои како изборен?' },
    ] },
  { forum: 'fakulteti', author: 'demo_elena', mins: 240, votes: 31, views: 340,
    title: 'Компјутерски науки на ФИНКИ vs ФЕИТ — што да изберам?',
    body: 'Решавам помеѓу ФИНКИ и ФЕИТ за софтверско инженерство. Кој има искуство со двата? Ме интересира пракса, професори и можности за работа.',
    comments: [
      { author: 'demo_ilija', mins: 220, votes: 12, body: 'ФИНКИ е посилен за чист софтвер, ФЕИТ ако сакаш и хардвер/електроника. Зависи што те влече.' },
      { author: 'demo_marko', mins: 200, votes: 5, body: 'Имам другар на ФИНКИ, вели дека има многу пракса и хакатони. Препорачувам.' },
    ] },
  { forum: 'tehnologija-i-programiranje', author: 'demo_ilija', mins: 360, votes: 18, views: 150,
    title: 'Со кој програмски јазик да почнам како средношколец?',
    body: 'Сакам да научам програмирање но не знам од каде. Python или JavaScript за почеток? Целта ми е веб развој подоцна.',
    comments: [
      { author: 'demo_elena', mins: 340, votes: 9, body: 'Python за основи (полесен синтакс), па JavaScript кога ќе сакаш веб. И двата се одлични за старт.' },
      { author: 'demo_bojan', mins: 300, votes: 2, body: 'Јас почнав со JS директно и ми беше ок. Глатно build нешто мало веднаш.' },
    ] },
  { forum: 'pomos-pri-ucenje', author: 'demo_bojan', mins: 500, votes: 14, views: 120,
    title: 'Како да се подготвам за физика без приватни часови?',
    body: 'Немам можност за инструкции. Кои бесплатни ресурси (YouTube, сајтови) ги препорачувате за физика од 3та година?',
    comments: [
      { author: 'demo_ana', mins: 480, votes: 6, body: 'Khan Academy има одлични видеа, и со титлови. Решавај стари матурски тестови за вежба.' },
    ] },
  { forum: 'zabava-i-kultura', author: 'demo_sara', mins: 720, votes: 27, views: 280,
    title: 'Кои книги ги читавте оваа година што вреди да се препорачаат?',
    body: 'Сакам да читам повеќе во слободно време. Што препорачувате — фикција, биографии, што било што ве оставило впечаток?',
    comments: [
      { author: 'demo_elena', mins: 700, votes: 7, body: 'Препорачувам „1984" од Орвел, и покрај тоа што е стара, актуелна е.' },
      { author: 'demo_marko', mins: 680, votes: 4, body: 'Јас читав „Сапиенс" — менува како гледаш на историјата.' },
      { author: 'demo_bojan', mins: 650, votes: 1, body: 'Било што од Достоевски ако сакаш да размислуваш многу 😄' },
    ] },
]

async function seed() {
  let nUsers = 0, nForums = 0, nPosts = 0, nComments = 0

  // Users
  for (const u of USERS) {
    await db.collection('users').doc(u.id).set({
      pseudonym: u.pseudonym, email: `${u.id}@demo.local`, avatar: u.avatar,
      school: u.school, year: String(1 + Math.floor(Math.random() * 4)),
      role: 'user', sanctions: [], onboardingComplete: true,
      avatarColor: u.avatarColor, demoSeed: true,
      createdAt: ago(60 * 24 * (30 + Math.floor(Math.random() * 120))), // член од пред 1-5 месеци
    }, { merge: true })
    nUsers++
  }

  // Forums
  for (const f of FORUMS) {
    await db.collection('forums').doc(f.slug).set({
      slug: f.slug, label: f.label, name: f.name,
      activityScore: 0, commentCount: 0, isActive: true, type: 'topic',
      demoSeed: true, createdAt: ago(60 * 24 * 90),
    }, { merge: true })
    nForums++
  }

  // Posts + comments
  for (const post of POSTS) {
    const a = U(post.author); const f = F(post.forum)
    const pRef = db.collection('posts').doc()
    await pRef.set({
      id: pRef.id, forumId: f.slug, forumSlug: f.slug, forumName: f.name,
      title: post.title, body: post.body, images: [], hasPoll: false,
      authorId: post.author, authorPseudonym: a.pseudonym, authorAvatarUrl: a.avatar,
      authorSchool: a.school, authorSchoolName: a.school, authorAvatarColor: a.avatarColor,
      attachments: [], embeds: [], links: [], mentions: [],
      commentCount: post.comments.length, upvoteCount: post.votes, viewCount: post.views, score: post.votes,
      isFeatured: false, isPinned: false, isLocked: false, isDeleted: false,
      deletedBy: null, deletedByRole: null, deletedAt: null, editedAt: null, editedBy: null,
      isPublic: true, visibility: 'public', demoSeed: true,
      createdAt: ago(post.mins), updatedAt: ago(post.mins), lastActivityAt: ago(post.comments.length ? post.comments[post.comments.length - 1].mins : post.mins),
    })
    nPosts++
    for (const c of post.comments) {
      const ca = U(c.author)
      const cRef = db.collection('comments').doc()
      await cRef.set({
        id: cRef.id, threadId: pRef.id, postId: pRef.id, postTitle: post.title,
        forumId: f.slug, forumSlug: f.slug, forumName: f.name, parentCommentId: null,
        body: c.body, authorId: c.author, authorPseudonym: ca.pseudonym, authorAvatarUrl: ca.avatar,
        authorSchool: ca.school, authorSchoolName: ca.school, authorAvatarColor: ca.avatarColor,
        attachments: [], embeds: [], links: [], mentions: [],
        upvoteCount: c.votes, score: c.votes,
        isDeleted: false, deletedBy: null, deletedByRole: null, deletedAt: null, editedAt: null, editedBy: null,
        visibility: 'public', demoSeed: true,
        createdAt: ago(c.mins), updatedAt: ago(c.mins),
      })
      nComments++
    }
    // forum activity
    await db.collection('forums').doc(f.slug).set({
      activityScore: FV.increment(post.votes + post.comments.length),
      commentCount: FV.increment(post.comments.length),
    }, { merge: true })
  }

  console.log(`Seeded → users:${nUsers} forums:${nForums} posts:${nPosts} comments:${nComments}`)
}

async function clean() {
  let n = 0
  for (const col of ['comments', 'posts', 'forums', 'users']) {
    const snap = await db.collection(col).where('demoSeed', '==', true).get()
    for (const d of snap.docs) { await d.ref.delete(); n++ }
  }
  console.log('Deleted demo docs:', n)
}

;(process.argv.includes('--clean') ? clean() : seed())
  .then(() => process.exit(0))
  .catch(e => { console.error(e.message); process.exit(1) })
