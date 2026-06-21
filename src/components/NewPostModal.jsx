// NewPostModal - прозорец за создавање нова дискусија
// Се отвора кога корисникот ќе кликне на "Нова дискусија"

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { createPost, resolveMentions } from '../services/db'
import { getForums } from '../services/forums'
import { createPoll } from '../services/db'
import Modal, { ModalHeader, ModalBody, ModalFooter } from './ui/Modal'
import Button from './ui/Button'
import { FormField, Input, Select, FieldError } from './ui/Input'
import ImageUploader from './ImageUploader'

// Резервни форуми ако Firebase не одговара
const FALLBACK_FORUMS = [
  { id: 'general',                     slug: 'general',                     name: 'Општи дискусии',              desc: 'Слободни разговори за сè и сешто.' },
  { id: 'drzavna-matura',              slug: 'drzavna-matura',              name: 'Државна матура',              desc: 'Прашања, ресурси и совети за матурата.' },
  { id: 'pomos-pri-ucenje',            slug: 'pomos-pri-ucenje',            name: 'Заедничко учење',             desc: 'Помош со домашни, задачи и теорија.' },
  { id: 'vestachka-inteligencija',     slug: 'vestachka-inteligencija',     name: 'Вештачка интелигенција',      desc: 'AI алатки, ChatGPT, Gemini и повеќе.' },
  { id: 'fakulteti',                   slug: 'fakulteti',                   name: 'Факултети и упис',            desc: 'Кој факултет да изберам? Услови, упис.' },
  { id: 'strani-jazici',               slug: 'strani-jazici',               name: 'Странски јазици',             desc: 'Англиски, германски, француски и др.' },
  { id: 'karierno-vodenje',            slug: 'karierno-vodenje',            name: 'Кариерно водење',             desc: 'Стипендии, пракса, прва работа.' },
  { id: 'studii-vo-stranstvo',         slug: 'studii-vo-stranstvo',         name: 'Студии во странство',         desc: 'Erasmus, студии во ЕУ и пошироко.' },
  { id: 'mentalno-zdravje',            slug: 'mentalno-zdravje',            name: 'Ментално здравје',            desc: 'Стрес, анксиозност, поддршка.' },
  { id: 'vannastavni-aktivnosti',      slug: 'vannastavni-aktivnosti',      name: 'Вон-наставни активности',     desc: 'Клубови, натпревари, волонтерство.' },
  { id: 'tehnologija-i-programiranje', slug: 'tehnologija-i-programiranje', name: 'Технологија и програмирање',  desc: 'Код, гејминг, апликации, роботика.' },
  { id: 'zabava-i-kultura',            slug: 'zabava-i-kultura',            name: 'Забава и култура',            desc: 'Музика, филм, серии, уметност.' },
  { id: 'sport',                       slug: 'sport',                       name: 'Спорт',                       desc: 'Фудбал, кошарка, фитнес и повеќе.' },
  { id: 'socijalni-prasanja',          slug: 'socijalni-prasanja',          name: 'Социјални прашања',           desc: 'Општество, политика, млади.' },
  { id: 'pretstavi-se',                slug: 'pretstavi-se',                name: 'Претстави се',                desc: 'Кажи кој си, откаде си, што те интересира.' },
  { id: 'off-topic',                   slug: 'off-topic',                   name: 'Off-topic',                   desc: 'Сè што не одговара на другите форуми.' },
]

// ── Toolbar за форматирање на текстот ──────────────────────────────────────
// Ги вбризгува Markdown-стил ознаки во textarea

function FormatToolbar({ textareaRef, value, onChange }) {
  // Обвива избраниот текст со prefix/suffix (пр. **текст**)
  function wrap(prefix, suffix = prefix) {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const end   = el.selectionEnd
    const sel   = value.slice(start, end) || 'текст'
    const before = value.slice(0, start)
    const after  = value.slice(end)
    const newVal = `${before}${prefix}${sel}${suffix}${after}`
    onChange(newVal)
    // Враќаме фокус и позиција на курсорот
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + prefix.length, start + prefix.length + sel.length)
    })
  }

  // Додава нова линија со даден prefix (за листа, цитат, код-блок)
  function linePrefix(prefix) {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const before = value.slice(0, lineStart)
    const after  = value.slice(lineStart)
    const newVal = `${before}${prefix}${after}`
    onChange(newVal)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + prefix.length, start + prefix.length)
    })
  }

  // Вметнува линк
  function insertLink() {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const end   = el.selectionEnd
    const sel   = value.slice(start, end) || 'линк текст'
    const before = value.slice(0, start)
    const after  = value.slice(end)
    const newVal = `${before}[${sel}](https://)`
    onChange(newVal)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + sel.length + 3, start + sel.length + 11)
    })
  }

  // Вметнува @mention на позицијата на курсорот
  function insertMention() {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const before = value.slice(0, start)
    const after  = value.slice(start)
    onChange(`${before}@${after}`)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + 1, start + 1)
    })
  }

  const btnStyle = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 28, height: 28, borderRadius: 4, border: 'none',
    background: 'transparent', color: 'var(--text-muted)',
    cursor: 'pointer', fontSize: 12, fontWeight: 700,
    transition: 'background .15s, color .15s',
  }

  const tools = [
    { label: 'B',  title: 'Задебелено',  action: () => wrap('**')           },
    { label: 'I',  title: 'Косо',        action: () => wrap('*'),  italic: true },
    { label: '—',  title: 'Разделувач',  action: () => wrap('~~')           },
    { sep: true },
    { label: '≡',  title: 'Листа',       action: () => linePrefix('- ')     },
    { label: '1.',  title: 'Нумерирана',  action: () => linePrefix('1. ')    },
    { label: '❝',  title: 'Цитат',       action: () => linePrefix('> ')     },
    { label: '</>',title: 'Код',         action: () => wrap('`')            },
    { sep: true },
    { label: '🔗',  title: 'Линк',        action: insertLink                 },
    { label: '@',  title: 'Спомени',     action: insertMention              },
  ]

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap',
      padding: '4px 8px', borderRadius: '6px 6px 0 0',
      background: 'var(--surface-2)', borderBottom: '1px solid var(--border)',
    }}>
      {tools.map((t, i) =>
        t.sep
          ? <div key={i} style={{ width: 1, height: 18, background: 'var(--border)', margin: '0 3px' }} />
          : (
            <button
              key={t.label}
              type="button"
              title={t.title}
              onClick={t.action}
              style={{ ...btnStyle, fontStyle: t.italic ? 'italic' : 'normal' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--border)'; e.currentTarget.style.color = 'var(--text)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              {t.label}
            </button>
          )
      )}
    </div>
  )
}

// ── Главниот компонент ──────────────────────────────────────────────────────

export default function NewPostModal({ open, onClose, preselectedForum }) {
  const { user, profile, canPost } = useAuth()
  const navigate   = useNavigate()
  const bodyRef    = useRef(null)

  const [forums,      setForums]      = useState(FALLBACK_FORUMS)
  const [forum,       setForum]       = useState(null)
  const [title,       setTitle]       = useState('')
  const [body,        setBody]        = useState('')
  const [error,       setError]       = useState('')
  const [loading,     setLoading]     = useState(false)
  // Слики
  const [images,      setImages]      = useState([])
  // Анкета
  const [hasPoll,     setHasPoll]     = useState(false)
  const [pollOptions, setPollOptions] = useState(['', ''])

  // Ги вчитуваме форумите од Firebase при отворање
  useEffect(() => {
    getForums()
      .then(data => { if (data.length > 0) setForums(data) })
      .catch(() => {})
  }, [])

  // Го поставуваме избраниот форум
  useEffect(() => {
    if (!forums.length) return
    if (preselectedForum) {
      const match = forums.find(f => f.name === preselectedForum || f.slug === preselectedForum)
      setForum(match ?? forums[0])
    } else if (!forum) {
      setForum(forums[0])
    }
  }, [forums, preselectedForum])

  // Ги чистиме полињата кога се затвора
  useEffect(() => {
    if (!open) {
      setTimeout(() => {
        setTitle(''); setBody(''); setError('')
        setImages([])
        setHasPoll(false); setPollOptions(['', ''])
      }, 200)
    }
  }, [open])

  // Оваа функција го праќа новиот пост во Firebase
  async function handleSubmit(e) {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanBody  = body.trim()

    if (!forum)                                           { setError('Избери форум.'); return }
    if (cleanTitle.length < 3 || cleanTitle.length > 200) { setError('Насловот мора да има 3-200 карактери.'); return }
    if (!cleanBody)                                        { setError('Содржината е задолжителна.'); return }
    if (hasPoll) {
      const validOpts = pollOptions.map(o => o.trim()).filter(Boolean)
      if (validOpts.length < 2) { setError('Анкетата мора да има барем 2 опции.'); return }
    }

    setError('')
    setLoading(true)

    try {
      const post = await createPost({
        forumId:   String(forum.id   ?? forum.slug ?? '').trim(),
        forumSlug: String(forum.slug ?? forum.id   ?? '').trim(),
        forumName: String(forum.name ?? forum.slug ?? '').trim(),
        title:     cleanTitle,
        body:      cleanBody,
        images,
        hasPoll,
        mentions:  await resolveMentions(`${cleanTitle}\n${cleanBody}`),
        author: {
          uid:         user.uid,
          pseudonym:   profile?.pseudonym  ?? 'Анонимен',
          avatarUrl:   profile?.avatar     ?? '',
          school:      profile?.school     ?? '',
          avatarColor: profile?.avatarColor ?? '#7c3aed',
        },
      })

      // Ако постот има анкета, ја зачувуваме во Firestore
      if (hasPoll) {
        const validOpts = pollOptions.map(o => o.trim()).filter(Boolean)
        await createPoll(post.id, validOpts)
      }

      window.dispatchEvent(new CustomEvent('app-toast', { detail: { message: 'Дискусијата е објавена.', type: 'success' } }))
      onClose()
      navigate(`/p/${post.forumSlug}/${post.id}`)
    } catch (err) {
      setError(`Не успеа: ${err.message || 'Обиди се повторно.'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <ModalHeader title="Нова дискусија" onClose={onClose} />

      {/* Ако не е логиран */}
      {!user ? (
        <ModalBody style={{ textAlign: 'center', padding: '40px 24px' }}>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 16 }}>
            Мораш да се најавиш за да објавиш дискусија.
          </p>
          <Button onClick={onClose}>Затвори</Button>
        </ModalBody>

      ) : !canPost ? (
        <ModalBody style={{ textAlign: 'center', padding: '40px 24px' }}>
          <p style={{ fontSize: 14, color: '#b91c1c' }}>
            Твојата сметка не може да објавува во моментов.
          </p>
          <Button onClick={onClose} style={{ marginTop: 16 }}>Затвори</Button>
        </ModalBody>

      ) : (
        <form onSubmit={handleSubmit}>
          <ModalBody>

            {/* Избор на форум + краток опис */}
            <FormField label="Форум">
              <Select
                value={forum?.id ?? ''}
                onChange={e => setForum(forums.find(f => f.id === e.target.value))}
              >
                {forums.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
              {/* Краток опис на избраниот форум */}
              {forum?.desc && (
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  {forum.desc}
                </p>
              )}
            </FormField>

            {/* Наслов */}
            <FormField label="Наслов *" hint={`${title.length}/200`}>
              <Input
                type="text"
                placeholder="Напиши јасен и конкретен наслов..."
                value={title}
                onChange={e => setTitle(e.target.value)}
                maxLength={200}
                autoFocus
              />
            </FormField>

            {/* Содржина со toolbar */}
            <div className="form-field">
              <label className="form-label">Содржина *</label>

              {/* Toolbar за форматирање */}
              <FormatToolbar
                textareaRef={bodyRef}
                value={body}
                onChange={setBody}
              />

              {/* Textarea директно (не MentionTextarea) за да имаме ref */}
              <textarea
                ref={bodyRef}
                className="form-textarea"
                rows={6}
                placeholder="Сподели го твоето прашање, мислење или ресурс... Поддржан е Markdown."
                value={body}
                onChange={e => setBody(e.target.value)}
                style={{ borderRadius: '0 0 6px 6px', borderTop: 'none' }}
              />
              <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 3 }}>
                Поддржан е **задебелено**, *косо*, `код`, {'>'}цитат, [линк](url)
              </p>
            </div>

            {/* Прикачување слики */}
            <div className="form-field">
              <label className="form-label">Слики (опционално)</label>
              <ImageUploader images={images} onChange={setImages} />
            </div>

            {/* Копче за додавање анкета */}
            <div style={{ marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setHasPoll(v => !v)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  fontSize: 12, fontWeight: 600, padding: '5px 12px',
                  borderRadius: 20, border: '1.5px solid var(--border)',
                  background: hasPoll ? 'var(--accent)' : 'transparent',
                  color: hasPoll ? '#fff' : 'var(--text-muted)',
                  cursor: 'pointer', transition: 'all .15s',
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 13, height: 13 }}>
                  <rect x="2" y="3" width="6" height="18" rx="1"/><rect x="9" y="8" width="6" height="13" rx="1"/><rect x="16" y="13" width="6" height="8" rx="1"/>
                </svg>
                {hasPoll ? 'Отстрани анкета' : '+ Додај анкета'}
              </button>
            </div>

            {/* Полиња за анкета */}
            {hasPoll && (
              <div style={{ marginTop: 12, padding: 14, background: 'var(--surface-2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', marginBottom: 10 }}>Опции на анкетата</p>
                {pollOptions.map((opt, i) => (
                  <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                    <input
                      className="form-input"
                      type="text"
                      placeholder={`Опција ${i + 1}`}
                      value={opt}
                      onChange={e => {
                        const next = [...pollOptions]
                        next[i] = e.target.value
                        setPollOptions(next)
                      }}
                      maxLength={80}
                      style={{ flex: 1 }}
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions(p => p.filter((_, j) => j !== i))}
                        style={{ padding: '0 10px', border: '1px solid var(--border)', borderRadius: 6, background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16 }}
                      >×</button>
                    )}
                  </div>
                ))}
                {pollOptions.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions(p => [...p, ''])}
                    style={{ fontSize: 12, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', fontWeight: 600 }}
                  >
                    + Додај опција
                  </button>
                )}
              </div>
            )}

            <FieldError message={error} />
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" onClick={onClose} type="button">Откажи</Button>
            <Button
              type="submit"
              disabled={loading || title.trim().length < 3 || !body.trim()}
            >
              {loading ? 'Се испраќа...' : 'Објави дискусија'}
            </Button>
          </ModalFooter>
        </form>
      )}
    </Modal>
  )
}
