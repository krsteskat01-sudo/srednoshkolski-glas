// Modal for editing an existing forum's name, description, and optionally its slug.

import { useEffect, useState } from 'react'
import { slugify, slugExists, updateForum } from '../../services/forums'

const SLUG_RE = /^[a-z0-9-]+$/

export default function EditThreadModal({ forum, onClose, onUpdated }) {
  const [name, setName]               = useState(forum.name)
  const [description, setDescription] = useState(forum.description ?? '')
  const [slug, setSlug]               = useState(forum.slug)
  const [regenerateSlug, setRegenerateSlug] = useState(false)
  const [errors, setErrors]           = useState({})
  const [saving, setSaving]           = useState(false)

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  function handleNameChange(value) {
    setName(value)
    if (regenerateSlug) setSlug(slugify(value))
  }

  function handleSlugChange(value) {
    setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = {}

    if (!name.trim())        errs.name = 'Името е задолжително.'
    if (!slug.trim())        errs.slug = 'Slug-от е задолжителен.'
    else if (!SLUG_RE.test(slug))
      errs.slug = 'Само мали букви, цифри и цртичка (-).'

    if (Object.keys(errs).length) { setErrors(errs); return }

    setSaving(true)
    setErrors({})
    try {
      // Only check slug uniqueness if it actually changed
      if (slug !== forum.slug && await slugExists(slug, forum.id)) {
        setErrors({ slug: `Slug-от "${slug}" веќе постои.` })
        setSaving(false)
        return
      }

      await updateForum(forum.id, { name, description, slug })
      onUpdated({ ...forum, name, description, slug })
    } catch (err) {
      console.error('Update forum error:', err)
      setErrors({ general: 'Настана грешка. Обиди се повторно.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>

        <div className="modal-header">
          <h3 className="modal-title">Уреди форум</h3>
          <button className="modal-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">

            {/* Name */}
            <div className="form-field">
              <label className="form-label">Име <span className="required-star">*</span></label>
              <input
                className={`form-input${errors.name ? ' form-input-error' : ''}`}
                type="text"
                value={name}
                onChange={e => handleNameChange(e.target.value)}
                maxLength={80}
                autoFocus
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>

            {/* Description */}
            <div className="form-field">
              <label className="form-label">Опис</label>
              <textarea
                className="form-textarea"
                rows={2}
                value={description}
                onChange={e => setDescription(e.target.value)}
                maxLength={300}
              />
              <p className="char-count">{description.length}/300</p>
            </div>

            {/* Slug — with optional regenerate toggle */}
            <div className="form-field">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Slug</span>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 400, fontSize: 11, cursor: 'pointer', textTransform: 'none', letterSpacing: 0 }}>
                  <input
                    type="checkbox"
                    checked={regenerateSlug}
                    onChange={e => {
                      setRegenerateSlug(e.target.checked)
                      if (e.target.checked) setSlug(slugify(name))
                    }}
                    style={{ cursor: 'pointer' }}
                  />
                  Регенерирај од името
                </label>
              </label>
              <div className="slug-input-wrap">
                <span className="slug-prefix">/forums/</span>
                <input
                  className={`form-input slug-input${errors.slug ? ' form-input-error' : ''}`}
                  type="text"
                  value={slug}
                  onChange={e => { setRegenerateSlug(false); handleSlugChange(e.target.value) }}
                  maxLength={80}
                />
              </div>
              {errors.slug && <p className="field-error">{errors.slug}</p>}
              {slug !== forum.slug && (
                <p className="field-warning">
                  ⚠ Промената на slug може да скрши постоечки линкови.
                </p>
              )}
            </div>

            {errors.general && <p className="field-error">{errors.general}</p>}

          </div>

          <div className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>Откажи</button>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving || !name.trim() || !slug.trim()}
            >
              {saving ? 'Се зачувува...' : 'Зачувај промени'}
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}
