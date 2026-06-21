import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../services/auth'
import {
  getReports, dismissReport, resolveReport,
  addSanction, getUserSanctions, getUserActionLog, getAllActionLogs,
  logAction,
} from '../services/moderation'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../services/firebase'

const SEVERITY_ORDER = {
  'Навреда / говор на омраза': 5,
  'Закани / вознемирување': 5,
  'Лични податоци': 4,
  'Несоодветна содржина': 3,
  'Спам / реклама': 2,
  'Друго': 1,
}

const ACTION_ICONS = {
  dismiss: '🟢',
  remove: '🗑️',
  warn: '⚠️',
  ban: '🔨',
}

// Accepts a Firestore Timestamp, ISO string, or Date
function formatDate(ts) {
  if (!ts) return '—'
  const d = ts.toDate?.() || new Date(ts)
  return d.toLocaleDateString('mk-MK', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function AdminPanel({ onClose }) {
  const { user, profile, isStaff } = useAuth()
  const [activeTab, setActiveTab] = useState('reports') // 'reports' | 'actionLog' | 'userLookup'
  const [reports, setReports] = useState([])
  const [actionLogs, setActionLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedReport, setSelectedReport] = useState(null)
  const [actionModal, setActionModal] = useState(null) // { report, action }
  const [actionNote, setActionNote] = useState('')
  const [lookupUserId, setLookupUserId] = useState('')
  const [lookupUser, setLookupUser] = useState(null)
  const [lookupSanctions, setLookupSanctions] = useState([])
  const [lookupLogs, setLookupLogs] = useState([])

  const loadReports = useCallback(async () => {
    try {
      const data = await getReports()
      // Sort by severity first, then time
      data.sort((a, b) => {
        const sa = SEVERITY_ORDER[a.reason] || 0
        const sb = SEVERITY_ORDER[b.reason] || 0
        if (sa !== sb) return sb - sa
        return (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
      })
      setReports(data)
    } catch (err) {
      console.error('Error loading reports:', err)
    }
  }, [])

  const loadActionLogs = useCallback(async () => {
    try {
      const data = await getAllActionLogs()
      setActionLogs(data)
    } catch (err) {
      console.error('Error loading action logs:', err)
    }
  }, [])

  useEffect(() => {
    if (!isStaff) return
    setLoading(true)
    Promise.all([loadReports(), loadActionLogs()]).finally(() => setLoading(false))
  }, [isStaff, loadReports, loadActionLogs])

  if (!isStaff) {
    return (
      <div className="modal-overlay open" onClick={onClose}>
        <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
          <div className="modal-header">
            <h3 className="modal-title">Немате пристап</h3>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ textAlign: 'center', padding: '24px' }}>
            <p>Само модератори и администратори имаат пристап до панелот.</p>
          </div>
        </div>
      </div>
    )
  }

  async function handleAction(report, action) {
    setActionModal({ report, action })
    setActionNote('')
  }

  async function confirmAction() {
    if (!actionModal) return
    const { report, action } = actionModal

    try {
      if (action === 'dismiss') {
        await dismissReport(report.id, user.uid)
        await logAction({
          action: 'dismiss_report',
          targetType: report.targetType,
          targetId: report.targetId,
          targetUser: report.reportedBy,
          performedBy: user.uid,
          reason: actionNote || 'Игнорирана пријава',
        })
      } else {
        // Get the target user from the report
        let targetUser = null
        if (report.targetUser) targetUser = report.targetUser

        if (action === 'remove') {
          await resolveReport(report.id, { action: 'remove', resolvedBy: user.uid, note: actionNote })
          await logAction({
            action: `remove_${report.targetType}`,
            targetType: report.targetType,
            targetId: report.targetId,
            targetUser,
            performedBy: user.uid,
            reason: actionNote || 'Отстранета содржина',
          })
        } else if (action === 'warn') {
          if (targetUser) {
            await addSanction(targetUser, { type: 'warning', reason: actionNote || 'Предупредување', issuedBy: user.uid })
          }
          await resolveReport(report.id, { action: 'warn', resolvedBy: user.uid, note: actionNote })
          await logAction({
            action: 'warn',
            targetType: report.targetType,
            targetId: report.targetId,
            targetUser,
            performedBy: user.uid,
            reason: actionNote || 'Предупредување',
          })
        } else if (action === 'ban') {
          if (targetUser) {
            await addSanction(targetUser, { type: 'ban', reason: actionNote || 'Траен бан', issuedBy: user.uid })
          }
          await resolveReport(report.id, { action: 'ban', resolvedBy: user.uid, note: actionNote })
          await logAction({
            action: 'ban',
            targetType: report.targetType,
            targetId: report.targetId,
            targetUser,
            performedBy: user.uid,
            reason: actionNote || 'Траен бан',
          })
        }
      }

      setActionModal(null)
      await loadReports()
      await loadActionLogs()
    } catch (err) {
      console.error('Action error:', err)
      alert('Грешка при извршување на акцијата.')
    }
  }

  async function handleLookup() {
    if (!lookupUserId.trim()) return
    try {
      const ref = doc(db, 'users', lookupUserId.trim())
      const snap = await getDoc(ref)
      if (!snap.exists()) {
        alert('Корисникот не е пронајден.')
        setLookupUser(null)
        return
      }
      setLookupUser({ id: snap.id, ...snap.data() })
      const sanctions = await getUserSanctions(lookupUserId.trim())
      setLookupSanctions(sanctions)
      const logs = await getUserActionLog(lookupUserId.trim())
      setLookupLogs(logs)
    } catch (err) {
      console.error('Lookup error:', err)
      alert('Грешка при пребарување.')
    }
  }

  return (
    <div className={`modal-overlay open`} onClick={onClose}>
      <div className="modal-card admin-panel" onClick={e => e.stopPropagation()} style={{ maxWidth: '900px', width: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        
        <div className="modal-header">
          <h3 className="modal-title">Админ панел</h3>
          <button className="modal-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0', borderBottom: '1px solid var(--border)', padding: '0 16px' }}>
          {[
            { key: 'reports', label: `Пријави (${reports.filter(r => r.status === 'pending').length})` },
            { key: 'actionLog', label: 'Историја на акции' },
            { key: 'userLookup', label: 'Пребарај корисник' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '10px 16px',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === tab.key ? '2px solid var(--accent)' : '2px solid transparent',
                color: activeTab === tab.key ? 'var(--accent)' : 'var(--text-muted)',
                fontWeight: activeTab === tab.key ? 600 : 400,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
          {loading ? (
            <p style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Се вчитува...</p>
          ) : activeTab === 'reports' ? (
            <div>
              {reports.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Нема пријави.</p>
              ) : selectedReport ? (
                <ReportDetail
                  report={selectedReport}
                  onBack={() => setSelectedReport(null)}
                  onAction={handleAction}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {reports.map(report => (
                    <ReportCard
                      key={report.id}
                      report={report}
                      onClick={() => setSelectedReport(report)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'actionLog' ? (
            <div>
              {actionLogs.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Нема логирани акции.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {actionLogs.map(log => (
                    <ActionLogCard key={log.id} log={log} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  placeholder="Внеси User ID..."
                  value={lookupUserId}
                  onChange={e => setLookupUserId(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleLookup() }}
                />
                <button className="btn-primary" onClick={handleLookup}>Пребарај</button>
              </div>

              {lookupUser && (
                <div>
                  <div className="widget" style={{ padding: '16px', marginBottom: '16px' }}>
                    <h4 style={{ marginBottom: '8px' }}>Корисник: {lookupUser.pseudonym || lookupUser.email || lookupUser.id}</h4>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      <p>ID: {lookupUser.id}</p>
                      <p>Улога: {lookupUser.role}</p>
                      <p>Училиште: {lookupUser.school || '—'}</p>
                      <p>Санкции: {lookupSanctions.length}</p>
                    </div>
                  </div>

                  {lookupSanctions.length > 0 && (
                    <div className="widget" style={{ padding: '16px', marginBottom: '16px' }}>
                      <h4 style={{ marginBottom: '8px', fontSize: '14px' }}>Историја на санкции</h4>
                      {lookupSanctions.map((s, i) => (
                        <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '13px' }}>
                          <strong style={{ color: s.type === 'ban' ? '#ef4444' : s.type === 'temp_ban' ? '#f59e0b' : '#3b82f6' }}>
                            {s.type === 'ban' ? 'Траен бан' : s.type === 'temp_ban' ? '7-дневен бан' : 'Предупредување'}
                          </strong>
                          <span style={{ marginLeft: '8px', color: 'var(--text-muted)' }}>{s.reason}</span>
                          <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{formatDate(s.issuedAt)}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {lookupLogs.length > 0 && (
                    <div className="widget" style={{ padding: '16px' }}>
                      <h4 style={{ marginBottom: '8px', fontSize: '14px' }}>Акции од модератори</h4>
                      {lookupLogs.map(log => (
                        <ActionLogCard key={log.id} log={log} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action confirmation modal */}
        {actionModal && (
          <div className="modal-overlay open" onClick={() => setActionModal(null)}>
            <div className="modal-card modal-card-sm" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title" style={{ fontSize: '15px' }}>
                  {actionModal.action === 'dismiss' ? 'Игнорирај пријава' :
                   actionModal.action === 'remove' ? 'Отстрани содржина' :
                   actionModal.action === 'warn' ? 'Отстрани и предупреди' :
                   'Бан на корисник'}
                </h3>
                <button className="modal-close" onClick={() => setActionModal(null)}>✕</button>
              </div>
              <div className="modal-body">
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                  {actionModal.action === 'dismiss' ? 'Пријавата ќе биде игнорирана.' :
                   actionModal.action === 'remove' ? 'Содржината ќе биде отстранета.' :
                   actionModal.action === 'warn' ? 'Содржината ќе биде отстранета и корисникот ќе добие предупредување.' :
                   'Корисникот ќе биде трајно блокиран.'}
                </p>
                <div style={{ marginBottom: '16px' }}>
                  <label className="form-label">Причина / забелешка</label>
                  <textarea
                    className="form-input"
                    style={{ minHeight: '60px', width: '100%' }}
                    value={actionNote}
                    onChange={e => setActionNote(e.target.value)}
                    placeholder="Внеси причина..."
                    rows={2}
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn-ghost" style={{ flex: 1, height: '38px' }} onClick={() => setActionModal(null)}>
                    Откажи
                  </button>
                  <button className="btn-primary" style={{ flex: 1, height: '38px', background: actionModal.action === 'ban' ? '#ef4444' : undefined }} onClick={confirmAction}>
                    Потврди
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ReportCard({ report, onClick }) {
  const severity = SEVERITY_ORDER[report.reason] || 0
  const statusColor = report.status === 'pending' ? '#f59e0b' : report.status === 'resolved' ? '#16a34a' : '#6b7280'

  return (
    <div
      onClick={onClick}
      style={{
        padding: '12px 16px',
        background: report.status === 'pending' ? 'var(--bg-soft)' : 'var(--card-bg)',
        borderRadius: '8px',
        border: '1px solid var(--border)',
        cursor: 'pointer',
        transition: 'all 0.15s',
        opacity: report.status === 'pending' ? 1 : 0.6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <span style={{
          width: '8px', height: '8px', borderRadius: '50%', background: statusColor, flexShrink: 0,
        }} />
        <strong style={{ fontSize: '13px' }}>{report.reason}</strong>
        {severity >= 4 && (
          <span style={{ fontSize: '10px', background: '#ef4444', color: 'white', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
            ТЕШКО
          </span>
        )}
        <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--text-muted)' }}>
          {report.status === 'pending' ? 'на чекање' : report.status === 'resolved' ? 'решен' : 'игнориран'}
        </span>
      </div>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '12px' }}>
        <span>Тип: {report.targetType === 'post' ? 'објава' : 'коментар'}</span>
        <span>ID: {report.targetId?.slice(0, 8)}...</span>
        {report.createdAt && <span>{formatDate(report.createdAt)}</span>}
      </div>
      {report.description && (
        <p style={{ fontSize: '12px', marginTop: '6px', color: '#6b7280', fontStyle: 'italic' }}>
          "{report.description}"
        </p>
      )}
    </div>
  )
}

function ReportDetail({ report, onBack, onAction }) {
  return (
    <div>
      <button onClick={onBack} style={{
        background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: 'var(--accent)',
        marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '4px',
      }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '14px', height: '14px' }}>
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Назад кон листа
      </button>

      <div className="widget" style={{ padding: '20px' }}>
        <h4 style={{ marginBottom: '16px' }}>Детали за пријавата</h4>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px', marginBottom: '20px' }}>
          <div><strong>Причина:</strong> {report.reason}</div>
          <div><strong>Статус:</strong> {report.status}</div>
          <div><strong>Тип:</strong> {report.targetType === 'post' ? 'Објава' : 'Коментар'}</div>
          <div><strong>ID на содржина:</strong> {report.targetId}</div>
          <div><strong>Пријавен од:</strong> {report.reportedBy}</div>
          <div><strong>Време:</strong> {formatDate(report.createdAt)}</div>
        </div>

        {report.description && (
          <div style={{ marginBottom: '20px' }}>
            <strong style={{ fontSize: '13px' }}>Опис:</strong>
            <p style={{ fontSize: '13px', marginTop: '4px', padding: '12px', background: 'var(--bg-soft)', borderRadius: '6px' }}>
              {report.description}
            </p>
          </div>
        )}

        {report.status === 'pending' && (
          <div>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>Акции:</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="btn-ghost" style={{ height: '34px', fontSize: '12px' }} onClick={() => onAction(report, 'dismiss')}>
                🟢 Игнорирај
              </button>
              <button className="btn-ghost" style={{ height: '34px', fontSize: '12px', color: '#f59e0b' }} onClick={() => onAction(report, 'remove')}>
                🗑️ Отстрани содржина
              </button>
              <button className="btn-ghost" style={{ height: '34px', fontSize: '12px', color: '#f97316' }} onClick={() => onAction(report, 'warn')}>
                ⚠️ Отстрани + предупреди
              </button>
              <button className="btn-ghost" style={{ height: '34px', fontSize: '12px', color: '#ef4444' }} onClick={() => onAction(report, 'ban')}>
                🔨 Траен бан
              </button>
            </div>
          </div>
        )}

        {report.status !== 'pending' && (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            <p>Акција: {report.action}</p>
            <p>Извршител: {report.resolvedBy}</p>
            {report.resolvedAt && <p>Време: {formatDate(report.resolvedAt)}</p>}
            {report.note && <p>Забелешка: {report.note}</p>}
          </div>
        )}
      </div>
    </div>
  )
}

function ActionLogCard({ log }) {
  const actionLabels = {
    dismiss_report: 'Игнорирана пријава',
    remove_post: 'Отстранета објава',
    remove_comment: 'Отстранет коментар',
    warn: 'Предупредување',
    temp_ban: '7-дневен бан',
    ban: 'Траен бан',
  }

  return (
    <div style={{
      padding: '10px 14px',
      background: 'var(--bg-soft)',
      borderRadius: '6px',
      fontSize: '13px',
      borderLeft: `3px solid ${log.action === 'ban' ? '#ef4444' : log.action === 'warn' ? '#f97316' : log.action === 'dismiss_report' ? '#6b7280' : '#f59e0b'}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <strong>{actionLabels[log.action] || log.action}</strong>
        <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--text-muted)' }}>
          {formatDate(log.createdAt)}
        </span>
      </div>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
        {log.targetUser && <span>Корисник: {log.targetUser} · </span>}
        {log.performedBy && <span>Модератор: {log.performedBy} · </span>}
        <span>Причина: {log.reason}</span>
      </div>
    </div>
  )
}