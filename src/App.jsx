import { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './services/auth'
import { useT } from './services/prefs'
import { PublicRoute, ProtectedRoute, OnboardingRoute, AdminRoute } from './routes'

// Layout components
import Navbar        from './components/Navbar'
import MaturaTicker  from './components/MaturaTicker'
import FlyingOwl     from './components/ui/FlyingOwl'
import Sidebar       from './components/Sidebar'
import Feed          from './components/Feed'
import RightCol      from './components/RightCol'
import ThreadPage    from './components/ThreadPage'
import NewPostModal  from './components/NewPostModal'
import OnboardingFlow from './components/OnboardingFlow'

// Public pages
import LoginPage    from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForumPage    from './pages/ForumPage'
import SearchPage   from './pages/SearchPage'
import RecentPage   from './pages/RecentPage'
import TermsPage    from './pages/TermsPage'
import PrivacyPage  from './pages/PrivacyPage'

// Protected pages
import NewPostPage  from './pages/NewPostPage'
import ProfilePage  from './pages/ProfilePage'
import EventsPage   from './pages/EventsPage'
import UserProfilePage from './pages/UserProfilePage'

// Admin pages
import AdminLayout    from './pages/admin/AdminLayout'
import AdminEvents    from './pages/admin/AdminEvents'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminReports   from './pages/admin/AdminReports'
import AdminUsers     from './pages/admin/AdminUsers'
import AdminPosts     from './pages/admin/AdminPosts'
import AdminComments  from './pages/admin/AdminComments'
import ManageThreads  from './components/admin/ManageThreads'  // existing forums manager

import { askAI } from './services/ai'

// ── Shared right column for thread pages ─────────────────────────────────────
function ThreadRightCol() {
  return (
    <aside className="right-col">
      <div className="widget reveal visible">
        <h3 className="widget-title">Информации за форумот</h3>
        <div className="forum-info-list">
          {[['Објави', '0'], ['Членови', '0'], ['Создаден', '—']].map(([label, val]) => (
            <div key={label} className="fi-row"><span>{label}</span><strong>{val}</strong></div>
          ))}
        </div>
      </div>
      <div className="widget reveal visible">
        <h3 className="widget-title">Поврзани теми</h3>
        <ul className="related-list" />
      </div>
    </aside>
  )
}

// Брзи прашања кои корисникот може да ги кликне
const AI_SUGGESTIONS = [
  'Дај ми резиме на денешните дискусии',
  'Кои теми се најпопуларни денес?',
  'Има ли нешто интересно за матура?',
  'Кои дискусии имаат најмногу коментари?',
]

// ── Home page ─────────────────────────────────────────────────────────────────
function HomePage({ onNewPost }) {
  const t = useT()
  const [aiInput,    setAiInput]    = useState('')
  const [aiResponse, setAiResponse] = useState('')
  const [aiLoading,  setAiLoading]  = useState(false)
  const [aiError,    setAiError]    = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Ги чуваме последните постови за AI контекст
  const [recentPosts, setRecentPosts] = useState([])

  // Ги вчитуваме постовите при отворање на страната
  useEffect(() => {
    import('./services/db').then(({ subscribeHomePosts }) => {
      const unsub = subscribeHomePosts(
        (posts) => {
          // Ги земаме само потребните полиња за AI контекст (не целиот пост).
          // Вклучуваме и инфо за прикачени слики/видеа и линкови — за да може
          // AI да упатува на релевантни прикачувања.
          const context = posts.slice(0, 50).map(p => {
            const media = Array.isArray(p.images) ? p.images : []
            const imageCount = media.filter(m => m?.resourceType !== 'video').length
            const videoCount = media.filter(m => m?.resourceType === 'video').length
            return {
              title: p.title,
              body: p.body,
              forumName: p.forumName,
              authorPseudonym: p.authorPseudonym,
              upvoteCount: p.upvoteCount,
              commentCount: p.commentCount,
              imageCount,
              videoCount,
              links: Array.isArray(p.links) ? p.links.slice(0, 3) : [],
            }
          })
          setRecentPosts(context)
        },
        () => {} // тивка грешка - AI ќе работи и без контекст
      )
      return unsub
    })
  }, [])

  // Оваа функција го испраќа прашањето до AI со контекст од дискусиите
  async function handleAskAI(question) {
    const q = question ?? aiInput
    if (!q.trim()) return
    if (question) setAiInput(question) // ако е кликнато брзо прашање
    setAiLoading(true)
    setAiResponse('')
    setAiError('')
    try {
      const answer = await askAI(q, recentPosts)
      setAiResponse(answer)
    } catch (err) {
      setAiError(err.message || 'Настана грешка. Обиди се повторно.')
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <>
      <div className="mobile-sidebar-bar"
        style={{ maxWidth: 'var(--max-w)', margin: '0 auto', padding: '12px 16px 0', display: 'none' }}>
        <button className="sidebar-mobile-toggle" onClick={() => setSidebarOpen(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
          {t('Форуми и категории')}
        </button>
      </div>

      {sidebarOpen && (
        <div className="sidebar-drawer">
          <div className="sidebar-drawer-overlay" onClick={() => setSidebarOpen(false)} />
          <Sidebar onNewPost={() => { setSidebarOpen(false); onNewPost() }} />
        </div>
      )}

      <div className="page">
        <Sidebar onNewPost={onNewPost} />
        <Feed   onNewPost={onNewPost} />
        <RightCol />
      </div>

      {/* AI Помошник секција */}
      <div className="section-divider"><span>AI Помошник</span></div>
      <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto', padding: '24px 16px 56px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>

          {/* Хедер на AI секцијата */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14, background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 12px',
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{ width: 26, height: 26 }}>
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zm-1-5h2v2h-2zm0-8h2v6h-2z"/>
              </svg>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', margin: '0 0 6px', letterSpacing: '-.3px' }}>
              AI Помошник
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
              Прашај го AI за дискусиите на платформата, совети за учење, матура и факултети.
              {recentPosts.length > 0 && (
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}> Чита {recentPosts.length} активни дискусии.</span>
              )}
            </p>
          </div>

          {/* Брзи прашања */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 20 }}>
            {AI_SUGGESTIONS.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => handleAskAI(s)}
                disabled={aiLoading}
                style={{
                  fontSize: 12, padding: '7px 14px', borderRadius: 20,
                  border: '1px solid var(--border)', background: 'var(--surface)',
                  color: 'var(--text-muted)', cursor: 'pointer',
                  transition: 'border-color .15s, color .15s, background .15s',
                  opacity: aiLoading ? 0.5 : 1,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Главна картичка */}
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 16, padding: 24,
            boxShadow: '0 4px 24px rgba(0,0,0,.06)',
          }}>
            <textarea
              style={{
                width: '100%', minHeight: 120, padding: 14,
                border: '1.5px solid var(--border)', borderRadius: 10,
                background: 'var(--bg)', color: 'var(--text)',
                fontSize: 15, lineHeight: 1.6, resize: 'vertical',
                fontFamily: 'var(--font)', outline: 'none',
                transition: 'border-color .2s',
                marginBottom: 12, display: 'block',
              }}
              placeholder="Напиши прашање за дискусиите или за училишните теми... (Enter за испрати)"
              value={aiInput}
              onChange={e => setAiInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAskAI() } }}
              onFocus={e => { e.target.style.borderColor = 'var(--accent)' }}
              onBlur={e => { e.target.style.borderColor = 'var(--border)' }}
              disabled={aiLoading}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => handleAskAI()}
                disabled={aiLoading || !aiInput.trim()}
                style={{
                  padding: '10px 28px', background: 'var(--accent)', color: '#fff',
                  border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600,
                  cursor: aiLoading || !aiInput.trim() ? 'not-allowed' : 'pointer',
                  opacity: aiLoading || !aiInput.trim() ? 0.6 : 1,
                  transition: 'opacity .15s',
                  display: 'flex', alignItems: 'center', gap: 8,
                }}
              >
                {aiLoading ? (
                  <>
                    <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
                    Размислува...
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 14, height: 14 }}>
                      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                    </svg>
                    Прашај
                  </>
                )}
              </button>
            </div>

            {/* Одговор */}
            {aiResponse && (
              <div style={{
                marginTop: 20, padding: '18px 20px',
                background: 'var(--surface-2)', borderRadius: 10,
                fontSize: 14, lineHeight: 1.8, whiteSpace: 'pre-wrap',
                borderLeft: '4px solid var(--accent)',
                animation: 'fadeUp .3s ease',
              }}>
                {aiResponse}
              </div>
            )}

            {aiError && (
              <div style={{
                marginTop: 16, padding: '12px 16px',
                background: '#fef2f2', border: '1px solid #fecaca',
                borderRadius: 8, fontSize: 13, color: '#dc2626',
              }}>
                {aiError}
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  )
}

// ── Thread page layout (used for both /post/:postId and /p/:slug/:postId) ────
function ThreadPageLayout({ onNewPost }) {
  return (
    <div className="page" style={{ paddingTop: 32 }}>
      <Sidebar onNewPost={onNewPost} />
      <main className="feed"><ThreadPage /></main>
      <ThreadRightCol />
    </div>
  )
}

// ── 404 ───────────────────────────────────────────────────────────────────────
function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
      <h2 style={{ marginBottom: 8 }}>404 — Страницата не постои</h2>
      <a href="/" style={{ color: 'var(--accent)' }}>Назад на почетна</a>
    </div>
  )
}

// ── App root ──────────────────────────────────────────────────────────────────
export default function App() {
  const { needsOnboarding } = useAuth()
  const [theme,      setTheme]      = useState(() => localStorage.getItem('theme') || 'light')
  const [newPostOpen, setNewPostOpen] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    function handleToast(event) {
      setToast(event.detail)
      window.clearTimeout(handleToast.timeoutId)
      handleToast.timeoutId = window.setTimeout(() => setToast(null), 3000)
    }

    window.addEventListener('app-toast', handleToast)
    return () => {
      window.removeEventListener('app-toast', handleToast)
      window.clearTimeout(handleToast.timeoutId)
    }
  }, [])

  return (
    <>
      {/* Анимирана позадина — лебдечки градиентни блобови + мрежа + летечки бувови */}
      <div className="app-bg" aria-hidden="true">
        <div className="app-bg-blob blob-1" />
        <div className="app-bg-blob blob-2" />
        <div className="app-bg-blob blob-3" />
        <div className="app-bg-blob blob-4" />
        <div className="app-bg-grid" />
        <div className="app-bg-noise" />

        {/* Летечки бувови — лебдат низ екранот */}
        <div className="bg-owls">
          {[1, 2, 3, 4].map(i => (
            <span key={i} className={`fly-owl fly-owl-${i}`}>
              <FlyingOwl />
            </span>
          ))}
        </div>
      </div>

      <Navbar theme={theme} onThemeToggle={() => setTheme(t => t === 'light' ? 'dark' : 'light')} />
      <MaturaTicker />

      <Routes>

        {/* ── PUBLIC — guests can browse all of these ── */}
        <Route path="/" element={
          <PublicRoute><HomePage onNewPost={() => setNewPostOpen(true)} /></PublicRoute>
        } />

        {/* Forum index page */}
        <Route path="/p/:forumSlug" element={
          <PublicRoute><ForumPage /></PublicRoute>
        } />

        {/* Thread page accessible from both URL patterns */}
        <Route path="/post/:postId" element={
          <PublicRoute><ThreadPageLayout onNewPost={() => setNewPostOpen(true)} /></PublicRoute>
        } />
        <Route path="/p/:forumSlug/:postId" element={
          <PublicRoute><ThreadPageLayout onNewPost={() => setNewPostOpen(true)} /></PublicRoute>
        } />

        <Route path="/search"  element={<PublicRoute><SearchPage /></PublicRoute>} />
        <Route path="/recent"  element={<PublicRoute><RecentPage /></PublicRoute>} />
        <Route path="/events"  element={<PublicRoute><EventsPage /></PublicRoute>} />
        <Route path="/u/:userId" element={<PublicRoute><UserProfilePage /></PublicRoute>} />
        <Route path="/terms"   element={<PublicRoute><TermsPage /></PublicRoute>} />
        <Route path="/privacy" element={<PublicRoute><PrivacyPage /></PublicRoute>} />

        {/* Auth pages — redirect to / if already logged in */}
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* ── ONBOARDING — logged-in users who haven't finished setup ── */}
        <Route path="/onboarding" element={
          <OnboardingRoute><OnboardingFlow /></OnboardingRoute>
        } />

        {/* ── PROTECTED — requires login + completed onboarding ── */}
        <Route path="/new" element={
          <ProtectedRoute><NewPostPage /></ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute><ProfilePage /></ProtectedRoute>
        } />

        {/* ── ADMIN — nested under a shared layout with sub-nav ── */}
        <Route path="/admin" element={
          <AdminRoute><AdminLayout /></AdminRoute>
        }>
          {/* /admin → dashboard */}
          <Route index element={<AdminDashboard />} />

          {/* /admin/forums → forum management (existing ManageThreads component) */}
          <Route path="forums" element={<ManageThreads />} />

          {/* /admin/reports */}
          <Route path="reports" element={<AdminReports />} />

          {/* /admin/events → event review queue */}
          <Route path="events" element={<AdminEvents />} />

          {/* /admin/users */}
          <Route path="users" element={<AdminUsers />} />

          {/* /admin/posts */}
          <Route path="posts" element={<AdminPosts />} />

          {/* /admin/comments */}
          <Route path="comments" element={<AdminComments />} />
        </Route>

        {/* Legacy route — redirect old /manage-threads to new /admin/forums */}
        <Route path="/manage-threads" element={<Navigate to="/admin/forums" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>

      {/* New-post modal — opened from Sidebar/Feed CTA buttons */}
      <NewPostModal open={newPostOpen} onClose={() => setNewPostOpen(false)} />
      {toast && (
        <div style={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 1000,
          padding: '10px 14px',
          borderRadius: 8,
          background: toast.type === 'error' ? '#dc2626' : '#16a34a',
          color: '#fff',
          fontSize: 13,
          fontWeight: 600,
          boxShadow: '0 12px 32px rgba(15, 23, 42, .22)',
        }}>
          {toast.message}
        </div>
      )}
    </>
  )
}
