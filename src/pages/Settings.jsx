import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Store, Save, Download, Upload } from 'lucide-react';

export default function Settings() {
  const { config, updateConfig, exportBackup, importBackup } = useStore();
  const [form, setForm] = useState(config);
  const [saved, setSaved] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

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

  const doExport = async () => {
    try {
      setExporting(true);
      const data = await exportBackup();
      const blob = new Blob([data], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `venty-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (error) {
      console.error('Error al exportar:', error);
      alert('❌ Error al exportar el backup.');
    } finally {
      setExporting(false);
    }
  };

  const doImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      setImporting(true);
      const text = await file.text();
      await importBackup(text);
      alert('✅ Backup restaurado correctamente.');
    } catch (error) {
      console.error('Error al importar:', error);
      alert('❌ Archivo inválido o corrupto.');
    } finally {
      setImporting(false);
      e.target.value = ''; // Resetear el input para poder importar el mismo archivo otra vez
    }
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

      <div className="card">
        <h3>Respaldo de datos</h3>
        <p className="muted">
          Exporta productos, ventas, categorías y configuración, o restáuralos en otra computadora.
        </p>
        <div className="form-actions">
          <button 
            className="btn btn-secondary" 
            onClick={doExport}
            disabled={exporting}
          >
            <Download size={17} /> 
            {exporting ? 'Exportando...' : 'Exportar backup'}
          </button>
          <label 
            className={`btn btn-ghost ${importing ? 'disabled' : ''}`}
            style={importing ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
          >
            <Upload size={17} /> 
            {importing ? 'Importando...' : 'Importar backup'}
            <input 
              type="file" 
              accept=".json" 
              hidden 
              onChange={doImport}
              disabled={importing}
            />
          </label>
        </div>
      </div>
    </div>
  );
}