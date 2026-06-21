// Наслов на секција со опционална десна страна (пр. копчиња за сортирање)

export default function SectionTitle({ children, right = null }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
      gap: 12,
    }}>
      <h2 className="feed-title" style={{ fontSize: 15, margin: 0 }}>
        {children}
      </h2>
      {right && <div>{right}</div>}
    </div>
  )
}
