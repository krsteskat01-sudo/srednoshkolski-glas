// Значка / ознака за форуми, тагови и статуси
// Пример: <Badge color="matura">Матура</Badge>

export default function Badge({ children, style = {} }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 12,
        ...style,
      }}
    >
      {children}
    </span>
  )
}

// Значка со точка за форум - ја прима форумската боја директно
export function ForumBadge({ bg, tx, dot, label }) {
  return (
    <Badge style={{ background: bg, color: tx }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: dot, flexShrink: 0 }} />
      {label}
    </Badge>
  )
}

// Значка за статуси (истакнато, закачено итн.)
export function StatusBadge({ children, variant = 'featured' }) {
  const styles = {
    featured: { background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' },
    pinned:   { background: 'var(--accent-dim)', color: 'var(--accent)' },
    op:       { background: 'var(--accent-dim)', color: 'var(--accent)', fontSize: 10, padding: '1px 6px' },
  }

  return <Badge style={styles[variant] ?? styles.featured}>{children}</Badge>
}
