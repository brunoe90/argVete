import React, { useEffect, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { ROLES, useAuth } from '../context/AuthContext.jsx';

const empty = {
  fullName: '', username: '', email: '', password: '',
  role: 'assistant', active: true, isVet: false,
};

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(empty);

  const [vamregOn, setVamregOn] = useState(false);
  const load = () => window.api.users.list().then(setUsers);
  useEffect(() => {
    load();
    window.api.settings.get().then((s) => setVamregOn(s.vamregEnabled === '1')).catch(() => {});
  }, []);

  const openNew = () => { setEditing(empty); setShowModal(true); };
  const openEdit = (u) => { setEditing({ ...u, password: '', active: !!u.active, isVet: !!u.isVet }); setShowModal(true); };
  // Un compte labo (station d’analyses) n'a nunca d'agenda ; passer un nouveau
  // compte en « Vétérinaire » coche la case d'office.
  const changeRole = (role) => setEditing((prev) => ({
    ...prev, role,
    isVet: role === 'lab' ? false : (!prev.id && role === 'veterinarian') ? true : prev.isVet,
  }));

  const save = async () => {
    if (!editing.fullName || !editing.username) { alert('Nombre y Usuario requerido'); return; }
    if (!editing.id && !editing.password) { alert('Contraseña requerido'); return; }
    if (editing.password && editing.password.length < 8) { alert('La contraseña debe tener al menos 8 caracteres.'); return; }
    try {
      if (editing.id) {
        const data = { ...editing };
        if (!data.password) delete data.password;
        await window.api.users.update(editing.id, data);
      } else {
        await window.api.users.create(editing);
      }
    } catch (e) {
      alert('Error : ' + e.message);
      return;
    }
    setShowModal(false);
    load();
  };

  const remove = async (u) => {
    if (u.id === currentUser.id) { alert('No podés eliminar tu propia cuenta.'); return; }
    if (!confirm(`¿Eliminar al usuario ${u.fullName}?`)) return;
    await window.api.users.delete(u.id);
    load();
  };

  return (
    <div>
      <div className="page-header">
        <h2>Usuarios</h2>
        <button className="btn btn-primary" onClick={openNew}>+ Nuevo usuario</button>
      </div>

      <div className="card">
        {users.length === 0 ? (
          <div className="empty-state">Ningún usuario.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th><th>Usuario</th><th>Rol</th>
                <th>Correo electrónico</th><th>Estado</th><th>Último inicio de sesión</th><th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="font-bold">
                    {u.fullName}
                    {u.id === currentUser.id && <span className="text-light"> (vos)</span>}
                  </td>
                  <td>{u.username}</td>
                  <td>
                    <span className="badge badge-scheduled">{ROLES[u.role]?.label || u.role}</span>
                    {!!u.isVet && <span className="badge badge-paid" style={{ marginLeft: 4 }} title="A un agenda y puede ser choisi para un Turno">🩺 Agenda</span>}
                  </td>
                  <td>{u.email || '—'}</td>
                  <td>
                    {u.active ? (
                      <span className="badge badge-paid">Activo</span>
                    ) : (
                      <span className="badge badge-cancelled">Désactivé</span>
                    )}
                  </td>
                  <td>{u.lastLogin ? new Date(u.lastLogin).toLocaleString('es-AR') : '—'}</td>
                  <td className="text-right">
                    <button className="btn btn-sm" onClick={() => openEdit(u)}>Editar</button>
                    {u.id !== currentUser.id && (
                      <button className="btn btn-sm btn-danger" style={{ marginLeft: 4 }}
                        onClick={() => remove(u)}>Eliminar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <Modal
          title={editing.id ? `Editar ${editing.fullName}` : 'Nuevo usuario'}
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button className="btn" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={save}>Guardar</button>
            </>
          }
        >
          <div className="form-row">
            <div className="form-group">
              <label>Nombre completo *</label>
              <input className="input" value={editing.fullName}
                onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Usuario *</label>
              <input className="input" value={editing.username}
                onChange={(e) => setEditing({ ...editing, username: e.target.value.toLowerCase() })}
                disabled={!!editing.id}
                pattern="[-a-zA-Z0-9._]+" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Correo electrónico</label>
              <input className="input" type="email" value={editing.email || ''}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Rol *</label>
              <select className="select" value={editing.role}
                onChange={(e) => changeRole(e.target.value)}
                disabled={editing.id === currentUser.id}>
                {Object.entries(ROLES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>{editing.id ? 'Nuevo Contraseña (laisser vacío si inchangé)' : 'Contraseña *'}</label>
              <input className="input" type="password" value={editing.password || ''}
                onChange={(e) => setEditing({ ...editing, password: e.target.value })}
                placeholder={editing.id ? 'Dejá el campo vacío para conservar la contraseña' : ''} />
            </div>
            <div className="form-group">
              <label>Estado</label>
              <select className="select" value={editing.active ? '1' : '0'}
                onChange={(e) => setEditing({ ...editing, active: e.target.value === '1' })}
                disabled={editing.id === currentUser.id}>
                <option value="1">Activo</option>
                <option value="0">Désactivé</option>
              </select>
            </div>
          </div>
          {vamregOn && (editing.role === 'veterinarian' || editing.role === 'admin') && (
          <div className="form-row">
            <div className="form-group">
              <label>🇧🇪 N° de Ordre de los veterinarios (VAMREG)</label>
              <input className="input" value={editing.vetOrderNumber || ''} maxLength={5} placeholder="ex. F2345"
                onChange={(e) => setEditing({ ...editing, vetOrderNumber: e.target.value.toUpperCase() })} />
            </div>
          </div>
          )}
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 'normal', cursor: editing.role === 'lab' ? 'default' : 'pointer' }}>
              <input type="checkbox" checked={!!editing.isVet && editing.role !== 'lab'}
                disabled={editing.role === 'lab'}
                onChange={(e) => setEditing({ ...editing, isVet: e.target.checked })} />
              🩺 Veterinario con agenda propia. Se le pueden asignar turnos, incluso en las reservas online.
            </label>
            {editing.role === 'lab' && <small className="text-light">Una cuenta de laboratorio no puede asignarse a un veterinario.</small>}
          </div>
        </Modal>
      )}

      <div className="card" style={{ background: '#f9fafb' }}>
        <h3 className="mt-2" style={{ marginTop: 0 }}>Permisos por rol</h3>
        <table className="table" style={{ background: 'transparent' }}>
          <thead>
            <tr>
              <th>Función</th>
              <th className="text-center">Administrador</th>
              <th className="text-center">Veterinario</th>
              <th className="text-center">Asistente</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Agenda</td><td className="text-center">✓</td><td className="text-center">✓</td><td className="text-center">✓</td></tr>
            <tr><td>Propietarios & pacientes</td><td className="text-center">✓</td><td className="text-center">✓</td><td className="text-center">✓</td></tr>
            <tr><td>Facturación</td><td className="text-center">✓</td><td className="text-center">✓</td><td className="text-center">—</td></tr>
            <tr><td>Exportar a Sage</td><td className="text-center">✓</td><td className="text-center">✓</td><td className="text-center">—</td></tr>
            <tr><td>Configuración de la clínica</td><td className="text-center">✓</td><td className="text-center">—</td><td className="text-center">—</td></tr>
            <tr><td>Gestion de los usuarios</td><td className="text-center">✓</td><td className="text-center">—</td><td className="text-center">—</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
