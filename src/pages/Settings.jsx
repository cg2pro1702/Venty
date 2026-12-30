import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Store, Save, Users, Package, ReceiptText, Tag, Shield } from 'lucide-react';

export default function Settings() {
  const { config, updateConfig, users, products, sales, categories } = useStore();
  const [form, setForm] = useState(config);
  const [saved, setSaved] = useState(false);

  const save = (e) => {
    e.preventDefault();
    updateConfig({
      ...form,
      taxRate: parseFloat(form.taxRate) || 0,
      lowStock: parseInt(form.lowStock) || 0,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Configuración</h1>
          <p className="muted">Datos del local y preferencias del sistema</p>
        </div>
      </header>

      <form onSubmit={save} className="card form settings-form">
        <h3><Store size={18} /> Datos del local</h3>
        <div className="form-row">
          <label>
            Nombre del local
            <input value={form.storeName} onChange={set('storeName')} />
          </label>
          <label>
            CUIT
            <input value={form.taxId} onChange={set('taxId')} placeholder="Identificación fiscal" />
          </label>
        </div>
        <label>
          Dirección
          <input value={form.address} onChange={set('address')} />
        </label>
        <label>
          Teléfono
          <input value={form.phone} onChange={set('phone')} />
        </label>

        <h3>Ajustes de venta</h3>
        <div className="form-row">
          <label>
            Símbolo de moneda
            <input value={form.currency} onChange={set('currency')} maxLength={4} />
          </label>
          <label>
            Impuesto / IVA (%)
            <input type="number" min="0" step="0.01" value={form.taxRate} onChange={set('taxRate')} />
          </label>
          <label>
            Alerta de stock bajo
            <input type="number" min="0" value={form.lowStock} onChange={set('lowStock')} />
          </label>
        </div>
        <label>
          Mensaje al pie de la factura
          <input value={form.invoiceFooter} onChange={set('invoiceFooter')} />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            <Save size={17} /> Guardar configuración
          </button>
          {saved && <span className="saved-msg">✅ Guardado</span>}
        </div>
      </form>

      {/* 🆕 Información de la cuenta */}
      <div className="card">
        <h3><Shield size={18} /> Información de la cuenta</h3>
        <p className="muted">Resumen de uso y recursos disponibles.</p>

        <div className="account-stats">
          <div className="stat-item">
            <div className="stat-icon" style={{ background: '#E8F4FD', color: '#0984E3' }}>
              <Users size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Usuarios activos</span>
              <span className="stat-value">
                {users.length} <span className="stat-max">de 5</span>
              </span>
            </div>
          </div>

          <div className="stat-item">
            <div className="stat-icon" style={{ background: '#E8F8F5', color: '#00B894' }}>
              <Package size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Productos registrados</span>
              <span className="stat-value">{products.length}</span>
            </div>
          </div>

          <div className="stat-item">
            <div className="stat-icon" style={{ background: '#FEF9E7', color: '#F39C12' }}>
              <ReceiptText size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Ventas registradas</span>
              <span className="stat-value">{sales.length}</span>
            </div>
          </div>

          <div className="stat-item">
            <div className="stat-icon" style={{ background: '#F4ECF7', color: '#8E44AD' }}>
              <Tag size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Categorías</span>
              <span className="stat-value">{categories.length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}