// RightCol - десната колона на почетната страна
// Прикажува статистики, трендови, табела на училишта и профил

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, getDocs, orderBy, query, limit, where } from 'firebase/firestore'
import { db } from '../services/firebase'
import { useAuth } from '../services/auth'
import { sortPosts } from '../lib/forumMeta'
import { getSchoolLeaderboard } from '../services/db'
import Avatar from './ui/Avatar'
import Card, { CardTitle, CardBody, CardActions } from './ui/Card'

// Скратува долго име на училиште за приказ во табелата
function shortSchool(name) {
  if (!name) return '—'
  // Ако е во формат "СУ „Нешто" - Скопје", земаме само „Нешто"
  const inner = name.match(/„([^"]+)"/)
  if (inner) return inner[1].length > 22 ? inner[1].slice(0, 22) + '…' : inner[1]
  return name.length > 26 ? name.slice(0, 26) + '…' : name
}

// Медали за топ 3
const MEDALS = ['🥇', '🥈', '🥉']

export default function RightCol() {
  const { user, profile } = useAuth()

  const [stats,       setStats]       = useState({ posts: 0, users: 0, comments: 0, schools: 0 })
  const [trending,    setTrending]    = useState([])
  const [leaderboard, setLeaderboard] = useState([])

  useEffect(() => {
    async function loadData() {
      try {
        // Постови за трендови и статистики
        const postsSnap = await getDocs(query(
          collection(db, 'posts'),
          where('visibility', '==', 'public'),
          orderBy('lastActivityAt', 'desc'),
          limit(100)
        ))
        const posts = postsSnap.docs
          .map(d => d.data())
          .filter(p => !p.isDeleted)

        setTrending(sortPosts(posts, 'trending').slice(0, 5))

        const schoolSet    = new Set(posts.map(p => p.authorSchoolName).filter(Boolean))
        const usersSnap    = await getDocs(collection(db, 'users'))
        const commentsSnap = await getDocs(query(
          collection(db, 'comments'),
          where('visibility', '==', 'public'),
          limit(500)
        ))
        const commentCount = commentsSnap.docs.filter(d => !d.data().isDeleted).length

        setStats({ posts: posts.length, users: usersSnap.size, comments: commentCount, schools: schoolSet.size })

        // Табела на училишта
        const board = await getSchoolLeaderboard()
        setLeaderboard(board)
      } catch (err) {
        console.error('Грешка при вчитување:', err)
      }
    }
    loadData()
  }, [])

  const avatarColor = profile?.avatarColor ?? '#7c3aed'

  return (
    <aside className="right-col">

      {/* Добредојде за гости */}
      {!user && (
        <Card>
          <CardTitle>Добредојде на Глас</CardTitle>
          <CardBody>Форум за средношколци низ цела Македонија. Учи, дискутирај, поврзувај се.</CardBody>
          <CardActions>
            <Link to="/register" className="btn-primary btn-full" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
              Создај сметка
            </Link>
            <Link to="/login" className="btn-ghost btn-full" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
              Најави се
            </Link>
          </CardActions>
        </Card>
      )}

      {/* Профил виџет */}
      {user && profile && (
        <Card>
          <CardTitle>Мојот профил</CardTitle>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Avatar url={profile.avatar} pseudonym={profile.pseudonym} color={avatarColor} size={32} />
            <div>
              <p style={{ fontWeight: 600, fontSize: 13, margin: 0, color: 'var(--text)' }}>{profile.pseudonym}</p>
              {profile.school && (
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>{profile.school}</p>
              )}
            </div>
          </div>
          <Link to="/profile" style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}>
            Уреди профил →
          </Link>
        </Card>
      )}

      {/* Трендови */}
      <Card>
        <CardTitle>Денес во тренд</CardTitle>
        {trending.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>Сè уште нема трендови.</p>
        ) : (
          <ol className="trend-list">
            {trending.map((post, i) => (
              <li key={post.id ?? i} className="trend-item">
                <span className="trend-num">{String(i + 1).padStart(2, '0')}</span>
                <Link
                  to={post.forumSlug ? `/p/${post.forumSlug}/${post.id}` : `/post/${post.id}`}
                  className="trend-link"
                >
                  {post.title}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {/* Табела на училишта */}
      {leaderboard.length > 0 && (
        <Card>
          <CardTitle>Топ Училишта</CardTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {leaderboard.slice(0, 7).map((item, i) => {
              const maxScore = leaderboard[0].posts + leaderboard[0].votes
              const score    = item.posts + item.votes
              const pct      = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0

              return (
                <div key={item.school} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--text)', fontWeight: i < 3 ? 700 : 500, display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                      <span style={{ flexShrink: 0, fontSize: 13 }}>{MEDALS[i] ?? `${i + 1}.`}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {shortSchool(item.school)}
                      </span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                      {item.posts} теми
                    </span>
                  </div>
                  {/* Прогрес бар */}
                  <div style={{ height: 3, borderRadius: 2, background: 'var(--border)', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${pct}%`,
                      background: i === 0 ? '#f59e0b' : i === 1 ? 'var(--text-dim)' : i === 2 ? '#b45309' : 'var(--accent)',
                      borderRadius: 2,
                      transition: 'width .6s ease',
                    }} />
                  </div>
                </div>
              )
            })}
          </div>
          <Link to="/search" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 10, display: 'block', textDecoration: 'none' }}>
            Пребарај по училиште →
          </Link>
        </Card>
      )}

      {/* Статистики */}
      <Card>
        <CardTitle>Заедница</CardTitle>
        <div className="stats-grid">
          {[
            { n: stats.users,    l: 'ученици'   },
            { n: stats.posts,    l: 'теми'      },
            { n: stats.comments, l: 'коментари' },
            { n: stats.schools,  l: 'училишта'  },
          ].map(({ n, l }) => (
            <div key={l} className="stat-box">
              <span className="stat-n">{n}</span>
              <span className="stat-l">{l}</span>
            </div>
          ))}
        </div>
      </Card>

    </aside>
  )
}
