// /admin/users — преглед на корисници и санкции
import { useState, useEffect } from 'react'
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../../services/auth'
import { addSanction, setUserRole } from '../../services/moderation'

function formatDate(ts) {
  if (!ts) return '—'
  const d = ts.toDate?.() ?? new Date(ts)
  return d.toLocaleDateString('mk-MK', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function AdminUsers() {
  const { user: adminUser } = useAuth()
  const [allUsers,  setAllUsers]  = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [selected,  setSelected]  = useState(null)
  const [sanType,   setSanType]   = useState('warning')
  const [sanReason, setSanReason] = useState('')
  const [saving,    setSaving]    = useState(false)
  const [done,      setDone]      = useState('')
  const [roleSaving, setRoleSaving] = useState(false)

  // Ги вчитуваме сите корисници при отворање
  useEffect(() => {
    getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(300)))
      .then(snap => setAllUsers(snap.docs.map(d => ({ id: d.id, ...d.data() }))))
      .catch(err => console.error('Admin users error:', err))
      .finally(() => setLoading(false))
  }, [])

  // Ги филтрираме корисниците по псевдоним или емаил
  const filtered = search.trim()
    ? allUsers.filter(u =>
        u.pseudonym?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.school?.toLowerCase().includes(search.toLowerCase())
      )
    : allUsers

  // Додавање санкција на корисник
  async function applySanction() {
    if (!selected || !sanReason.trim()) return
    setSaving(true)
    setDone('')
    try {
      await addSanction(selected.id, { type: sanType, reason: sanReason, issuedBy: adminUser.uid })
      setDone('Санкцијата е применета.')
      setSanReason('')
      // Го ажурираме корисникот во локалната листа
      if (sanType === 'ban') {
        setAllUsers(us => us.map(u => u.id === selected.id ? { ...u, isBanned: true } : u))
        setSelected(prev => ({ ...prev, isBanned: true }))
      }
    } catch {
      setDone('Грешка при примена на санкција.')
    } finally {
      setSaving(false)
    }
  }

  // Промена на улога (корисник / модератор / админ)
  async function changeRole(newRole) {
    if (!selected) return
    setRoleSaving(true)
    setDone('')
    try {
      await setUserRole(selected.id, newRole, adminUser.uid)
      setAllUsers(us => us.map(u => u.id === selected.id ? { ...u, role: newRole } : u))
      setSelected(prev => ({ ...prev, role: newRole }))
      const label = newRole === 'admin' ? 'администратор' : newRole === 'moderator' ? 'модератор' : 'корисник'
      setDone(`Улогата е сменета во: ${label}. Корисникот треба да се одјави и најави повторно.`)
    } catch (e) {
      setDone(e.message || 'Грешка при промена на улога.')
    } finally {
      setRoleSaving(false)
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 4, letterSpacing: '-.3px' }}>Корисници</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
        {loading ? 'Се вчитуваат...' : `${allUsers.length} регистрирани корисници`}
      </p>

      {/* Пребарување */}
      <input
        className="form-input"
        style={{ marginBottom: 16, maxWidth: 380 }}
        placeholder="Пребарај по псевдоним, емаил или училиште..."
        value={search}
        onChange={e => { setSearch(e.target.value); setSelected(null) }}
      />

      {loading && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          <div className="admin-spinner" />Се вчитуваат корисници...
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Нема корисници.</p>
      )}

      {/* Листа на корисници */}
      {filtered.slice(0, 50).map(u => (
        <div
          key={u.id}
          className="admin-card"
          style={{
            marginBottom: 6, padding: '12px 16px', cursor: 'pointer',
            border: selected?.id === u.id ? '1px solid var(--accent)' : undefined,
            opacity: u.isBanned ? 0.6 : 1,
          }}
          onClick={() => { setSelected(u); setDone('') }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="avatar avatar-xs" style={{ '--av-bg': u.avatarColor ?? '#7c3aed' }}>
              {u.pseudonym?.slice(0, 2).toUpperCase() ?? '??'}
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                {u.pseudonym || '(нема псевдоним)'}
                {u.isBanned && <span style={{ marginLeft: 6, fontSize: 10, background: '#ef4444', color: '#fff', padding: '1px 5px', borderRadius: 3 }}>БАНОВАН</span>}
                {u.role === 'admin' && <span style={{ marginLeft: 6, fontSize: 10, background: 'var(--accent)', color: '#fff', padding: '1px 5px', borderRadius: 3 }}>ADMIN</span>}
              </p>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--text-dim)' }}>
                {u.email || '—'} · {u.school || '—'} · {formatDate(u.createdAt)}
              </p>
            </div>
            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-dim)' }}>{u.id.slice(0, 10)}…</span>
          </div>
        </div>
      ))}

      {filtered.length > 50 && (
        <p style={{ fontSize: 12, color: 'var(--text-dim)', textAlign: 'center', padding: '8px 0' }}>
          Прикажани 50 од {filtered.length} — пребарај за да стесниш.
        </p>
      )}

      {/* Панел за санкција на избран корисник */}
      {selected && (
        <div className="admin-card" style={{ marginTop: 20, padding: '18px 20px' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>
            Акција за: <span style={{ color: 'var(--accent)' }}>{selected.pseudonym}</span>
          </h3>

          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
            {selected.email} · {selected.school || 'Без училиште'} · Регистриран {formatDate(selected.createdAt)}
            {selected.isBanned && <span style={{ marginLeft: 8, color: '#ef4444', fontWeight: 600 }}>• БАНОВАН</span>}
          </div>

          {/* Улога — доделување модератор/админ без терминал */}
          <div className="form-field" style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
            <label className="form-label">Улога</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Тековна: <strong style={{ color: 'var(--accent)' }}>
                  {selected.role === 'admin' ? 'Администратор' : selected.role === 'moderator' ? 'Модератор' : 'Корисник'}
                </strong>
              </span>
              <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
                {selected.role !== 'moderator' && (
                  <button className="btn-ghost" disabled={roleSaving} onClick={() => changeRole('moderator')}
                    style={{ height: 30, fontSize: 12 }}>Направи модератор</button>
                )}
                {selected.role !== 'admin' && (
                  <button className="btn-ghost" disabled={roleSaving} onClick={() => changeRole('admin')}
                    style={{ height: 30, fontSize: 12 }}>Направи админ</button>
                )}
                {selected.role !== 'user' && (
                  <button className="btn-ghost" disabled={roleSaving} onClick={() => changeRole('user')}
                    style={{ height: 30, fontSize: 12, color: '#b91c1c', borderColor: '#fecaca' }}>Тргни улога</button>
                )}
              </div>
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: 12 }}>
            <label className="form-label">Тип на санкција</label>
            <select className="form-select" value={sanType} onChange={e => setSanType(e.target.value)}>
              <option value="warning">Предупредување</option>
              <option value="temp_ban">Привремен бан (7 дена)</option>
              <option value="ban">Траен бан</option>
            </select>
          </div>

          <div className="form-field" style={{ marginBottom: 14 }}>
            <label className="form-label">Причина *</label>
            <textarea
              className="form-input"
              rows={2}
              value={sanReason}
              onChange={e => setSanReason(e.target.value)}
              placeholder="Причина за санкцијата..."
              style={{ width: '100%' }}
            />
          </div>

          {done && (
            <p style={{ fontSize: 12, color: done.includes('Грешка') ? '#ef4444' : '#22c55e', marginBottom: 10 }}>
              {done}
            </p>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-ghost" onClick={() => { setSelected(null); setDone('') }}>Откажи</button>
            <button
              className="btn-primary"
              disabled={saving || !sanReason.trim()}
              onClick={applySanction}
              style={{ background: sanType === 'ban' ? '#ef4444' : undefined }}
            >
              {saving ? '...' : 'Примени санкција'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
