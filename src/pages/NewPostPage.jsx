import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { createPost, resolveMentions } from '../services/db'
import { getForums } from '../services/forums'
import MentionTextarea from '../components/MentionTextarea'
import Sidebar from '../components/Sidebar'

const FALLBACK_FORUMS = [
  { id: 'general',                   slug: 'general',                   name: 'Општи дискусии',           description: 'Слободни дискусии за средношколци.',             synthetic: true },
  { id: 'drzavna-matura',            slug: 'drzavna-matura',            name: 'Државна матура',           description: 'Подготовка, литература и искуства за матура.',   synthetic: true },
  { id: 'pomos-pri-ucenje',          slug: 'pomos-pri-ucenje',          name: 'Заедничко учење',          description: 'Прашања, одговори и објаснувања.',                synthetic: true },
  { id: 'vestachka-inteligencija',   slug: 'vestachka-inteligencija',   name: 'Вештачка интелигенција',   description: 'AI алатки, новости и дискусии.',                  synthetic: true },
  { id: 'fakulteti',                 slug: 'fakulteti',                 name: 'Факултети и упис',         description: 'Избор на факултет, искуства и рангирање.',        synthetic: true },
  { id: 'strani-jazici',             slug: 'strani-jazici',             name: 'Странски јазици',          description: 'Англиски, германски, IELTS, TOEFL, Goethe.',      synthetic: true },
  { id: 'karierno-vodenje',          slug: 'karierno-vodenje',          name: 'Кариерно водење',          description: 'Професии, пракси и прв хонорар.',                 synthetic: true },
  { id: 'studii-vo-stranstvo',       slug: 'studii-vo-stranstvo',       name: 'Студии во странство',      description: 'Апликации за факултети надвор и скаут програми.', synthetic: true },
  { id: 'mentalno-zdravje',          slug: 'mentalno-zdravje',          name: 'Ментално здравје',         description: 'Стрес, испити и баланс.',                         synthetic: true },
  { id: 'vannastavni-aktivnosti',    slug: 'vannastavni-aktivnosti',    name: 'Вон-наставни активности',  description: 'Спорт, музика, дебата и волонтерство.',           synthetic: true },
  { id: 'tehnologija-i-programiranje', slug: 'tehnologija-i-programiranje', name: 'Технологија и програмирање', description: 'Кодирање, проекти и алатки.',             synthetic: true },
  { id: 'zabava-i-kultura',          slug: 'zabava-i-kultura',          name: 'Забава и култура',         description: 'Филмови, книги, музика и серии.',                 synthetic: true },
  { id: 'sport',                     slug: 'sport',                     name: 'Спорт',                    description: 'Спорт, фитнес и рекреација.',                     synthetic: true },
  { id: 'socijalni-prasanja',        slug: 'socijalni-prasanja',        name: 'Социјални прашања',        description: 'Теми важни за младите — екологија, општество.',   synthetic: true },
  { id: 'pretstavi-se',              slug: 'pretstavi-se',              name: 'Претстави се',             description: 'Нови членови се претставуваат.',                  synthetic: true },
  { id: 'off-topic',                 slug: 'off-topic',                 name: 'Off-topic',                description: 'Слободни разговори надвор од темата.',            synthetic: true },
]

export default function NewPostPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedSlug = searchParams.get('forum')

  const [forums, setForums] = useState(FALLBACK_FORUMS)
  const [forum, setForum] = useState(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    getForums()
      .then(data => { if (data.length > 0) setForums(data) })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!forums.length) return
    if (preselectedSlug) {
      const match = forums.find(f => f.slug === preselectedSlug)
      setForum(match ?? forums[0])
    } else if (!forum) {
      setForum(forums[0])
    }
  }, [forums, preselectedSlug])

  async function handleSubmit(e) {
    e.preventDefault()
    const cleanTitle = title.trim()

    if (!forum) { setError('Избери форум.'); return }
    if (cleanTitle.length < 3 || cleanTitle.length > 200) {
      setError('Насловот мора да има 3-200 карактери.')
      return
    }
    if (!body.trim()) {
      setError('Содржината е задолжителна.')
      return
    }

    setError('')
    setLoading(true)

    try {
      const selectedForumId = String(forum.id ?? forum.slug ?? '').trim()
      const selectedForumSlug = String(forum.slug ?? forum.id ?? '').trim()
      const selectedForumName = String(forum.name ?? forum.label ?? forum.slug ?? '').trim()

      const post = await createPost({
        forumId: selectedForumId,
        forumSlug: selectedForumSlug,
        forumName: selectedForumName,
        title: cleanTitle,
        body,
        mentions: await resolveMentions(`${cleanTitle}\n${body}`),
        author: {
          uid: user.uid,
          pseudonym: profile?.pseudonym ?? 'Анонимен',
          avatarUrl: profile?.avatar ?? user.photoURL ?? '',
          school: profile?.school ?? '',
          avatarColor: profile?.avatarColor ?? '#7c3aed',
        },
      })
      navigate(`/p/${post.forumSlug}/${post.id}`)
    } catch (err) {
      console.error('Create post error:', err)
      setError(err.message || 'Не успеа. Обиди се повторно.')
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <Sidebar onNewPost={() => {}} />
      <main className="feed" style={{ maxWidth: 680 }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 24, letterSpacing: '-.3px' }}>
        Нова дискусија
      </h1>

      <div className="widget" style={{ padding: 24 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Форум *</label>
            <select
              className="form-select"
              value={forum?.id ?? ''}
              onChange={e => setForum(forums.find(f => f.id === e.target.value))}
            >
              {forums.map(f => (
                <option key={f.id} value={f.id}>
                  {f.type === 'school' ? 'Училишен форум: ' : f.type === 'topic' ? 'Тема: ' : ''}{f.name}
                </option>
              ))}
            </select>
            {forum?.description && (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.5 }}>
                {forum.description}
              </p>
            )}
          </div>

          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Наслов *</label>
            <input
              className="form-input"
              type="text"
              placeholder="Напиши јасен и конкретен наслов..."
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={200}
              autoFocus
            />
            <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 3 }}>{title.length}/200</p>
          </div>

          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Содржина *</label>
            <MentionTextarea
              className="form-textarea"
              rows={8}
              placeholder="Сподели го твоето прашање, мислење или ресурс..."
              value={body}
              onChange={setBody}
            />
          </div>

          {error && <p style={{ fontSize: 12, color: '#dc2626', marginBottom: 12 }}>{error}</p>}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-ghost" onClick={() => navigate(-1)}>Откажи</button>
            <button type="submit" className="btn-primary" disabled={loading || title.trim().length < 3 || !body.trim()}>
              {loading ? 'Се испраќа...' : 'Објави дискусија'}
            </button>
          </div>
        </form>
      </div>
      </main>
    </div>
  )
}
