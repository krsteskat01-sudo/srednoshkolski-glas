// Shared mock post data used by Feed and ForumPostFeed until Firestore is wired.
// Each post has a `forum` field matching the forum slug.

export const MOCK_POSTS = [
  {
    id: 'p1', forum: 'matura',
    title: 'Кои теми најчесто излегуваат на математика за матура?',
    excerpt: 'Се подготвувам за матурата и не знам од каде да почнам. Дали некој ги знае темите кои најчесто се прашуваат на писмениот испит?',
    votes: 47, comments: 23, featured: true, pinned: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    author: { pseudonym: 'АлексМк', school: 'Гимназија', schoolClass: 'a', color: '#7c3aed' },
  },
  {
    id: 'p2', forum: 'ai',
    title: 'ChatGPT vs Claude — кој е подобар за домашни задачи?',
    excerpt: 'Пробував двата AI алатки за помош со есеи и математика. Имам искуства и со двата, ќе споделам детали во коментарите.',
    votes: 34, comments: 41, featured: false, pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    author: { pseudonym: 'Технофан99', school: 'Математичка', schoolClass: 'c', color: '#0ea5e9' },
  },
  {
    id: 'p3', forum: 'uni',
    title: 'Упис на ФИНКИ 2025 — кој е минималниот број бодови?',
    excerpt: 'Знае ли некој колку бодови треба за да се запише на Факултетот за информатички науки и компјутерско инженерство оваа година?',
    votes: 28, comments: 17, featured: true, pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    author: { pseudonym: 'БудучОрце', school: 'Орце Николов', schoolClass: 'b', color: '#22c55e' },
  },
  {
    id: 'p4', forum: 'mental',
    title: 'Совети за справување со стрес пред испити',
    excerpt: 'Секоја испитна сесија ме совладува. Дали некој има совети или техники кои навистина помагаат? Дишење, медитација, нешто друго?',
    votes: 62, comments: 35, featured: false, pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    author: { pseudonym: 'МирнаД', school: 'Гимназија', schoolClass: 'a', color: '#f43f5e' },
  },
  {
    id: 'p5', forum: 'tech',
    title: 'Препорака за лаптоп за програмирање до 600€',
    excerpt: 'Треба ми лаптоп за средно/факултет, главно за Python и веб. Кој е вашиот избор во оваа ценовна класа?',
    votes: 19, comments: 28, featured: false, pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    author: { pseudonym: 'GeekZone', school: 'Математичка', schoolClass: 'c', color: '#f59e0b' },
  },
  {
    id: 'p6', forum: 'lang',
    title: 'Дуолинго навистина ли помага за учење јазик?',
    excerpt: 'Го користам Duolingo за шпански веќе 3 месеци. Дали има подобра алтернатива? Сакам B2 ниво до крај на годината.',
    votes: 15, comments: 12, featured: false, pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    author: { pseudonym: 'Лингвист23', school: 'Јосип Броз', schoolClass: 'd', color: '#8b5cf6' },
  },
  {
    id: 'p7', forum: 'sport',
    title: 'Организираме интерсколска кошаркарска лига — се приклучувате?',
    excerpt: 'Сакаме да организираме турнир помеѓу скопски средни училишта. Потребни ни се 6 тима. Пишете во коментари!',
    votes: 88, comments: 54, featured: true, pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
    author: { pseudonym: 'КошМВП', school: 'Гимназија', schoolClass: 'a', color: '#f97316' },
  },
]
