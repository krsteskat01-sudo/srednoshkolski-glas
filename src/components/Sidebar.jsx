// Sidebar - лева странична лента со навигација
// Прикажува само форуми и училишта кои навистина имаат дискусии

import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { collection, getDocs, addDoc, orderBy, query, where, serverTimestamp } from 'firebase/firestore'
import { db } from '../services/firebase'
import { useAuth } from '../services/auth'
import { useRequireAuth } from '../routes'
import { getForums } from '../services/forums'
import { FORUM_LABELS } from '../lib/forumMeta'
import { useT } from '../services/prefs'

// Брзи линкови за навигација
const NAV_LINKS = [
  { to: '/',       label: 'Почетна' },
  { to: '/recent', label: 'Последни коментари' },
  { to: '/search', label: 'Пребарај теми' },
]

// Ја извлекува градот од името на училиштето (пр. "СУ „Нешто" - Скопје" → "Скопје")
function extractCity(schoolName) {
  if (!schoolName) return 'Друго'
  const parts = schoolName.split(' - ')
  if (parts.length < 2) return 'Друго'
  return parts[parts.length - 1].trim()
}

export default function Sidebar({ onNewPost, activeSlug }) {
  const { isAdmin } = useAuth()
  const guard = useRequireAuth()
  const t = useT()
  const location = useLocation()

  // Форуми кои навистина имаат постови
  const [topicForums, setTopicForums] = useState([])
  const [loadingForums, setLoadingForums] = useState(true)

  // Градови/училишта кои навистина имаат постови, групирани по град
  const [cityGroups, setCityGroups] = useState([])

  const [showAllTopics, setShowAllTopics] = useState(false)
  const [openCities, setOpenCities] = useState({})

  // Форма за нов форум (само за администратори)
  const [creating, setCreating] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newKey, setNewKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Ги вчитуваме форумите (канонски список) + бројот на активни дискусии од постовите
  useEffect(() => {
    async function loadFromPosts() {
      try {
        // 1) Постови (јавни, неизбришани) — за броење активни дискусии по форум
        const snap = await getDocs(query(
          collection(db, 'posts'),
          where('visibility', '==', 'public'),
          orderBy('lastActivityAt', 'desc'),
        ))
        const posts = snap.docs
          .map(d => d.data())
          .filter(p => !p.isDeleted)

        // 2) Канонски форуми (постојат и без активни дискусии)
        let canonical = []
        try { canonical = await getForums() } catch { canonical = [] }

        // Број на активни дискусии по слуг
        const counts = {}
        posts.forEach(p => {
          const slug = p.forumSlug
          if (!slug) return
          counts[slug] = (counts[slug] || 0) + 1
        })

        // Спој: секој форум добива слуг, читливо име и count
        const bySlug = {}
        const labelFor = (slug, name) => name || FORUM_LABELS[slug] || slug
        // прво канонските форуми
        canonical.forEach(f => {
          const slug = f.slug || f.id
          if (!slug) return
          bySlug[slug] = { slug, label: labelFor(slug, f.label || f.name), count: counts[slug] || 0 }
        })
        // потоа форуми што се појавуваат во постови но не се во колекцијата
        posts.forEach(p => {
          const slug = p.forumSlug
          if (!slug || bySlug[slug]) return
          bySlug[slug] = { slug, label: labelFor(slug, p.forumName), count: counts[slug] || 0 }
        })

        // Сортирај: активни прво (по број дискусии), потоа азбучно
        const forums = Object.values(bySlug).sort((a, b) =>
          b.count - a.count || a.label.localeCompare(b.label, 'mk'))
        setTopicForums(forums)

        // Извлекуваме уникатни училишта и ги групираме по град
        const schoolMap = {}
        posts.forEach(p => {
          const school = p.authorSchoolName || p.authorSchool
          if (!school || school === '') return
          if (!schoolMap[school]) {
            schoolMap[school] = { name: school, count: 0 }
          }
          schoolMap[school].count++
        })

        // Групираме по град
        const groupMap = {}
        Object.values(schoolMap).forEach(s => {
          const city = extractCity(s.name)
          if (!groupMap[city]) groupMap[city] = []
          groupMap[city].push(s)
        })

        // Ги сортираме градовите и училиштата по азбучен ред
        const groups = Object.entries(groupMap)
          .map(([city, schools]) => ({
            city,
            schools: schools.sort((a, b) => a.name.localeCompare(b.name, 'mk')),
          }))
          .sort((a, b) => a.city.localeCompare(b.city, 'mk'))

        setCityGroups(groups)
      } catch (err) {
        console.error('Грешка при вчитување на sidebar:', err)
      } finally {
        setLoadingForums(false)
      }
    }

    loadFromPosts()
  }, [])

  // Ја отвора градот ако е активен форум во него
  useEffect(() => {
    if (!activeSlug) return
    cityGroups.forEach(({ city, schools }) => {
      if (schools.some(s => s.name === activeSlug)) {
        setOpenCities(prev => ({ ...prev, [city]: true }))
      }
    })
  }, [activeSlug, cityGroups])

  // Отвора/затвора листата на училишта за еден град
  function toggleCity(city) {
    setOpenCities(prev => ({ ...prev, [city]: !prev[city] }))
  }

  // Зачувува нов форум во Firebase (само за администратори)
  async function handleCreateForum(e) {
    e.preventDefault()
    const label = newLabel.trim()
    const slug = newKey.trim().toLowerCase().replace(/\s+/g, '-')
    if (!label || !slug) { setFormError('Пополни ги двете полиња.'); return }
    setSaving(true)
    setFormError('')
    try {
      await addDoc(collection(db, 'forums'), { label, slug, name: label, activityScore: 0, createdAt: serverTimestamp() })
      setTopicForums(prev => [...prev, { slug, label, count: 0 }])
      setNewLabel(''); setNewKey(''); setCreating(false)
    } catch {
      setFormError('Грешка при зачувување.')
    } finally {
      setSaving(false)
    }
  }

  // Го одредуваме активниот форум/слуг од URL-то
  const currentSlug = activeSlug ?? (location.pathname.startsWith('/p/') ? location.pathname.slice(3).split('/')[0] : null)

  const VISIBLE_LIMIT = 6
  const visibleTopics = showAllTopics ? topicForums : topicForums.slice(0, VISIBLE_LIMIT)
  const hiddenCount = topicForums.length - VISIBLE_LIMIT

  return (
    <aside className="sidebar">
      <div className="sidebar-inner">

        {/* Брзи линкови */}
        <div className="sidebar-block">
          <nav className="sidebar-nav">
            {NAV_LINKS.map(({ to, label }) => (
              <Link key={to} to={to} className={`slink${location.pathname === to && !currentSlug ? ' active' : ''}`}>
                {t(label)}
              </Link>
            ))}
            <button className="slink" onClick={guard(onNewPost)} style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}>
              {t('+ Нова дискусија')}
            </button>
          </nav>
        </div>

        <div className="sidebar-sep" />

        {/* Теми на форумот - само оние со постови */}
        <div className="sidebar-block">
          <p className="sidebar-label">{t('Теми на форумот')}</p>
          <nav className="sidebar-nav">
            {/* Линк до сите дискусии */}
            <Link to="/" className={`slink${location.pathname === '/' && !currentSlug ? ' active' : ''}`}>
              <span className="slink-dot" />
              {t('Сите објави')}
            </Link>

            {loadingForums ? (
              <span style={{ fontSize: 11, color: 'var(--text-dim)', padding: '4px 14px' }}>{t('Се вчитува...')}</span>
            ) : topicForums.length === 0 ? (
              <span style={{ fontSize: 11, color: 'var(--text-dim)', padding: '4px 14px' }}>{t('Нема форуми уште')}</span>
            ) : (
              <>
                {visibleTopics.map(({ slug, label, count }) => (
                  <Link key={slug} to={`/p/${slug}`} className={`slink${currentSlug === slug ? ' active' : ''}`}>
                    <span className="slink-dot" />
                    {label}
                    {count > 0 && <span className="slink-count">{count}</span>}
                  </Link>
                ))}

                {!showAllTopics && hiddenCount > 0 && (
                  <button className="slink more-link" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }} onClick={() => setShowAllTopics(true)}>
                    + {hiddenCount} {t('уште форуми')}
                  </button>
                )}
                {showAllTopics && (
                  <button className="slink more-link" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }} onClick={() => setShowAllTopics(false)}>
                    {t('Прикажи помалку')}
                  </button>
                )}
              </>
            )}
          </nav>

          {/* Форма за нов форум - само за администратори */}
          {isAdmin && !creating && (
            <button className="slink more-link" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', marginTop: 6 }} onClick={() => setCreating(true)}>
              {t('+ Нов форум')}
            </button>
          )}
          {isAdmin && creating && (
            <form onSubmit={handleCreateForum} style={{ padding: '8px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <input className="form-input" placeholder="Име (пр. Математика)" value={newLabel} onChange={e => setNewLabel(e.target.value)} style={{ fontSize: 12, padding: '5px 8px' }} autoFocus />
              <input className="form-input" placeholder="Slug (пр. matematika)" value={newKey} onChange={e => setNewKey(e.target.value)} style={{ fontSize: 12, padding: '5px 8px' }} />
              {formError && <p style={{ fontSize: 11, color: '#dc2626', margin: 0 }}>{formError}</p>}
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, height: 28, fontSize: 12 }} disabled={saving}>{saving ? '...' : t('Зачувај')}</button>
                <button type="button" className="btn-ghost" style={{ flex: 1, height: 28, fontSize: 12 }} onClick={() => { setCreating(false); setFormError('') }}>{t('Откажи')}</button>
              </div>
            </form>
          )}
        </div>

        <div className="sidebar-sep" />

        {/* По училиште - само градови/училишта со постови */}
        <div className="sidebar-block">
          <p className="sidebar-label">{t('По училиште')}</p>

          {loadingForums ? (
            <span style={{ fontSize: 11, color: 'var(--text-dim)', padding: '4px 14px' }}>Се вчитува...</span>
          ) : cityGroups.length === 0 ? (
            <span style={{ fontSize: 11, color: 'var(--text-dim)', padding: '4px 14px' }}>{t('Нема училишта уште')}</span>
          ) : (
            cityGroups.map(({ city, schools }) => (
              <div key={city}>
                {/* Копче за отворање/затворање на градот */}
                <button className="slink" style={{ width: '100%', textAlign: 'left', fontWeight: 600, fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => toggleCity(city)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 10, height: 10, flexShrink: 0, transition: 'transform .2s', transform: openCities[city] ? 'rotate(90deg)' : 'rotate(0deg)' }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                  {city}
                </button>

                {/* Листа на училишта за овој град */}
                {openCities[city] && (
                  <nav className="sidebar-nav" style={{ paddingLeft: 8 }}>
                    {schools.map(({ name }) => (
                      // Линкуваме до пребарување по училиште
                      <Link key={name} to={`/search?school=${encodeURIComponent(name)}`} className="slink">
                        <span className="slink-dot" />
                        {name}
                      </Link>
                    ))}
                  </nav>
                )}
              </div>
            ))
          )}
        </div>

        <div className="sidebar-sep" />

        <button className="new-post-btn" onClick={guard(onNewPost)}>
          + Нова објава
        </button>

      </div>
    </aside>
  )
}
