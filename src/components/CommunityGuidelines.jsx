import { useEffect } from 'react'

const GUIDELINES = [
  {
    title: '🚫 Без навреди и дискриминација',
    text: 'Не дозволуваме говор на омраза, расизам, хомофобија, или било кој друг вид дискриминација. Почитувај ги сите членови на заедницата.'
  },
  {
    title: '📢 Без спам или реклама',
    text: 'Не објавувај несакана содржина, комерцијални реклами, или промоција на производи/услуги без дозвола.'
  },
  {
    title: '🔒 Без споделување лични податоци',
    text: 'Не споделувај лични информации — ниту свои, ниту туѓи. Ова вклучува адреси, телефони, е-пошти, и сл.'
  },
  {
    title: '👶 Без содржина несоодветна за малолетници',
    text: 'Забранета е експлицитна, насилна содржина, или содржина поврзана со алкохол/дрога.'
  },
  {
    title: '🤫 Почитувај ја приватноста',
    text: 'Не објавувај разговори или содржини без дозвола од учесниците.'
  },
  {
    title: '💙 Биди љубезен',
    text: 'Секој на платформата е средношколец како тебе. Однесувај се кон другите онака како што сакаш тие да се однесуваат кон тебе.'
  },
]

const SANCTIONS = [
  { offence: 'Прв прекршок', action: 'Предупредување' },
  { offence: 'Втор прекршок', action: '7-дневен бан од објавување' },
  { offence: 'Трет прекршок', action: 'Траен бан од платформата' },
  { offence: 'Тешки прекршоци (закани, говор на омраза)', action: 'Директен траен бан' },
]

export default function CommunityGuidelines({ open, onClose }) {
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <div className={`modal-overlay${open ? ' open' : ''}`} onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', maxHeight: '85vh', overflow: 'auto' }}>
        <div className="modal-header">
          <div className="signup-logo">
            <span className="logo-mark">Г</span>
            <span className="logo-text">лас</span>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="modal-body">
          <h2 style={{ fontSize: '20px', marginBottom: '4px' }}>Правила на заедницата</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>
            За да остане Глас безбедно и пријатно место за сите средношколци
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
            {GUIDELINES.map((g, i) => (
              <div key={i} style={{
                padding: '14px 16px',
                background: 'var(--bg-soft)',
                borderRadius: '8px',
              }}>
                <h4 style={{ fontSize: '14px', marginBottom: '4px' }}>{g.title}</h4>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>{g.text}</p>
              </div>
            ))}
          </div>

          <h3 style={{ fontSize: '16px', marginBottom: '12px' }}>Систем на санкции</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
            {SANCTIONS.map((s, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 14px', background: 'var(--bg-soft)', borderRadius: '6px', fontSize: '13px',
              }}>
                <span style={{ fontWeight: 600 }}>{s.offence}</span>
                <span style={{ color: s.action.includes('Траен') ? '#ef4444' : s.action.includes('7') ? '#f59e0b' : '#3b82f6' }}>
                  {s.action}
                </span>
              </div>
            ))}
          </div>

          <button className="btn-primary btn-full" onClick={onClose} style={{ height: '40px' }}>
            Разбрав
          </button>
        </div>
      </div>
    </div>
  )
}