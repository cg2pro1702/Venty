import { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { money } from '../utils/helpers';
import { filterSalesByPeriod, groupSales } from '../utils/dates';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { DollarSign, ReceiptText, Boxes, TrendingUp, AlertTriangle, Trophy, CreditCard, Banknote, QrCode, Users } from 'lucide-react';

const PERIODS = [
  { id: 'today', label: 'Hoy' },
  { id: 'week', label: 'Esta semana' },
  { id: 'month', label: 'Este mes' },
  { id: 'all', label: 'Todo' },
  { id: 'custom', label: 'Personalizado' },
];

const PIE_COLORS = ['#6C5CE7', '#00CEC9', '#FF9F43', '#FF6B6B', '#FDCB6E', '#00B894', '#A29BFE', '#FD79A8'];

const PAYMENT_METHODS = [
  { id: 'efectivo', label: 'Efectivo', icon: Banknote, color: '#00B894', bg: '#DFF9F0' },
  { id: 'transferencia', label: 'Transferencia', icon: CreditCard, color: '#0984E3', bg: '#E3F2FD' },
  { id: 'mercadopago', label: 'Mercado Pago', icon: CreditCard, color: '#00A8E8', bg: '#E1F5FE' },
  { id: 'qr', label: 'QR', icon: QrCode, color: '#6C5CE7', bg: '#F3E5F5' },
];

export default function Dashboard() {
  const { sales, products, config, isAdmin, users } = useStore();
  const [periodType, setPeriodType] = useState('week');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [cashierFilter, setCashierFilter] = useState('all'); // 🆕 Filtro por cajero

  const period = { type: periodType, from: from || new Date(), to: to || new Date() };

  // 🆕 Filtrar ventas por cajero (solo si es admin)
  const salesByCashier = useMemo(() => {
    if (!isAdmin || cashierFilter === 'all') return sales;
    return sales.filter(s => s.user_id === cashierFilter);
  }, [sales, isAdmin, cashierFilter]);

  const filtered = useMemo(() => filterSalesByPeriod(salesByCashier, period), [salesByCashier, periodType, from, to]);
  const chart = useMemo(() => groupSales(filtered, period), [filtered, periodType, from, to]);

  const totalRevenue = filtered.reduce((a, s) => a + s.total, 0);
  const unitsSold = filtered.reduce((a, s) => a + s.items.reduce((x, i) => x + i.qty, 0), 0);
  const avgTicket = filtered.length ? totalRevenue / filtered.length : 0;

  const productStats = useMemo(() => {
    const map = new Map();
    filtered.forEach((s) => s.items.forEach((i) => {
      const cur = map.get(i.productId) || { name: i.name, units: 0, revenue: 0 };
      cur.units += i.qty;
      cur.revenue += i.qty * i.price;
      map.set(i.productId, cur);
    }));
    return [...map.values()].sort((a, b) => b.units - a.units);
  }, [filtered]);

  const topProduct = productStats[0];

  const categoryStats = useMemo(() => {
    const map = new Map();
    filtered.forEach((s) => s.items.forEach((i) => {
      const p = products.find((pp) => pp.id === i.productId);
      const cat = p?.category || 'General';
      map.set(cat, (map.get(cat) || 0) + i.qty);
    }));
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [filtered, products]);

  const paymentStats = useMemo(() => {
    const map = new Map();
    PAYMENT_METHODS.forEach(m => map.set(m.id, { ...m, count: 0, total: 0 }));

    filtered.forEach((s) => {
      const methodId = s.paymentMethod || 'efectivo';
      const cur = map.get(methodId) || { id: methodId, label: methodId, count: 0, total: 0 };
      cur.count += 1;
      cur.total += s.total;
      map.set(methodId, cur);
    });

    return [...map.values()]
      .filter(m => m.count > 0)
      .sort((a, b) => b.total - a.total);
  }, [filtered]);

  const lowStock = products.filter((p) => p.stock <= config.lowStock).sort((a, b) => a.stock - b.stock);

  // 🆕 Obtener nombre del cajero para mostrar en el subtítulo
  const getCashierName = (userId) => {
    const u = users.find(u => u.id === userId);
    return u?.email || 'Desconocido';
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">
            Resumen de ventas de {config.storeName} · Venty
            {cashierFilter !== 'all' && (
              <span style={{ color: '#6C5CE7', fontWeight: 600 }}>
                {' '}· Cajero: {getCashierName(cashierFilter)}
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* 🆕 Filtro por cajero (solo admin) */}
          {isAdmin && users.length > 1 && (
            <select
              value={cashierFilter}
              onChange={(e) => setCashierFilter(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '2px solid #E0E0E0',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="all">👥 Todos los cajeros</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.role === 'admin' ? '👑 ' : '👤 '}{u.email}
                </option>
              ))}
            </select>
          )}

          <div className="period-picker">
            {PERIODS.map((p) => (
              <button key={p.id} className={`chip ${periodType === p.id ? 'active' : ''}`} onClick={() => setPeriodType(p.id)}>
                {p.label}
              </button>
            ))}
            {periodType === 'custom' && (
              <span className="custom-dates">
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="kpi-grid">
        <div className="kpi kpi-violet"><DollarSign size={22} /><div><span className="muted">Ingresos</span><strong>{money(totalRevenue, config.currency)}</strong></div></div>
        <div className="kpi kpi-teal"><ReceiptText size={22} /><div><span className="muted">Ventas</span><strong>{filtered.length}</strong></div></div>
        <div className="kpi kpi-orange"><Boxes size={22} /><div><span className="muted">Productos vendidos</span><strong>{unitsSold}</strong></div></div>
        <div className="kpi kpi-pink"><TrendingUp size={22} /><div><span className="muted">Ticket promedio</span><strong>{money(avgTicket, config.currency)}</strong></div></div>
      </div>

      <div className="dash-grid">
        <section className="card">
          <h3>Ventas {chart.byWeek ? 'por semana' : 'por día'}</h3>
          {chart.data.length === 0 ? <p className="muted">Sin ventas en este periodo.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chart.data}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => money(v, config.currency)} />
                <Bar dataKey="total" name="Ventas" fill="#6C5CE7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="card">
          <h3>Tipos de producto (unidades por categoría)</h3>
          {categoryStats.length === 0 ? <p className="muted">Sin datos en este periodo.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={categoryStats} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {categoryStats.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="card">
          <h3><CreditCard size={18} style={{ color: '#6C5CE7' }} /> Ventas por método de pago</h3>
          {paymentStats.length === 0 ? (
            <p className="muted">Sin ventas en este periodo.</p>
          ) : (
            <table className="table payment-table">
              <thead>
                <tr>
                  <th>Método</th>
                  <th style={{ textAlign: 'center' }}>Ventas</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ textAlign: 'right' }}>%</th>
                </tr>
              </thead>
              <tbody>
                {paymentStats.map((m) => {
                  const Icon = m.icon;
                  const percentage = totalRevenue > 0 ? ((m.total / totalRevenue) * 100).toFixed(1) : 0;
                  return (
                    <tr key={m.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span 
                            style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              width: '28px', 
                              height: '28px', 
                              borderRadius: '8px', 
                              backgroundColor: m.bg,
                              color: m.color
                            }}
                          >
                            <Icon size={16} />
                          </span>
                          <span style={{ fontWeight: 600 }}>{m.label}</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="badge" style={{ background: m.bg, color: m.color }}>
                          {m.count}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: m.color }}>
                        {money(m.total, config.currency)}
                      </td>
                      <td style={{ textAlign: 'right', color: 'var(--muted)', fontSize: '13px' }}>
                        {percentage}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <h3><Trophy size={18} className="text-orange" /> Producto con mayor venta</h3>
          {topProduct ? (
            <div className="top-product">
              <strong>{topProduct.name}</strong>
              <p className="muted">{topProduct.units} unidades · {money(topProduct.revenue, config.currency)}</p>
            </div>
          ) : <p className="muted">Sin ventas en este periodo.</p>}

          <h3 style={{ marginTop: 16 }}>Más vendidos</h3>
          {productStats.length === 0 ? <p className="muted">—</p> : (
            <table className="table">
              <thead><tr><th>Producto</th><th>Unidades</th><th>Ingresos</th></tr></thead>
              <tbody>
                {productStats.slice(0, 6).map((p) => (
                  <tr key={p.name}><td>{p.name}</td><td>{p.units}</td><td>{money(p.revenue, config.currency)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <h3><AlertTriangle size={18} className="text-danger" /> Stock bajo (≤ {config.lowStock} uds.)</h3>
          {lowStock.length === 0 ? <p className="muted">Todo en orden 🎉</p> : (
            <ul className="low-stock">
              {lowStock.map((p) => (
                <li key={p.id}>
                  <span>{p.name}</span>
                  <span className={`stock-pill ${p.stock === 0 ? 'out' : 'low'}`}>
                    {p.stock === 0 ? 'Agotado' : `${p.stock} uds.`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}