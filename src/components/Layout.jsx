import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth, ROLES } from '../context/AuthContext.jsx';
import UpdateBanner from './UpdateBanner.jsx';

const NAV = [
  { to: '/dashboard', label: 'Panel principal', icon: '🏠', permission: null },
  { to: '/calendar', label: 'Agenda', icon: '📅', permission: 'agenda' },
  { to: '/owners', label: 'Propietarios', icon: '👥', permission: 'owners' },
  { to: '/patients', label: 'Pacientes', icon: '🐾', permission: 'patients' },
  { to: '/services', label: 'Prestaciones', icon: '🩺', permission: 'invoices' },
  { to: '/protocols', label: 'Protocolos', icon: '🧪', permission: 'invoices' },
  { to: '/record-templates', label: 'Plantillas de informes', icon: '📋', permission: 'patients' },
  { to: '/medicines', label: 'Medicamentos', icon: '💊', permission: 'patients' },
  { to: '/stock', label: 'Inventario', icon: '📦', permission: 'patients' },
  { to: '/reports', label: 'Informes', icon: '📈', permission: 'reports' },
  { to: '/referrals', label: 'Casos derivados', icon: '🔗', permission: null },
  { to: '/referring-vets', label: 'Veterinarios derivantes', icon: '🩻', permission: null },
  { to: '/invoices', label: 'Facturación', icon: '🧾', permission: 'invoices' },
  { to: '/quotes', label: 'Presupuestos', icon: '📝', permission: 'invoices' },
  { to: '/sage', label: 'Exportar a Sage', icon: '📊', permission: 'sage' },
  { to: '/users', label: 'Usuarios', icon: '👤', permission: 'users' },
  { to: '/security', label: 'Seguridad', icon: '🔒', permission: null },
  { to: '/settings', label: 'Configuración', icon: '⚙️', permission: 'settings' },
];

export default function Layout({ children }) {
  const { user, logout, can } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Entrée « VAMREG » seulement pour un cabinet belge qui a activé le module.
  const [vamregOn, setVamregOn] = useState(false);
  useEffect(() => {
    if (!user || !['admin', 'veterinarian'].includes(user.role)) return;
    window.api.settings.get().then((s) => setVamregOn(s.vamregEnabled === '1')).catch(() => {});
  }, [user]);
  const nav = vamregOn
    ? [...NAV.slice(0, NAV.findIndex((i) => i.to === '/sage')), { to: '/vamreg', label: 'VAMREG', icon: '🇧🇪', permission: null }, ...NAV.slice(NAV.findIndex((i) => i.to === '/sage'))]
    : NAV;
  const visibleNav = nav.filter((item) => !item.permission || can(item.permission));

  return (
    <div className="layout">
      <div className="mobile-topbar">
        <button className="mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Abrir el menú">☰</button>
        <img
          src="colveto-logo.png"
          alt="Colveto"
          style={{ height: 28, width: 'auto', objectFit: 'contain' }}
          onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'inline'; }}
        />
        <span style={{ display: 'none', fontFamily: "'DM Serif Display', serif", fontSize: '1.1rem', color: 'white' }}>Colveto</span>
      </div>

      {mobileOpen && <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />}

      <aside className={`sidebar${mobileOpen ? ' open' : ''}`}>
        <div className="sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="colveto-logo.png"
              alt="Colveto"
              style={{ height: 36, width: 'auto', objectFit: 'contain' }}
              onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'inline'; }}
            />
            <span style={{ display: 'none', fontFamily: "'DM Serif Display', serif", fontSize: '1.4rem', color: '#2563eb' }}>Colveto</span>
          </div>
          <button className="sidebar-close-btn" onClick={() => setMobileOpen(false)} aria-label="Cerrar el menú">✕</button>
        </div>
        <nav className="sidebar-nav" onClick={() => setMobileOpen(false)}>
          {visibleNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          {user && (
            <div style={{ padding: 16, borderTop: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.fullName}</div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: 8 }}>
                {ROLES?.[user.role]?.label || user.role}
              </div>
              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={logout}>Cerrar sesión</button>
            </div>
          )}
        </div>
      </aside>
      <main className="main"><UpdateBanner />{children}</main>
    </div>
  );
}
