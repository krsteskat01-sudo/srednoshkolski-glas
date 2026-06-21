// Shared layout for all /admin/* pages.
// Renders a persistent sub-navigation sidebar next to the page content.

import { NavLink, Outlet } from 'react-router-dom'

const NAV = [
  { to: '/admin',          label: 'Преглед',      end: true,
    icon: <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></> },
  { to: '/admin/forums',   label: 'Форуми',
    icon: <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/> },
  { to: '/admin/reports',  label: 'Пријави',
    icon: <><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></> },
  { to: '/admin/events',   label: 'Настани',
    icon: <><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></> },
  { to: '/admin/posts',    label: 'Дискусии',
    icon: <><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></> },
  { to: '/admin/comments', label: 'Коментари',
    icon: <><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/><line x1="9" y1="10" x2="15" y2="10"/></> },
  { to: '/admin/users',    label: 'Корисници',
    icon: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></> },
]

export default function AdminLayout() {
  return (
    <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto', padding: '24px 16px 80px', display: 'flex', gap: 24, alignItems: 'flex-start' }}>

      {/* Admin sub-nav */}
      <nav style={{
        width: 200, flexShrink: 0,
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)', overflow: 'hidden',
        position: 'sticky', top: 'calc(var(--nav-h) + 20px)',
      }}>
        <div style={{ padding: '12px 14px 8px', fontSize: 10, fontWeight: 600, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
          Администрација
        </div>
        {NAV.map(({ to, label, icon, end }) => (
          <NavLink key={to} to={to} end={end}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 9,
              padding: '9px 14px', fontSize: 13,
              color: isActive ? 'var(--accent)' : 'var(--text-muted)',
              fontWeight: isActive ? 600 : 400,
              background: isActive ? 'var(--accent-dim)' : 'none',
              borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
              textDecoration: 'none', transition: 'all .15s',
            })}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ width: 14, height: 14, flexShrink: 0 }}>
              {icon}
            </svg>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Page content injected by child routes */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <Outlet />
      </div>
    </div>
  )
}
