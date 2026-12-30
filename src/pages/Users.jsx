import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import Modal from '../components/Modal';
import { Plus, Trash2, User, Shield, Users as UsersIcon, AlertCircle, Pencil } from 'lucide-react';

export default function Users() {
  const { users, currentUser, addUser, updateUser, deleteUser, user } = useStore();
  const [open, setOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({ email: '', password: '', role: 'cajero' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const isAdmin = currentUser?.role === 'admin';

  const openNew = () => {
    setEditingUser(null);
    setForm({ email: '', password: '', role: 'cajero' });
    setError('');
    setOpen(true);
  };

  const openEdit = (u) => {
    setEditingUser(u);
    setForm({ email: u.email, password: '', role: u.role });
    setError('');
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (editingUser) {
        await updateUser(editingUser.id, {
          email: form.email,
          role: form.role,
          password: form.password || undefined,
        });
      } else {
        if (!form.password || form.password.length < 6) {
          throw new Error('La contraseña debe tener al menos 6 caracteres');
        }
        await addUser({ email: form.email, password: form.password, role: form.role });
      }
      setOpen(false);
      setForm({ email: '', password: '', role: 'cajero' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (userToDelete) => {
    if (userToDelete.id === user.id) {
      alert('No puedes eliminar tu propia cuenta');
      return;
    }
    setDeleteConfirm(userToDelete);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await deleteUser(deleteConfirm.id);
      setDeleteConfirm(null);
    } catch (err) {
      alert('Error: ' + err.message);
      setDeleteConfirm(null);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Gestión de Usuarios</h1>
          <p className="muted">
            {users.length} de 5 usuarios · {isAdmin ? 'Administrador' : 'Cajero'}
          </p>
        </div>
        {isAdmin && (
          <button 
            className="btn btn-primary" 
            onClick={openNew}
            disabled={users.length >= 5}
          >
            <Plus size={18} /> Nuevo usuario
          </button>
        )}
      </header>

      {/* Advertencia de límite */}
      {users.length >= 4 && (
        <div className="card" style={{ background: '#FFF3CD', border: '1px solid #FFE69C', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertCircle size={24} color="#856404" />
            <div>
              <strong style={{ color: '#856404' }}>
                {users.length >= 5 
                  ? 'Límite alcanzado' 
                  : `Solo puedes agregar ${5 - users.length} usuario(s) más`}
              </strong>
              <p className="muted" style={{ margin: '4px 0 0 0', fontSize: '13px' }}>
                {users.length >= 5 
                  ? 'Para agregar más usuarios, contacta al desarrollador.' 
                  : 'Si necesitas más de 5 usuarios, contacta al desarrollador.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Lista de usuarios */}
      <div className="card">
        {users.length === 0 ? (
          <div className="empty-state">
            <UsersIcon size={48} />
            <h3>Sin usuarios</h3>
            <p className="muted">Agrega tu primer usuario para comenzar.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Email</th>
                <th>Rol</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        background: u.role === 'admin' ? '#6C5CE7' : '#00B894',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 700,
                      }}>
                        {u.email.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600 }}>
                        {u.id === user.id ? 'Tú' : 'Usuario'}
                      </span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'badge-primary' : 'badge-secondary'}`}>
                      {u.role === 'admin' ? (
                        <><Shield size={14} /> Admin</>
                      ) : (
                        <><User size={14} /> Cajero</>
                      )}
                    </span>
                  </td>
                  <td>
                    {isAdmin && (
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button 
                          className="icon-btn" 
                          onClick={() => openEdit(u)}
                          title="Editar usuario"
                        >
                          <Pencil size={16} />
                        </button>
                        {u.id !== user.id && (
                          <button 
                            className="icon-btn danger" 
                            onClick={() => handleDelete(u)}
                            title="Eliminar usuario"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal agregar/editar */}
      {open && (
        <Modal 
          title={editingUser ? 'Editar usuario' : 'Nuevo usuario'} 
          onClose={() => setOpen(false)} 
          width={450}
        >
          <form onSubmit={handleSubmit} className="form">
            <label>
              Email *
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="usuario@ejemplo.com"
                autoFocus
              />
            </label>

            <label>
              Contraseña {editingUser ? '(dejar vacío para no cambiar)' : '*'}
              <input
                type="password"
                required={!editingUser}
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editingUser ? 'Mínimo 6 caracteres' : 'Mínimo 6 caracteres'}
              />
            </label>

            <label>
              Rol *
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="cajero">Cajero</option>
                <option value="admin">Administrador</option>
              </select>
            </label>

            {error && (
              <div style={{
                background: '#FFE5E5',
                color: '#D63031',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '14px',
              }}>
                {error}
              </div>
            )}

            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Guardando...' : (editingUser ? 'Guardar cambios' : 'Crear usuario')}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal confirmar eliminación */}
      {deleteConfirm && (
        <Modal title="⚠️ Confirmar eliminación" onClose={() => setDeleteConfirm(null)} width={450}>
          <div style={{ padding: '10px 0' }}>
            <p style={{ fontSize: '15px', marginBottom: '16px', lineHeight: '1.5' }}>
              ¿Estás seguro de eliminar al usuario <strong>{deleteConfirm.email}</strong>?
            </p>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '20px' }}>
              Esta acción no se puede deshacer. El usuario perderá acceso inmediato.
            </p>
            <div className="form-actions" style={{ justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn btn-ghost" onClick={() => setDeleteConfirm(null)}>
                Cancelar
              </button>
              <button 
                className="btn" 
                onClick={confirmDelete} 
                style={{ background: 'var(--danger)', color: 'white' }}
              >
                Sí, eliminar usuario
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}