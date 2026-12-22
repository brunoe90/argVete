import { speciesLabel } from '../lib/species.js';
import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import PatientFormModal from '../components/PatientFormModal.jsx';
import ReferringVetField from '../components/ReferringVetField.jsx';
import { useToast } from '../components/Toast.jsx';

const STATUS_LABELS = {
  draft: 'Borrador',
  sent: 'Enviada',
  paid: 'Pagada',
  cancelled: 'Cancelada',
};
const STATUS_COLORS = {
  draft: '#6b7280',
  sent: '#2563eb',
  paid: '#16a34a',
  cancelled: '#dc2626',
};

function fmtCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function OwnerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [owner, setOwner] = useState(null);
  const [patients, setPatients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showNewPatientModal, setShowNewPatientModal] = useState(false);

  const load = () => {
    window.api.owners.get(id).then(setOwner);
    window.api.patients.list(id).then(setPatients);
    window.api.invoices.list().then((all) => {
      setInvoices((all || []).filter((inv) => inv.ownerId === id));
    });
  };
  useEffect(() => { load(); }, [id]);

  const removePatient = async (p) => {
    if (!confirm(`¿Eliminar definitivamente ${p.name}? Esta acción es irreversible. También se eliminarán las prestaciones médicas y los recordatorios.`)) return;
    try {
      await window.api.patients.delete(p.id);
      showToast('Animal eliminado', 'success');
      load();
    } catch (e) {
      const msg = /FOREIGN KEY|constraint/i.test(e.message)
        ? "No se puede eliminar al animal porque tiene facturas vinculadas."
        : e.message;
      showToast(msg, 'error');
    }
  };

  const removeOwner = async () => {
    if (patients.length > 0) {
      showToast(`El propietario tiene ${patients.length} animal(es) a su nombre. Primero eliminá las fichas de esos animales.`, 'error');
      return;
    }
    if (!confirm(`¿Eliminar definitivamente ${owner.lastName} ${owner.firstName}? Esta acción es irreversible.`)) return;
    try {
      await window.api.owners.delete(owner.id);
      showToast('Propietario eliminado', 'success');
      navigate('/owners');
    } catch (e) {
      const msg = /FOREIGN KEY|constraint/i.test(e.message)
        ? 'No se puede eliminar al propietario porque tiene facturas o animales vinculados.'
        : e.message;
      showToast(msg, 'error');
    }
  };

  const saveOwner = async () => {
    if (!editing.firstName || !editing.lastName) {
      alert('Se requieren nombre y apellido');
      return;
    }
    try {
      await window.api.owners.update(editing.id, editing);
      setShowEditModal(false);
      showToast('Propietario mis a día', 'success');
      load();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  if (!owner) return <div>Cargando…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/owners" className="text-light">← Propietarios</Link>
          <h2>{owner.lastName} {owner.firstName}</h2>
        </div>
        <div className="flex-row">
          <button className="btn btn-primary" onClick={() => { setEditing(owner); setShowEditModal(true); }}>
            Editar
          </button>
          <button className="btn btn-danger" onClick={removeOwner}>Eliminar propietario</button>
        </div>
      </div>

      {showEditModal && (
        <Modal
          title="Editar propietario"
          onClose={() => setShowEditModal(false)}
          footer={
            <>
              <button className="btn" onClick={() => setShowEditModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={saveOwner}>Guardar</button>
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

      <div className="card">
        <h3 className="mt-2">Datos de contacto</h3>
        <div className="form-row">
          <div><strong>Correo electrónico:</strong> {owner.email || '—'}</div>
          <div><strong>Téléphone:</strong> {owner.phone || '—'}</div>
        </div>
        <div className="form-row cols-1">
          <div><strong>Dirección:</strong> {[owner.address, owner.postalCode, owner.city].filter(Boolean).join(', ') || '—'}</div>
        </div>
        {owner.notes && <div className="mt-2"><strong>Notas:</strong> {owner.notes}</div>}
        {!!owner.referredByVet && (
          <div className="mt-2" style={{
            background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6,
            padding: '8px 10px', fontSize: 13,
          }}>
            🔗 <strong>Derivado por un veterinario</strong>
            {owner.referringVetName ? (
              <>
                {' — '}
                <Link to={`/referring-vets/${owner.referringVetId}`}>Dr {owner.referringVetName}</Link>
                {owner.referringVetClinic ? ` (${owner.referringVetClinic})` : ''}
                {owner.referringVetEmail ? ` · ${owner.referringVetEmail}` : ''}
              </>
            ) : ' — veterinario no renseigné'}
            <div className="text-light" style={{ marginTop: 4 }}>
              Solo puede reservar turnos por los motivos autorizados para pacientes derivados.
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="mt-2">Animales ({patients.length})</h3>
          <button className="btn btn-secondary" onClick={() => setShowNewPatientModal(true)}>+ Nuevo animal</button>
        </div>
        {patients.length === 0 ? (
          <div className="empty-state">No hay pacientes registrados.</div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Nombre</th><th>Especie</th><th>Raza</th><th>Sexo</th><th>Nacido el</th><th></th></tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/patients/${p.id}`}>{p.name}</Link></td>
                  <td>{speciesLabel(p.species)}</td>
                  <td>{p.breed || '—'}</td>
                  <td>{p.sex || '—'}</td>
                  <td>{fmtDate(p.birthDate)}</td>
                  <td className="text-right">
                    {owner.referringVetId && (
                      <>
                        <Link className="btn btn-sm" to={`/patients/${p.id}?sendTo=${owner.referringVetId}`}
                          title={`Enviar el Expediente de ${p.name} a Dr ${owner.referringVetName}`}>
                          ✉ Al derivante
                        </Link>
                        {' '}
                      </>
                    )}
                    <button className="btn btn-sm btn-danger" onClick={() => removePatient(p)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="mt-2">Facturas ({invoices.length})</h3>
          <Link to={`/invoices/new?ownerId=${id}`} className="btn btn-primary">+ Nueva factura</Link>
        </div>
        {invoices.length === 0 ? (
          <div className="empty-state">Ninguna factura para este Propietario.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Fecha</th>
                <th>Animal</th>
                <th style={{ textAlign: 'right' }}>Total con IVA</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td><Link to={`/invoices/${inv.id}`}>{inv.number}</Link></td>
                  <td>{fmtDate(inv.date)}</td>
                  <td>{(inv.patientNames?.length ? inv.patientNames.join(', ') : inv.patientName) || '—'}</td>
                  <td style={{ textAlign: 'right' }}>{fmtCurrency(inv.totalTTC)}</td>
                  <td>
                    <span style={{
                      background: (STATUS_COLORS[inv.status] || '#6b7280') + '22',
                      color: STATUS_COLORS[inv.status] || '#6b7280',
                      padding: '2px 8px',
                      borderRadius: 6,
                      fontSize: '0.85em',
                      fontWeight: 500,
                    }}>
                      {STATUS_LABELS[inv.status] || inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showNewPatientModal && (
        <PatientFormModal
          owners={[owner]}
          initialOwnerId={owner.id}
          lockOwner
          onClose={() => setShowNewPatientModal(false)}
          onSaved={() => {
            setShowNewPatientModal(false);
            showToast('Animal creado', 'success');
            load();
          }}
        />
      )}
    </div>
  );
}
