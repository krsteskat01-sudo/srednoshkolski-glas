// /admin/comments — листа и модерација на коментари
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../../services/auth'
import { timeAgo } from '../../lib/utils'
import { logModerationAction, softRemoveContent } from '../../services/moderation'

export default function AdminComments() {
  const { user } = useAuth()
  const [comments, setComments] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [acting,   setActing]   = useState(null)
  const [search,   setSearch]   = useState('')

  // Ги вчитуваме сите коментари (без composite index - само orderBy)
  useEffect(() => {
    const q = query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(200))
    getDocs(q)
      .then(snap => {
        const all = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        // Ги филтрираме избришаните на клиент
        setComments(all.filter(c => !c.isDeleted))
      })
      .catch(err => console.error('Admin comments error:', err))
      .finally(() => setLoading(false))
  }, [])

  // Бришење на коментар (soft delete)
  async function softDelete(comment) {
    if (!confirm('Избриши го овој коментар?')) return
    setActing(comment.id)
    await softRemoveContent('comment', comment.id, user.uid, 'admin')
    await logModerationAction({
      action: 'direct_remove', targetType: 'comment', targetId: comment.id,
      targetUser: comment.authorId ?? null, performedBy: user.uid, reason: 'Admin removal',
    })
    setComments(cs => cs.filter(c => c.id !== comment.id))
    setActing(null)
  }

  // Филтер по пребарување
  const filtered = search.trim()
    ? comments.filter(c =>
        c.body?.toLowerCase().includes(search.toLowerCase()) ||
        c.authorPseudonym?.toLowerCase().includes(search.toLowerCase())
      )
    : comments

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 4, letterSpacing: '-.3px' }}>Коментари</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
        {loading ? 'Се вчитуваат...' : `${comments.length} активни коментари`}
      </p>

      {/* Пребарување */}
      <input
        className="form-input"
        style={{ marginBottom: 16, maxWidth: 380 }}
        placeholder="Пребарај по содржина или автор..."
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
          {search ? 'Нема резултати за пребарувањето.' : 'Нема коментари.'}
        </p>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="admin-th">Содржина</th>
              <th className="admin-th">Автор</th>
              <th className="admin-th">↑</th>
              <th className="admin-th">Дискусија</th>
              <th className="admin-th">Пред</th>
              <th className="admin-th" style={{ textAlign: 'right' }}>Акции</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <tr key={c.id} className="admin-tr">
                <td className="admin-td" style={{ maxWidth: 300 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {c.body}
                  </span>
                </td>
                <td className="admin-td admin-td-muted" style={{ fontSize: 12 }}>{c.authorPseudonym}</td>
                <td className="admin-td admin-td-muted" style={{ fontSize: 12 }}>{c.upvoteCount ?? 0}</td>
                <td className="admin-td">
                  <Link
                    to={c.forumSlug ? `/p/${c.forumSlug}/${c.postId}` : `/post/${c.postId}`}
                    style={{ fontSize: 12, color: 'var(--accent)' }}
                    target="_blank"
                  >
                    {c.postTitle ? c.postTitle.slice(0, 30) + (c.postTitle.length > 30 ? '…' : '') : c.postId?.slice(0, 8) + '…'}
                  </Link>
                </td>
                <td className="admin-td admin-td-muted" style={{ fontSize: 12 }}>{timeAgo(c.createdAt)}</td>
                <td className="admin-td admin-td-actions">
                  <button className="admin-action-btn admin-action-btn-danger" disabled={acting === c.id} onClick={() => softDelete(c)}>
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
