// ReportModal - прозорец за пријавување содржина
// Се отвора кога корисникот ќе кликне "Пријави"

import { useEffect, useState } from 'react'
import { useAuth } from '../services/auth'
import { createReport } from '../services/moderation'
import Modal, { ModalHeader, ModalBody } from './ui/Modal'
import Button from './ui/Button'
import { FieldError } from './ui/Input'

// Причини за пријавување
const REPORT_REASONS = [
  'Spam',
  'Навредлива содржина',
  'Дезинформации',
  'Несоодветна содржина за возраст',
  'Друго',
]

export default function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetAuthor,
  forumId   = null,
  forumSlug = null,
  postId    = null,
}) {
  const { user, profile } = useAuth()

  const [reason,     setReason]     = useState('')
  const [details,    setDetails]    = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done,       setDone]       = useState(false)
  const [error,      setError]      = useState('')

  // Ги чистиме полињата кога се затвора модалот
  useEffect(() => {
    if (!open) {
      const timer = setTimeout(() => {
        setReason(''); setDetails(''); setDone(false); setError('')
      }, 200)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [open])

  // Оваа функција ја испраќа пријавата во Firebase
  async function handleSubmit(e) {
    e.preventDefault()
    if (!reason || !user) return
    setSubmitting(true)
    setError('')
    try {
      await createReport({
        reporterId:         user.uid,
        reporterPseudonym:  profile?.pseudonym || user.displayName || 'Анонимен',
        targetType,
        targetId,
        forumId,
        forumSlug,
        postId: postId || (targetType === 'post' ? targetId : null),
        reason,
        details,
      })
      setDone(true)
    } catch (err) {
      setError(err.message || 'Настана грешка при пријавувањето.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <ModalHeader title="Пријави содржина" onClose={onClose} />
      <ModalBody>

        {/* Успешно испратена пријава */}
        {done ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2"
              style={{ width: 48, height: 48, margin: '0 auto 12px', display: 'block' }}>
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>Пријавата е испратена</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Благодариме. Админ тимот ќе ја разгледа пријавата.
            </p>
            <Button onClick={onClose} style={{ marginTop: 16 }}>Затвори</Button>
          </div>

        ) : !user ? (
          // Не е логиран
          <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>
            Треба да си најавен за да пријавиш содржина.
          </p>

        ) : (
          // Формата за пријавување
          <form onSubmit={handleSubmit}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              Зошто ја пријавуваш оваа содржина{targetAuthor ? ` од ${targetAuthor}` : ''}?
            </p>

            {/* Листа на причини */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {REPORT_REASONS.map(r => (
                <label
                  key={r}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
                    padding: '8px 12px', borderRadius: 8,
                    background: reason === r ? 'var(--accent-dim)' : 'var(--surface-2)',
                    border: reason === r ? '1px solid var(--accent)' : '1px solid transparent',
                    fontSize: 13, transition: 'all 0.15s',
                  }}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={e => setReason(e.target.value)}
                    style={{ accentColor: 'var(--accent)' }}
                  />
                  {r}
                </label>
              ))}
            </div>

            {/* Дополнителни детали (опционално) */}
            <div style={{ marginBottom: 16 }}>
              <label className="form-label">Детали (опционално)</label>
              <textarea
                className="form-input"
                style={{ minHeight: 80, resize: 'vertical', width: '100%' }}
                placeholder="Опиши го проблемот..."
                value={details}
                onChange={e => setDetails(e.target.value)}
                rows={3}
              />
            </div>

            <FieldError message={error} />

            <Button
              type="submit"
              fullWidth
              disabled={!reason || submitting}
              style={{ height: 40, marginTop: error ? 0 : 4 }}
            >
              {submitting ? 'Се испраќа...' : 'Испрати пријава'}
            </Button>
          </form>
        )}
      </ModalBody>
    </Modal>
  )
}
