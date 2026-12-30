import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Settings from './pages/Settings';
import SalesHistory from './pages/SalesHistory';
import Categories from './pages/Categories';
import Users from './pages/Users';
import AdminRoute from './components/AdminRoute';

export default function App() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('vendix_sidebar') === '1');
  const toggle = (v) => { setCollapsed(v); localStorage.setItem('vendix_sidebar', v ? '1' : '0'); };

  return (
    <div className="layout">
      <Sidebar collapsed={collapsed} setCollapsed={toggle} />
      <main className="content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/productos" element={<Products />} />
          <Route path="/ventas" element={<Sales />} />
          <Route path="/historial" element={<SalesHistory />} />
          
          {/* 🛡️ Rutas exclusivas de admin */}
          <Route 
            path="/categorias" 
            element={
              <AdminRoute>
                <Categories />
              </AdminRoute>
            } 
          />
          <Route 
            path="/usuarios" 
            element={
              <AdminRoute>
                <Users />
              </AdminRoute>
            } 
          />
          <Route 
            path="/configuracion" 
            element={
              <AdminRoute>
                <Settings />
              </AdminRoute>
            } 
          />
        </Routes>
      </main>
    </div>
  );
}