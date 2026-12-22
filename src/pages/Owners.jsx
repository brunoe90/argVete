import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import ReferringVetField from '../components/ReferringVetField.jsx';
import { useToast } from '../components/Toast.jsx';

const empty = {
  firstName: '', lastName: '', email: '', phone: '',
  address: '', city: '', postalCode: '', notes: '',
  referredByVet: 0, referringVetId: null,
};

export default function Owners() {
  const { showToast } = useToast();
  const [owners, setOwners] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(empty);

  const load = () => window.api.owners.list().then(setOwners);
  useEffect(() => { load(); }, []);

  const remove = async (o) => {
    if (o.patientCount > 0) {
      showToast(`El propietario tiene ${o.patientCount} animal(es) a su nombre. Primero eliminá las fichas de esos animales.`, 'error');
      return;
    }
    if (!confirm(`¿Eliminar definitivamente ${o.lastName} ${o.firstName}? Esta acción es irreversible.`)) return;
    try {
      await window.api.owners.delete(o.id);
      load();
    } catch (e) {
      const msg = /FOREIGN KEY|constraint/i.test(e.message)
        ? 'No se puede eliminar al propietario porque tiene facturas o animales vinculados.'
        : e.message;
      showToast('Error : ' + msg, 'error');
    }
  };

  const filtered = owners.filter((o) => {
    const s = search.toLowerCase();
    return !s ||
      o.firstName.toLowerCase().includes(s) ||
      o.lastName.toLowerCase().includes(s) ||
      (o.email || '').toLowerCase().includes(s) ||
      (o.phone || '').includes(s);
  });

  const save = async () => {
    if (!editing.firstName || !editing.lastName) {
      alert('Se requieren nombre y apellido');
      return;
    }
    if (editing.id) await window.api.owners.update(editing.id, editing);
    else await window.api.owners.create(editing);
    setShowModal(false);
    setEditing(empty);
    load();
  };

  return (
    <div>
      <div className="page-header">
        <h2>Propietarios</h2>
        <button className="btn btn-primary" onClick={() => { setEditing(empty); setShowModal(true); }}>
          + Nuevo propietario
        </button>
      </div>

      <div className="card">
        <input className="input mb-4" placeholder="Buscar…"
          value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
        {filtered.length === 0 ? (
          <div className="empty-state">No hay propietarios.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th><th>Correo electrónico</th><th>Teléfono</th><th>Ciudad</th>
                <th>Pacientes</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/owners/${o.id}`}>{o.lastName} {o.firstName}</Link></td>
                  <td>{o.email || '—'}</td>
                  <td>{o.phone || '—'}</td>
                  <td>{o.city || '—'}</td>
                  <td>{o.patientCount}</td>
                  <td className="text-right">
                    <button className="btn btn-sm" onClick={() => { setEditing(o); setShowModal(true); }}>
                      Editar
                    </button>
                    <button className="btn btn-sm btn-danger" style={{ marginLeft: 6 }} onClick={() => remove(o)}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <Modal
          title={editing.id ? 'Editar propietario' : 'Nuevo propietario'}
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
              <label>Nombre *</label>
              <input className="input" value={editing.firstName}
                onChange={(e) => setEditing({ ...editing, firstName: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Apellido *</label>
              <input className="input" value={editing.lastName}
                onChange={(e) => setEditing({ ...editing, lastName: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Correo electrónico</label>
              <input className="input" type="email" value={editing.email || ''}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Teléfono</label>
              <input className="input" value={editing.phone || ''}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-row cols-1">
            <div className="form-group">
              <label>Dirección</label>
              <input className="input" value={editing.address || ''}
                onChange={(e) => setEditing({ ...editing, address: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Código postal</label>
              <input className="input" value={editing.postalCode || ''}
                onChange={(e) => setEditing({ ...editing, postalCode: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Ciudad</label>
              <input className="input" value={editing.city || ''}
                onChange={(e) => setEditing({ ...editing, city: e.target.value })} />
            </div>
          </div>
          <ReferringVetField
            value={editing}
            onChange={(patch) => setEditing({ ...editing, ...patch })}
          />
          <div className="form-row cols-1">
            <div className="form-group">
              <label>Notas</label>
              <textarea className="textarea" value={editing.notes || ''}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
