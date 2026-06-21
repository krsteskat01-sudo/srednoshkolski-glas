// Replaces the home BrandBlock when viewing a specific forum.
// Shows the forum colour, name, description, and type label.

import { forumColors } from '../../lib/forumMeta'
import { useRequireAuth } from '../../routes'

// Map known slugs to a friendly type label
function typeLabel(forum) {
  if (forum.type === 'school') return 'Училишен форум'
  if (forum.type === 'topic')  return 'Тематски форум'
  // Fall back to checking slug patterns if type field isn't set
  return 'Форум за дискусии'
}

export default function ForumHeader({ forum, onNewPost }) {
  const guard  = useRequireAuth()
  const colors = forumColors(forum.slug)

  return (
    <div className="forum-header-block">
      {/* Coloured left accent bar */}
      <div className="forum-header-accent" style={{ background: colors.dot }} />

      <div className="forum-header-inner">
        {/* Left: icon pill + meta */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Forum icon pill */}
          <div style={{
            width: 48, height: 48, borderRadius: 12, flexShrink: 0,
            background: colors.bg,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg viewBox="0 0 24 24" fill="none" strokeWidth="2"
              stroke={colors.dot} style={{ width: 22, height: 22 }}>
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
            </svg>
          </div>

          <div>
            {/* Type badge */}
            <span style={{
              display: 'inline-block',
              fontSize: 10, fontWeight: 600,
              letterSpacing: '.07em', textTransform: 'uppercase',
              fontFamily: 'var(--mono)',
              color: colors.dot,
              marginBottom: 3,
            }}>
              {typeLabel(forum)}
            </span>

            {/* Forum name */}
            <h1 style={{
              fontSize: 18, fontWeight: 700,
              color: 'var(--text)', margin: 0,
              letterSpacing: '-.3px', lineHeight: 1.2,
            }}>
              {forum.name}
            </h1>

            {/* Description — only shown if present */}
            {forum.description && (
              <p style={{
                fontSize: 12, color: 'var(--text-muted)',
                margin: '4px 0 0', lineHeight: 1.5,
              }}>
                {forum.description}
              </p>
            )}
          </div>
        </div>

        {/* Right: CTA button */}
        <button
          className="btn-primary"
          onClick={guard(onNewPost)}
          style={{ flexShrink: 0, height: 36, padding: '0 18px', fontSize: 13 }}
        >
          + Нова дискусија
        </button>
      </div>
    </div>
  )
}
