import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import SearchSelect from '../components/SearchSelect.jsx';
import { useToast } from '../components/Toast.jsx';
import { STATUS_LABELS, StatusBadge } from './Referrals.jsx';

const FILE_CATEGORY_LABELS = { referral_letter: 'Expediente', radiograph: 'Radio', other: 'Autre' };
const EVENT_LABELS = {
  submitted: 'Expediente soumis',
  status_changed: 'Estado modificado',
  note: 'Nota',
  linked_to_patient: 'Vinculado a un paciente',
  link_resent: 'Enlace reenviado',
};

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function ReferralDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [kase, setKase] = useState(null);
  const [patients, setPatients] = useState([]);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkMode, setLinkMode] = useState('existing'); // 'existing' | 'new'
  const [linkPatientId, setLinkPatientId] = useState('');
  const [newPatient, setNewPatient] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: '', note: '', notifyVet: true, visibleToReferrer: true });
  const [busy, setBusy] = useState(false);

  const load = () => {
    window.api.referrals.get(id).then((k) => {
      setKase(k);
      setStatusForm((f) => ({ ...f, status: k.status }));
    });
  };
  useEffect(load, [id]);
  useEffect(() => { window.api.patients.list().then(setPatients); }, []);

  if (!kase) return <div>Cargando…</div>;

  const openLinkModal = () => {
    setNewPatient({
      owner: { firstName: kase.ownerFirstName || '', lastName: kase.ownerLastName || '', email: kase.ownerEmail || '', phone: kase.ownerPhone || '' },
      patient: { name: kase.patientName || '', species: kase.species || '', breed: kase.breed || '', sex: kase.sex || '', birthDate: kase.birthDate || '', weight: kase.weight || '' },
    });
    setLinkMode('existing');
    setLinkPatientId('');
    setShowLinkModal(true);
  };

  const confirmLink = async () => {
    setBusy(true);
    try {
      if (linkMode === 'existing') {
        if (!linkPatientId) { showToast('Elegí un Paciente', 'error'); setBusy(false); return; }
        // Ouvrir le dossier d'un patient existant à une adresse inconnue : le
        // formulaire public ne vérifie pas qui l'a rempli.
        const t = kase.emailTrust;
        if (t && !t.known && !confirm(
          `⚠ La clínica todavía no reconoce la dirección ${kase.referringVetEmail} (${t.reason}).\n\n`
          + `Vincular este caso le dará acceso a la historia clínica completa del paciente, incluidas las prestaciones, los análisis y los archivos.\n\n`
          + `Confirmá únicamente si verificaste la dirección con el profesional.`
        )) { setBusy(false); return; }
        await window.api.referrals.link(kase.id, { patientId: linkPatientId, confirmUnknownEmail: !!(t && !t.known) });
      } else {
        await window.api.referrals.link(kase.id, { createPatient: newPatient });
      }
      showToast('Caso vinculado al paciente', 'success');
      setShowLinkModal(false);
      load();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const submitStatus = async () => {
    setBusy(true);
    try {
      await window.api.referrals.updateStatus(kase.id, statusForm);
      showToast('Estado mis a día', 'success');
      load();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const resendLink = async () => {
    if (!confirm('¿Enviar un nuevo enlace de seguimiento al veterinario derivante? El enlace anterior dejará de funcionar.')) return;
    try {
      await window.api.referrals.resendLink(kase.id);
      showToast('Enlace reenviado por correo electrónico', 'success');
      load();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  const revokeTokens = async () => {
    if (!confirm('¿Revocar todos los enlaces activos de este caso? El veterinario derivante perderá el acceso.')) return;
    try {
      await window.api.referrals.revokeTokens(kase.id);
      showToast('Enlaces révoqués', 'success');
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  const removeCase = async () => {
    if (!confirm(`¿Eliminar definitivamente el caso ${kase.reference} (${kase.patientName})? El veterinario derivante perderá el acceso al enlace de seguimiento. Esta acción es irreversible.`)) return;
    try {
      await window.api.referrals.remove(kase.id);
      showToast('Expediente eliminado', 'success');
      navigate('/referrals');
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  const openFile = async (fileId) => {
    try {
      const url = await window.api.referrals.fileObjectUrl(kase.id, fileId);
      window.open(url, '_blank');
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/referrals" style={{ fontSize: '0.85rem', color: '#6b7280' }}>← Veterinarios derivantes</Link>
          <h2 style={{ margin: '4px 0 0' }}>{kase.reference} — {kase.patientName}</h2>
        </div>
        <StatusBadge status={kase.status} />
      </div>

      <div className="card mb-4">
        <h3>Veterinario derivante</h3>
        <div className="form-row">
          <div><strong>Dr {kase.referringVetName}</strong>{kase.referringVetClinic ? ` — ${kase.referringVetClinic}` : ''}</div>
        </div>
        <div className="text-light">{kase.referringVetEmail}{kase.referringVetPhone ? ` · ${kase.referringVetPhone}` : ''}</div>
        {kase.emailTrust && !kase.emailTrust.known && (
          <div style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 6, padding: 10, marginTop: 10, fontSize: 13 }}>
            ⚠ <strong>Dirección no vérifiée.</strong> {kase.emailTrust.reason}
            {kase.emailTrust.freemail && ' La dirección pertenece a un servicio de correo gratuito y no al dominio de una clínica.'}
            {' '}El formulario online no verifica la identidad del remitente. Antes de vincular el caso a un paciente, confirmá la dirección con el profesional por teléfono o en el directorio.
          </div>
        )}
      </div>

      <div className="card mb-4">
        <h3>Paciente</h3>
        {kase.patientId ? (
          <div>
            Vinculado a <Link to={`/patients/${kase.patientId}`}>{kase.patientName}</Link>
          </div>
        ) : (
          <div>
            <div className="text-light mb-4">
              {kase.patientName} — {kase.species || '?'} {kase.breed ? `(${kase.breed})` : ''}
              {kase.ownerFirstName ? ` — Propietario : ${kase.ownerFirstName} ${kase.ownerLastName || ''}` : ''}
            </div>
            <button className="btn btn-primary" onClick={openLinkModal}>Lier a un Paciente</button>
          </div>
        )}
        {kase.reasonForReferral && (
          <div className="mt-4"><strong>Motivo de la derivación :</strong> {kase.reasonForReferral}</div>
        )}
      </div>

      <div className="card mb-4">
        <h3>Archivos recibidos</h3>
        {(kase.files || []).length === 0 ? (
          <div className="empty-state">Ningún archivo.</div>
        ) : (
          <table className="table">
            <thead><tr><th>Tipo</th><th>Archivo</th><th>Recibido el</th><th></th></tr></thead>
            <tbody>
              {kase.files.map((f) => (
                <tr key={f.id}>
                  <td>{FILE_CATEGORY_LABELS[f.category] || f.category}</td>
                  <td>{f.originalName}</td>
                  <td>{fmtDateTime(f.uploadedAt)}</td>
                  <td className="text-right"><button className="btn btn-sm" onClick={() => openFile(f.id)}>Ver</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card mb-4">
        <h3>Estado del Expediente</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Estado</label>
            <select className="input" value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}>
              {Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row cols-1">
          <div className="form-group">
            <label>Nota (optionnelle)</label>
            <textarea className="textarea" value={statusForm.note}
              onChange={(e) => setStatusForm({ ...statusForm, note: e.target.value })}
              placeholder="Ejemplo: radiografías recibidas, turno programado el 14/09…" />
          </div>
        </div>
        <label className="flex-row" style={{ gap: 6, alignItems: 'center' }}>
          <input type="checkbox" checked={statusForm.visibleToReferrer}
            onChange={(e) => setStatusForm({ ...statusForm, visibleToReferrer: e.target.checked })} />
          Visible por el Veterinario derivante
        </label>
        <label className="flex-row" style={{ gap: 6, alignItems: 'center' }}>
          <input type="checkbox" checked={statusForm.notifyVet}
            onChange={(e) => setStatusForm({ ...statusForm, notifyVet: e.target.checked })} />
          Notifier el Veterinario derivante por correo electrónico
        </label>
        <button className="btn btn-primary mt-4" disabled={busy} onClick={submitStatus}>Actualizar</button>
      </div>

      <div className="card mb-4">
        <h3>Historial</h3>
        <table className="table">
          <tbody>
            {(kase.events || []).map((ev) => (
              <tr key={ev.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(ev.createdAt)}</td>
                <td>{EVENT_LABELS[ev.type] || ev.type}{ev.toStatus ? ` → ${STATUS_LABELS[ev.toStatus] || ev.toStatus}` : ''}</td>
                <td className="text-light">{ev.note || ''}</td>
                <td>{!ev.visibleToReferrer && <span className="text-light" style={{ fontSize: '0.78rem' }}>(interne)</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Enlace de seguimiento</h3>
        <div className="flex-row" style={{ gap: 10 }}>
          <button className="btn" onClick={resendLink}>Reenviar el enlace por correo electrónico</button>
          <button className="btn btn-danger" onClick={revokeTokens}>Revocar los enlaces activos</button>
        </div>
      </div>

      <div className="card">
        <h3>Zone de suppression</h3>
        <p className="text-light mb-4" style={{ fontSize: 13 }}>
          Elimina de forma permanente el caso derivado, sus archivos, el historial y el enlace de seguimiento. La ficha del paciente vinculado en Colveto se conserva.
        </p>
        <button className="btn btn-danger" onClick={removeCase}>Eliminar este Expediente</button>
      </div>

      {showLinkModal && (
        <Modal
          title="Lier este Expediente a un Paciente"
          onClose={() => setShowLinkModal(false)}
          footer={
            <>
              <button className="btn" onClick={() => setShowLinkModal(false)}>Cancelar</button>
              <button className="btn btn-primary" disabled={busy} onClick={confirmLink}>Confirmar</button>
            </>
          }
        >
          <div className="flex-row mb-4" style={{ gap: 16 }}>
            <label><input type="radio" checked={linkMode === 'existing'} onChange={() => setLinkMode('existing')} /> Paciente existant</label>
            <label><input type="radio" checked={linkMode === 'new'} onChange={() => setLinkMode('new')} /> Nuevo paciente</label>
          </div>

          {linkMode === 'existing' ? (
            <SearchSelect
              value={linkPatientId}
              onChange={setLinkPatientId}
              placeholder="Buscar un Paciente…"
              options={patients.map((p) => ({ id: p.id, label: p.name, sub: `${p.ownerFirstName} ${p.ownerLastName}` }))}
            />
          ) : (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label>Nombre Propietario</label>
                  <input className="input" value={newPatient?.owner.firstName || ''}
                    onChange={(e) => setNewPatient({ ...newPatient, owner: { ...newPatient.owner, firstName: e.target.value } })} />
                </div>
                <div className="form-group">
                  <label>Nombre Propietario</label>
                  <input className="input" value={newPatient?.owner.lastName || ''}
                    onChange={(e) => setNewPatient({ ...newPatient, owner: { ...newPatient.owner, lastName: e.target.value } })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Correo electrónico Propietario</label>
                  <input className="input" value={newPatient?.owner.email || ''}
                    onChange={(e) => setNewPatient({ ...newPatient, owner: { ...newPatient.owner, email: e.target.value } })} />
                </div>
                <div className="form-group">
                  <label>Téléphone Propietario</label>
                  <input className="input" value={newPatient?.owner.phone || ''}
                    onChange={(e) => setNewPatient({ ...newPatient, owner: { ...newPatient.owner, phone: e.target.value } })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nombre del Paciente</label>
                  <input className="input" value={newPatient?.patient.name || ''}
                    onChange={(e) => setNewPatient({ ...newPatient, patient: { ...newPatient.patient, name: e.target.value } })} />
                </div>
                <div className="form-group">
                  <label>Especie</label>
                  <input className="input" value={newPatient?.patient.species || ''}
                    onChange={(e) => setNewPatient({ ...newPatient, patient: { ...newPatient.patient, species: e.target.value } })} />
                </div>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
