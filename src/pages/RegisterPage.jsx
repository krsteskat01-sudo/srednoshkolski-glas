// RegisterPage - страна за регистрација
// Нови корисници се регистрираат преку е-пошта/лозинка или Google

import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { useT } from '../services/prefs'
import MascotGreeting from '../components/MascotGreeting'

export default function RegisterPage() {
  const t = useT()
  const { user, loading, needsOnboarding, signInWithGoogle, signUpWithEmail } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next') || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Ако е веќе логиран, го пренасочуваме
  useEffect(() => {
    if (loading) return
    if (!user) return
    if (needsOnboarding) navigate(`/onboarding?next=${encodeURIComponent(next)}`, { replace: true })
    else navigate(next, { replace: true })
  }, [loading, user, needsOnboarding, navigate, next])

  async function handleEmailSignup(e) {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) { setError('Внеси е-пошта и лозинка.'); return }
    if (password.length < 6) { setError('Лозинката мора да има барем 6 карактери.'); return }
    if (password !== confirm) { setError('Лозинките не се совпаѓаат.'); return }
    setSubmitting(true)
    try { await signUpWithEmail(email, password) }
    catch (err) { setError(err.message || 'Не успеа регистрацијата.') }
    finally { setSubmitting(false) }
  }

  async function handleGoogle() {
    setError('')
    try { await signInWithGoogle() }
    catch { setError('Не успеа регистрацијата. Обиди се повторно.') }
  }

  if (loading) return null

  return (
    <div className="auth-page">
      <div className="auth-page-card">

        <MascotGreeting size={88} />

        <h1 className="auth-page-title">{t('Придружи се на заедницата')}</h1>
        <p className="auth-page-sub" style={{ maxWidth: 340, textAlign: 'center' }}>
          Приклучи се на заедницата на средношколци во Македонија — споделувај, прашувај, поврзувај се.
        </p>

        {/* Форма за регистрација со е-пошта */}
        <form className="auth-page-btns" onSubmit={handleEmailSignup}>
          <input className="form-input" type="email" placeholder="Е-пошта"
            value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          <input className="form-input" type="password" placeholder="Лозинка (мин. 6 карактери)"
            value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
          <input className="form-input" type="password" placeholder="Потврди лозинка"
            value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />

          {error && <p style={{ fontSize: 13, color: '#dc2626', textAlign: 'center', margin: 0 }}>{error}</p>}

          <button type="submit" className="btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Се регистрира...' : 'Регистрирај се'}
          </button>
        </form>

        <div className="auth-divider"><span>или</span></div>

        <div className="auth-page-btns">
          <button className="google-btn" onClick={handleGoogle} type="button">
            <svg viewBox="0 0 48 48" width="18" height="18">
              <path fill="#4285F4" d="M44.5 20H24v8.5h11.7C34.1 33.6 29.6 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.7 1.1 7.8 2.9l6.1-6.1C34.4 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 19.7-8 19.7-20 0-1.3-.2-2.7-.2-4z"/>
              <path fill="#34A853" d="M6.3 14.7l7 5.1C15.1 17 19.2 14 24 14c3 0 5.7 1.1 7.8 2.9l6.1-6.1C34.4 6.1 29.5 4 24 4 16.3 4 9.7 8.4 6.3 14.7z"/>
              <path fill="#FBBC05" d="M24 44c5.4 0 10.3-1.8 14.1-4.8l-6.5-5.3C29.6 35.4 26.9 36 24 36c-4.8 0-8.9-3-10.4-7.2l-7 5.4C9.8 39.7 16.4 44 24 44z"/>
              <path fill="#EA4335" d="M44.5 20H24v8.5h11.7c-.8 2.3-2.4 4.3-4.5 5.7l6.5 5.3C41.7 36 44.5 30.4 44.5 24c0-1.3-.2-2.7-.2-4z"/>
            </svg>
            Регистрирај се со Google
          </button>
        </div>

        {/* Белешка за онбординг */}
        <p style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'center', marginTop: 16, lineHeight: 1.5 }}>
          При регистрација ќе треба да избереш псевдоним, училиште и да ги прифатиш{' '}
          <Link to="/terms" style={{ color: 'var(--accent)' }}>Условите за користење</Link>
          {' '}и{' '}
          <Link to="/privacy" style={{ color: 'var(--accent)' }}>Политиката за приватност</Link>.
        </p>

        <p className="auth-page-switch">
          Веќе имаш сметка?{' '}
          <Link to={`/login${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="auth-page-switch-link">
            Најави се
          </Link>
        </p>

      </div>
    </div>
  )
}
