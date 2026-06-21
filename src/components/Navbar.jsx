import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { useT } from '../services/prefs'
import OwlLogo from './ui/OwlLogo'
import A11yMenu from './A11yMenu'
import NotificationBell from './NotificationBell'

export default function Navbar({ onThemeToggle, theme }) {
  const { user, profile, isAdmin, signOut } = useAuth()
  const t = useT()
  const [scrolled, setScrolled] = useState(false)
  const [progress, setProgress] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchVal, setSearchVal] = useState('')
  const navigate = useNavigate()
  const searchRef = useRef(null)

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 12)
      const total = document.documentElement.scrollHeight - window.innerHeight
      setProgress(total > 0 ? (window.scrollY / total) * 100 : 0)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    function handleClick(e) {
      if (!e.target.closest('.user-menu')) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function handleSignOut() {
    await signOut()
    setMenuOpen(false)
    navigate('/')
  }

  function handleSearch(e) {
    e.preventDefault()
    const q = searchVal.trim()
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`)
    else navigate('/search')
  }

  const avatarColor = profile?.avatarColor ?? '#7c3aed'
  const avatarInitials = profile?.pseudonym
    ? profile.pseudonym.slice(0, 2).toUpperCase()
    : (user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : '??')

  return (
    <header className={`navbar${scrolled ? ' scrolled' : ''}`} id="navbar">
      <div className="navbar-inner">

        <div className="nav-left">
          <Link className="logo" to="/">
            <OwlLogo size={30} className="logo-owl" />
            <span className="logo-text">Глас</span>
          </Link>
          <div className="nav-divider" />
          <form className="search-wrap" onSubmit={handleSearch}>
            <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <input
              ref={searchRef}
              className="search-input"
              type="text"
              placeholder={t('Пребарај дискусии...')}
              value={searchVal}
              onChange={e => setSearchVal(e.target.value)}
            />
            {searchVal && (
              <button type="button" onClick={() => setSearchVal('')}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 0, background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>
                ×
              </button>
            )}
          </form>
        </div>

        <nav className="nav-links">
          <Link className="nav-link" to="/">{t('Форуми')}</Link>
          <Link className="nav-link" to="/events">{t('Настани')}</Link>
          <Link className="nav-link" to="/recent">{t('Последни')}</Link>
          <Link className="nav-link" to="/search">{t('Пребарај')}</Link>
        </nav>

        <div className="nav-actions">
          <NotificationBell />
          <A11yMenu />
          <button className="theme-toggle" onClick={onThemeToggle} aria-label={t('Промени тема')}>
            <svg className="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
            <svg className="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>

          {user ? (
            <div className="user-menu" style={{ position: 'relative' }}>
              <button
                onClick={() => setMenuOpen(o => !o)}
                title={profile?.pseudonym || user.displayName}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, borderRadius: '50%' }}
              >
                {profile?.avatar
                  ? <img src={profile.avatar} alt="аватар" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
                  : <div className="avatar" style={{ '--av-bg': avatarColor, fontSize: '13px', fontWeight: 600 }}>{avatarInitials}</div>
                }
              </button>
              {menuOpen && (
                <div style={{
                  position: 'absolute', right: 0, top: 'calc(100% + 8px)',
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: '8px', boxShadow: 'var(--shadow-md)',
                  minWidth: '180px', zIndex: 200, overflow: 'hidden',
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                    <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text)', margin: 0 }}>
                      {profile?.pseudonym || user.displayName}
                    </p>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                      {user.email}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', fontSize: '13px', color: 'var(--text)', textDecoration: 'none' }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 13, height: 13 }}>
                      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
                    </svg>
                    {t('Мојот профил')}
                  </Link>
                  {isAdmin && (
                    <>
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', fontSize: '13px', color: 'var(--accent)', textDecoration: 'none' }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 13, height: 13 }}>
                          <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
                        </svg>
                        {t('Модерација')}
                      </Link>
                      <Link
                        to="/manage-threads"
                        onClick={() => setMenuOpen(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', fontSize: '13px', color: 'var(--accent)', textDecoration: 'none' }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 13, height: 13 }}>
                          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                        </svg>
                        {t('Управувај форуми')}
                      </Link>
                    </>
                  )}
                  <button
                    onClick={handleSignOut}
                    style={{
                      display: 'block', width: '100%', textAlign: 'left',
                      padding: '10px 16px', fontSize: '13px', color: '#dc2626',
                      background: 'none', border: 'none', cursor: 'pointer',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    {t('Одјави се')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login"    className="btn-ghost"   style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>{t('Најава')}</Link>
              <Link to="/register" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>{t('Регистрација')}</Link>
            </>
          )}
        </div>
      </div>

      <div className="navbar-progress" style={{ width: `${progress}%` }} />
    </header>
  )
}
