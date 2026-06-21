// Forum page — /p/:forumSlug
// Shows only posts from the selected forum.
// Publicly readable; posting requires auth (guarded inside ForumHeader).

import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Sidebar       from '../components/Sidebar'
import ForumHeader   from '../components/forum/ForumHeader'
import ForumPostFeed from '../components/forum/ForumPostFeed'
import NewPostModal  from '../components/NewPostModal'
import { getForumBySlug } from '../services/forums'
import { FORUM_LABELS, forumColors } from '../lib/forumMeta'

// Right column for the forum page — shows forum stats and rules placeholder
function ForumRightCol({ forum }) {
  const colors = forumColors(forum?.slug)
  return (
    <aside className="right-col">
      <div className="widget reveal visible">
        <h3 className="widget-title">За форумот</h3>
        <div className="forum-info-list">
          {[
            ['Дискусии', forum?.postCount ?? '0'],
            ['Членови', forum?.memberCount ?? '0'],
            ['Создаден', forum?.createdAt
              ? new Date(forum.createdAt.toDate?.() ?? forum.createdAt).toLocaleDateString('mk-MK', { month: 'short', year: 'numeric' })
              : '—'],
          ].map(([label, val]) => (
            <div key={label} className="fi-row">
              <span>{label}</span><strong>{val}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="widget reveal visible">
        <h3 className="widget-title">Правила</h3>
        <ol style={{ paddingLeft: 16, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
          <li>Почитувај ги другите членови.</li>
          <li>Нема спам или реклами.</li>
          <li>Пишувај на тема.</li>
          <li>Без навредливи зборови.</li>
        </ol>
      </div>
    </aside>
  )
}

// "Forum not found" full-page state
function ForumNotFound({ slug }) {
  return (
    <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
        style={{ width: 48, height: 48, opacity: .3, display: 'block', margin: '0 auto 16px' }}>
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
        Форумот не постои
      </h2>
      <p style={{ fontSize: 14, marginBottom: 20 }}>
        Нема форум со slug <code style={{ background: 'var(--surface-2)', padding: '1px 6px', borderRadius: 4 }}>{slug}</code>.
      </p>
      <a href="/" style={{ color: 'var(--accent)', fontSize: 13, fontWeight: 600 }}>
        ← Назад на почетна
      </a>
    </div>
  )
}

export default function ForumPage() {
  const { forumSlug } = useParams()
  const navigate = useNavigate()

  const [forum, setForum]       = useState(null)   // null = loading, false = not found
  const [loadingForum, setLoadingForum] = useState(true)
  const [newPostOpen, setNewPostOpen]   = useState(false)
  const [sidebarOpen, setSidebarOpen]   = useState(false)

  useEffect(() => {
    if (!forumSlug) return
    setLoadingForum(true)
    setForum(null)

    getForumBySlug(forumSlug)
      .then(data => {
        if (!data) {
          // Try to build a synthetic forum from FORUM_LABELS for slugs that
          // exist in the sidebar mock but haven't been saved to Firestore yet.
          const name = FORUM_LABELS[forumSlug]
          if (name) {
            setForum({ id: forumSlug, slug: forumSlug, name, description: '', synthetic: true })
          } else {
            setForum(false) // genuinely not found
          }
        } else {
          setForum(data)
        }
      })
      .catch(() => {
        // Offline / rules error — still try synthetic fallback
        const name = FORUM_LABELS[forumSlug]
        setForum(name ? { id: forumSlug, slug: forumSlug, name, description: '', synthetic: true } : false)
      })
      .finally(() => setLoadingForum(false))
  }, [forumSlug])

  // Loading skeleton
  if (loadingForum) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div className="admin-spinner" style={{ width: 32, height: 32 }} />
      </div>
    )
  }

  // Not found
  if (forum === false) {
    return <ForumNotFound slug={forumSlug} />
  }

  return (
    <>
      {/* Mobile sidebar toggle */}
      <div className="mobile-sidebar-bar"
        style={{ maxWidth: 'var(--max-w)', margin: '0 auto', padding: '12px 16px 0', display: 'none' }}>
        <button className="sidebar-mobile-toggle" onClick={() => setSidebarOpen(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="6"  x2="21" y2="6"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
          Форуми и категории
        </button>
      </div>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="sidebar-drawer">
          <div className="sidebar-drawer-overlay" onClick={() => setSidebarOpen(false)} />
          <Sidebar
            activeSlug={forumSlug}
            onNewPost={() => { setSidebarOpen(false); setNewPostOpen(true) }}
          />
        </div>
      )}

      <div className="page">
        {/* Left sidebar — active forum highlighted */}
        <Sidebar
          activeSlug={forumSlug}
          onNewPost={() => setNewPostOpen(true)}
        />

        {/* Main feed area */}
        <main className="feed">
          {/* Forum header replaces the home brand block */}
          <ForumHeader
            forum={forum}
            onNewPost={() => setNewPostOpen(true)}
          />

          {/* Posts filtered to this forum */}
          <ForumPostFeed forumSlug={forumSlug} />
        </main>

        {/* Right column */}
        <ForumRightCol forum={forum} />
      </div>

      {/* New post modal — pre-fill the current forum */}
      <NewPostModal
        open={newPostOpen}
        onClose={() => setNewPostOpen(false)}
        preselectedForum={forum?.name}
      />
    </>
  )
}
