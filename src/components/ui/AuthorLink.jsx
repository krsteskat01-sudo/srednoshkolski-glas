// AuthorLink — псевдоним што води до јавниот профил на корисникот (/u/:id).
// Ако нема authorId (пр. стари записи), прикажува обичен текст.

import { Link } from 'react-router-dom'

export default function AuthorLink({ authorId, children, className = 'author-name', onClick }) {
  if (!authorId) return <span className={className}>{children}</span>
  return (
    <Link
      to={`/u/${authorId}`}
      className={className}
      onClick={(e) => { e.stopPropagation(); onClick?.(e) }}
    >
      {children}
    </Link>
  )
}
