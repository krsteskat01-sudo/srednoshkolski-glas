// AdminEvents — редот за преглед на предложени настани.
// Админот гледа детали + линк, и одобрува/одбива со еден клик.

import { useCallback, useState } from 'react'
import { useAuth } from '../../services/auth'
import { getEventsByStatus, reviewEvent, toDate } from '../../services/events'

const TABS = [
  ['pending',  'На чекање'],
  ['approved', 'Одобрени'],
  ['rejected', 'Одбиени'],
]

function formatWhen(ts) {
  const d = toDate(ts)
  if (!d) return '-'
  return d.toLocaleDateString('mk-MK', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function AdminEvents() {
  const { user } = useAuth()
  const [tab, setTab] = useState('pending')
  const [events, setEvents] = useState(null)
  const [loading, setLoading] = useState(false)
  const [actingId, setActingId] = useState('')

  const load = useCallback(async (status) => {
    setLoading(true)
    try {
      setEvents(await getEventsByStatus(status))
    } catch (e) {
      console.error('Грешка при вчитување настани:', e)
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Прво вчитување / при промена таб
  const [loadedTab, setLoadedTab] = useState(null)
  if (loadedTab !== tab && !loading) { setLoadedTab(tab); load(tab) }

  async function decide(ev, decision) {
    if (!user) return
    setActingId(ev.id)
    try {
      await reviewEvent(ev.id, decision, user.uid)
      await load(tab)
    } finally {
      setActingId('')
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Настани</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
        Прегледај ги предложените настани пред да станат јавни.
      </p>

      {/* Табови по статус */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
        {TABS.map(([key, label]) => (
          <button key={key} type="button"
            onClick={() => setTab(key)}
            className={tab === key ? 'btn-primary' : 'btn-ghost'}
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}>
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          <div className="admin-spinner" /> Се вчитуваат...
        </div>
      )}

      {!loading && events?.length === 0 && (
        <p style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          Нема настани во оваа категорија.
        </p>
      )}

      {!loading && events?.map(ev => (
        <div key={ev.id} className="admin-card" style={{ marginBottom: 8, padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 15, color: 'var(--text)' }}>{ev.title}</strong>
            <span style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{formatWhen(ev.startAt)}</span>
          </div>

          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: 10 }}>
            {ev.description}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: ev.status === 'pending' ? 12 : 0 }}>
            <a href={ev.link} target="_blank" rel="noopener noreferrer"
              style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600, wordBreak: 'break-all' }}>
              🔗 {ev.link}
            </a>
            <span style={{ fontSize: 11, color: 'var(--text-dim)', marginLeft: 'auto' }}>
              од {ev.authorPseudonym || 'Анонимен'}{ev.authorSchoolName ? ` · ${ev.authorSchoolName}` : ''}
            </span>
          </div>

          {ev.status === 'pending' ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-primary" disabled={actingId === ev.id}
                onClick={() => decide(ev, 'approved')}
                style={{ height: 32, padding: '0 16px', fontSize: 12 }}>
                {actingId === ev.id ? '...' : '✓ Одобри'}
              </button>
              <button className="btn-danger" disabled={actingId === ev.id}
                onClick={() => decide(ev, 'rejected')}
                style={{ height: 32, padding: '0 16px', fontSize: 12 }}>
                ✕ Одбиј
              </button>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
              Статус: {ev.status === 'approved' ? 'Одобрен' : 'Одбиен'}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
