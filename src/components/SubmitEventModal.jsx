// SubmitEventModal — секој најавен корисник предлага настан.
// Настанот оди во редот за преглед; станува јавен само по одобрување.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { submitEvent } from '../services/events'

export default function SubmitEventModal({ open, onClose, onSubmitted }) {
  const { user, profile, canPost } = useAuth()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [startAt, setStartAt] = useState('')
  const [description, setDescription] = useState('')
  const [link, setLink] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  // Гости → најава
  if (!user) {
    return (
      <div className="modal-overlay open" onClick={onClose}>
        <div className="modal-card modal-card-sm" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3 className="modal-title">Предложи настан</h3>
            <button className="modal-close" onClick={onClose} type="button">×</button>
          </div>
          <div className="modal-body">
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Најави се за да предложиш настан.
            </p>
          </div>
          <div className="modal-footer">
            <button className="btn-ghost" onClick={onClose} type="button">Откажи</button>
            <button className="btn-primary" onClick={() => navigate('/login')} type="button">Најави се</button>
          </div>
        </div>
      </div>
    )
  }

  async function handleSubmit() {
    setError('')
    if (!canPost) { setError('Заврши онбординг за да предложиш настан.'); return }
    setSubmitting(true)
    try {
      await submitEvent({
        title, description, link, startAt,
        author: { uid: user.uid, pseudonym: profile?.pseudonym, school: profile?.school },
      })
      onSubmitted?.()
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: 'Настанот е испратен на преглед!', type: 'success' },
      }))
      onClose()
      // reset
      setTitle(''); setStartAt(''); setDescription(''); setLink('')
    } catch (e) {
      setError(e.message || 'Грешка при испраќање.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Предложи настан</h3>
          <button className="modal-close" onClick={onClose} type="button">×</button>
        </div>

        <div className="modal-body">
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            Настанот ќе биде објавен откако ќе го одобри администратор.
          </p>

          <div className="form-field">
            <label className="form-label">Наслов <span className="required-star">*</span></label>
            <input className="form-input" type="text" maxLength={120}
              placeholder="пр. Натпревар по математика"
              value={title} onChange={e => setTitle(e.target.value)} />
          </div>

          <div className="form-field">
            <label className="form-label">Датум и време <span className="required-star">*</span></label>
            <input className="form-input" type="datetime-local"
              value={startAt} onChange={e => setStartAt(e.target.value)} />
          </div>

          <div className="form-field">
            <label className="form-label">Опис <span className="required-star">*</span></label>
            <textarea className="form-input form-textarea" rows={4}
              placeholder="Што е настанот, каде и за кого?"
              value={description} onChange={e => setDescription(e.target.value)} />
          </div>

          <div className="form-field">
            <label className="form-label">Линк <span className="required-star">*</span></label>
            <input className="form-input" type="url"
              placeholder="https://... (за проверка и повеќе детали)"
              value={link} onChange={e => setLink(e.target.value)} />
            <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
              Задолжителен — служи за верификација на настанот.
            </p>
          </div>

          {error && <p style={{ fontSize: 12, color: '#b91c1c', margin: 0 }}>{error}</p>}
        </div>

        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose} type="button">Откажи</button>
          <button className="btn-primary" disabled={submitting} onClick={handleSubmit} type="button">
            {submitting ? 'Се испраќа...' : 'Испрати на преглед'}
          </button>
        </div>
      </div>
    </div>
  )
}
