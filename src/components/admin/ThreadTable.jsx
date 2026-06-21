// Responsive table listing all forums with Edit and Delete action buttons.

import { useState } from 'react'
import EditThreadModal from './EditThreadModal'
import DeleteConfirmModal from './DeleteConfirmModal'

// Format a Firestore Timestamp or JS Date into a readable string
function formatDate(ts) {
  if (!ts) return '—'
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleDateString('mk-MK', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

// Single row in the table
function ForumRow({ forum, onUpdated, onDeleted }) {
  const [editOpen, setEditOpen]     = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  return (
    <>
      <tr className="admin-tr">
        {/* Forum name + description stacked */}
        <td className="admin-td">
          <span className="table-forum-name">{forum.name}</span>
          {forum.description && (
            <span className="table-forum-desc">{forum.description}</span>
          )}
        </td>

        {/* Slug displayed as a code chip */}
        <td className="admin-td">
          <code className="slug-chip">{forum.slug}</code>
        </td>

        {/* Creator UID — truncated */}
        <td className="admin-td admin-td-muted">
          <span title={forum.createdBy}>{forum.createdBy?.slice(0, 10)}…</span>
        </td>

        {/* Creation date */}
        <td className="admin-td admin-td-muted">
          {formatDate(forum.createdAt)}
        </td>

        {/* Action buttons */}
        <td className="admin-td admin-td-actions">
          <button
            className="admin-action-btn"
            onClick={() => setEditOpen(true)}
            title="Уреди форум"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Уреди
          </button>
          <button
            className="admin-action-btn admin-action-btn-danger"
            onClick={() => setDeleteOpen(true)}
            title="Избриши форум"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6"/><path d="M14 11v6"/>
              <path d="M9 6V4h6v2"/>
            </svg>
            Избриши
          </button>
        </td>
      </tr>

      {/* Modals — rendered inside the row so state is local to the row */}
      {editOpen && (
        <EditThreadModal
          forum={forum}
          onClose={() => setEditOpen(false)}
          onUpdated={updated => { setEditOpen(false); onUpdated(updated) }}
        />
      )}
      {deleteOpen && (
        <DeleteConfirmModal
          forum={forum}
          onClose={() => setDeleteOpen(false)}
          onDeleted={id => { setDeleteOpen(false); onDeleted(id) }}
        />
      )}
    </>
  )
}

export default function ThreadTable({ forums, onUpdated, onDeleted }) {
  if (forums.length === 0) {
    return (
      <div className="admin-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
          style={{ width: 40, height: 40, opacity: .35, display: 'block', margin: '0 auto 12px' }}>
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
        </svg>
        <p>Нема форуми. Создај го првиот погоре.</p>
      </div>
    )
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th className="admin-th">Форум</th>
            <th className="admin-th">Slug</th>
            <th className="admin-th">Создаден од</th>
            <th className="admin-th">Датум</th>
            <th className="admin-th" style={{ textAlign: 'right' }}>Акции</th>
          </tr>
        </thead>
        <tbody>
          {forums.map(forum => (
            <ForumRow
              key={forum.id}
              forum={forum}
              onUpdated={onUpdated}
              onDeleted={onDeleted}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
