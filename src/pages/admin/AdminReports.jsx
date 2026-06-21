import { useCallback, useState } from 'react'
import { useAuth } from '../../services/auth'
import { getReports, performReportAction } from '../../services/moderation'

function formatDate(ts) {
  if (!ts) return '-'
  const d = ts.toDate?.() ?? new Date(ts)
  return d.toLocaleDateString('mk-MK', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const SEVERITY = {
  'Навредлива содржина': 5,
  'Дезинформации': 4,
  'Несоодветна содржина за возраст': 4,
  Spam: 2,
  'Друго': 1,
}

const ACTIONS = [
  ['ignore', 'Игнорирај'],
  ['remove', 'Отстрани содржина'],
  ['remove_warn', 'Отстрани + предупреди'],
  ['ban', 'Банирај корисник'],
]

export default function AdminReports() {
  const { user } = useAuth()
  const [reports, setReports] = useState(null)
  const [loading, setLoading] = useState(false)
  const [actionModal, setActionModal] = useState(null)
  const [note, setNote] = useState('')
  const [acting, setActing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getReports()
      data.sort((a, b) => {
        const sa = SEVERITY[a.reason] ?? 0
        const sb = SEVERITY[b.reason] ?? 0
        if (sa !== sb) return sb - sa
        return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      })
      setReports(data)
    } finally {
      setLoading(false)
    }
  }, [])

  if (reports === null && !loading) load()

  async function confirm() {
    if (!actionModal || !user) return
    const { report, action } = actionModal
    setActing(true)
    try {
      await performReportAction(report, action, user.uid, note)
      setActionModal(null)
      await load()
    } finally {
      setActing(false)
    }
  }

  const pending = reports?.filter(r => r.status === 'pending') ?? []

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Пријави</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>{pending.length} на чекање</p>

      {loading && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          <div className="admin-spinner" />Се вчитуваат...
        </div>
      )}

      {!loading && reports?.length === 0 && (
        <p style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: 13 }}>Нема пријави.</p>
      )}

      {reports?.map(r => (
        <div key={r.id} className="admin-card" style={{ marginBottom: 8, padding: '14px 16px', opacity: r.status !== 'pending' ? 0.58 : 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: r.status === 'pending' ? '#f59e0b' : r.status === 'resolved' ? '#22c55e' : '#6b7280', flexShrink: 0 }} />
            <strong style={{ fontSize: 13 }}>{r.reason}</strong>
            {(SEVERITY[r.reason] ?? 0) >= 4 && <span style={{ fontSize: 10, background: '#ef4444', color: '#fff', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>ВАЖНО</span>}
            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-dim)' }}>{formatDate(r.createdAt)}</span>
          </div>

          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
            Тип: {r.targetType === 'post' ? 'Дискусија' : 'Коментар'} · Форум: {r.forumSlug || '-'} · ID: {r.targetId?.slice(0, 8)}...
          </div>

          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
            Пријавил: {r.reporterPseudonym || r.reporterId?.slice(0, 8) || '-'} · Автор: {r.targetAuthorPseudonym || r.targetAuthorId?.slice(0, 8) || '-'}
          </div>

          {(r.targetTitle || r.targetBody) && (
            <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 10, marginBottom: 8, background: 'var(--bg-soft)' }}>
              {r.targetTitle && <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>{r.targetTitle}</div>}
              {r.targetBody && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.targetBody.slice(0, 240)}</div>}
            </div>
          )}

          {r.details && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
              Детали: “{r.details.slice(0, 160)}”
            </div>
          )}

          {r.status === 'pending' ? (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ACTIONS.map(([action, label]) => (
                <button key={action} className="admin-action-btn" style={{ fontSize: 11 }}
                  onClick={() => { setActionModal({ report: r, action }); setNote('') }}>
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              Статус: {r.status} · Акција: {r.action || '-'} · {formatDate(r.reviewedAt)}
            </div>
          )}
        </div>
      ))}

      {actionModal && (
        <div className="modal-overlay open" onClick={() => setActionModal(null)}>
          <div className="modal-card modal-card-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ fontSize: 15 }}>Потврди акција</h3>
              <button className="modal-close" onClick={() => setActionModal(null)} type="button">×</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                Акција: {ACTIONS.find(([a]) => a === actionModal.action)?.[1]}
              </p>
              <div className="form-field">
                <label className="form-label">Забелешка</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="Опционална причина..."
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => setActionModal(null)} type="button">Откажи</button>
              <button className="btn-primary" disabled={acting} onClick={confirm} type="button">{acting ? '...' : 'Потврди'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
