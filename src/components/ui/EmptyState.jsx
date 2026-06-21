// Празна состојба - прикажува порака кога нема содржина
// Пример: нема постови, нема коментари

export default function EmptyState({ text = 'Нема содржина.', icon = null }) {
  return (
    <div style={{
      textAlign: 'center',
      padding: '60px 0',
      color: 'var(--text-muted)',
      fontSize: 14,
    }}>
      {icon && (
        <div style={{ marginBottom: 12, opacity: 0.4 }}>
          {icon}
        </div>
      )}
      {text}
    </div>
  )
}
