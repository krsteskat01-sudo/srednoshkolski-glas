import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import ReportModal from '../components/ReportModal'
import { useAuth } from '../services/auth'
import { getVote, subscribeRecentComments, toggleUpvote } from '../services/db'
import { timeAgo } from '../lib/utils'

function CommentRow({ comment }) {
  const { user, canPost } = useAuth()
  const navigate = useNavigate()
  const [reportOpen, setReportOpen] = useState(false)
  const [voteCount, setVoteCount] = useState(comment.upvoteCount ?? 0)
  const [voted, setVoted] = useState(false)

  useEffect(() => {
    setVoteCount(comment.upvoteCount ?? 0)
  }, [comment.upvoteCount])

  useEffect(() => {
    let cancelled = false
    if (!user || !comment.id) {
      setVoted(false)
      return undefined
    }
    getVote(user.uid, 'comment', comment.id)
      .then(vote => { if (!cancelled) setVoted(vote?.voteType === 'upvote') })
      .catch(() => { if (!cancelled) setVoted(false) })
    return () => { cancelled = true }
  }, [user, comment.id])

  async function handleVote() {
    if (!user) { navigate('/login'); return }
    if (!canPost) return

    const previousVoted = voted
    const previousCount = voteCount
    setVoted(!previousVoted)
    setVoteCount(count => count + (previousVoted ? -1 : 1))
    try {
      const nowVoted = await toggleUpvote(user.uid, 'comment', comment.id)
      setVoted(nowVoted)
    } catch (error) {
      console.error('Unable to vote on comment', error)
      setVoted(previousVoted)
      setVoteCount(previousCount)
    }
  }

  const threadHref = comment.forumSlug ? `/p/${comment.forumSlug}/${comment.postId}` : `/post/${comment.postId}`

  return (
    <div style={{
      padding: '14px 16px',
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-lg)',
      marginBottom: 8,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
        {comment.authorAvatarUrl ? (
          <img src={comment.authorAvatarUrl} alt={comment.authorPseudonym || ''} className="avatar avatar-xs" style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} />
        ) : (
          <div className="avatar avatar-xs" style={{ '--av-bg': comment.authorAvatarColor ?? '#7c3aed' }}>
            {comment.authorPseudonym?.slice(0, 2).toUpperCase() ?? '??'}
          </div>
        )}
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{comment.authorPseudonym ?? 'Анонимен'}</span>
        <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>{timeAgo(comment.createdAt)}</span>
        {comment.forumSlug && (
          <Link to={`/p/${comment.forumSlug}`} style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
            {comment.forumName || comment.forumSlug}
          </Link>
        )}
        <Link to={threadHref} style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--accent)', fontWeight: 500 }}>
          {comment.postTitle || 'Отвори тема'}
        </Link>
      </div>
      <p style={{
        fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.55,
        display: '-webkit-box', WebkitLineClamp: 3,
        WebkitBoxOrient: 'vertical', overflow: 'hidden',
      }}>
        {comment.body}
      </p>
      <div className="comment-actions-row" style={{ marginTop: 8 }}>
        <button className={`action-btn action-sm${voted ? ' voted' : ''}`} type="button" onClick={handleVote}>Гласај {voteCount}</button>
        <button className="action-btn action-sm" type="button" onClick={() => user ? navigate(`${threadHref}#comment-${comment.id}`) : navigate('/login')}>Одговори</button>
        <button className="action-btn action-sm action-report" type="button" onClick={() => user ? setReportOpen(true) : navigate('/login')}>Пријави</button>
      </div>
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="comment"
        targetId={comment.id}
        targetAuthor={comment.authorPseudonym || 'Анонимен'}
        forumId={comment.forumId}
        forumSlug={comment.forumSlug}
        postId={comment.postId}
      />
    </div>
  )
}

export default function RecentPage() {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const unsubscribe = subscribeRecentComments(
      data => {
        setComments(data)
        setLoading(false)
      },
      err => {
        console.error('Recent comments snapshot error:', err)
        setError('Не може да се вчитаат последните коментари.')
        setLoading(false)
      },
    )
    return unsubscribe
  }, [])

  return (
    <div className="page">
      <Sidebar onNewPost={() => {}} />
      <main className="feed">
        <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 20 }}>
          Последни коментари
        </h1>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
            <div className="admin-spinner" />
            Се вчитуваат коментарите...
          </div>
        ) : error ? (
          <div className="admin-fetch-error">{error}</div>
        ) : comments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: 14 }}>
            Нема коментари уште.
          </div>
        ) : (
          comments.map(comment => <CommentRow key={comment.id} comment={comment} />)
        )}
      </main>
      <aside className="right-col" />
    </div>
  )
}
