// PollWidget - прикажува анкета со резултати и можност за гласање
// Се вчитува за секој пост кој има hasPoll: true

import { useEffect, useState } from 'react'
import { useAuth } from '../services/auth'
import { subscribePoll, votePoll, getPollVote } from '../services/db'

export default function PollWidget({ postId }) {
  const { user } = useAuth()
  const [poll,     setPoll]     = useState(null)
  const [myVote,   setMyVote]   = useState(null)   // индекс на гласаната опција
  const [voting,   setVoting]   = useState(false)
  const [loading,  setLoading]  = useState(true)

  // Ги вчитуваме резултатите на анкетата во реално време
  useEffect(() => {
    if (!postId) return
    const unsub = subscribePoll(postId, data => {
      setPoll(data)
      setLoading(false)
    }, () => setLoading(false))
    return unsub
  }, [postId])

  // Го читаме гласот на корисникот
  useEffect(() => {
    if (!user || !postId) { setMyVote(null); return }
    getPollVote(postId, user.uid)
      .then(setMyVote)
      .catch(() => setMyVote(null))
  }, [user, postId])

  async function handleVote(index) {
    if (!user || voting || myVote === index) return
    setVoting(true)
    try {
      await votePoll(postId, index, user.uid)
      setMyVote(index)
    } catch (e) {
      console.error(e)
    } finally {
      setVoting(false)
    }
  }

  if (loading || !poll) return null

  const options   = poll.options ?? {}
  const total     = poll.totalVotes ?? 0
  const hasVoted  = myVote !== null

  return (
    <div style={{
      margin: '12px 0 4px',
      padding: '14px 16px',
      background: 'var(--surface-2)',
      border: '1px solid var(--border)',
      borderRadius: 10,
    }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '.06em', marginBottom: 10, textTransform: 'uppercase' }}>
        Анкета · {total} {total === 1 ? 'глас' : 'гласови'}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {Object.entries(options).map(([key, opt]) => {
          const idx      = Number(key)
          const votes    = opt.votes ?? 0
          const pct      = total > 0 ? Math.round((votes / total) * 100) : 0
          const isMyVote = myVote === idx
          const isWinner = hasVoted && votes === Math.max(...Object.values(options).map(o => o.votes ?? 0)) && votes > 0

          return (
            <button
              key={idx}
              type="button"
              disabled={voting || (!user)}
              onClick={() => handleVote(idx)}
              style={{
                position: 'relative',
                width: '100%',
                textAlign: 'left',
                padding: '9px 12px',
                borderRadius: 7,
                border: isMyVote ? '1.5px solid var(--accent)' : '1.5px solid var(--border)',
                background: 'var(--surface)',
                cursor: user ? 'pointer' : 'default',
                overflow: 'hidden',
                transition: 'border-color .2s',
              }}
            >
              {/* Прогрес бар позади */}
              <div style={{
                position: 'absolute', inset: 0,
                width: `${pct}%`,
                background: isMyVote ? 'var(--accent-dim)' : 'var(--surface-2)',
                transition: 'width .5s ease',
                borderRadius: 6,
              }} />

              {/* Текст на опцијата */}
              <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: isMyVote ? 700 : 500, color: 'var(--text)' }}>
                  {isMyVote && '✓ '}{opt.text}
                  {isWinner && !isMyVote && (
                    <span style={{ fontSize: 10, marginLeft: 6, color: 'var(--text-muted)' }}>▲</span>
                  )}
                </span>
                {hasVoted && (
                  <span style={{ fontSize: 12, fontWeight: 700, color: isMyVote ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }}>
                    {pct}%
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {!user && (
        <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 8 }}>
          Најави се за да гласаш.
        </p>
      )}
    </div>
  )
}
