// Feed - главниот дел на почетната страна
// Прикажува листа на дискусии со можност за сортирање

import { useState, useEffect } from 'react'
import PostCard from './PostCard'
import { useRequireAuth } from '../routes'
import { useT } from '../services/prefs'
import { sortPosts } from '../lib/forumMeta'
import { subscribeHomePosts } from '../services/db'
import Button from './ui/Button'
import Loader from './ui/Loader'
import EmptyState from './ui/EmptyState'
import SectionTitle from './ui/SectionTitle'

// Опциите за сортирање на постовите
const SORT_OPTIONS = [
  { key: 'trending', label: 'Во тренд' },
  { key: 'popular',  label: 'Популарни' },
  { key: 'new',      label: 'Нови' },
  { key: 'featured', label: 'Истакнати' },
]

// Горниот блок со опис на платформата и копче за нова дискусија
function BrandBlock({ onNewPost }) {
  const guard = useRequireAuth()
  const t = useT()

  return (
    <div className="brand-block" style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 'var(--r-lg)', padding: '16px 20px', marginBottom: 16, gap: 16,
    }}>
      <div className="brand-block-info" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 10, background: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{ width: 22, height: 22 }}>
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        </div>
        <div>
          <h1 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', margin: 0, letterSpacing: '-.3px' }}>
            Средношколски Глас
          </h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '3px 0 0', lineHeight: 1.4 }}>
            Анонимна платформа за дискусии, прашања и искуства на средношколци.
          </p>
        </div>
      </div>

      <Button className="brand-block-btn" onClick={guard(onNewPost)} style={{ flexShrink: 0 }}>
        + {t('Започни нова дискусија')}
      </Button>
    </div>
  )
}

export default function Feed({ onNewPost }) {
  const t = useT()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState('trending')
  const [visibleCount, setVisibleCount] = useState(10)

  // Ги вчитуваме постовите во реално време од Firebase
  useEffect(() => {
    setLoading(true)
    const unsubscribe = subscribeHomePosts(
      (data) => { setPosts(data); setLoading(false) },
      (err)  => { console.error('Грешка при вчитување постови:', err); setPosts([]); setLoading(false) }
    )
    return unsubscribe
  }, [])

  const sortedPosts  = sortPosts(posts, sort)
  const visiblePosts = sortedPosts.slice(0, visibleCount)
  const hasMore      = visibleCount < sortedPosts.length

  // Кога менуваме сортирање, почнуваме од почеток
  function handleSort(key) {
    setSort(key)
    setVisibleCount(10)
  }

  // Копчиња за сортирање
  const sortBar = (
    <div className="sort-bar">
      {SORT_OPTIONS.map(({ key, label }) => (
        <button
          key={key}
          className={`sort-btn${sort === key ? ' active' : ''}`}
          onClick={() => handleSort(key)}
        >
          {t(label)}
        </button>
      ))}
    </div>
  )

  return (
    <main className="feed">
      <BrandBlock onNewPost={onNewPost} />

      <SectionTitle right={sortBar}>{t('Дискусии')}</SectionTitle>

      {loading ? (
        <Loader text={t('Се вчитуваат дискусии...')} />
      ) : visiblePosts.length === 0 ? (
        <EmptyState text={t('Нема објави. Биди прв!')} />
      ) : (
        <>
          {visiblePosts.map(post => <PostCard key={post.id} post={post} />)}

          {hasMore && (
            <div className="load-more-wrap">
              <button className="load-more-btn" onClick={() => setVisibleCount(n => n + 10)}>
                {t('Вчитај повеќе')}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            </div>
          )}
        </>
      )}
    </main>
  )
}
