import { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import Modal from '../components/Modal';
import { money, fileToDataURL, downloadProductTemplate, readProductsFromExcel, exportProductsToExcel } from '../utils/helpers';
import { Plus, Search, Pencil, Trash2, Package, Image as ImageIcon, Upload, Download, AlertCircle, CheckCircle } from 'lucide-react';

const emptyForm = { name: '', category: '', price: '', stock: '', image: '' };

export default function Products() {
  const { products, categories, addProduct, updateProduct, deleteProduct, config, isAdmin } = useStore();
  
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('todas');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Estados para importación
  const [importModal, setImportModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importData, setImportData] = useState([]);
  const [importErrors, setImportErrors] = useState([]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchesCat = filterCat === 'todas' || p.category === filterCat;
      return matchesSearch && matchesCat;
    });
  }, [products, search, filterCat]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, category: categories[0]?.name || 'General' });
    setOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      category: p.category,
      price: p.price,
      stock: p.stock,
      image: p.image || '',
    });
    setOpen(true);
  };

  const save = (e) => {
    e.preventDefault();
    const data = {
      name: form.name.trim(),
      category: form.category || 'General',
      price: parseFloat(form.price) || 0,
      stock: parseInt(form.stock) || 0,
      image: form.image || '',
    };
    
    if (editing) {
      updateProduct(editing.id, data);
    } else {
      addProduct(data);
    }
    setOpen(false);
  };

  const onImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataURL(file);
      setForm((f) => ({ ...f, image: dataUrl }));
    } catch (err) {
      alert('Error al procesar la imagen');
    }
  };

  // ── Importación de Excel ──
  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const products = await readProductsFromExcel(file);
      
      const errors = products.flatMap(p => p.errors);
      setImportData(products);
      setImportErrors(errors);
    } catch (error) {
      alert('❌ Error al leer el archivo: ' + error.message);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const confirmImport = async () => {
    const validProducts = importData.filter(p => p.errors.length === 0);
    
    if (validProducts.length === 0) {
      alert('No hay productos válidos para importar');
      return;
    }

    try {
      setImporting(true);
      let imported = 0;
      let failed = 0;

      for (const product of validProducts) {
        try {
          await addProduct(product);
          imported++;
        } catch (error) {
          console.error(`Error al importar ${product.name}:`, error);
          failed++;
        }
      }

      alert(`✅ Importación completada:\n\n${imported} productos importados\n${failed} productos fallaron\n${importErrors.length} productos con errores de validación`);
      setImportModal(false);
      setImportData([]);
      setImportErrors([]);
    } catch (error) {
      alert('❌ Error durante la importación: ' + error.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Productos</h1>
          <p className="muted">{products.length} productos registrados</p>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => exportProductsToExcel(filtered)}
              disabled={filtered.length === 0}
              style={{ opacity: filtered.length === 0 ? 0.5 : 1 }}
            >
              <Download size={18} /> Exportar Excel
            </button>
            <button className="btn btn-secondary" onClick={() => setImportModal(true)}>
              <Upload size={18} /> Importar Excel
            </button>
            <button className="btn btn-primary" onClick={openNew}>
              <Plus size={18} /> Nuevo producto
            </button>
          </div>
        )}
      </header>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            placeholder="Buscar producto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
          <option value="todas">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <Package size={48} />
          <h3>{products.length === 0 ? 'Sin productos' : 'Sin resultados'}</h3>
          <p className="muted">
            {products.length === 0 
              ? 'Crea tu primer producto para empezar a vender.' 
              : 'No hay productos que coincidan con los filtros.'}
          </p>
        </div>
      ) : (
        <div className="product-grid">
          {filtered.map((p) => (
            <div key={p.id} className="product-card">
              <div className="product-img">
                {p.image ? (
                  <img src={p.image} alt={p.name} />
                ) : (
                  <ImageIcon size={36} className="muted" />
                )}
                <span className={`stock-badge ${p.stock === 0 ? 'out' : p.stock <= config.lowStock ? 'low' : 'ok'}`}>
                  {p.stock === 0 ? 'Agotado' : `Stock: ${p.stock}`}
                </span>
                {isAdmin && (
                  <div className="card-actions">
                    <button className="icon-btn" onClick={() => openEdit(p)} title="Editar">
                      <Pencil size={15} />
                    </button>
                    <button 
                      className="icon-btn danger" 
                      onClick={() => {
                        if (confirm(`¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`)) {
                          deleteProduct(p.id);
                        }
                      }} 
                      title="Eliminar"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
              <div className="product-info">
                <span className="product-name" title={p.name}>{p.name}</span>
                <span className="product-category muted">{p.category}</span>
                <span className="product-price">{money(p.price, config.currency)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Crear / Editar Producto */}
      {open && (
        <Modal 
          title={editing ? 'Editar producto' : 'Nuevo producto'} 
          onClose={() => setOpen(false)}
        >
          <form onSubmit={save} className="form">
            <label>
              Nombre *
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ej. Café americano"
                autoFocus
              />
            </label>

            <label>
              Categoría *
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.length === 0 ? (
                  <option value="General">General (Crea categorías primero)</option>
                ) : (
                  categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))
                )}
              </select>
            </label>

            <div className="form-row">
              <label>
                Precio *
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="0.00"
                />
              </label>
              <label>
                Unidades (stock) *
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="0"
                />
              </label>
            </div>

            <label>
              Imagen (opcional)
              <input 
                type="file" 
                accept="image/*" 
                onChange={onImage} 
              />
            </label>
            
            {form.image && (
              <img src={form.image} alt="Vista previa" className="img-preview" />
            )}

            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                {editing ? 'Guardar cambios' : 'Crear producto'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* 🆕 Modal de Importación de Excel */}
      {importModal && (
        <Modal
          title="Importar productos desde Excel"
          onClose={() => {
            setImportModal(false);
            setImportData([]);
            setImportErrors([]);
          }}
          width={600}
        >
          <div style={{ padding: '10px 0' }}>
            {/* Paso 1: Descargar plantilla */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Download size={18} /> Paso 1: Descargar plantilla
              </h4>
              <p className="muted" style={{ fontSize: '13px', marginBottom: '12px' }}>
                Descargá la plantilla de ejemplo para ver el formato correcto.
              </p>
              <button
                className="btn btn-secondary"
                onClick={downloadProductTemplate}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Download size={16} /> Descargar plantilla de ejemplo
              </button>
            </div>

            {/* Paso 2: Subir archivo */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Upload size={18} /> Paso 2: Seleccionar archivo
              </h4>
              <p className="muted" style={{ fontSize: '13px', marginBottom: '12px' }}>
                Seleccioná el archivo Excel (.xlsx) con los productos a importar.
              </p>
              <label
                className="btn btn-ghost"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  cursor: importing ? 'not-allowed' : 'pointer',
                  opacity: importing ? 0.5 : 1
                }}
              >
                <Upload size={16} />
                {importing ? 'Procesando...' : 'Seleccionar archivo Excel'}
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  hidden
                  onChange={handleFileSelect}
                  disabled={importing}
                />
              </label>
            </div>

            {/* Paso 3: Vista previa y confirmación */}
            {importData.length > 0 && (
              <div>
                <h4 style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={18} style={{ color: '#00B894' }} /> Paso 3: Vista previa
                </h4>
                
                {importErrors.length > 0 && (
                  <div style={{
                    background: '#FFE5E5',
                    border: '1px solid #FF6B6B',
                    borderRadius: '10px',
                    padding: '12px',
                    marginBottom: '12px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <AlertCircle size={18} style={{ color: '#D63031' }} />
                      <strong style={{ color: '#D63031' }}>
                        {importErrors.length} producto(s) con errores
                      </strong>
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#D63031' }}>
                      {importErrors.slice(0, 5).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                      {importErrors.length > 5 && (
                        <li>...y {importErrors.length - 5} errores más</li>
                      )}
                    </ul>
                  </div>
                )}

                <div style={{
                  background: '#F8F9FA',
                  borderRadius: '10px',
                  padding: '12px',
                  maxHeight: '200px',
                  overflowY: 'auto'
                }}>
                  <table className="table" style={{ fontSize: '12px' }}>
                    <thead>
                      <tr>
                        <th>Nombre</th>
                        <th>Categoría</th>
                        <th>Precio</th>
                        <th>Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importData
                        .filter(p => p.errors.length === 0)
                        .slice(0, 10)
                        .map((p, i) => (
                          <tr key={i}>
                            <td>{p.name}</td>
                            <td>{p.category}</td>
                            <td>{money(p.price, config.currency)}</td>
                            <td>{p.stock}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  {importData.filter(p => p.errors.length === 0).length > 10 && (
                    <p className="muted" style={{ fontSize: '12px', textAlign: 'center', marginTop: '8px' }}>
                      ...y {importData.filter(p => p.errors.length === 0).length - 10} productos más
                    </p>
                  )}
                </div>

                <div className="form-actions" style={{ marginTop: '16px' }}>
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      setImportModal(false);
                      setImportData([]);
                      setImportErrors([]);
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={confirmImport}
                    disabled={importing}
                  >
                    <Upload size={16} />
                    {importing ? 'Importando...' : `Importar ${importData.filter(p => p.errors.length === 0).length} productos`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}