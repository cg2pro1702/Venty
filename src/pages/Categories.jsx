import { useState, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import Modal from '../components/Modal';
import { Plus, Search, Pencil, Trash2, Tag, Package } from 'lucide-react';

const COLORS = [
  '#6C5CE7', '#00CEC9', '#FF9F43', '#FF6B6B', '#FD79A8',
  '#00B894', '#FDCB6E', '#A29BFE', '#FF7675', '#74B9FF',
  '#55EFC4', '#FFEAA7', '#D63031', '#0984E3', '#636E72'
];

const empty = { name: '', color: COLORS[0], description: '' };

export default function Categories() {
  const { categories, products, addCategory, updateCategory, deleteCategory, isAdmin } = useStore();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return categories.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      (c.description && c.description.toLowerCase().includes(q))
    );
  }, [categories, search]);

  const getProductCount = (categoryName) => {
    return products.filter((p) => p.category === categoryName).length;
  };

  const openNew = () => {
    setEditing(null);
    setForm({ ...empty, color: COLORS[Math.floor(Math.random() * COLORS.length)] });
    setOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name,
      color: c.color,
      description: c.description || ''
    });
    setOpen(true);
  };

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      alert('El nombre de la categoría es obligatorio');
      return;
    }

    const data = {
      name: form.name.trim(),
      color: form.color,
      description: form.description.trim()
    };

    if (editing) {
      updateCategory(editing.id, data);
    } else {
      addCategory(data);
    }
    setOpen(false);
  };

  const handleDelete = async (c) => {
    const count = getProductCount(c.name);
    if (count > 0) {
      alert(`No se puede eliminar "${c.name}" porque tiene ${count} producto(s) asignado(s).`);
      return;
    }
    if (confirm(`¿Eliminar la categoría "${c.name}"?`)) {
      const result = await deleteCategory(c.id);
      if (result !== true) {
        alert(`No se pudo eliminar: ${result} producto(s) usan esta categoría.`);
      }
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Categorías</h1>
          <p className="muted">{categories.length} categorías registradas</p>
        </div>
        {/* 🛡️ Solo admin puede crear categorías */}
        {isAdmin && (
          <button className="btn btn-primary" onClick={openNew}>
            <Plus size={18} /> Nueva categoría
          </button>
        )}
      </header>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            placeholder="Buscar categoría..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <Tag size={48} />
          <h3>Sin categorías</h3>
          <p className="muted">Crea tu primera categoría para organizar tus productos.</p>
        </div>
      ) : (
        <div className="categories-grid">
          {filtered.map((c) => {
            const productCount = getProductCount(c.name);
            return (
              <div key={c.id} className="category-card" style={{ borderLeftColor: c.color }}>
                <div className="category-header">
                  <div className="category-color" style={{ backgroundColor: c.color }} />
                  <div className="category-info">
                    <h3>{c.name}</h3>
                    {c.description && <p className="muted">{c.description}</p>}
                  </div>
                </div>
                <div className="category-footer">
                  <div className="category-stats">
                    <Package size={14} />
                    <span>{productCount} {productCount === 1 ? 'producto' : 'productos'}</span>
                  </div>
                  {/* 🛡️ Solo admin puede editar/eliminar categorías */}
                  {isAdmin && (
                    <div className="category-actions">
                      <button className="icon-btn" onClick={() => openEdit(c)}>
                        <Pencil size={15} />
                      </button>
                      <button className="icon-btn danger" onClick={() => handleDelete(c)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <Modal
          title={editing ? 'Editar categoría' : 'Nueva categoría'}
          onClose={() => setOpen(false)}
        >
          <form onSubmit={save} className="form">
            <label>
              Nombre *
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ej. Bebidas"
                autoFocus
              />
            </label>

            <label>
              Descripción
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Descripción opcional"
              />
            </label>

            <label>
              Color
              <div className="color-picker">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`color-option ${form.color === color ? 'selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setForm({ ...form, color })}
                  />
                ))}
              </div>
            </label>

            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                {editing ? 'Guardar cambios' : 'Crear categoría'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}