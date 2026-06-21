// Картичка - основниот контејнер за содржина
// Се користи за виџети, постови, форми

export default function Card({ children, style = {}, className = '' }) {
  return (
    <div
      className={`widget reveal visible ${className}`.trim()}
      style={style}
    >
      {children}
    </div>
  )
}

// Наслов на картичката (виџет)
export function CardTitle({ children }) {
  return <h3 className="widget-title">{children}</h3>
}

// Текст на картичката
export function CardBody({ children, style = {} }) {
  return <p className="widget-body" style={style}>{children}</p>
}

// Акции на дното на картичката (копчиња)
export function CardActions({ children }) {
  return <div className="widget-actions">{children}</div>
}
