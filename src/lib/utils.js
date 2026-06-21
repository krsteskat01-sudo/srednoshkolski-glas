// Споделени помошни функции кои се користат низ целата апликација

// Покажува колку времена поминале од одреден датум (пр. "пред 3 мин")
export function timeAgo(value) {
  if (!value) return '-'
  const date = value.toDate ? value.toDate() : new Date(value)
  const seconds = (Date.now() - date.getTime()) / 1000
  if (seconds < 60) return 'пред момент'
  if (seconds < 3600) return `пред ${Math.floor(seconds / 60)} мин`
  if (seconds < 86400) return `пред ${Math.floor(seconds / 3600)} ч`
  return `пред ${Math.floor(seconds / 86400)} ден`
}
