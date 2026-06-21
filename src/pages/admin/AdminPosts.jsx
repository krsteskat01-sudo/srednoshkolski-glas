// /admin/posts — листа и модерација на сите дискусии
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, orderBy, limit, getDocs, updateDoc, doc } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../../services/auth'
import { timeAgo } from '../../lib/utils'
import { logModerationAction, softRemoveContent } from '../../services/moderation'

export default function AdminPosts() {
  const { user } = useAuth()
  const [posts,   setPosts]   = useState([])
  const [loading, setLoading] = useState(true)
  const [acting,  setActing]  = useState(null)
  const [search,  setSearch]  = useState('')

  // Ги вчитуваме сите постови (без composite index - само orderBy)
  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('lastActivityAt', 'desc'), limit(200))
    getDocs(q)
      .then(snap => {
        const all = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        // Ги филтрираме избришаните на клиент
        setPosts(all.filter(p => !p.isDeleted))
      })
      .catch(err => console.error('Admin posts error:', err))
      .finally(() => setLoading(false))
  }, [])

  // Закачување/откачување на пост
  async function togglePin(post) {
    setActing(post.id)
    await updateDoc(doc(db, 'posts', post.id), { isPinned: !post.isPinned })
    setPosts(ps => ps.map(p => p.id === post.id ? { ...p, isPinned: !p.isPinned } : p))
    setActing(null)
  }

  // Бришење на пост (soft delete)
  async function softDelete(post) {
    if (!confirm(`Избриши „${post.title}"?`)) return
    setActing(post.id)
    await softRemoveContent('post', post.id, user.uid, 'admin')
    await logModerationAction({
      action: 'direct_remove', targetType: 'post', targetId: post.id,
      targetUser: post.authorId ?? null, performedBy: user.uid, reason: 'Admin removal',
    })
    setPosts(ps => ps.filter(p => p.id !== post.id))
    setActing(null)
  }

  // Истакнување/отстранување на истакнато
  async function toggleFeatured(post) {
    setActing(post.id)
    await updateDoc(doc(db, 'posts', post.id), { isFeatured: !post.isFeatured })
    setPosts(ps => ps.map(p => p.id === post.id ? { ...p, isFeatured: !p.isFeatured } : p))
    setActing(null)
  }

  // Филтер по пребарување (наслов или автор)
  const filtered = search.trim()
    ? posts.filter(p =>
        p.title?.toLowerCase().includes(search.toLowerCase()) ||
        p.authorPseudonym?.toLowerCase().includes(search.toLowerCase()) ||
        p.forumSlug?.toLowerCase().includes(search.toLowerCase())
      )
    : posts

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 4, letterSpacing: '-.3px' }}>Дискусии</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
        {loading ? 'Се вчитуваат...' : `${posts.length} активни дискусии`}
      </p>

      {/* Пребарување */}
      <input
        className="form-input"
        style={{ marginBottom: 16, maxWidth: 380 }}
        placeholder="Пребарај по наслов, автор или форум..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {loading && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          <div className="admin-spinner" />Се вчитуваат...
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '20px 0' }}>
          {search ? 'Нема резултати за пребарувањето.' : 'Нема дискусии.'}
        </p>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="admin-th">Наслов</th>
              <th className="admin-th">Форум</th>
              <th className="admin-th">Автор</th>
              <th className="admin-th">↑</th>
              <th className="admin-th">💬</th>
              <th className="admin-th">Пред</th>
              <th className="admin-th" style={{ textAlign: 'right' }}>Акции</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id} className="admin-tr">
                <td className="admin-td" style={{ maxWidth: 240 }}>
                  <Link to={p.forumSlug ? `/p/${p.forumSlug}/${p.id}` : `/post/${p.id}`}
                    style={{ color: 'var(--text)', fontWeight: 500, fontSize: 13, textDecoration: 'none' }}
                    target="_blank">
                    {p.isPinned && '📌 '}{p.isFeatured && '★ '}{p.title}
                  </Link>
                </td>
                <td className="admin-td admin-td-muted">
                  <code className="slug-chip">{p.forumSlug}</code>
                </td>
                <td className="admin-td admin-td-muted" style={{ fontSize: 12 }}>{p.authorPseudonym}</td>
                <td className="admin-td admin-td-muted" style={{ fontSize: 12 }}>{p.upvoteCount ?? 0}</td>
                <td className="admin-td admin-td-muted" style={{ fontSize: 12 }}>{p.commentCount ?? 0}</td>
                <td className="admin-td admin-td-muted" style={{ fontSize: 12 }}>{timeAgo(p.lastActivityAt)}</td>
                <td className="admin-td admin-td-actions">
                  <button className="admin-action-btn" disabled={acting === p.id} onClick={() => togglePin(p)}>
                    {p.isPinned ? 'Откачи' : 'Закачи'}
                  </button>
                  <button className="admin-action-btn" disabled={acting === p.id} onClick={() => toggleFeatured(p)}>
                    {p.isFeatured ? '★ Отстрани' : '★ Истакни'}
                  </button>
                  <button className="admin-action-btn admin-action-btn-danger" disabled={acting === p.id} onClick={() => softDelete(p)}>
                    Избриши
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
