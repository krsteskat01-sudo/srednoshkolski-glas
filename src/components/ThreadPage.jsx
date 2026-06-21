// ThreadPage - страна за една дискусија со сите коментари
// Прикажува главниот пост и листа на коментари

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../services/auth'
import {
  createComment, deleteComment, deletePost,
  getVote, incrementPostView, isThreadFollowed, isPostSaved,
  resolveMentions, subscribeComments, subscribePost,
  toggleThreadFollow, toggleSavePost, castVote,
  updateCommentText, updatePostText,
} from '../services/db'
import MentionTextarea from './MentionTextarea'
import ReportModal from './ReportModal'
import TranslateButton from './TranslateButton'
import { timeAgo } from '../lib/utils'
import Avatar from './ui/Avatar'
import Button from './ui/Button'
import PollWidget from './PollWidget'
import PostImages from './PostImages'
import ReactionBar from './ReactionBar'
import AuthorLink from './ui/AuthorLink'

// Прикажува @ споменувања со боја и линк
function MentionText({ text }) {
  const parts = String(text).split(/(@[\p{L}\p{N}_-]+)/gu)
  return parts.map((part, i) =>
    part.startsWith('@')
      ? <Link key={i} to={`/search?q=${encodeURIComponent(part)}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>{part}</Link>
      : part
  )
}

// Копира линк и прикажува toast порака
async function copyLink(url) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
    } else {
      // Fallback за прелистувачи без clipboard API
      const el = document.createElement('textarea')
      el.value = url
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    window.dispatchEvent(new CustomEvent('app-toast', {
      detail: { message: 'Линкот е копиран!', type: 'success' }
    }))
  } catch {
    window.dispatchEvent(new CustomEvent('app-toast', {
      detail: { message: 'Не можеше да се копира линкот.', type: 'error' }
    }))
  }
}

// Копче за споделување — прикажано за сите корисници
function ShareButton({ url, label = 'Сподели' }) {
  return (
    <button
      className="action-btn action-sm"
      type="button"
      onClick={() => copyLink(url)}
      title="Копирај линк"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 12, height: 12 }}>
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
      </svg>
      {label}
    </button>
  )
}

// Максимална длабочина на вгнездување на коментари
const MAX_DEPTH = 6

// Гради дрво од рамна листа на коментари (parent → replies)
// Заштитено од циклуси и бесконечна рекурзија
function buildCommentTree(comments) {
  const nodes = comments.map(c => ({ ...c, replies: [] }))
  const byId  = {}
  nodes.forEach(n => { byId[n.id] = n })

  const roots = []
  nodes.forEach(n => {
    const parentId = n.parentCommentId
    // Додаваме само ако родителот постои И не е самиот коментар (циклус)
    if (parentId && byId[parentId] && parentId !== n.id) {
      byId[parentId].replies.push(n)
    } else {
      roots.push(n)
    }
  })
  return roots
}

// Ги сортира коментарите според избраното сортирање
// depth ограничување спречува stack overflow на многу длабоки нишки
function sortComments(list, sort, depth = 0) {
  const getDate  = c => c.createdAt?.toDate ? c.createdAt.toDate().getTime() : new Date(c.createdAt ?? 0).getTime()
  const getScore = c => c.upvoteCount ?? 0

  const sorted = [...list].sort((a, b) => {
    if (sort === 'newest') return getDate(b) - getDate(a)
    if (sort === 'oldest') return getDate(a) - getDate(b)
    return getScore(b) - getScore(a) || getDate(a) - getDate(b)
  })

  if (depth >= MAX_DEPTH) return sorted // престануваме со рекурзија
  return sorted.map(c => ({ ...c, replies: sortComments(c.replies || [], sort, depth + 1) }))
}

// Копче за гласање на пост или коментар
function VoteButton({ targetType, targetId, count = 0 }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [myVote, setMyVote] = useState(null) // 'upvote' | 'downvote' | null
  const [localCount, setLocalCount] = useState(count)

  useEffect(() => { setLocalCount(count) }, [count])

  useEffect(() => {
    if (!user) { setMyVote(null); return }
    getVote(user.uid, targetType, targetId)
      .then(v => setMyVote(v?.voteType ?? null))
      .catch(() => setMyVote(null))
  }, [user, targetType, targetId])

  async function handleVote(type) {
    if (!user) { navigate('/login'); return }

    const prevVote = myVote
    const prevCount = localCount

    if (myVote === type) {
      setMyVote(null)
      setLocalCount(c => type === 'upvote' ? c - 1 : c + 1)
    } else if (myVote === null) {
      setMyVote(type)
      setLocalCount(c => type === 'upvote' ? c + 1 : c - 1)
    } else {
      setMyVote(type)
      setLocalCount(c => type === 'upvote' ? c + 2 : c - 2)
    }

    try {
      const result = await castVote(user.uid, targetType, targetId, type)
      setMyVote(result)
    } catch {
      setMyVote(prevVote)
      setLocalCount(prevCount)
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <button
        className={`action-btn action-sm${myVote === 'upvote' ? ' voted' : ''}`}
        type="button"
        onClick={() => handleVote('upvote')}
        aria-label="Гласај горе"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 13, height: 13 }}>
          <polyline points="18 15 12 9 6 15" />
        </svg>
        {localCount}
      </button>
      <button
        className={`action-btn action-sm${myVote === 'downvote' ? ' voted-down' : ''}`}
        type="button"
        onClick={() => handleVote('downvote')}
        aria-label="Гласај доле"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 13, height: 13 }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </div>
  )
}

// Форма за пишување нов коментар или одговор
function CommentForm({ post, parentCommentId = null, onDone, autoFocus = false }) {
  const { user, profile, canPost } = useAuth()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Оваа функција го праќа коментарот во Firebase
  async function handleSubmit() {
    if (!user) { navigate('/login'); return }
    if (!canPost || !text.trim()) return

    setSubmitting(true)
    setError('')
    try {
      await createComment({
        threadId: post.id,
        postTitle: post.title,
        forumId: post.forumId,
        forumSlug: post.forumSlug,
        forumName: post.forumName,
        parentCommentId,
        body: text,
        mentions: await resolveMentions(text),
        author: {
          uid: user.uid,
          pseudonym: profile?.pseudonym || 'Анонимен',
          avatarUrl: profile?.avatar ?? '',
          school: profile?.school || '',
          avatarColor: profile?.avatarColor || '#4f46e5',
        },
      })
      setText('')
      onDone?.()
    } catch (err) {
      setError(err.message || 'Не успеа да се објави коментарот.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) {
    return (
      <div className="comment-box reveal visible" style={{ justifyContent: 'center' }}>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '12px 0' }}>
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Најави се</Link> за да коментираш.
        </p>
      </div>
    )
  }

  if (!canPost) {
    return (
      <div className="comment-box reveal visible">
        <p style={{ fontSize: 13, color: '#b91c1c', padding: '12px 0' }}>Заврши онбординг за да коментираш.</p>
      </div>
    )
  }

  return (
    <div className="comment-box reveal visible" style={parentCommentId ? { marginTop: 8 } : undefined}>
      <Avatar url={profile?.avatar} pseudonym={profile?.pseudonym} color={profile?.avatarColor || '#7c3aed'} />
      <div className="comment-form">
        <MentionTextarea
          className="comment-input"
          rows={parentCommentId ? 2 : 3}
          placeholder={parentCommentId ? 'Напиши одговор...' : 'Напиши коментар...'}
          value={text}
          onChange={setText}
          autoFocus={autoFocus}
        />
        {error && <p style={{ fontSize: 12, color: '#b91c1c', marginTop: 6 }}>{error}</p>}
        <div className="comment-toolbar visible">
          <Button
            size="sm"
            disabled={!text.trim() || submitting}
            onClick={handleSubmit}
          >
            {submitting ? 'Се испраќа...' : parentCommentId ? 'Одговори' : 'Коментирај'}
          </Button>
          {parentCommentId && (
            <Button variant="ghost" size="sm" onClick={onDone}>Откажи</Button>
          )}
        </div>
      </div>
    </div>
  )
}

// Еден коментар со сите негови акции и одговори
function Comment({ comment, post, depth = 0 }) {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [reportOpen, setReportOpen] = useState(false)
  const [replyOpen, setReplyOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(comment.body || '')

  const authorName = comment.authorPseudonym || 'Гостин'
  const isAuthor = user?.uid === comment.authorId
  const canEdit = isAuthor || isAdmin

  // Го зачувува уредениот коментар
  async function handleEditSave() {
    if (!editText.trim()) return
    await updateCommentText(comment.id, { body: editText, editedBy: user.uid })
    setEditing(false)
  }

  // Го брише коментарот (трајно — заедно со одговорите)
  async function handleDelete() {
    if (!window.confirm('Да се избрише коментарот? Ова е трајно.')) return
    await deleteComment(comment.id)
  }

  const commentUrl = `${window.location.origin}/p/${post.forumSlug}/${post.id}#comment-${comment.id}`

  return (
    <div className="comment" id={`comment-${comment.id}`} style={{ marginLeft: depth ? 18 : 0 }}>
      <div className="comment-gutter">
        <Avatar url={comment.authorAvatarUrl} pseudonym={authorName} color={comment.authorAvatarColor || '#5b21b6'} size={24} />
        <div className="comment-line" />
      </div>

      <div className="comment-content">
        {/* Хедер на коментарот */}
        <div className="comment-header">
          <AuthorLink authorId={comment.authorId}>{authorName}</AuthorLink>
          {comment.authorSchoolName && <span className="school-tag school-a">{comment.authorSchoolName}</span>}
          {comment.authorId === post.authorId && <span className="op-label">АВТ</span>}
          <span className="comment-time">{timeAgo(comment.createdAt)}</span>
          {comment.editedAt && <span className="comment-time">· уредено {timeAgo(comment.editedAt)}</span>}
          {comment.replies?.length > 0 && (
            <button className="action-btn action-sm" type="button" onClick={() => setCollapsed(v => !v)}>
              {collapsed ? 'Прикажи' : 'Скриј'}
            </button>
          )}
        </div>

        {/* Содржина на коментарот */}
        {!collapsed && (
          <>
            {comment.isDeleted ? (
              <p className="comment-text" style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>
                {comment.deletedByRole === 'admin' ? 'Коментарот е отстранет од модератор.' : 'Коментарот е избришан од корисникот.'}
              </p>
            ) : editing ? (
              <div>
                <MentionTextarea className="comment-input" rows={2} value={editText} onChange={setEditText} autoFocus />
                <div className="comment-actions-row" style={{ marginTop: 6 }}>
                  <button className="action-btn action-sm" type="button" onClick={handleEditSave}>Зачувај</button>
                  <button className="action-btn action-sm" type="button" onClick={() => setEditing(false)}>Откажи</button>
                </div>
              </div>
            ) : (
              <>
                <p className="comment-text"><MentionText text={comment.body} /></p>
                <TranslateButton text={comment.body} />
              </>
            )}

            {/* Акции */}
            <div className="comment-actions-row">
              <VoteButton targetType="comment" targetId={comment.id} count={comment.upvoteCount ?? 0} />
              <button className="action-btn action-sm" type="button" onClick={() => user ? setReplyOpen(true) : navigate('/login')}>Одговори</button>
              {canEdit && !comment.isDeleted && (
                <button className="action-btn action-sm" type="button" onClick={() => { setEditText(comment.body || ''); setEditing(true) }}>Уреди</button>
              )}
              {canEdit && !comment.isDeleted && (
                <button className="action-btn action-sm action-report" type="button" onClick={handleDelete}>Избриши</button>
              )}
              {!isAuthor && (
                <button className="action-btn action-sm action-report" type="button" onClick={() => user ? setReportOpen(true) : navigate('/login')}>Пријави</button>
              )}
              <ShareButton url={commentUrl} />
            </div>

            {/* Форма за одговор */}
            {replyOpen && (
              <CommentForm post={post} parentCommentId={comment.id} onDone={() => setReplyOpen(false)} autoFocus />
            )}

            {/* Вгнездени одговори — запираме на MAX_DEPTH за да нема бесконечна рекурзија */}
            {comment.replies?.length > 0 && (
              <div className="comment-nested">
                {comment.replies.map(reply => (
                  <Comment
                    key={reply.id}
                    comment={reply}
                    post={post}
                    depth={depth < MAX_DEPTH ? depth + 1 : MAX_DEPTH}
                  />
                ))}
              </div>
            )}
          </>
        )}

        <ReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          targetType="comment"
          targetId={comment.id}
          targetAuthor={authorName}
          forumId={post.forumId}
          forumSlug={post.forumSlug}
          postId={post.id}
        />
      </div>
    </div>
  )
}

// Главна компонента - ја прикажува целата страна на дискусијата
export default function ThreadPage() {
  const { forumSlug, postId } = useParams()
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [post, setPost] = useState(null)
  const [loadingPost, setLoadingPost] = useState(true)
  const [comments, setComments] = useState([])
  const [commentsError, setCommentsError] = useState('')
  const [commentSort, setCommentSort] = useState('best')
  const [reportOpen, setReportOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [following, setFollowing] = useState(false)
  const [saved, setSaved] = useState(false)

  // Го вчитуваме постот и коментарите во реално време
  useEffect(() => {
    if (!postId) return

    setLoadingPost(true)

    const unsubPost = subscribePost(postId, (data) => {
      setPost(data)
      setLoadingPost(false)
    }, () => {
      setPost(null)
      setLoadingPost(false)
    })

    const unsubComments = subscribeComments(postId, (data) => {
      setComments(data)
      setCommentsError('')
    }, () => {
      setComments([])
      setCommentsError('Не може да се вчитаат коментарите. Обиди се повторно.')
    })

    // Го зголемуваме бројачот на прегледи
    incrementPostView(postId).catch(() => {})

    return () => {
      unsubPost()
      unsubComments()
    }
  }, [postId])

  // Проверуваме дали ја следи темата
  useEffect(() => {
    if (!user || !postId) { setFollowing(false); return }
    isThreadFollowed(user.uid, postId).then(setFollowing).catch(() => setFollowing(false))
  }, [user, postId])

  // Проверуваме дали постот е зачуван
  useEffect(() => {
    if (!user || !postId) { setSaved(false); return }
    isPostSaved(user.uid, postId).then(setSaved).catch(() => setSaved(false))
  }, [user, postId])

  async function handleSave() {
    if (!user) { navigate('/login'); return }
    const next = await toggleSavePost(user.uid, postId)
    setSaved(next)
    window.dispatchEvent(new CustomEvent('app-toast', {
      detail: { message: next ? 'Зачувано!' : 'Отстрането од зачувани.', type: 'success' }
    }))
  }

  const isOwner = user?.uid === post?.authorId
  const canModerate = isOwner || isAdmin

  // Го гради дрвото на коментари и ги сортира
  const commentTree = sortComments(buildCommentTree(comments), commentSort)

  // Го следи/отследува постот
  async function handleFollow() {
    if (!user) { navigate('/login'); return }
    const result = await toggleThreadFollow(user.uid, post)
    setFollowing(result)
  }

  // Го брише постот (трајно — заедно со коментарите и медиумите)
  async function handleDelete() {
    if (!post || !window.confirm('Да се избрише дискусијата? Ова е трајно.')) return
    const slug = post.forumSlug
    await deletePost(post.id)
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { message: 'Дискусијата е избришана.', type: 'success' } }))
    navigate(slug ? `/p/${slug}` : '/')
  }

  // Го уредува постот
  async function handleEdit() {
    const newTitle = window.prompt('Нов наслов:', post.title)
    if (!newTitle || newTitle.trim().length < 3) return
    const newBody = window.prompt('Нова содржина:', post.body || '') ?? ''
    await updatePostText(post.id, { title: newTitle, body: newBody, editedBy: user.uid })
  }

  const postUrl = window.location.href

  if (loadingPost) {
    return <div className="thread-page reveal visible"><p>Се вчитува темата...</p></div>
  }

  if (!post || (forumSlug && post.forumSlug !== forumSlug)) {
    return <div className="thread-page reveal visible"><p>Темата не постои или не е јавна.</p></div>
  }

  return (
    <div>
      {/* Патека за навигација */}
      <nav className="breadcrumb reveal visible">
        <Link to="/">Почетна</Link>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
        <Link to={post.forumSlug ? `/p/${post.forumSlug}` : '/'}>{post.forumName || 'Форум'}</Link>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
        <span>{post.title || 'Тема'}</span>
      </nav>

      {/* Главниот пост */}
      <article className="thread-post reveal visible">
        <div className="thread-vote-col">
          <VoteButton targetType="post" targetId={post.id} count={post.upvoteCount ?? 0} />
        </div>

        <div className="thread-body">
          <h1 className="thread-title">
            {post.isDeleted
              ? (post.deletedByRole === 'admin' ? 'Постот е отстранет од модератор' : 'Постот е избришан од корисникот')
              : post.title}
          </h1>

          <div className="thread-author-bar">
            <Avatar url={post.authorAvatarUrl} pseudonym={post.authorPseudonym} color={post.authorAvatarColor ?? '#2563eb'} size={32} />
            <div className="author-info">
              <AuthorLink authorId={post.authorId}>{post.authorPseudonym || 'Анонимен'}</AuthorLink>
              {post.authorSchoolName && <span className="school-tag school-a">{post.authorSchoolName}</span>}
            </div>
            <span className="thread-meta-right">
              {timeAgo(post.createdAt)}{post.editedAt ? ` · уредено ${timeAgo(post.editedAt)}` : ''}
            </span>
          </div>

          <div className="thread-content">
            {post.isDeleted ? (
              <p style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>
                {post.deletedByRole === 'admin' ? 'Постот е отстранет од модератор.' : 'Постот е избришан од корисникот.'}
              </p>
            ) : (
              <>
                <p><MentionText text={post.body} /></p>
                <TranslateButton text={post.body} />
              </>
            )}
          </div>

          {/* Слики на постот */}
          {post.images?.length > 0 && !post.isDeleted && (
            <PostImages images={post.images} />
          )}

          {/* Анкета */}
          {post.hasPoll && !post.isDeleted && (
            <PollWidget postId={post.id} />
          )}

          {/* Реакции (како на Facebook) */}
          {!post.isDeleted && (
            <div style={{ marginTop: 14 }}>
              <ReactionBar post={post} />
            </div>
          )}

          {/* Акции на постот */}
          <div className="thread-actions" style={{ position: 'relative' }}>
            {/* Статистики — само за информација */}
            <button className="action-btn" type="button" style={{ cursor: 'default' }}>
              Коментари {comments.length}
            </button>
            <button className="action-btn" type="button" style={{ cursor: 'default' }}>
              Прегледи {post.viewCount ?? 0}
            </button>

            {/* Следење — за логирани корисници */}
            {user && (
              <button className="action-btn" type="button" onClick={handleFollow}>
                {following ? '★ Следиш' : '☆ Следи'}
              </button>
            )}

            {/* Зачувај — за логирани корисници */}
            {user && (
              <button
                className="action-btn"
                type="button"
                onClick={handleSave}
                style={{ color: saved ? 'var(--accent)' : undefined }}
              >
                <svg viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" style={{ width: 13, height: 13 }}>
                  <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>
                </svg>
                {saved ? 'Зачувано' : 'Зачувај'}
              </button>
            )}

            {/* Сподели — видливо за сите */}
            <ShareButton url={postUrl} label="Сподели" />

            {/* Мени (...) — само ако има акции */}
            {(canModerate || !isOwner) && (
              <>
                <button className="action-btn" type="button" onClick={() => setMenuOpen(v => !v)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
                    <circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>
                  </svg>
                </button>

                {menuOpen && (
                  <div style={{
                    position: 'absolute', right: 0, top: 36, zIndex: 10,
                    background: 'var(--surface)', border: '1px solid var(--border)',
                    borderRadius: 8, padding: 6, display: 'grid', gap: 4, minWidth: 140,
                    boxShadow: '0 8px 24px rgba(0,0,0,.12)',
                  }}>
                    {canModerate && !post.isDeleted && (
                      <button className="action-btn" type="button" onClick={handleEdit}>Уреди</button>
                    )}
                    {canModerate && !post.isDeleted && (
                      <button className="action-btn action-report" type="button" onClick={handleDelete}>Избриши</button>
                    )}
                    {!isOwner && (
                      <button className="action-btn action-report" type="button"
                        onClick={() => { setMenuOpen(false); user ? setReportOpen(true) : navigate('/login') }}>
                        Пријави
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </article>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} targetType="post" targetId={post.id} targetAuthor={post.authorPseudonym || 'Анонимен'} forumId={post.forumId} forumSlug={post.forumSlug} postId={post.id} />

      {/* Форма за нов коментар */}
      {!post.isDeleted && <CommentForm post={post} />}

      {/* Листа на коментари */}
      <div className="comments-wrap reveal visible">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
          <p className="comments-count" style={{ margin: 0 }}>{comments.length} коментари</p>
          <select className="form-select" style={{ width: 130, maxWidth: '45%', height: 32, fontSize: 12 }} value={commentSort} onChange={e => setCommentSort(e.target.value)}>
            <option value="best">Најдобри</option>
            <option value="newest">Најнови</option>
            <option value="oldest">Најстари</option>
          </select>
        </div>

        {commentsError ? (
          <p style={{ fontSize: 13, color: '#dc2626', padding: '12px 0' }}>{commentsError}</p>
        ) : commentTree.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', padding: '12px 0' }}>
            Сè уште нема коментари. Биди прв!
          </p>
        ) : (
          commentTree.map(comment => <Comment key={comment.id} comment={comment} post={post} />)
        )}
      </div>
    </div>
  )
}
