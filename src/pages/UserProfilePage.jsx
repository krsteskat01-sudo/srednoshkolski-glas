// UserProfilePage — ЈАВЕН профил на корисник (/u/:userId).
// Достапен за сите (вклучно гости). Прикажува аватар, псевдоним, училиште,
// дата на придружување, карма, и табови со објави и коментари.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getUserProfile, getUserContent } from '../services/db'
import { timeAgo } from '../lib/utils'
import Avatar from '../components/ui/Avatar'

function joinedText(ts) {
  if (!ts) return null
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleDateString('mk-MK', { month: 'long', year: 'numeric' })
}

function PostRow({ post }) {
  const href = post.forumSlug ? `/p/${post.forumSlug}/${post.id}` : `/post/${post.id}`
  return (
    <Link to={href} className="up-row">
      <div className="up-row-main">
        <span className="up-row-forum">{post.forumName || post.forumSlug || 'Општо'}</span>
        <span className="up-row-title">{post.title}</span>
        {post.body && <span className="up-row-body">{post.body.slice(0, 140)}</span>}
      </div>
      <div className="up-row-meta">
        <span>▲ {post.score ?? post.upvoteCount ?? 0}</span>
        <span>💬 {post.commentCount ?? 0}</span>
        <span>{timeAgo(post.createdAt)}</span>
      </div>
    </Link>
  )
}

function CommentRow({ comment }) {
  const href = comment.forumSlug ? `/p/${comment.forumSlug}/${comment.postId}` : `/post/${comment.postId}`
  return (
    <Link to={href} className="up-row">
      <div className="up-row-main">
        <span className="up-row-forum">коментар во „{comment.postTitle || 'дискусија'}"</span>
        <span className="up-row-body">{comment.body?.slice(0, 180)}</span>
      </div>
      <div className="up-row-meta">
        <span>▲ {comment.score ?? comment.upvoteCount ?? 0}</span>
        <span>{timeAgo(comment.createdAt)}</span>
      </div>
    </Link>
  )
}

export default function UserProfilePage() {
  const { userId } = useParams()
  const [profile, setProfile] = useState(undefined) // undefined=loading, null=not found
  const [content, setContent] = useState({ posts: [], comments: [], karma: 0 })
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('posts')

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([getUserProfile(userId), getUserContent(userId).catch(() => ({ posts: [], comments: [], karma: 0 }))])
      .then(([prof, cont]) => {
        if (!alive) return
        setProfile(prof)
        setContent(cont)
      })
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [userId])

  if (loading) {
    return (
      <div className="up-page">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          <div className="admin-spinner" /> Се вчитува профил...
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="up-page">
        <p style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          Корисникот не постои. <Link to="/" style={{ color: 'var(--accent)' }}>Назад на почетна</Link>
        </p>
      </div>
    )
  }

  const joined = joinedText(profile.createdAt)

  return (
    <div className="up-page">
      {/* Хедер */}
      <div className="up-header">
        <Avatar url={profile.avatar} pseudonym={profile.pseudonym} color={profile.avatarColor || '#7c3aed'} size={72} />
        <div className="up-header-info">
          <h1 className="up-name">{profile.pseudonym || 'Анонимен'}</h1>
          <div className="up-tags">
            {profile.school && <span className="school-tag school-a">{profile.school}</span>}
            {joined && <span className="up-joined">Член од {joined}</span>}
          </div>
        </div>
        <div className="up-karma">
          <span className="up-karma-n">{content.karma}</span>
          <span className="up-karma-l">карма</span>
        </div>
      </div>

      {/* Статистики */}
      <div className="up-stats">
        <div className="up-stat"><strong>{content.posts.length}</strong> објави</div>
        <div className="up-stat"><strong>{content.comments.length}</strong> коментари</div>
      </div>

      {/* Табови */}
      <div className="up-tabs">
        <button className={`up-tab${tab === 'posts' ? ' active' : ''}`} onClick={() => setTab('posts')}>
          Објави
        </button>
        <button className={`up-tab${tab === 'comments' ? ' active' : ''}`} onClick={() => setTab('comments')}>
          Коментари
        </button>
      </div>

      {/* Содржина */}
      <div className="up-content">
        {tab === 'posts' && (
          content.posts.length === 0
            ? <p className="up-empty">Нема јавни објави.</p>
            : content.posts.map(p => <PostRow key={p.id} post={p} />)
        )}
        {tab === 'comments' && (
          content.comments.length === 0
            ? <p className="up-empty">Нема јавни коментари.</p>
            : content.comments.map(c => <CommentRow key={c.id} comment={c} />)
        )}
      </div>
    </div>
  )
}
