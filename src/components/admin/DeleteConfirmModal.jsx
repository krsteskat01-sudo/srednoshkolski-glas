// Confirmation modal shown before deleting a forum.
// Requires the admin to type the forum name to confirm, preventing accidents.

import { useEffect, useState } from 'react'
import { deleteForum } from '../../services/forums'

export default function DeleteConfirmModal({ forum, onClose, onDeleted }) {
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting]       = useState(false)
  const [error, setError]             = useState('')

  // The user must type the exact forum name to unlock the Delete button
  const confirmed = confirmText.trim() === forum.name.trim()

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  async function handleDelete() {
    if (!confirmed) return
    setDeleting(true)
    setError('')
    try {
      await deleteForum(forum.id)
      onDeleted(forum.id)
    } catch (err) {
      console.error('Delete forum error:', err)
      setError('Настана грешка при бришење. Обиди се повторно.')
      setDeleting(false)
    }
  }

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-card modal-card-sm" onClick={e => e.stopPropagation()}>

        <div className="modal-header">
          {/* Red warning icon */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" style={{ width: 16, height: 16 }}>
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14H6L5 6"/>
                <path d="M10 11v6"/><path d="M14 11v6"/>
                <path d="M9 6V4h6v2"/>
              </svg>
            </div>
            <h3 className="modal-title" style={{ color: '#ef4444' }}>Избриши форум</h3>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Ова дејство е <strong style={{ color: 'var(--text)' }}>неповратно</strong>. Форумот{' '}
            <strong style={{ color: 'var(--text)' }}>„{forum.name}"</strong> и сите негови поставки
            ќе бидат трајно избришани.
          </p>

          {/* Safety confirmation — type the forum name */}
          <div className="form-field" style={{ marginTop: 4 }}>
            <label className="form-label">
              Напиши <strong style={{ color: 'var(--text)', textTransform: 'none', letterSpacing: 0 }}>„{forum.name}"</strong> за да потврдиш
            </label>
            <input
              className="form-input"
              type="text"
              placeholder={forum.name}
              value={confirmText}
              onChange={e => setConfirmText(e.target.value)}
              autoFocus
              style={{ borderColor: confirmed ? '#22c55e' : undefined }}
            />
          </div>

          {error && <p className="field-error">{error}</p>}
        </div>

        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Откажи</button>
          <button
            className="btn-danger"
            onClick={handleDelete}
            disabled={!confirmed || deleting}
          >
            {deleting ? 'Се брише...' : 'Избриши засекогаш'}
          </button>
        </div>

      </div>
    </div>
  )
}
