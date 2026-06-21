// EventsPage — јавен фид на одобрени настани со живо одбројување
// и копче „Додај во календар" (Google Calendar).

import { useEffect, useState } from 'react'
import { getApprovedEvents, getCountdown, googleCalendarUrl, toDate } from '../services/events'
import SubmitEventModal from '../components/SubmitEventModal'

function formatWhen(startAt) {
  const d = toDate(startAt)
  if (!d) return '-'
  return d.toLocaleDateString('mk-MK', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

// Едно поле од одбројувачот
function CountUnit({ value, label }) {
  return (
    <div className="cd-unit">
      <span className="cd-num">{String(value).padStart(2, '0')}</span>
      <span className="cd-label">{label}</span>
    </div>
  )
}

function EventCard({ event, now }) {
  const cd = getCountdown(event.startAt, now)

  return (
    <article className="event-card">
      <div className="event-card-head">
        <h3 className="event-title">{event.title}</h3>
        <span className="event-when">{formatWhen(event.startAt)}</span>
      </div>

      <p className="event-desc">{event.description}</p>

      {/* Живо одбројување */}
      {cd.started ? (
        <div className="event-live">🔴 Во тек / Започна</div>
      ) : (
        <div className="event-countdown">
          <CountUnit value={cd.days} label="дена" />
          <span className="cd-sep">:</span>
          <CountUnit value={cd.hours} label="часа" />
          <span className="cd-sep">:</span>
          <CountUnit value={cd.minutes} label="мин" />
          <span className="cd-sep">:</span>
          <CountUnit value={cd.seconds} label="сек" />
        </div>
      )}

      <div className="event-actions">
        <a className="event-cal-btn" href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
            <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          Додај во календар
        </a>
        <a className="event-link-btn" href={event.link} target="_blank" rel="noopener noreferrer">
          Детали ↗
        </a>
        {event.authorPseudonym && (
          <span className="event-author">од {event.authorPseudonym}</span>
        )}
      </div>
    </article>
  )
}

export default function EventsPage() {
  const [events, setEvents] = useState(null)
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(Date.now())
  const [submitOpen, setSubmitOpen] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const data = await getApprovedEvents()
      // Скриј поминати настани (>3ч по почеток)
      const cutoff = Date.now() - 3 * 3600_000
      setEvents(data.filter(e => (toDate(e.startAt)?.getTime() ?? 0) > cutoff))
    } catch (e) {
      console.error('Грешка при вчитување настани:', e)
      setEvents([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Едно отчукување секоја секунда за сите одбројувачи
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="page" style={{ display: 'block', maxWidth: 760, margin: '0 auto' }}>
      <div className="events-header">
        <div>
          <h1 className="events-title">Настани</h1>
          <p className="events-sub">Претстојни настани за средношколци. Сите се проверени од администратор.</p>
        </div>
        <button className="btn-primary" onClick={() => setSubmitOpen(true)}>+ Предложи настан</button>
      </div>

      {loading && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          <div className="admin-spinner" /> Се вчитуваат настани...
        </div>
      )}

      {!loading && events?.length === 0 && (
        <div className="event-empty">
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 6 }}>Сè уште нема претстојни настани.</p>
          <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>Биди прв — предложи настан!</p>
        </div>
      )}

      {!loading && events?.map(ev => <EventCard key={ev.id} event={ev} now={now} />)}

      <SubmitEventModal open={submitOpen} onClose={() => setSubmitOpen(false)} onSubmitted={load} />
    </div>
  )
}
