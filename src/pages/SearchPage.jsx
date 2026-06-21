// SearchPage - страна за пребарување
// Поддржува и пребарување по текст (?q=...) и филтер по училиште (?school=...)

import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { db } from '../services/firebase'
import Sidebar from '../components/Sidebar'
import { FORUM_COLORS } from '../lib/forumMeta'
import { timeAgo } from '../lib/utils'

// Претвора Firebase датум во нормален датум
function toDate(value) {
  return value?.toDate ? value.toDate() : new Date(value)
}

// Го означува пронајдениот збор со жолта боја
function highlight(text = '', term) {
  if (!term || !term.trim()) return text
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = String(text).split(new RegExp(`(${escaped})`, 'ig'))
  return parts.map((part, i) =>
    part.toLowerCase() === term.toLowerCase()
      ? <mark key={i} style={{ background: '#fef08a', color: '#713f12', padding: '0 2px', borderRadius: 3 }}>{part}</mark>
      : part
  )
}

// Ги вчитуваме сите јавни постови во реално време
function subscribeAllPosts(onUpdate, onError) {
  const q = query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    orderBy('lastActivityAt', 'desc'),
    limit(200),
  )
  return onSnapshot(q, snapshot => {
    onUpdate(snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => !p.isDeleted))
  }, onError)
}

// Проверуваме дали постот е во временскиот период
function matchesDate(post, filter) {
  if (filter === 'all') return true
  const created = toDate(post.createdAt).getTime()
  const now = Date.now()
  const ranges = { today: 86400000, week: 604800000, month: 2678400000, year: 31536000000 }
  return now - created <= ranges[filter]
}

// Ги сортираме резултатите
function sortResults(posts, sort) {
  const copy = [...posts]
  if (sort === 'recent' || sort === 'new') return copy.sort((a, b) => toDate(b.createdAt) - toDate(a.createdAt))
  if (sort === 'featured') return copy.filter(p => p.isFeatured)
  return copy.sort((a, b) => ((b.upvoteCount ?? 0) + (b.commentCount ?? 0)) - ((a.upvoteCount ?? 0) + (a.commentCount ?? 0)))
}

// Картичка за еден резултат од пребарувањето
function SearchResultCard({ post, term }) {
  const forumKey = post.forumSlug ?? 'general'
  const forumColor = FORUM_COLORS[forumKey] ?? FORUM_COLORS.general
  const preview = post.body?.length > 220 ? `${post.body.slice(0, 220)}...` : post.body

  return (
    <article className="post-card reveal visible">
      <div className="post-body" style={{ paddingLeft: 0 }}>
        <div className="post-tags">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 12, background: forumColor.bg, color: forumColor.tx }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: forumColor.dot, flexShrink: 0 }} />
            {post.forumName || forumKey}
          </span>
          {post.isFeatured && <span className="pinned-badge">Истакнато</span>}
          {/* Прикажуваме го училиштето ако е филтрирано по училиште */}
          {post.authorSchoolName && (
            <span className="school-tag school-a">{post.authorSchoolName}</span>
          )}
        </div>
        <h2 className="post-title">
          <Link to={post.forumSlug ? `/p/${post.forumSlug}/${post.id}` : `/post/${post.id}`}>
            {highlight(post.title, term)}
          </Link>
        </h2>
        {preview && <p className="post-excerpt">{highlight(preview, term)}</p>}
        <div className="post-meta-row">
          <div className="post-author">
            {post.authorAvatarUrl
              ? <img src={post.authorAvatarUrl} alt={post.authorPseudonym || ''} style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} />
              : <div className="avatar" style={{ '--av-bg': post.authorAvatarColor || '#7c3aed', width: 24, height: 24, fontSize: 9 }}>{(post.authorPseudonym || '??').slice(0, 2).toUpperCase()}</div>
            }
            <span className="author-name">{post.authorPseudonym || 'Анонимен'}</span>
            <span className="post-time">{timeAgo(post.createdAt)}</span>
          </div>
          <div className="post-stats">
            <span className="stat-item">Коментари {post.commentCount ?? 0}</span>
            <span className="stat-item">↑ {post.upvoteCount ?? 0}</span>
          </div>
        </div>
      </div>
    </article>
  )
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  // ?q= е текст пребарување, ?school= е филтер по училиште
  const schoolFilter = searchParams.get('school') ?? ''
  const qParam = searchParams.get('q') ?? ''

  const [input, setInput] = useState(qParam)

  // Кога некој пристигнува преку Navbar пребарување, го синхронизираме input-от
  useEffect(() => {
    setInput(qParam)
  }, [qParam])
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('popular')
  const [dateFilter, setDateFilter] = useState('all')
  const inputRef = useRef(null)

  // Ги вчитуваме сите постови еднаш
  useEffect(() => {
    if (!schoolFilter) inputRef.current?.focus()
    const unsubscribe = subscribeAllPosts(
      data => { setPosts(data); setLoading(false) },
      () => { setError('Не може да се пребарува во моментов.'); setLoading(false) }
    )
    return unsubscribe
  }, [])

  // Го ажурираме URL-то кога корисникот пишува (само за текст пребарување)
  useEffect(() => {
    if (schoolFilter) return // не менуваме URL кога е школски филтер
    const id = window.setTimeout(() => {
      setSearchParams(input.trim() ? { q: input.trim() } : {})
    }, 150)
    return () => window.clearTimeout(id)
  }, [input, setSearchParams, schoolFilter])

  // Ги филтрираме и сортираме резултатите
  let results = null

  if (schoolFilter) {
    // Режим: прикажи ги сите дискусии од ова училиште
    results = sortResults(
      posts.filter(p => {
        const school = p.authorSchoolName || p.authorSchool || ''
        return school === schoolFilter
      }),
      sort
    )
  } else if (input.trim()) {
    // Режим: пребарување по текст
    const term = input.trim().toLowerCase()
    const filtered = posts.filter(p =>
      matchesDate(p, dateFilter) &&
      (p.title?.toLowerCase().includes(term) || p.body?.toLowerCase().includes(term))
    )
    results = sortResults(filtered, sort)
  }

  return (
    <div className="page">
      <Sidebar onNewPost={() => {}} />
      <main className="feed">
        <div style={{ marginBottom: 20 }}>
          {/* Наслов - различен во зависност дали е школски филтер */}
          {schoolFilter ? (
            <div style={{ marginBottom: 12 }}>
              <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 4, letterSpacing: '-.3px' }}>
                {schoolFilter}
              </h1>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Дискусии од учениците на ова училиште
              </p>
            </div>
          ) : (
            <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 12, letterSpacing: '-.3px' }}>
              Пребарај дискусии
            </h1>
          )}

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Пребарувачко поле - скриено кога е школски филтер */}
            {!schoolFilter && (
              <div className="search-wrap" style={{ flex: 1, minWidth: 220 }}>
                <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                <input
                  ref={inputRef}
                  className="search-input"
                  style={{ borderRadius: 'var(--r)', width: '100%' }}
                  type="text"
                  placeholder="Пребарај по наслов или содржина..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                />
                {input && (
                  <button type="button" onClick={() => setInput('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 0, background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>×</button>
                )}
              </div>
            )}

            {/* Сортирање */}
            <select className="form-select" style={{ width: 140, height: 34 }} value={sort} onChange={e => setSort(e.target.value)}>
              <option value="recent">Последни</option>
              <option value="popular">Популарни</option>
              <option value="featured">Истакнати</option>
              <option value="new">Нови</option>
            </select>

            {/* Временски филтер - само за текст пребарување */}
            {!schoolFilter && (
              <select className="form-select" style={{ width: 150, height: 34 }} value={dateFilter} onChange={e => setDateFilter(e.target.value)}>
                <option value="today">Денес</option>
                <option value="week">Оваа недела</option>
                <option value="month">Овој месец</option>
                <option value="year">Оваа година</option>
                <option value="all">Сите</option>
              </select>
            )}
          </div>
        </div>

        {/* Состојби */}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
            <div className="admin-spinner" />Се вчитува...
          </div>
        )}
        {error && <div className="admin-fetch-error">{error}</div>}

        {!loading && results === null && !schoolFilter && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: 14 }}>
            Напиши збор за да пребараш.
          </div>
        )}

        {!loading && results !== null && results.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: 14 }}>
            {schoolFilter
              ? `Нема дискусии од учениците на „${schoolFilter}".`
              : `Нема резултати за „${input}".`}
          </div>
        )}

        {!loading && results !== null && results.length > 0 && (
          <>
            <p style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 12 }}>
              {results.length} {schoolFilter ? 'дискусии' : `резултати за „${input}"`}
            </p>
            {results.map(post => (
              <SearchResultCard key={post.id} post={post} term={schoolFilter ? '' : input.trim()} />
            ))}
          </>
        )}
      </main>
      <aside className="right-col" />
    </div>
  )
}
