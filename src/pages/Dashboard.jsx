import { localYmd, displayDate } from 'clinic-dates';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [upcomingFollowUps, setUpcomingFollowUps] = useState([]);

  useEffect(() => {
    window.api.stats.dashboard().then(setStats);
    // Follow-ups due in the next 30 days
    window.api.followUps.list({ upcomingDays: 30 }).then(setUpcomingFollowUps);
  }, []);

  if (!stats) return <div>Cargando…</div>;

  const fmt = (d) => new Date(d).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div>
      <div className="page-header">
        <h2>Panel principal</h2>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">Turnos de hoy</div>
          <div className="value">{stats.todayAppts}</div>
        </div>
        <div className="stat-card">
          <div className="label">Pacientes</div>
          <div className="value">{stats.totalPatients}</div>
        </div>
        <div className="stat-card">
          <div className="label">Propietarios</div>
          <div className="value">{stats.totalOwners}</div>
        </div>
        <div className="stat-card">
          <div className="label">Facturas impagas</div>
          <div className="value">{stats.unpaidCount}</div>
        </div>
      </div>

      {upcomingFollowUps.length > 0 && (
        <div className="card" style={{ background: '#fefce8', border: '1px solid #fde047' }}>
          <div className="flex-row between mb-4">
            <h3 style={{ margin: 0 }}>📅 Recordatorios a enviar en los 30 días ({upcomingFollowUps.length})</h3>
          </div>
          <table className="table">
            <thead>
              <tr><th>Fecha</th><th>Paciente</th><th>Propietario</th><th>Recordatorio</th><th>Correo electrónico</th></tr>
            </thead>
            <tbody>
              {upcomingFollowUps.slice(0, 8).map((f) => {
                const isLate = f.scheduledDate < localYmd();
                return (
                  <tr key={f.id}>
                    <td>
                      {displayDate(f.scheduledDate)}
                      {isLate && <span style={{ color: 'var(--danger)', fontSize: 11 }}> (vencido)</span>}
                    </td>
                    <td><Link to={`/patients/${f.patientId}`}>{f.patientName}</Link></td>
                    <td>{f.ownerLastName} {f.ownerFirstName}</td>
                    <td>{f.title}</td>
                    <td style={{ fontSize: 12 }}>
                      {f.ownerEmail ? <span className="text-light">{f.ownerEmail}</span> :
                        <span style={{ color: 'var(--danger)' }}>⚠ sin correo electrónico</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {upcomingFollowUps.length > 8 && (
            <small className="text-light">… y {upcomingFollowUps.length - 8} otro(s).</small>
          )}
        </div>
      )}

      <div className="card">
        <div className="flex-row between mb-4">
          <h3 style={{ margin: 0 }}>Próximos turnos</h3>
          <Link to="/calendar" className="btn btn-sm">Ver la agenda →</Link>
        </div>
        {stats.upcomingAppts.length === 0 ? (
          <div className="empty-state">No hay próximos turnos.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Paciente</th>
                <th>Propietario</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {stats.upcomingAppts.map((a) => (
                <tr key={a.id}>
                  <td>{fmt(a.startTime)}</td>
                  <td>{a.patientName || '—'}</td>
                  <td>{a.ownerFirstName} {a.ownerLastName}</td>
                  <td>{a.reason || a.title}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
