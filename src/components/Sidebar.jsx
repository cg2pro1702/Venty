import { NavLink } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  History,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Users
} from 'lucide-react';
import Logo from './Logo';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/productos', label: 'Productos', icon: Package },
  { to: '/categorias', label: 'Categorías', icon: Tags, adminOnly: true },
  { to: '/ventas', label: 'Ventas', icon: ShoppingCart },
  { to: '/historial', label: 'Historial', icon: History },
  { to: '/usuarios', label: 'Usuarios', icon: Users, adminOnly: true },
  { to: '/configuracion', label: 'Configuración', icon: Settings, adminOnly: true },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const { logout, user, isAdmin } = useStore();

  const handleLogout = async () => {
    if (confirm('¿Estás seguro de cerrar sesión?')) {
      await logout();
    }
  };

  const initial = (user?.email || '?').charAt(0).toUpperCase();

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* ── Header: Logo + botón ocultar ── */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <Logo size={36} />
          {!collapsed && <span className="logo-name">Venty</span>}
        </div>
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Mostrar menú' : 'Ocultar menú'}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      {/* ── Navegación (filtrada por rol) ── */}
      <nav className="sidebar-nav">
        {links
          .filter((link) => !link.adminOnly || isAdmin)
          .map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
      </nav>

      {/* ── Footer: Perfil + Cerrar sesión ── */}
      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user" title={user.email}>
            <span className="user-avatar">{initial}</span>
            {!collapsed && (
              <div className="user-meta">
                <span className="user-email">{user.email}</span>
                <span className="user-role">
                  {isAdmin ? 'Administrador' : 'Cajero'}
                </span>
              </div>
            )}
          </div>
        )}

        {!collapsed && <div className="sidebar-divider" />}

        <button
          className="nav-link logout"
          onClick={handleLogout}
          title="Cerrar sesión"
        >
          <LogOut size={20} />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  );
}