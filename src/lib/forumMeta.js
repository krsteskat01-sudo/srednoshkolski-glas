// Бои и имиња за сите форуми
// Секој форум слуг го добива своја боја и македонско име

export const FORUM_COLORS = {
  // Стари слугови (назад-компатибилни)
  matura:  { bg: 'var(--tag-matura-bg)', tx: 'var(--tag-matura-tx)', dot: '#f59e0b' },
  ai:      { bg: 'var(--tag-ai-bg)',     tx: 'var(--tag-ai-tx)',     dot: '#8b5cf6' },
  uni:     { bg: 'var(--tag-uni-bg)',    tx: 'var(--tag-uni-tx)',    dot: '#22c55e' },
  tech:    { bg: 'var(--tag-tech-bg)',   tx: 'var(--tag-tech-tx)',   dot: '#ec4899' },
  mental:  { bg: 'var(--tag-mental-bg)', tx: 'var(--tag-mental-tx)', dot: '#10b981' },
  sport:   { bg: '#fff7ed',             tx: '#9a3412',              dot: '#f97316' },
  lang:    { bg: '#f0f9ff',             tx: '#075985',              dot: '#0ea5e9' },
  general: { bg: 'var(--surface-2)',     tx: 'var(--text-muted)',    dot: 'var(--border-strong)' },

  // Нови слугови (16 форуми по спецификација)
  'drzavna-matura':           { bg: '#fef9c3', tx: '#854d0e', dot: '#f59e0b' },
  'pomos-pri-ucenje':         { bg: '#e0f2fe', tx: '#075985', dot: '#0ea5e9' },
  'vestachka-inteligencija':  { bg: '#f3e8ff', tx: '#6b21a8', dot: '#8b5cf6' },
  'fakulteti':                { bg: '#dcfce7', tx: '#166534', dot: '#22c55e' },
  'strani-jazici':            { bg: '#f0f9ff', tx: '#075985', dot: '#0ea5e9' },
  'karierno-vodenje':         { bg: '#fff7ed', tx: '#9a3412', dot: '#f97316' },
  'studii-vo-stranstvo':      { bg: '#fce7f3', tx: '#9d174d', dot: '#ec4899' },
  'mentalno-zdravje':         { bg: '#dcfce7', tx: '#166534', dot: '#10b981' },
  'vannastavni-aktivnosti':   { bg: '#fff7ed', tx: '#9a3412', dot: '#f97316' },
  'tehnologija-i-programiranje': { bg: '#fce7f3', tx: '#9d174d', dot: '#ec4899' },
  'zabava-i-kultura':         { bg: '#f3e8ff', tx: '#6b21a8', dot: '#8b5cf6' },
  'socijalni-prasanja':       { bg: '#e0f2fe', tx: '#075985', dot: '#0ea5e9' },
  'pretstavi-se':             { bg: '#fef9c3', tx: '#854d0e', dot: '#eab308' },
  'off-topic':                { bg: 'var(--surface-2)', tx: 'var(--text-muted)', dot: 'var(--border-strong)' },
}

export const FORUM_LABELS = {
  // Стари слугови
  matura:  'Државна матура',
  ai:      'Вештачка интелигенција',
  uni:     'Факултети',
  tech:    'Технологија',
  mental:  'Ментално здравје',
  sport:   'Спорт',
  lang:    'Странски јазици',
  general: 'Општо',

  // Нови слугови
  'drzavna-matura':           'Државна матура',
  'pomos-pri-ucenje':         'Заедничко учење',
  'vestachka-inteligencija':  'Вештачка интелигенција',
  'fakulteti':                'Факултети и упис',
  'strani-jazici':            'Странски јазици',
  'karierno-vodenje':         'Кариерно водење',
  'studii-vo-stranstvo':      'Студии во странство',
  'mentalno-zdravje':         'Ментално здравје',
  'vannastavni-aktivnosti':   'Вон-наставни активности',
  'tehnologija-i-programiranje': 'Технологија и програмирање',
  'zabava-i-kultura':         'Забава и култура',
  'sport':                    'Спорт',
  'socijalni-prasanja':       'Социјални прашања',
  'pretstavi-se':             'Претстави се',
  'off-topic':                'Off-topic',
}

// Ги враќа боите за форум слугот, или сивото "general" ако нема совпаѓање
export function forumColors(slug) {
  return FORUM_COLORS[slug] ?? FORUM_COLORS.general
}

// Го враќа македонското име за форум слугот
export function forumLabel(slug, fallback) {
  return FORUM_LABELS[slug] ?? fallback ?? slug
}

// Ги сортира постовите според избраниот начин
export function sortPosts(posts, sort) {
  const copy = [...posts]
  const votes = p => p.upvoteCount ?? p.votes ?? 0
  const comments = p => p.commentCount ?? p.comments ?? 0
  const created = p => p.createdAt?.toDate ? p.createdAt.toDate() : new Date(p.createdAt)

  switch (sort) {
    case 'popular':
      return copy.sort((a, b) => (votes(b) + comments(b)) - (votes(a) + comments(a)))
    case 'new':
      return copy.sort((a, b) => created(b) - created(a))
    case 'featured':
      return copy.filter(p => p.isFeatured || p.featured)
    case 'trending':
    default: {
      const score = p => votes(p) * 2 + comments(p) - (Date.now() - created(p)) / 1000 / 3600
      return copy.sort((a, b) => score(b) - score(a))
    }
  }
}
