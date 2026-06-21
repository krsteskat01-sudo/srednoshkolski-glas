// Копче што се користи низ цела апликација
// Поддржува три варијанти: primary, ghost, danger
// и две големини: normal (default) и sm

export default function Button({
  children,
  onClick,
  type = 'button',
  variant = 'primary',  // 'primary' | 'ghost' | 'danger'
  size = 'md',          // 'md' | 'sm'
  disabled = false,
  fullWidth = false,
  style = {},
  className = '',
  ...rest
}) {
  // Избираме CSS класа според варијантата
  const variantClass = {
    primary: 'btn-primary',
    ghost:   'btn-ghost',
    danger:  'btn-danger',
  }[variant] ?? 'btn-primary'

  const sizeStyle = size === 'sm'
    ? { height: 28, padding: '0 12px', fontSize: 12 }
    : { height: 36, padding: '0 18px', fontSize: 13 }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${variantClass}${fullWidth ? ' btn-full' : ''}${className ? ' ' + className : ''}`}
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', ...sizeStyle, ...style }}
      {...rest}
    >
      {children}
    </button>
  )
}
