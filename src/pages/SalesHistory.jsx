import { useState, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import Modal from '../components/Modal';
import ThermalTicket from '../components/ThermalTicket';
import { money, formatDateTime, exportSalesToExcel } from '../utils/helpers';
import { Search, Eye, Printer, Filter, Calendar, X, Trash2, FileSpreadsheet } from 'lucide-react';

const PERIODS = [
  { id: 'today', label: 'Hoy' },
  { id: 'week', label: 'Esta semana' },
  { id: 'month', label: 'Este mes' },
  { id: 'all', label: 'Todo' },
  { id: 'custom', label: 'Personalizado' },
];

export default function SalesHistory() {
  const { sales, config, isAdmin, deleteSale, users } = useStore();
  const [search, setSearch] = useState('');
  const [periodType, setPeriodType] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [cashierFilter, setCashierFilter] = useState('all'); // 🆕 Filtro por cajero
  const [selectedSale, setSelectedSale] = useState(null);
  const [printMode, setPrintMode] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const filteredByPeriod = useMemo(() => {
    const now = new Date();
    let filtered = [...sales];

    // 🆕 Filtrar por cajero (solo admin)
    if (isAdmin && cashierFilter !== 'all') {
      filtered = filtered.filter(s => s.user_id === cashierFilter);
    }

    switch (periodType) {
      case 'today':
        filtered = filtered.filter((s) => {
          const d = new Date(s.date);
          return d.toDateString() === now.toDateString();
        });
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter((s) => new Date(s.date) >= weekAgo);
        break;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter((s) => new Date(s.date) >= monthAgo);
        break;
      case 'custom':
        if (from && to) {
          const fromDate = new Date(from);
          const toDate = new Date(to);
          toDate.setHours(23, 59, 59);
          filtered = filtered.filter((s) => {
            const d = new Date(s.date);
            return d >= fromDate && d <= toDate;
          });
        }
        break;
      default:
        break;
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter((s) => s.type === typeFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.number.toLowerCase().includes(q) ||
          (s.client && s.client.toLowerCase().includes(q))
      );
    }

    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [sales, periodType, from, to, typeFilter, search, isAdmin, cashierFilter]);

  const totalRevenue = filteredByPeriod.reduce((a, s) => a + s.total, 0);
  const totalSales = filteredByPeriod.length;

  const getCashierName = (userId) => {
    const u = users.find(u => u.id === userId);
    return u?.email || 'Desconocido';
  };

  const openPrint = (sale) => {
    setSelectedSale(sale);
    setPrintMode(true);
  };

  const openView = (sale) => {
    setSelectedSale(sale);
    setPrintMode(false);
  };

  const handleDelete = (sale) => setDeleteConfirm(sale);

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await deleteSale(deleteConfirm.id);
      setDeleteConfirm(null);
    } catch (error) {
      alert('Error: ' + error.message);
      setDeleteConfirm(null);
    }
  };

  const cancelDelete = () => setDeleteConfirm(null);

  const handleExport = () => {
    exportSalesToExcel(filteredByPeriod, config);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Historial de Ventas</h1>
          <p className="muted">{totalSales} ventas · {money(totalRevenue, config.currency)}</p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={handleExport}
          disabled={filteredByPeriod.length === 0}
          style={{ opacity: filteredByPeriod.length === 0 ? 0.5 : 1 }}
        >
          <FileSpreadsheet size={18} /> Exportar Excel
        </button>
      </header>

      <div className="filters-card card">
        <div className="filters-header">
          <Filter size={18} />
          <h3>Filtros</h3>
        </div>
        <div className="filters-grid">
          <div className="search-box" style={{ maxWidth: 'none', flex: 1 }}>
            <Search size={16} />
            <input
              placeholder="Buscar por #factura o cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="icon-btn" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>

          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">Todos los tipos</option>
            <option value="factura">Facturas</option>
            <option value="venta">Ventas simples</option>
          </select>

          {/* 🆕 Filtro por cajero (solo admin) */}
          {isAdmin && users.length > 1 && (
            <select value={cashierFilter} onChange={(e) => setCashierFilter(e.target.value)}>
              <option value="all">👥 Todos los cajeros</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.role === 'admin' ? '👑 ' : '👤 '}{u.email}
                </option>
              ))}
            </select>
          )}

          <div className="period-selector">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                className={`chip ${periodType === p.id ? 'active' : ''}`}
                onClick={() => setPeriodType(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {periodType === 'custom' && (
            <div className="custom-dates">
              <label>
                <Calendar size={14} />
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <span>hasta</span>
              <label>
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </label>
            </div>
          )}
        </div>
      </div>

      {filteredByPeriod.length === 0 ? (
        <div className="empty-state">
          <Calendar size={48} />
          <h3>No hay ventas</h3>
          <p className="muted">No se encontraron ventas con los filtros seleccionados.</p>
        </div>
      ) : (
        <div className="sales-table-wrapper card">
          <table className="sales-table">
            <thead>
              <tr>
                <th>Número</th>
                <th>Fecha</th>
                {isAdmin && <th>Cajero</th>}
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Pago</th>
                <th>Items</th>
                <th>Total</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredByPeriod.map((sale) => (
                <tr key={sale.id}>
                  <td className="font-mono font-bold">{sale.number}</td>
                  <td>{formatDateTime(sale.date)}</td>
                  {isAdmin && (
                    <td>
                      <span style={{ fontSize: '13px', color: 'var(--muted)' }}>
                        {getCashierName(sale.user_id)}
                      </span>
                    </td>
                  )}
                  <td>{sale.client || '-'}</td>
                  <td>
                    <span className={`badge ${sale.type === 'factura' ? 'badge-primary' : 'badge-secondary'}`}>
                      {sale.type === 'factura' ? 'Factura' : 'Venta'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${sale.paymentMethod || 'efectivo'}`}>
                      {sale.paymentMethod === 'efectivo' ? '💵 Efectivo' :
                       sale.paymentMethod === 'transferencia' ? '💳 Transferencia' :
                       sale.paymentMethod === 'mercadopago' ? '📱 Mercado Pago' : '🔲 QR'}
                    </span>
                  </td>
                  <td>{sale.items ? sale.items.length : 0} prod.</td>
                  <td className="font-bold">{money(sale.total, config.currency)}</td>
                  <td>
                    <div className="actions">
                      <button className="icon-btn" onClick={() => openView(sale)} title="Ver">
                        <Eye size={16} />
                      </button>
                      <button className="icon-btn" onClick={() => openPrint(sale)} title="Imprimir ticket">
                        <Printer size={16} />
                      </button>
                      {isAdmin && (
                        <button className="icon-btn danger" onClick={() => handleDelete(sale)} title="Eliminar venta">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedSale && (
        <Modal
          title={printMode ? '🖨️ Imprimir Ticket' : '📄 Detalle de Venta'}
          onClose={() => setSelectedSale(null)}
          width={printMode ? 400 : 650}
        >
          {printMode ? (
            <ThermalTicket sale={selectedSale} config={config} />
          ) : (
            <div className="sale-detail">
              <div className="sale-detail-header">
                <div>
                  <h3>{selectedSale.number}</h3>
                  <p className="muted">{formatDateTime(selectedSale.date)}</p>
                  {isAdmin && (
                    <p className="muted" style={{ fontSize: '13px' }}>
                      Cajero: {getCashierName(selectedSale.user_id)}
                    </p>
                  )}
                </div>
                <div className="sale-detail-client">
                  <strong>Cliente:</strong> {selectedSale.client || 'No registrado'}
                </div>
              </div>
              <table className="table">
                <thead>
                  <tr><th>Cant.</th><th>Producto</th><th>Precio Unit.</th><th>Importe</th></tr>
                </thead>
                <tbody>
                  {selectedSale.items.map((item) => (
                    <tr key={item.productId}>
                      <td>{item.qty}</td>
                      <td>{item.name}</td>
                      <td>{money(item.price, config.currency)}</td>
                      <td>{money(item.price * item.qty, config.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="sale-totals">
                <div className="total-row">
                  <span>Subtotal</span>
                  <span>{money(selectedSale.subtotal, config.currency)}</span>
                </div>
                <div className="total-row">
                  <span>Impuesto ({config.taxRate}%)</span>
                  <span>{money(selectedSale.tax, config.currency)}</span>
                </div>
                <div className="total-row total">
                  <span>TOTAL</span>
                  <span>{money(selectedSale.total, config.currency)}</span>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={() => setPrintMode(true)}>
                  <Printer size={17} /> Imprimir Ticket
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {deleteConfirm && (
        <Modal title="⚠️ Confirmar eliminación" onClose={cancelDelete} width={450}>
          <div style={{ padding: '10px 0' }}>
            <p style={{ fontSize: '15px', marginBottom: '16px', lineHeight: '1.5' }}>
              ¿Estás seguro de eliminar la venta <strong>{deleteConfirm.number}</strong>?
            </p>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '20px' }}>
              El stock de los productos vendidos se restaurará automáticamente.
            </p>
            <div className="form-actions" style={{ justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn btn-ghost" onClick={cancelDelete}>
                Cancelar
              </button>
              <button className="btn" onClick={confirmDelete} style={{ background: 'var(--danger)', color: 'white' }}>
                Sí, eliminar venta
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}