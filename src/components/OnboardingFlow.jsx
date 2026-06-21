// OnboardingFlow - чекор по чекор регистрација за нови корисници
// Корисникот избира псевдоним, училиште, боја на аватар и ги прифаќа условите

import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getDocs, collection, query, where, serverTimestamp } from 'firebase/firestore'
import { db } from '../services/firebase'
import { useAuth } from '../services/auth'
import AvatarPicker from './AvatarPicker'
import OwlLogo from './ui/OwlLogo'
import { SCHOOLS } from '../lib/schools'

// Листа на лоши зборови кои не се дозволени во псевдонимот
const BAD_WORDS = ['fuck', 'shit', 'damn', 'bitch', 'kur', 'picka', 'debil', 'retard', 'glupak', 'maika']

// Достапните бувови-аватари (мора да се совпаѓаат со AvatarPicker)
const OWL_AVATARS = [
  '/avatars/owl1.svg', '/avatars/owl2.svg', '/avatars/owl3.svg',
  '/avatars/owl4.svg', '/avatars/owl5.svg', '/avatars/owl6.svg',
]
// Случаен був како почетен избор — секој корисник добива аватар (како Reddit)
const randomOwl = () => OWL_AVATARS[Math.floor(Math.random() * OWL_AVATARS.length)]

// Проверува дали псевдонимот е валиден
function validatePseudonym(value) {
  if (value.length < 3) return 'Псевдонимот мора да има барем 3 карактери.'
  if (value.length > 20) return 'Максимум 20 карактери.'
  if (!/^[a-zA-Z0-9_а-шА-ШѓѐєіїјљњћчџÀ-ž]+$/u.test(value)) return 'Само букви, бројки и долна черта (_).'
  const lower = value.toLowerCase()
  if (BAD_WORDS.some(w => lower.includes(w))) return 'Псевдонимот содржи недозволен збор.'
  return ''
}

// Лентата со напредокот (4 сегменти)
function StepBar({ current, total }) {
  return (
    <div className="ob-step-bar">
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className={`ob-step-segment${i < current ? ' done' : i === current ? ' active' : ''}`} />
      ))}
    </div>
  )
}

// Чекор 1 - Избор на псевдоним
function StepPseudonym({ value, onChange, error, checking }) {
  return (
    <div className="ob-step-body">
      <div className="ob-step-icon" style={{ background: '#ede9fe', color: '#7c3aed' }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
      </div>
      <h2 className="ob-step-title">Избери псевдоним</h2>
      <p className="ob-step-desc">Ова е твоето анонимно име на платформата. Другите ќе те гледаат само по него.</p>

      <div className="form-field" style={{ marginTop: 24 }}>
        <label className="form-label">Псевдоним <span className="required-star">*</span></label>
        <div style={{ position: 'relative' }}>
          <input
            className={`form-input${error ? ' form-input-error' : ''}`}
            type="text"
            placeholder="пр. Тигар99, МатФан..."
            value={value}
            onChange={e => onChange(e.target.value)}
            maxLength={20}
            autoFocus
            style={{ paddingRight: 36 }}
          />
          {checking && (
            <div style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)' }}>
              <div className="admin-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
            </div>
          )}
          {!checking && value.length >= 3 && !error && (
            <div style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#22c55e' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 16, height: 16 }}>
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
          )}
        </div>
        {error
          ? <p className="field-error" style={{ marginTop: 5 }}>{error}</p>
          : <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>{value.length}/20 — уникатен, без навредливи зборови</p>
        }
      </div>
    </div>
  )
}

// Чекор 2 - Избор на училиште
function StepSchool({ school, onSchool, year, onYear, schoolError }) {
  const [search, setSearch] = useState('')

  const filtered = search.trim()
    ? SCHOOLS.filter(s => s.toLowerCase().includes(search.toLowerCase()))
    : SCHOOLS

  return (
    <div className="ob-step-body">
      <div className="ob-step-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
      </div>
      <h2 className="ob-step-title">Твоето училиште</h2>
      <p className="ob-step-desc">Помага ни да ги поврземе учениците од исто место. Може да го промениш подоцна.</p>

      <div className="form-field" style={{ marginTop: 24 }}>
        <label className="form-label">Средно училиште <span className="required-star">*</span></label>
        <input
          className="form-input"
          type="text"
          placeholder="Пребарај училиште..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ marginBottom: 6 }}
        />
        <div className="ob-school-list">
          {filtered.length === 0 && <div className="ob-school-empty">Нема резултати за „{search}"</div>}
          {filtered.map(s => (
            <button key={s} type="button" className={`ob-school-option${school === s ? ' selected' : ''}`} onClick={() => onSchool(s)}>
              {school === s && (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 13, height: 13, flexShrink: 0 }}>
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              )}
              {s}
            </button>
          ))}
        </div>
        {schoolError && <p className="field-error">{schoolError}</p>}
      </div>

      <div className="form-field" style={{ marginTop: 20 }}>
        <label className="form-label">Година (опционално)</label>
        <div className="year-options">
          {[{ v: '', label: 'Прескокни' }, { v: '1', label: '1-ва' }, { v: '2', label: '2-ра' }, { v: '3', label: '3-та' }, { v: '4', label: '4-та' }].map(({ v, label }) => (
            <button key={v} type="button" className={`year-chip${year === v ? ' active' : ''}`} onClick={() => onYear(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// Чекор 3 - Избор на аватар слика
function StepAvatar({ avatarUrl, onAvatarUrl }) {
  return (
    <div className="ob-step-body">
      <div className="ob-step-icon" style={{ background: '#fce7f3', color: '#db2777' }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="4"/>
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
        </svg>
      </div>
      <h2 className="ob-step-title">Избери го твојот був</h2>
      <p className="ob-step-desc">Бувот е твојата маскота на платформата. Избери една од шесте бои — може да ја промениш во секое време во профилот.</p>

      <div style={{ marginTop: 20 }}>
        <AvatarPicker selected={avatarUrl} onSelect={onAvatarUrl} />
      </div>
    </div>
  )
}

// Чекор 4 - Прифаќање на условите
function StepTerms({ accepted, onToggle, pseudonym, school }) {
  return (
    <div className="ob-step-body">
      <div className="ob-step-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
      </div>
      <h2 className="ob-step-title">Правила на заедницата</h2>
      <p className="ob-step-desc">Последен чекор. Прочитај ги условите за да ја завршиш регистрацијата.</p>

      {/* Резиме на избраните вредности */}
      <div className="ob-summary-card">
        <p className="ob-summary-row"><span className="ob-summary-label">Псевдоним</span><strong>{pseudonym}</strong></p>
        <p className="ob-summary-row"><span className="ob-summary-label">Училиште</span><strong style={{ fontSize: 12 }}>{school}</strong></p>
      </div>

      <div className="ob-promise">
        <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          Приклучи се на заедницата на средношколци во Македонија — споделувај, прашувај, поврзувај се.{' '}
          <strong style={{ color: 'var(--text)' }}>Никогаш нема да објавиме ништо на твоите профили без твоја дозвола.</strong>
        </p>
      </div>

      {/* Чекбокс за прифаќање */}
      <div className="checkbox-row" style={{ marginTop: 20 }}>
        <label className="checkbox-label" onClick={onToggle} style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={accepted} onChange={onToggle} className="checkbox-input" />
          <span className="checkbox-custom" />
          <span style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Се согласувам со{' '}
            <Link to="/terms" target="_blank" rel="noopener" onClick={e => e.stopPropagation()} style={{ color: 'var(--accent)' }}>
              Условите за користење
            </Link>
            {' '}и{' '}
            <Link to="/privacy" target="_blank" rel="noopener" onClick={e => e.stopPropagation()} style={{ color: 'var(--accent)' }}>
              Политиката за приватност
            </Link>
            . Имам најмалку 13 години.
          </span>
        </label>
      </div>
    </div>
  )
}

// Главна компонента - ги поврзува сите чекори
export default function OnboardingFlow() {
  const { user, updateProfile } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPage = searchParams.get('next') || '/'

  const [step, setStep] = useState(0)
  const [pseudonym, setPseudonym] = useState('')
  const [pseudoError, setPseudoError] = useState('')
  const [checking, setChecking] = useState(false)
  const [school, setSchool] = useState('')
  const [schoolError, setSchoolError] = useState('')
  const [year, setYear] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(randomOwl)  // секогаш има избран був
  const [accepted, setAccepted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const stepTitles = ['Псевдоним', 'Училиште', 'Аватар', 'Услови']
  const totalSteps = 4

  // Го проверуваме псевдонимот додека корисникот пишува
  function handlePseudonymChange(value) {
    setPseudonym(value)
    setPseudoError(value.length > 0 ? validatePseudonym(value) : '')
  }

  // Проверуваме дали псевдонимот е зафатен во Firebase
  async function checkIfTaken(name) {
    setChecking(true)
    try {
      const snap = await getDocs(query(collection(db, 'users'), where('pseudonym', '==', name.trim())))
      const takenByOther = snap.docs.some(d => d.id !== user.uid)
      if (takenByOther) { setPseudoError('Овој псевдоним е веќе зафатен. Избери друг.'); return false }
      return true
    } finally {
      setChecking(false)
    }
  }

  // Преминување од чекор 1 (псевдоним)
  async function goFromStep0() {
    const err = validatePseudonym(pseudonym)
    if (err) { setPseudoError(err); return }
    const ok = await checkIfTaken(pseudonym)
    if (ok) setStep(1)
  }

  // Преминување од чекор 2 (училиште)
  function goFromStep1() {
    if (!school) { setSchoolError('Изборот на училиште е задолжителен.'); return }
    setSchoolError('')
    setStep(2)
  }

  // Оваа функција ги зачувува сите податоци во Firebase и го завршува онбордингот
  async function handleFinish() {
    if (!accepted) return
    setSaving(true)
    setSaveError('')
    try {
      await updateProfile({
        pseudonym: pseudonym.trim(),
        school,
        year,
        avatar: avatarUrl || null,
        onboardingComplete: true,
        onboardedAt: serverTimestamp(),
      })
      navigate(nextPage, { replace: true })
    } catch (err) {
      console.error('Грешка при зачувување:', err)
      setSaveError('Настана грешка. Обиди се повторно.')
      setSaving(false)
    }
  }

  return (
    <div className="ob-overlay">
      <div className="ob-card">

        {/* Хедер */}
        <div className="ob-header">
          <div className="ob-logo">
            <OwlLogo size={26} className="logo-owl" />
            <span className="logo-text">Глас</span>
          </div>
          <span className="ob-step-label">Чекор {step + 1} / {totalSteps} — {stepTitles[step]}</span>
        </div>

        {/* Лента за напредок */}
        <StepBar current={step} total={totalSteps} />

        {/* Содржина на тековниот чекор */}
        {step === 0 && <StepPseudonym value={pseudonym} onChange={handlePseudonymChange} error={pseudoError} checking={checking} />}
        {step === 1 && <StepSchool school={school} onSchool={s => { setSchool(s); setSchoolError('') }} year={year} onYear={setYear} schoolError={schoolError} />}
        {step === 2 && <StepAvatar avatarUrl={avatarUrl} onAvatarUrl={setAvatarUrl} />}
        {step === 3 && <StepTerms accepted={accepted} onToggle={() => setAccepted(a => !a)} pseudonym={pseudonym} school={school} />}

        {/* Копчиња за навигација */}
        <div className="ob-footer">
          {step > 0 && (
            <button className="btn-ghost" onClick={() => setStep(s => s - 1)} disabled={saving} style={{ height: 40, padding: '0 20px' }}>
              Назад
            </button>
          )}

          <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            {saveError && <p className="field-error">{saveError}</p>}

            {step === 0 && (
              <button className="btn-primary" onClick={goFromStep0} disabled={checking || pseudonym.length < 3 || !!pseudoError} style={{ height: 40, padding: '0 28px' }}>
                {checking ? 'Проверувам...' : 'Продолжи →'}
              </button>
            )}
            {step === 1 && (
              <button className="btn-primary" onClick={goFromStep1} style={{ height: 40, padding: '0 28px' }}>
                Продолжи →
              </button>
            )}
            {step === 2 && (
              <button className="btn-primary" onClick={() => setStep(3)} style={{ height: 40, padding: '0 28px' }}>
                Продолжи →
              </button>
            )}
            {step === 3 && (
              <button className="btn-primary" onClick={handleFinish} disabled={!accepted || saving} style={{ height: 40, padding: '0 28px' }}>
                {saving ? 'Се зачувува...' : 'Влези во заедницата ✓'}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
