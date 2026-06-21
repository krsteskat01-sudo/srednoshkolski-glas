// Loader - анимација за вчитување
// Се прикажува додека се чекаат податоци

export default function Loader({ text = 'Се вчитува...' }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '60px 0',
      gap: 10,
      color: 'var(--text-muted)',
      fontSize: 13,
    }}>
      <div className="admin-spinner" />
      {text}
    </div>
  )
}

// Мала верзија за инлајн употреба (пр. во копче)
export function SpinnerInline() {
  return (
    <div style={{
      width: 14,
      height: 14,
      border: '2px solid rgba(255,255,255,.4)',
      borderTopColor: '#fff',
      borderRadius: '50%',
      animation: 'spin .7s linear infinite',
    }} />
  )
}
