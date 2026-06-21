// Аватар компонента - прикажува слика или иницијали на корисникот
// Се користи насекаде каде треба да се прикаже корисник

export default function Avatar({
  url,           // URL на сликата (опционално)
  photoURL,      // алтернативно поле за URL (за назад-компатибилност)
  pseudonym,     // псевдоним (за иницијали ако нема слика)
  color = '#7c3aed', // боја на позадината
  size = 32,     // големина во пиксели
}) {
  const src = url || photoURL
  const initials = pseudonym ? pseudonym.slice(0, 2).toUpperCase() : '??'

  if (src) {
    return (
      <img
        src={src}
        alt={pseudonym || 'аватар'}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          display: 'block',
        }}
      />
    )
  }

  // Ако нема слика, прикажуваме иницијали
  return (
    <div
      className="avatar"
      style={{
        '--av-bg': color,
        width: size,
        height: size,
        fontSize: size * 0.37,
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  )
}
