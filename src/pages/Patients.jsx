import { speciesLabel } from '../lib/species.js';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SearchSelect from '../components/SearchSelect.jsx';
import PatientFormModal from '../components/PatientFormModal.jsx';
import { useToast } from '../components/Toast.jsx';

export default function Patients() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefilledOwnerId = searchParams.get('ownerId') || '';
  const [patients, setPatients] = useState([]);
  const [owners, setOwners] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(!!prefilledOwnerId);
  const [editing, setEditing] = useState(null);
  const [unmatched, setUnmatched] = useState([]);
  const [assignSel, setAssignSel] = useState({});

  const load = () => window.api.patients.list().then(setPatients);
  const loadUnmatched = () => window.api.lab.listUnmatched().then(setUnmatched).catch(() => {});
  useEffect(() => {
    load();
    loadUnmatched();
    window.api.owners.list().then(setOwners);
  }, []);

  const fmtDt = (v) => {
    if (!v) return '';
    const d = new Date(v);
    return isNaN(d) ? v : d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const assignUnmatched = async (resultId) => {
    const pid = assignSel[resultId];
    if (!pid) { showToast('Elegí de abord un Paciente', 'warning'); return; }
    try {
      await window.api.lab.assign(resultId, pid);
      showToast('Análisis vinculado al paciente', 'success');
      loadUnmatched();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  const remove = async (p) => {
    if (!confirm(`¿Eliminar definitivamente ${p.name}? Esta acción es irreversible. También se eliminarán las prestaciones médicas y los recordatorios.`)) return;
    try {
      await window.api.patients.delete(p.id);
      load();
    } catch (e) {
      const msg = /FOREIGN KEY|constraint/i.test(e.message)
        ? 'No se puede eliminar al paciente porque tiene facturas vinculadas.'
        : e.message;
      showToast('Error : ' + msg, 'error');
    }
  };

  const filtered = patients.filter((p) => {
    const s = search.toLowerCase();
    return !s ||
      p.name.toLowerCase().includes(s) ||
      p.species.toLowerCase().includes(s) ||
      (p.breed || '').toLowerCase().includes(s) ||
      `${p.ownerLastName} ${p.ownerFirstName}`.toLowerCase().includes(s);
  });

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    if (prefilledOwnerId) setSearchParams((p) => { p.delete('ownerId'); return p; }, { replace: true });
  };
  const onSaved = () => {
    closeModal();
    load();
  };

  return (
    <div>
      <div className="page-header">
        <h2>Pacientes (animales)</h2>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true); }}>
          + Nuevo paciente
        </button>
      </div>

      {unmatched.length > 0 && (
        <div className="card" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
          <h3 className="mt-2" style={{ marginTop: 0 }}>🔬 Análisis sin vincular ({unmatched.length})</h3>
          <p className="text-light" style={{ marginTop: 0 }}>
            No se pudieron asociar estos resultados automáticamente. Elegí el paciente y vinculá los resultados.
          </p>
          {unmatched.map((u) => (
            <div key={u.id} style={{
              display: 'flex', gap: 8, alignItems: 'center', padding: '8px 0',
              borderTop: '1px solid #fed7aa', flexWrap: 'wrap',
            }}>
              <div style={{ flex: '1 1 260px', fontSize: 13 }}>
                <strong>{u.patientName || '—'}</strong>
                {u.clientLastName ? ` · Propietario ${u.clientLastName}` : ''}
                <div className="text-light" style={{ fontSize: 12 }}>
                  {[u.instrument, fmtDt(u.runDate), `${u.assays.length} parámetro(s)`].filter(Boolean).join(' · ')}
                </div>
              </div>
              <div style={{ flex: '1 1 240px' }}>
                <SearchSelect
                  value={assignSel[u.id] || ''}
                  onChange={(pid) => setAssignSel((s) => ({ ...s, [u.id]: pid }))}
                  options={patients.map((p) => ({
                    id: p.id,
                    label: `${p.name} (${speciesLabel(p.species)})`,
                    sub: `${p.ownerLastName} ${p.ownerFirstName}`,
                    keywords: `${p.ownerLastName} ${p.ownerFirstName} ${p.breed || ''}`,
                  }))}
                  placeholder="Elegir un Paciente…"
                />
              </div>
              <button className="btn btn-sm btn-primary" onClick={() => assignUnmatched(u.id)}>Vincular</button>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <input className="input mb-4" placeholder="Buscar…"
          value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
        {filtered.length === 0 ? (
          <div className="empty-state">Ningún paciente.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th><th>Especie</th><th>Raza</th><th>Sexo</th>
                <th>Propietario</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/patients/${p.id}`}>{p.name}</Link></td>
                  <td>{speciesLabel(p.species)}</td>
                  <td>{p.breed || '—'}</td>
                  <td>{p.sex || '—'}</td>
                  <td>{p.ownerLastName} {p.ownerFirstName}</td>
                  <td className="text-right">
                    <button className="btn btn-sm" onClick={() => {
                      setEditing(p);
                      setShowModal(true);
                    }}>
                      Editar
                    </button>
                    <button className="btn btn-sm btn-danger" style={{ marginLeft: 6 }} onClick={() => remove(p)}>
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
        <PatientFormModal
          owners={owners}
          patient={editing}
          initialOwnerId={prefilledOwnerId}
          onClose={closeModal}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}
