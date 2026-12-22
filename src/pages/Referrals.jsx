import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../components/Toast.jsx';

export const STATUS_LABELS = {
  submitted: 'Expediente recibido',
  under_review: 'En evaluación',
  scheduled: 'Turno programado',
  in_treatment: 'Atención en curso',
  completed: 'Tratamiento finalizado',
  declined: 'no aceptado',
};
export const STATUS_COLORS = {
  submitted: '#2563eb',
  under_review: '#f59e0b',
  scheduled: '#0891b2',
  in_treatment: '#7c3aed',
  completed: '#16a34a',
  declined: '#6b7280',
};

export function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || '#6b7280';
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 999,
      fontSize: '0.78rem', fontWeight: 600, color, background: `${color}1a`,
    }}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function Referrals() {
  const { showToast } = useToast();
  const [cases, setCases] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    window.api.referrals.list({ status: status || undefined, search: search || undefined })
      .then(setCases)
      .finally(() => setLoading(false));
  };
  useEffect(load, [status, search]);

  const remove = async (c) => {
    if (!confirm(`¿Eliminar definitivamente el caso ${c.reference} (${c.patientName})? El veterinario derivante perderá el acceso al enlace de seguimiento. Esta acción es irreversible.`)) return;
    try {
      await window.api.referrals.remove(c.id);
      load();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Casos derivados</h2>
      </div>

      <div className="card">
        <div className="flex-row mb-4" style={{ gap: 10 }}>
          <input className="input" placeholder="Buscar (Paciente, veterinario, Referencia)…"
            value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 320 }} />
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 220 }}>
            <option value="">Todos los estados</option>
            {Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="empty-state">Cargando…</div>
        ) : cases.length === 0 ? (
          <div className="empty-state">Todavía no se recibieron casos.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Referencia</th><th>Paciente</th><th>Veterinario derivante</th>
                <th>Clínica</th><th>Estado</th><th>Recibido el</th><th></th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.id}>
                  <td>{c.reference}</td>
                  <td>{c.patientName}</td>
                  <td>Dr {c.referringVetName}</td>
                  <td>{c.referringVetClinic || '—'}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>{fmtDate(c.createdAt)}</td>
                  <td className="text-right">
                    <Link className="btn btn-sm" to={`/referrals/${c.id}`}>Abrir</Link>
                    <button className="btn btn-sm btn-danger" style={{ marginLeft: 6 }} onClick={() => remove(c)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
