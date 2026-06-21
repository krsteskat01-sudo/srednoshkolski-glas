// Модал - прозорец кој се отвора над страната
// Поддржува мала (sm) и нормална (md) големина

import { useEffect } from 'react'

export default function Modal({ open, onClose, children, size = 'md' }) {
  // Затворање со Escape копче
  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Блокирање на скролање кога е отворен
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <div className={`modal-overlay${open ? ' open' : ''}`} onClick={onClose}>
      <div
        className={size === 'sm' ? 'modal-card modal-card-sm' : 'modal-card'}
        onClick={e => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}

// Горен дел на модалот со наслов и копче за затворање
export function ModalHeader({ title, onClose }) {
  return (
    <div className="modal-header">
      <h2 className="modal-title">{title}</h2>
      <button className="modal-close" onClick={onClose} type="button" aria-label="Затвори">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  )
}

// Средниот дел на модалот со содржина
export function ModalBody({ children, style = {} }) {
  return <div className="modal-body" style={style}>{children}</div>
}

// Долниот дел на модалот со акции (копчиња)
export function ModalFooter({ children }) {
  return <div className="modal-footer">{children}</div>
}
