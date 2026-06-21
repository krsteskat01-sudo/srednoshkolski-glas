// /admin — главен административен панел со статистики
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore'
import { db } from '../../services/firebase'

// Ги вчитуваме статистиките без composite indexes
async function fetchStats() {
  const [postsSnap, commentsSnap, reportsSnap, usersSnap] = await Promise.all([
    getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(500))),
    getDocs(query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(500))),
    getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(200))),
    getDocs(collection(db, 'users')),
  ])

  const posts    = postsSnap.docs.filter(d => !d.data().isDeleted).length
  const comments = commentsSnap.docs.filter(d => !d.data().isDeleted).length
  const reports  = reportsSnap.docs.filter(d => d.data().status === 'pending').length
  const users    = usersSnap.size

  return { posts, comments, reports, users }
}

const QUICK_LINKS = [
  { to: '/admin/forums',   label: 'Управувај форуми',    desc: 'Создај, уреди или избриши форуми' },
  { to: '/admin/reports',  label: 'Разгледај пријави',   desc: 'Пријави на чекање за модерација' },
  { to: '/admin/posts',    label: 'Модерирај дискусии',  desc: 'Отстрани или закачи дискусии' },
  { to: '/admin/comments', label: 'Модерирај коментари', desc: 'Отстрани несоодветни коментари' },
  { to: '/admin/users',    label: 'Управувај корисници',  desc: 'Бан, разбан, промена на улоги' },
]

export default function AdminDashboard() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 6, letterSpacing: '-.3px' }}>
        Администраторски панел
      </h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
        Добредојде. Управувај со форумите, пријавите и корисниците.
      </p>

      {/* Статистики */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }}>
        {[
          { label: 'Дискусии',  value: stats?.posts,   warn: false },
          { label: 'Коментари', value: stats?.comments, warn: false },
          { label: 'Пријави',   value: stats?.reports,  warn: (stats?.reports ?? 0) > 0 },
          { label: 'Корисници', value: stats?.users,    warn: false },
        ].map(({ label, value, warn }) => (
          <div key={label} className="admin-stat" style={{ alignItems: 'flex-start', padding: '14px 16px' }}>
            <span className="admin-stat-n" style={{ color: warn ? '#ef4444' : undefined }}>
              {loading ? '—' : (value ?? '—')}
            </span>
            <span className="admin-stat-l">{label}</span>
          </div>
        ))}
      </div>

      {/* Брзи линкови */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {QUICK_LINKS.map(({ to, label, desc }) => (
          <Link
            key={to}
            to={to}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '14px 18px',
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--r-lg)', textDecoration: 'none',
              transition: 'border-color .15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)' }}
          >
            <div>
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', margin: 0 }}>{label}</p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>{desc}</p>
            </div>
            <svg viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2" style={{ width: 16, height: 16, flexShrink: 0 }}>
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </Link>
        ))}
      </div>
    </div>
  )
}
