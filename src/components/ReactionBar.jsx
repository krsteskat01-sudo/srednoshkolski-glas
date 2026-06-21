// ReactionBar — реакции како на Facebook за секој пост.
// Hover на копчето → се појавува лента со 6 емоџиња; клик поставува/менува/тргнува.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { getReaction, setReaction, REACTION_TYPES } from '../services/db'
import { notifyOnReaction } from '../services/notifications'

// Емоџи + македонска ознака + боја за секоја реакција
export const REACTIONS = {
  like:  { emoji: '👍', label: 'Ми се допаѓа', color: '#2563eb' },
  love:  { emoji: '❤️', label: 'Супер',        color: '#e0245e' },
  haha:  { emoji: '😂', label: 'Хаха',          color: '#f59e0b' },
  wow:   { emoji: '😮', label: 'Воа',           color: '#f59e0b' },
  sad:   { emoji: '😢', label: 'Тажно',         color: '#f59e0b' },
  angry: { emoji: '😡', label: 'Лути ме',       color: '#e0245e' },
}

export default function ReactionBar({ post }) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [mine, setMine] = useState(null)               // тековна реакција на корисникот
  const [counts, setCounts] = useState(post.reactionCounts ?? {})
  const [open, setOpen] = useState(false)
  const closeTimer = useRef(null)

  useEffect(() => { setCounts(post.reactionCounts ?? {}) }, [post.reactionCounts])

  useEffect(() => {
    if (!user || !post.id) { setMine(null); return }
    getReaction(user.uid, post.id).then(setMine).catch(() => setMine(null))
  }, [user, post.id])

  // Вкупен број реакции + кои типови постојат (за иконичките)
  const total = REACTION_TYPES.reduce((sum, t) => sum + (counts[t] || 0), 0)
  const present = REACTION_TYPES.filter(t => (counts[t] || 0) > 0)

  function show()  { clearTimeout(closeTimer.current); setOpen(true) }
  function hide()  { closeTimer.current = setTimeout(() => setOpen(false), 220) }

  async function react(type) {
    if (!user) { navigate('/login'); return }
    setOpen(false)

    const prev = mine
    const optimistic = prev === type ? null : type

    // Оптимистично ажурирање
    setMine(optimistic)
    setCounts(c => {
      const next = { ...c }
      if (prev) next[prev] = Math.max(0, (next[prev] || 0) - 1)
      if (optimistic) next[optimistic] = (next[optimistic] || 0) + 1
      return next
    })

    try {
      const result = await setReaction(user.uid, post.id, type)
      setMine(result)
      // Извести го авторот на објавата само при НОВА реакција (не промена/тргање)
      if (result && !prev && post.authorId) {
        notifyOnReaction({
          actor: { uid: user.uid, pseudonym: profile?.pseudonym ?? 'Некој' },
          postAuthorId: post.authorId,
          postId: post.id,
          forumSlug: post.forumSlug ?? null,
          preview: post.title ?? '',
        })
      }
    } catch {
      // Враќање при грешка
      setMine(prev)
      setCounts(post.reactionCounts ?? {})
    }
  }

  const active = mine ? REACTIONS[mine] : null

  return (
    <div
      className="reaction-wrap"
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      {/* Поп-ап лента со 6-те реакции */}
      <div className={`reaction-popover${open ? ' open' : ''}`}>
        {REACTION_TYPES.map(t => (
          <button
            key={t}
            type="button"
            className="reaction-emoji"
            title={REACTIONS[t].label}
            onClick={(e) => { e.stopPropagation(); e.preventDefault(); react(t) }}
          >
            {REACTIONS[t].emoji}
          </button>
        ))}
      </div>

      {/* Главно копче — клик = like (или тргни ако веќе реагирано) */}
      <button
        type="button"
        className={`reaction-trigger${mine ? ' reacted' : ''}`}
        style={active ? { color: active.color } : undefined}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); react(mine || 'like') }}
      >
        {present.length > 0 && (
          <span className="reaction-faces">
            {present.slice(0, 3).map(t => (
              <span key={t} className="reaction-face">{REACTIONS[t].emoji}</span>
            ))}
          </span>
        )}
        <span className="reaction-trigger-label">
          {active ? active.label : 'Реагирај'}
        </span>
        {total > 0 && <span className="reaction-total">{total}</span>}
      </button>
    </div>
  )
}
