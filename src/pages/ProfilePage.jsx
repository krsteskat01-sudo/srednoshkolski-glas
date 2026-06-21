// ProfilePage - страна за профилот на корисникот
// Тука корисникот може да го уредува профилот, да ги гледа своите дискусии и зачуваните постови

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { deletePost, subscribeUserPosts, updatePostText, getSavedPosts } from '../services/db'
import { timeAgo } from '../lib/utils'
import AvatarPicker from '../components/AvatarPicker'
import SchoolSelect from '../components/SchoolSelect'
import { usePrefs } from '../services/prefs'

// Таб копче
function TabButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '8px 18px', fontSize: 13, fontWeight: 600,
        borderRadius: '6px 6px 0 0', border: 'none', cursor: 'pointer',
        background: active ? 'var(--surface)' : 'transparent',
        color: active ? 'var(--accent)' : 'var(--text-muted)',
        borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
        transition: 'color .15s, border-color .15s',
      }}
    >
      {children}
    </button>
  )
}

// Еден пост во листата
function PostRow({ post, onEdit, onDelete, acting }) {
  const href = post.forumSlug ? `/p/${post.forumSlug}/${post.id}` : `/post/${post.id}`

  return (
    <article style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12, background: 'var(--surface-2)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <Link to={href} style={{ color: 'var(--text)', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
            {post.isDeleted
              ? (post.deletedByRole === 'admin' ? 'Постот е отстранет од модератор' : 'Постот е избришан')
              : post.title}
          </Link>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            {post.forumName || post.forumSlug || '-'} · {timeAgo(post.createdAt)}
            {post.editedAt ? ` · уредено ${timeAgo(post.editedAt)}` : ''}
          </p>
        </div>

        {onEdit && !post.isDeleted && (
          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
            <button className="action-btn action-sm" type="button" disabled={acting} onClick={onEdit}>Уреди</button>
            <button className="action-btn action-sm action-report" type="button" disabled={acting} onClick={onDelete}>
              {acting ? '...' : 'Избриши'}
            </button>
          </div>
        )}
      </div>

      {!post.isDeleted && post.body && (
        <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          {post.body.length > 220 ? `${post.body.slice(0, 220)}...` : post.body}
        </p>
      )}
    </article>
  )
}

export default function ProfilePage() {
  const { user, profile, updateProfile, signOut } = useAuth()
  const { t, lang, setLang, dyslexic, toggleDyslexic, languages } = usePrefs()

  // Форма
  const [pseudonym, setPseudonym] = useState(profile?.pseudonym ?? '')
  const [school,    setSchool]    = useState(profile?.school ?? '')
  const [year,      setYear]      = useState(profile?.year ?? '')
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar ?? '')
  const [saving,    setSaving]    = useState(false)
  const [saved,     setSaved]     = useState(false)
  const [error,     setError]     = useState('')
  const [formReady, setFormReady] = useState(false)

  // Кога профилот ќе се вчита (особено за нови сметки каде profile е null на почеток),
  // ги полниме полињата од формата еднаш. Без ова формата остануваше празна.
  useEffect(() => {
    if (profile && !formReady) {
      setPseudonym(profile.pseudonym ?? '')
      setSchool(profile.school ?? '')
      setYear(profile.year ?? '')
      setAvatarUrl(profile.avatar ?? '')
      setFormReady(true)
    }
  }, [profile, formReady])

  // Табови: 'posts' | 'saved'
  const [tab, setTab] = useState('posts')

  // Мои дискусии
  const [posts,        setPosts]        = useState([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [postsError,   setPostsError]   = useState('')
  const [actingPostId, setActingPostId] = useState('')

  // Зачувани постови
  const [savedPosts,        setSavedPosts]        = useState([])
  const [loadingSaved,      setLoadingSaved]      = useState(false)
  const [savedLoaded,       setSavedLoaded]       = useState(false)

  // Ги вчитуваме постовите на корисникот во реално време
  useEffect(() => {
    if (!user?.uid) return
    setLoadingPosts(true)
    const unsub = subscribeUserPosts(
      user.uid,
      data  => { setPosts(data); setLoadingPosts(false) },
      ()    => { setPostsError('Не може да се вчита историјата на дискусии.'); setLoadingPosts(false) }
    )
    return unsub
  }, [user?.uid])

  // Ги вчитуваме зачуваните постови при прв клик на табот
  useEffect(() => {
    if (tab !== 'saved' || savedLoaded || !user?.uid) return
    setLoadingSaved(true)
    getSavedPosts(user.uid)
      .then(data => { setSavedPosts(data); setSavedLoaded(true) })
      .catch(() => setSavedLoaded(true))
      .finally(() => setLoadingSaved(false))
  }, [tab, savedLoaded, user?.uid])

  async function handleSave(e) {
    e.preventDefault()
    if (!pseudonym.trim()) { setError('Псевдонимот е задолжителен.'); return }
    setSaving(true); setError(''); setSaved(false)
    try {
      await updateProfile({ pseudonym: pseudonym.trim(), school, year, avatar: avatarUrl || null })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      setError('Не успеа. Обиди се повторно.')
    } finally {
      setSaving(false)
    }
  }

  async function handleEditPost(post) {
    if (!user || post.authorId !== user.uid || post.isDeleted) return
    const newTitle = window.prompt('Нов наслов:', post.title || '')
    if (!newTitle || newTitle.trim().length < 3 || newTitle.trim().length > 200) return
    const newBody = window.prompt('Нова содржина:', post.body || '')
    if (newBody == null || !newBody.trim()) return
    setActingPostId(post.id)
    try { await updatePostText(post.id, { title: newTitle, body: newBody, editedBy: user.uid }) }
    finally { setActingPostId('') }
  }

  async function handleDeletePost(post) {
    if (!user || post.authorId !== user.uid || post.isDeleted) return
    if (!window.confirm('Да се избрише дискусијата?')) return
    setActingPostId(post.id)
    try { await deletePost(post.id, user.uid, 'author') }
    finally { setActingPostId('') }
  }

  return (
    <div style={{ maxWidth: 760, margin: '40px auto', padding: '0 16px 80px' }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 24, letterSpacing: '-.3px' }}>
        Мојот профил
      </h1>

      {/* Аватар приказ */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        {avatarUrl
          ? <img src={avatarUrl} alt="аватар" style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border)' }} />
          : <div className="avatar" style={{ '--av-bg': '#7c3aed', width: 56, height: 56, fontSize: 20 }}>{pseudonym.slice(0, 2).toUpperCase() || '??'}</div>
        }
        <div>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', margin: 0 }}>{pseudonym || '-'}</p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>{user?.email}</p>
        </div>
      </div>

      {/* Преференци: пристапност + јазик */}
      <div className="widget" style={{ padding: 24, marginBottom: 18 }}>
        <h2 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', margin: '0 0 16px' }}>
          {t('Преференци')}
        </h2>

        <div className="a11y-row" style={{ padding: '8px 0' }}>
          <span>
            {t('Дислексичен режим')}
            <span style={{ display: 'block', fontSize: 11, color: 'var(--text-dim)', fontWeight: 400 }}>
              {t('Полесно читање за дислексија')}
            </span>
          </span>
          <button
            type="button"
            className={`pref-switch${dyslexic ? ' on' : ''}`}
            onClick={toggleDyslexic}
            role="switch"
            aria-checked={dyslexic}
            aria-label={t('Дислексичен режим')}
          />
        </div>

        <div style={{ marginTop: 8 }}>
          <label className="form-label" style={{ marginBottom: 6 }}>{t('Јазик')}</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {languages.map(l => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`year-chip${lang === l.code ? ' active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <span style={{ fontSize: 15 }}>{l.flag}</span> {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Форма за уредување */}
      <div className="widget" style={{ padding: 24, marginBottom: 18 }}>
        <form onSubmit={handleSave}>
          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Псевдоним *</label>
            <input className="form-input" type="text" value={pseudonym} onChange={e => setPseudonym(e.target.value)} maxLength={20} />
            <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 3 }}>{pseudonym.length}/20</p>
          </div>

          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Аватар</label>
            <AvatarPicker selected={avatarUrl} onSelect={setAvatarUrl} />
          </div>

          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Училиште</label>
            <SchoolSelect value={school} onChange={setSchool} />
            <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 4 }}>
              Избери од списокот или внеси го твоето училиште ако го нема.
            </p>
          </div>

          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Школска година (опционално)</label>
            <div className="year-options">
              {[{ v: '', label: 'Без избор' }, { v: '1', label: '1-ва' }, { v: '2', label: '2-ра' }, { v: '3', label: '3-та' }, { v: '4', label: '4-та' }].map(({ v, label }) => (
                <button key={v} type="button" className={`year-chip${year === v ? ' active' : ''}`} onClick={() => setYear(v)}>{label}</button>
              ))}
            </div>
          </div>

          {error && <p style={{ fontSize: 12, color: '#b91c1c', marginBottom: 12 }}>{error}</p>}
          {saved  && <p style={{ fontSize: 12, color: '#22c55e', marginBottom: 12 }}>Зачувано!</p>}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
            <button type="button" className="btn-ghost" style={{ color: '#b91c1c', borderColor: '#b91c1c' }} onClick={signOut}>
              Одјави се
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Се зачувува...' : 'Зачувај промени'}
            </button>
          </div>
        </form>
      </div>

      {/* Табови */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: 0 }}>
        <TabButton active={tab === 'posts'} onClick={() => setTab('posts')}>
          Мои дискусии {posts.length > 0 && `(${posts.length})`}
        </TabButton>
        <TabButton active={tab === 'saved'} onClick={() => setTab('saved')}>
          Зачувани {savedLoaded && savedPosts.length > 0 && `(${savedPosts.length})`}
        </TabButton>
      </div>

      {/* Содржина на табовите */}
      <div className="widget" style={{ padding: 24, borderRadius: '0 8px 8px 8px' }}>

        {/* Мои дискусии */}
        {tab === 'posts' && (
          loadingPosts ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Се вчитуваат дискусиите...</p>
          ) : postsError ? (
            <p style={{ fontSize: 13, color: '#b91c1c' }}>{postsError}</p>
          ) : posts.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Сè уште немаш објавено дискусија.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {posts.map(post => (
                <PostRow
                  key={post.id}
                  post={post}
                  acting={actingPostId === post.id}
                  onEdit={() => handleEditPost(post)}
                  onDelete={() => handleDeletePost(post)}
                />
              ))}
            </div>
          )
        )}

        {/* Зачувани постови */}
        {tab === 'saved' && (
          loadingSaved ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Се вчитуваат зачуваните...</p>
          ) : savedPosts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="1.5" style={{ width: 40, height: 40, margin: '0 auto 12px', display: 'block' }}>
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>
              </svg>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Немаш зачувани дискусии.<br />
                Кликни на иконата 🔖 на некоја дискусија за да ја зачуваш.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {savedPosts.map(post => (
                <PostRow key={post.id} post={post} />
              ))}
            </div>
          )
        )}
      </div>
    </div>
  )
}
