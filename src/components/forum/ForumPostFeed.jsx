// Post feed scoped to a single forum.
// Fetches from Firestore; falls back to filtered mock data while posts
// collection is empty.  Sorting is applied client-side.

import { useState, useEffect, useMemo } from 'react'
import PostCard from '../PostCard'
import { subscribeForumPosts } from '../../services/db'
import { sortPosts } from '../../lib/forumMeta'

const SORT_OPTIONS = [
  { key: 'trending', label: 'Во тренд',   icon: <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /> },
  { key: 'popular',  label: 'Популарни',  icon: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></> },
  { key: 'new',      label: 'Нови',       icon: <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></> },
  { key: 'featured', label: 'Истакнати',  icon: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/> },
]

const PAGE_SIZE = 10

export default function ForumPostFeed({ forumSlug }) {
  const [posts, setPosts]           = useState([])
  const [loadingPosts, setLoading]  = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [sort, setSort]             = useState('trending')
  const [visibleCount, setVisible]  = useState(PAGE_SIZE)
  const [loadingMore, setLoadingMore] = useState(false)

  // Fetch posts when the forum slug changes
  useEffect(() => {
    if (!forumSlug) return
    setLoading(true)
    setFetchError('')
    setPosts([])
    setVisible(PAGE_SIZE)

    const unsubscribe = subscribeForumPosts(
      forumSlug,
      (data) => {
        setPosts(data)
        setLoading(false)
      },
      (error) => {
        console.error('Forum snapshot error:', error)
        setFetchError('Не може да се вчитаат дискусии во моментов.')
        setPosts([])
        setLoading(false)
      }
    )

    return unsubscribe
  }, [forumSlug])

  const sorted  = useMemo(() => sortPosts(posts, sort), [posts, sort])
  const visible = sorted.slice(0, visibleCount)
  const hasMore = visibleCount < sorted.length

  function handleSort(key) {
    setSort(key)
    setVisible(PAGE_SIZE)
  }

  function handleLoadMore() {
    setLoadingMore(true)
    setTimeout(() => {
      setVisible(n => n + PAGE_SIZE)
      setLoadingMore(false)
    }, 400)
  }

  return (
    <div>
      {/* Sort bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 className="feed-title" style={{ fontSize: 15 }}>
          Дискусии
          {!loadingPosts && (
            <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-dim)', marginLeft: 8 }}>
              ({posts.length})
            </span>
          )}
        </h2>
        <div className="sort-bar">
          {SORT_OPTIONS.map(({ key, label, icon }) => (
            <button
              key={key}
              className={`sort-btn${sort === key ? ' active' : ''}`}
              onClick={() => handleSort(key)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">{icon}</svg>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Error banner (non-fatal) */}
      {fetchError && (
        <div className="admin-fetch-error" style={{ marginBottom: 12 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" style={{ width: 14, height: 14, flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {fetchError}
        </div>
      )}

      {/* Loading state */}
      {loadingPosts ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: 10, color: 'var(--text-muted)', fontSize: 13 }}>
          <div className="admin-spinner" />
          Се вчитуваат дискусии...
        </div>
      ) : visible.length === 0 ? (
        /* Empty state */
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: 14 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
            style={{ width: 40, height: 40, opacity: .35, display: 'block', margin: '0 auto 12px' }}>
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
          Нема дискусии во овој форум. Биди прв!
        </div>
      ) : (
        <>
          {/* hideForumChip — redundant on a forum-specific page */}
          {visible.map(post => <PostCard key={post.id} post={post} hideForumChip />)}

          {hasMore && (
            <div className="load-more-wrap">
              <button
                className={`load-more-btn${loadingMore ? ' loading' : ''}`}
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Се вчитува...' : 'Вчитај повеќе'}
                {!loadingMore && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
