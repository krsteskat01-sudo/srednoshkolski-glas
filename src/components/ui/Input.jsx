// Инпут компоненти за форми
// Вклучува текстуално поле, dropdown и textarea

// Обвивка за едно поле со лабел
export function FormField({ label, hint, children }) {
  return (
    <div className="form-field">
      {label && <label className="form-label">{label}</label>}
      {children}
      {hint && <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 3 }}>{hint}</p>}
    </div>
  )
}

// Текстуален инпут
export function Input({ style = {}, ...props }) {
  return <input className="form-input" style={style} {...props} />
}

// Dropdown/select
export function Select({ children, style = {}, ...props }) {
  return (
    <select className="form-select" style={style} {...props}>
      {children}
    </select>
  )
}

// Порака за грешка под полето
export function FieldError({ message }) {
  if (!message) return null
  return (
    <p style={{ fontSize: 12, color: '#b91c1c', marginTop: 4 }}>
      {message}
    </p>
  )
}
