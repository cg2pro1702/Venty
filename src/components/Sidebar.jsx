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
  User,
  Users
} from 'lucide-react';
import Logo from './Logo';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/productos', label: 'Productos', icon: Package },
  { to: '/categorias', label: 'Categorías', icon: Tags, adminOnly: true },   // 🛡️
  { to: '/ventas', label: 'Ventas', icon: ShoppingCart },
  { to: '/historial', label: 'Historial', icon: History },
  { to: '/usuarios', label: 'Usuarios', icon: Users, adminOnly: true },       // 🛡️
  { to: '/configuracion', label: 'Configuración', icon: Settings, adminOnly: true }, // 🛡️
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const { logout, user, isAdmin } = useStore();

  const handleLogout = async () => {
    if (confirm('¿Estás seguro de cerrar sesión?')) {
      await logout();
    }
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo y Nombre */}
      <div className="sidebar-logo">
        <Logo size={38} />
        {!collapsed && <span className="logo-name">Venty</span>}
      </div>
      
      {/* Navegación (filtrada por rol) */}
      <nav className="sidebar-nav">
        {links
          .filter(link => !link.adminOnly || isAdmin)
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

      {/* Footer: correo, ocultar, salir */}
      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user">
            <User size={18} />
            {!collapsed && (
              <span className="user-email" title={user.email}>
                {user.email}
              </span>
            )}
          </div>
        )}

        <button 
          className="nav-link toggle" 
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Mostrar menú' : 'Ocultar menú'}
        >
          {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          {!collapsed && <span>Ocultar</span>}
        </button>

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