import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';

const emptyVet = {
  name: '', clinic: '', email: '', phone: '',
  address: '', postalCode: '', city: '', notes: '', active: 1,
};

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function ReferringVets() {
  const { showToast } = useToast();
  const [vets, setVets] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    window.api.referringVets.list({ search: search || undefined })
      .then(setVets)
      .finally(() => setLoading(false));
  };
  useEffect(load, [search]);

  const save = async () => {
    if (!editing.name.trim()) {
      showToast('El nombre del veterinario es obligatorio', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) await window.api.referringVets.update(editing.id, editing);
      else await window.api.referringVets.create(editing);
      setEditing(null);
      showToast('Veterinario guardado', 'success');
      load();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (v) => {
    const linked = (v.caseCount || 0) + (v.clientCount || 0);
    const warn = linked > 0
      ? `\n\nTiene ${v.caseCount || 0} caso(s) y ${v.clientCount || 0} ficha(s) de clientes vinculados. Se conservarán, pero se quitará la vinculación con este profesional.`
      : '';
    if (!confirm(`¿Eliminar definitivamente la ficha de ${v.name}?${warn}`)) return;
    try {
      await window.api.referringVets.remove(v.id);
      showToast('Ficha eliminada', 'success');
      load();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Veterinarios derivantes</h2>
        <button className="btn btn-primary" onClick={() => setEditing({ ...emptyVet })}>
          + Nuevo veterinario
        </button>
      </div>

      <div className="card">
        <p className="text-light" style={{ marginTop: 0 }}>
          El portal agrega automáticamente a los veterinarios que derivan pacientes. Agregá manualmente a quienes te contacten por teléfono o correo.
        </p>
        <input className="input mb-4" placeholder="Buscar por nombre, clínica, correo o ciudad…"
          value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 360 }} />

        {loading ? (
          <div className="empty-state">Cargando…</div>
        ) : vets.length === 0 ? (
          <div className="empty-state">
            {search ? 'No se encontraron veterinarios para esta búsqueda.' : 'No hay veterinarios derivantes registrados.'}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Veterinario</th>
                <th>Clínica</th>
                <th>Contact</th>
                <th style={{ textAlign: 'center' }}>Pacientes derivados</th>
                <th>Último envío</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {vets.map((v) => (
                <tr key={v.id} style={v.active ? undefined : { opacity: 0.55 }}>
                  <td>
                    <Link to={`/referring-vets/${v.id}`}>Dr {v.name}</Link>
                    {!v.active && <span className="text-light"> (inactivo)</span>}
                  </td>
                  <td>{v.clinic || '—'}</td>
                  <td style={{ fontSize: 13 }}>
                    {v.email || '—'}
                    {v.phone && <div className="text-light">{v.phone}</div>}
                  </td>
                  <td style={{ textAlign: 'center' }}>{(v.caseCount || 0) + (v.clientCount || 0)}</td>
                  <td>{fmtDate(v.lastSentAt)}</td>
                  <td className="text-right">
                    <button className="btn btn-sm" onClick={() => setEditing(v)}>Editar</button>
                    {' '}
                    <button className="btn btn-sm btn-danger" onClick={() => remove(v)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <Modal
          title={editing.id ? `Editar ${editing.name}` : 'Nuevo veterinario derivante'}
          onClose={() => !saving && setEditing(null)}
          footer={
            <>
              <button className="btn" disabled={saving} onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn btn-primary" disabled={saving} onClick={save}>
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
            </>
          }
        >
          <div className="form-row">
            <div className="form-group">
              <label>Nombre *</label>
              <input className="input" autoFocus value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Clínica</label>
              <input className="input" value={editing.clinic || ''}
                onChange={(e) => setEditing({ ...editing, clinic: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Correo electrónico</label>
              <input className="input" type="email" value={editing.email || ''}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
              <small className="text-light">Recibe las historias clínicas y las radiografías enviadas desde la ficha del paciente.</small>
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
          <div className="form-row cols-1">
            <div className="form-group">
              <label>Notas</label>
              <textarea className="textarea" value={editing.notes || ''}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
            </div>
          </div>
          <div className="form-row cols-1">
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={!!editing.active}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked ? 1 : 0 })}
                  style={{ width: 16, height: 16, cursor: 'pointer' }} />
                Activo
              </label>
              <small className="text-light">
                Los profesionales inactivos permanecen en el historial y pasan al final de la lista.
              </small>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
