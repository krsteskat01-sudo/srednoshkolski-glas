// Admin-only page: /manage-threads
// Lists all forums, lets admins create, edit and delete them.
// Access is gated on isAdmin from AuthContext (role read from Firestore users doc).

import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../services/auth'
import { getForums } from '../../services/forums'
import CreateThreadForm from './CreateThreadForm'
import ThreadTable from './ThreadTable'

// ── Toast notification (local, no library needed) ────────────────────────────
function Toast({ toasts }) {
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24,
      display: 'flex', flexDirection: 'column', gap: 8,
      zIndex: 2000, pointerEvents: 'none',
    }}>
      {toasts.map(t => (
        <div
          key={t.id}
          style={{
            padding: '10px 16px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 500,
            color: '#fff',
            background: t.type === 'error' ? '#ef4444' : '#22c55e',
            boxShadow: '0 4px 16px rgba(0,0,0,.18)',
            animation: 'fadeUp .3s ease',
            pointerEvents: 'none',
            maxWidth: 320,
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}

// ── Stats bar shown at the top of the page ───────────────────────────────────
function StatsBar({ count }) {
  return (
    <div className="admin-stats-bar">
      <div className="admin-stat">
        <span className="admin-stat-n">{count}</span>
        <span className="admin-stat-l">Вкупно форуми</span>
      </div>
    </div>
  )
}

// ── Page component ────────────────────────────────────────────────────────────
export default function ManageThreads() {
  const { isAdmin, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [forums, setForums]           = useState([])
  const [loadingData, setLoadingData] = useState(true)
  const [fetchError, setFetchError]   = useState('')
  const [toasts, setToasts]           = useState([])

  // Show a toast for 3 seconds then auto-remove it
  const toast = useCallback((message, type = 'success') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000)
  }, [])

  // Redirect non-admins as soon as auth is resolved
  useEffect(() => {
    if (!authLoading && !isAdmin) navigate('/', { replace: true })
  }, [authLoading, isAdmin, navigate])

  // Load forums from Firestore
  useEffect(() => {
    if (authLoading || !isAdmin) return
    setLoadingData(true)
    getForums()
      .then(setForums)
      .catch(() => setFetchError('Неуспешно вчитување на форуми.'))
      .finally(() => setLoadingData(false))
  }, [authLoading, isAdmin])

  // Prepend newly created forum to the list
  function handleCreated(forum) {
    setForums(prev => [forum, ...prev])
    toast('Форумот е успешно создаден.')
  }

  // Merge edited forum back into the list
  function handleUpdated(updated) {
    setForums(prev => prev.map(f => f.id === updated.id ? updated : f))
    toast('Форумот е успешно уреден.')
  }

  // Remove deleted forum from the list
  function handleDeleted(id) {
    setForums(prev => prev.filter(f => f.id !== id))
    toast('Форумот е избришан.', 'error')
  }

  // ── Auth loading spinner ──
  if (authLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div className="admin-spinner" />
      </div>
    )
  }

  // ── Access denied (shouldn't render long — redirect fires above) ──
  if (!isAdmin) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 64, height: 64, borderRadius: 16,
          background: '#fef2f2', marginBottom: 16,
        }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" style={{ width: 32, height: 32 }}>
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>Пристапот е одбиен</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Само администратори можат да ја отворат оваа страница.</p>
      </div>
    )
  }

  return (
    <>
      <div className="admin-page">

        {/* ── Page header ── */}
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Управување со форуми</h1>
            <p className="admin-page-sub">
              Создавај, уредувај и бриши форуми за дискусии. Промените се применуваат веднаш.
            </p>
          </div>
          <StatsBar count={forums.length} />
        </div>

        {/* ── Create form ── */}
        <CreateThreadForm onCreated={handleCreated} />

        {/* ── Forums table ── */}
        <div className="admin-card" style={{ marginTop: 20 }}>
          <div className="admin-card-header" style={{ marginBottom: 16 }}>
            <div className="admin-card-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
              </svg>
            </div>
            <div>
              <h2 className="admin-card-title">Постоечки форуми</h2>
              <p className="admin-card-sub">{forums.length} форум{forums.length !== 1 ? 'и' : ''}</p>
            </div>
          </div>

          {loadingData ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 0', gap: 10, color: 'var(--text-muted)', fontSize: 13 }}>
              <div className="admin-spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
              Се вчитуваат форуми...
            </div>
          ) : fetchError ? (
            <div className="admin-fetch-error">
              <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" style={{ width: 16, height: 16, flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {fetchError}
            </div>
          ) : (
            <ThreadTable
              forums={forums}
              onUpdated={handleUpdated}
              onDeleted={handleDeleted}
            />
          )}
        </div>

      </div>

      {/* ── Toast stack ── */}
      <Toast toasts={toasts} />
    </>
  )
}
