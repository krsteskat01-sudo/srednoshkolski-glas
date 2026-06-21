// Form card for creating a new forum/thread.
// Handles slug auto-generation, uniqueness check, and validation.

import { useState } from 'react'
import { slugify, slugExists, createForum } from '../../services/forums'
import { useAuth } from '../../services/auth'

// Validate slug characters: lowercase, digits, hyphens only
const SLUG_RE = /^[a-z0-9-]+$/

export default function CreateThreadForm({ onCreated }) {
  const { user } = useAuth()

  const [name, setName]               = useState('')
  const [description, setDescription] = useState('')
  const [slug, setSlug]               = useState('')
  const [slugManual, setSlugManual]   = useState(false) // true once user edits slug by hand
  const [errors, setErrors]           = useState({})
  const [saving, setSaving]           = useState(false)

  // Auto-generate slug from name unless the user has manually edited it
  function handleNameChange(value) {
    setName(value)
    if (!slugManual) setSlug(slugify(value))
  }

  function handleSlugChange(value) {
    setSlugManual(true)
    // Force lowercase + strip illegal chars immediately while typing
    setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
  }

  // Re-sync slug from name if user clears the slug field
  function handleSlugBlur() {
    if (!slug) {
      setSlug(slugify(name))
      setSlugManual(false)
    }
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
      // Check Firestore for duplicate slug
      if (await slugExists(slug)) {
        setErrors({ slug: `Slug-от "${slug}" веќе постои. Избери друг.` })
        setSaving(false)
        return
      }

      const forum = await createForum({
        name,
        description,
        slug,
        createdBy: user.uid,
      })

      // Reset form
      setName(''); setDescription(''); setSlug(''); setSlugManual(false)
      onCreated(forum)
    } catch (err) {
      console.error('Create forum error:', err)
      setErrors({ general: 'Настана грешка. Обиди се повторно.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <div className="admin-card-icon" style={{ background: 'var(--accent-dim)', color: 'var(--accent)' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </div>
        <div>
          <h2 className="admin-card-title">Нов форум</h2>
          <p className="admin-card-sub">Создај нова категорија за дискусии</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="admin-form-grid">

          {/* Name */}
          <div className="form-field">
            <label className="form-label">Име <span className="required-star">*</span></label>
            <input
              className={`form-input${errors.name ? ' form-input-error' : ''}`}
              type="text"
              placeholder="пр. Државна матура"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
              maxLength={80}
              autoFocus
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          {/* Slug */}
          <div className="form-field">
            <label className="form-label">
              Slug <span className="required-star">*</span>
              <span className="label-hint">— автоматски се генерира</span>
            </label>
            <div className="slug-input-wrap">
              <span className="slug-prefix">/forums/</span>
              <input
                className={`form-input slug-input${errors.slug ? ' form-input-error' : ''}`}
                type="text"
                placeholder="drzavna-matura"
                value={slug}
                onChange={e => handleSlugChange(e.target.value)}
                onBlur={handleSlugBlur}
                maxLength={80}
              />
            </div>
            {errors.slug && <p className="field-error">{errors.slug}</p>}
          </div>

          {/* Description — spans both columns */}
          <div className="form-field form-field-full">
            <label className="form-label">Опис</label>
            <textarea
              className="form-textarea"
              rows={2}
              placeholder="Кратко опиши за што е овој форум..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={300}
            />
            <p className="char-count">{description.length}/300</p>
          </div>

        </div>

        {errors.general && (
          <p className="field-error" style={{ marginTop: 8 }}>{errors.general}</p>
        )}

        <div className="admin-form-footer">
          <button
            type="submit"
            className="btn-primary"
            disabled={saving || !name.trim() || !slug.trim()}
            style={{ height: 36, padding: '0 20px' }}
          >
            {saving ? 'Се зачувува...' : 'Создај форум'}
          </button>
        </div>
      </form>
    </div>
  )
}
