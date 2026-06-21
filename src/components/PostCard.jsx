// PostCard - картичка за еден пост во фидот
// Прикажува наслов, автор, форум, гласови и коментари

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FORUM_COLORS, FORUM_LABELS } from '../lib/forumMeta'
import { timeAgo } from '../lib/utils'
import { useAuth } from '../services/auth'
import { getVote, castVote, isPostSaved, toggleSavePost } from '../services/db'
import Avatar from './ui/Avatar'
import { ForumBadge, StatusBadge } from './ui/Badge'
import ReportModal from './ReportModal'
import PollWidget from './PollWidget'
import PostImages from './PostImages'
import ReactionBar from './ReactionBar'
import TranslateButton from './TranslateButton'
import AuthorLink from './ui/AuthorLink'

export default function PostCard({ post, hideForumChip = false }) {
  const { user } = useAuth()
  const navigate  = useNavigate()

  const [voteCount,  setVoteCount]  = useState(post.upvoteCount ?? post.votes ?? 0)
  const [myVote,     setMyVote]     = useState(null) // 'upvote' | 'downvote' | null
  const [saved,      setSaved]      = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  // Ги читаме боите и името на форумот
  const forumKey    = post.forumSlug ?? post.forum ?? 'general'
  const forumColors = FORUM_COLORS[forumKey] ?? FORUM_COLORS.general
  const forumName   = post.forumName ?? FORUM_LABELS[forumKey] ?? forumKey

  const authorName  = post.authorPseudonym ?? 'Анонимен'
  const authorColor = post.authorAvatarColor ?? '#7c3aed'
  const commentCount = post.commentCount ?? 0
  const postLink    = post.forumSlug ? `/p/${post.forumSlug}/${post.id}` : `/post/${post.id}`
  const isOwner     = user?.uid === post.authorId

  // Кога се менуваат гласовите однадвор, го ажурираме и локалниот бројач
  useEffect(() => {
    setVoteCount(post.upvoteCount ?? post.votes ?? 0)
  }, [post.upvoteCount, post.votes])

  // Проверуваме дали корисникот веќе гласал за овој пост
  useEffect(() => {
    if (!user || !post.id) { setMyVote(null); return }
    getVote(user.uid, 'post', post.id)
      .then(v => setMyVote(v?.voteType ?? null))
      .catch(() => setMyVote(null))
  }, [user, post.id])

  // Проверуваме дали постот е зачуван
  useEffect(() => {
    if (!user || !post.id) { setSaved(false); return }
    isPostSaved(user.uid, post.id).then(setSaved).catch(() => setSaved(false))
  }, [user, post.id])

  async function handleSave(e) {
    e.stopPropagation(); e.preventDefault()
    if (!user) { navigate('/login'); return }
    const next = await toggleSavePost(user.uid, post.id)
    setSaved(next)
    window.dispatchEvent(new CustomEvent('app-toast', {
      detail: { message: next ? 'Зачувано!' : 'Отстрането од зачувани.', type: 'success' }
    }))
  }

  // Оваа функција го обработува гласањето (горе или доле)
  async function handleVote(type) {
    if (!user) { navigate('/login'); return }

    const prevVote  = myVote
    const prevCount = voteCount

    // Оптимистично ажурирање пред да чекаме Firebase
    if (myVote === type) {
      setMyVote(null)
      setVoteCount(c => type === 'upvote' ? c - 1 : c + 1)
    } else if (myVote === null) {
      setMyVote(type)
      setVoteCount(c => type === 'upvote' ? c + 1 : c - 1)
    } else {
      setMyVote(type)
      setVoteCount(c => type === 'upvote' ? c + 2 : c - 2)
    }

    try {
      const result = await castVote(user.uid, 'post', post.id, type)
      setMyVote(result)
    } catch {
      // Ако има грешка, ги враќаме старите вредности
      setMyVote(prevVote)
      setVoteCount(prevCount)
    }
  }

  return (
    <>
      <article className={`post-card${post.isPinned ? ' pinned' : ''} reveal visible`}>

        {/* Лево - копчиња за гласање */}
        <div className="post-vote">
          <button
            className={`vote-btn vote-up${myVote === 'upvote' ? ' voted' : ''}`}
            onClick={e => { e.stopPropagation(); handleVote('upvote') }}
            type="button"
            aria-label="Гласај горе"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="18 15 12 9 6 15" />
            </svg>
          </button>
          <span className={`vote-count${myVote ? ' voted-count' : ''}`}>{voteCount}</span>
          <button
            className={`vote-btn vote-down${myVote === 'downvote' ? ' voted-down' : ''}`}
            onClick={e => { e.stopPropagation(); handleVote('downvote') }}
            type="button"
            aria-label="Гласај доле"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>

        {/* Десно - содржина на постот */}
        <div className="post-body">

          {/* Ознаки - форум, истакнато, закачено */}
          <div className="post-tags">
            {!hideForumChip && (
              <ForumBadge
                bg={forumColors.bg}
                tx={forumColors.tx}
                dot={forumColors.dot}
                label={forumName}
              />
            )}
            {post.isFeatured && <StatusBadge variant="featured">★ Истакнато</StatusBadge>}
            {post.isPinned   && <StatusBadge variant="pinned">Закачено</StatusBadge>}
          </div>

          {/* Наслов */}
          <h2 className="post-title">
            <Link to={postLink}>
              {post.isDeleted ? 'Постот е избришан' : post.title}
            </Link>
          </h2>

          {/* Краток преглед на содржината */}
          {post.body && !post.isDeleted && (
            <>
              <p className="post-excerpt">
                {post.body.length > 220 ? `${post.body.slice(0, 220)}...` : post.body}
              </p>
              <div onClick={e => { e.stopPropagation(); e.preventDefault() }}>
                <TranslateButton text={post.body} />
              </div>
            </>
          )}

          {/* Слики */}
          {post.images?.length > 0 && !post.isDeleted && (
            <PostImages images={post.images} thumbnail />
          )}

          {/* Анкета */}
          {post.hasPoll && !post.isDeleted && (
            <PollWidget postId={post.id} />
          )}

          {/* Автор, статистики, пријави */}
          <div className="post-meta-row">
            <div className="post-author">
              <Avatar
                photoURL={post.authorAvatarUrl}
                pseudonym={authorName}
                color={authorColor}
                size={24}
              />
              <AuthorLink authorId={post.authorId}>{authorName}</AuthorLink>
              {post.authorSchoolName && (
                <span className="school-tag school-a">{post.authorSchoolName}</span>
              )}
              <span className="post-time">{timeAgo(post.createdAt)}</span>
            </div>

            <div className="post-stats">
              {/* Реакции како на Facebook */}
              {!post.isDeleted && <ReactionBar post={post} />}

              {/* Број на коментари */}
              <span className="stat-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
                {commentCount}
              </span>

              {/* Зачувај */}
              {user && (
                <button
                  className="stat-item"
                  type="button"
                  onClick={handleSave}
                  title={saved ? 'Отстрани од зачувани' : 'Зачувај'}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: saved ? 'var(--accent)' : 'var(--text-dim)' }}
                >
                  <svg viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
                    <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>
                  </svg>
                </button>
              )}

              {/* Пријави (само за други корисници) */}
              {user && !isOwner && (
                <button
                  className="stat-item report-btn"
                  type="button"
                  onClick={e => { e.stopPropagation(); e.preventDefault(); setReportOpen(true) }}
                  title="Пријави"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                    <line x1="4" y1="22" x2="4" y2="15" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </article>

      {/* Модал за пријавување */}
      {reportOpen && (
        <ReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          targetType="post"
          targetId={post.id}
          targetAuthor={authorName}
          forumId={post.forumId}
          forumSlug={post.forumSlug}
          postId={post.id}
        />
      )}
    </>
  )
}
