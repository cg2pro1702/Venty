import { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import Modal from '../components/Modal';
import { money, fileToDataURL } from '../utils/helpers';
import { Plus, Search, Pencil, Trash2, Package, Image as ImageIcon } from 'lucide-react';

const emptyForm = { name: '', category: '', price: '', stock: '', image: '' };

export default function Products() {
  const { products, categories, addProduct, updateProduct, deleteProduct, config, isAdmin } = useStore();
  
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('todas');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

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

  return (
    <div className="page">
      {/* Header */}
      <header className="page-header">
        <div>
          <h1>Productos</h1>
          <p className="muted">{products.length} productos registrados</p>
        </div>
        {/* 🛡️ Solo admin puede crear productos */}
        {isAdmin && (
          <button className="btn btn-primary" onClick={openNew}>
            <Plus size={18} /> Nuevo producto
          </button>
        )}
      </header>

      {/* Barra de herramientas (Búsqueda y Filtro) */}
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

      {/* Grid de Productos o Estado Vacío */}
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
                {/* 🛡️ Solo admin puede editar/eliminar productos */}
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
    </div>
  );
}