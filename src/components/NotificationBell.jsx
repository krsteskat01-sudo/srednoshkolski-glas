// NotificationBell — ѕвонче во навбарот со жив број непрочитани известувања.
// Клик отвора паѓачко мени со последните известувања; означува прочитани.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { subscribeNotifications, markRead, markAllRead } from '../services/notifications'
import { timeAgo } from '../lib/utils'

const ICON = { reply: '💬', mention: '@', reaction: '❤️' }
const VERB = {
  reply:    'одговори на твоја објава',
  mention:  'те спомна',
  reaction: 'реагираше на твоја објава',
}

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!user?.uid) { setItems([]); return }
    const unsub = subscribeNotifications(user.uid, setItems, () => setItems([]))
    return unsub
  }, [user?.uid])

  useEffect(() => {
    function onClick(e) { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  if (!user) return null

  const unread = items.filter(n => !n.read).length

  function openNotif(n) {
    if (!n.read) markRead(n.id)
    setOpen(false)
    const url = n.postId ? (n.forumSlug ? `/p/${n.forumSlug}/${n.postId}` : `/post/${n.postId}`) : '/'
    navigate(url)
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`notif-btn${unread > 0 ? ' has-unread' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label="Известувања"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notif-menu">
          <div className="notif-menu-head">
            <span>Известувања</span>
            {unread > 0 && (
              <button type="button" className="notif-markall" onClick={() => markAllRead(user.uid)}>
                Означи сите
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="notif-empty">Нема известувања.</div>
          ) : (
            <div className="notif-list">
              {items.map(n => (
                <button
                  key={n.id}
                  type="button"
                  className={`notif-item${n.read ? '' : ' unread'}`}
                  onClick={() => openNotif(n)}
                >
                  <span className="notif-icon">{ICON[n.type] || '🔔'}</span>
                  <span className="notif-body">
                    <span className="notif-text">
                      <strong>{n.actorPseudonym}</strong> {VERB[n.type] || ''}
                    </span>
                    {n.preview && <span className="notif-preview">„{n.preview}"</span>}
                    <span className="notif-time">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.read && <span className="notif-dot" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
