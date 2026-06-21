// Route guard components.
// Each wraps its children and redirects based on auth / onboarding state.
// They live inside <BrowserRouter> so they can use useNavigate / <Navigate>.

import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './services/auth'

// ── useRequireAuth ────────────────────────────────────────────────────────────
// Call this hook to get a `guard(fn)` wrapper.
// If the user is logged in and onboarded, fn() runs immediately.
// Otherwise the user is sent to /login?next=<current path>.
// Usage:  const guard = useRequireAuth()
//         <button onClick={guard(() => openNewPostModal())}>Post</button>
export function useRequireAuth() {
  const { user, needsOnboarding } = useAuth()
  const navigate   = useNavigate()
  const location   = useLocation()

  return function guard(fn) {
    return function (...args) {
      if (!user) {
        navigate(`/login?next=${encodeURIComponent(location.pathname)}`)
        return
      }
      if (needsOnboarding) {
        navigate(`/onboarding?next=${encodeURIComponent(location.pathname)}`)
        return
      }
      fn(...args)
    }
  }
}

// ── Shared loading spinner used by all guards while Firebase resolves ─────────
function AuthLoading() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', background: 'var(--bg)',
    }}>
      <div className="admin-spinner" style={{ width: 32, height: 32 }} />
    </div>
  )
}

// ── PublicRoute ───────────────────────────────────────────────────────────────
// Everyone can access these pages (home, threads, search, login, register).
// No redirect — just renders the page. Auth state is allowed to be loading
// because the page is safe to show regardless.
export function PublicRoute({ children }) {
  return children
}

// ── ProtectedRoute ────────────────────────────────────────────────────────────
// Requires the user to be logged in AND to have completed onboarding.
// - Not logged in  → /login?next=<current path>
// - Logged in but onboarding incomplete → /onboarding
// - Logged in + onboarded → renders children
export function ProtectedRoute({ children }) {
  const { user, needsOnboarding, loading } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoading />

  if (!user) {
    // Preserve the page they tried to reach so we can send them back after login
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  }

  if (needsOnboarding) {
    return <Navigate to="/onboarding" replace />
  }

  return children
}

// ── OnboardingRoute ───────────────────────────────────────────────────────────
// Only accessible to logged-in users who have NOT completed onboarding.
// - Not logged in  → /login
// - Already onboarded → / (don't let them re-run onboarding)
// - Needs onboarding  → renders the onboarding flow
export function OnboardingRoute({ children }) {
  const { user, needsOnboarding, loading } = useAuth()

  if (loading) return <AuthLoading />

  if (!user) return <Navigate to="/login" replace />

  if (!needsOnboarding) return <Navigate to="/" replace />

  return children
}

// ── AdminRoute ────────────────────────────────────────────────────────────────
// Only accessible to admins who have completed onboarding.
export function AdminRoute({ children }) {
  const { user, isAdmin, needsOnboarding, loading } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoading />

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  }

  if (needsOnboarding) return <Navigate to="/onboarding" replace />

  if (!isAdmin) return <Navigate to="/" replace />

  return children
}
