import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from './Referrals.jsx';
import { useToast } from '../components/Toast.jsx';

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function ReferringVetDetail() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [vet, setVet] = useState(null);

  useEffect(() => {
    window.api.referringVets.get(id)
      .then(setVet)
      .catch((e) => showToast('Error : ' + e.message, 'error'));
  }, [id]);

  if (!vet) return <div>Cargando…</div>;

  const address = [vet.address, [vet.postalCode, vet.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/referring-vets" className="text-light">← Veterinarios derivantes</Link>
          <h2>Dr {vet.name}</h2>
          {vet.clinic && <div className="text-light">{vet.clinic}</div>}
        </div>
      </div>

      <div className="card">
        <h3 className="mt-2">Datos de contacto</h3>
        <div className="form-row">
          <div><strong>Correo electrónico:</strong> {vet.email || '—'}</div>
          <div><strong>Téléphone:</strong> {vet.phone || '—'}</div>
        </div>
        <div className="form-row cols-1">
          <div><strong>Dirección:</strong> {address || '—'}</div>
        </div>
        {vet.notes && <div className="mt-2"><strong>Notas:</strong> {vet.notes}</div>}
        {!vet.active && (
          <div className="mt-2 text-light">Ficha inactiva.</div>
        )}
      </div>

      <div className="card">
        <h3 className="mt-2">Pacientes derivados ({vet.patients.length})</h3>
        {vet.patients.length === 0 ? (
          <div className="empty-state">
            No hay pacientes vinculados. Aparecerán aquí cuando registres una derivación en la ficha del cliente o vincules un caso del portal.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Animal</th>
                <th>Especie</th>
                <th>Propietario</th>
                <th>Expediente</th>
                <th>Último envío</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {vet.patients.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/patients/${p.id}`}>{p.name}</Link></td>
                  <td>{p.species || '—'}</td>
                  <td>
                    <Link to={`/owners/${p.ownerId}`}>{p.ownerLastName} {p.ownerFirstName}</Link>
                  </td>
                  <td>{p.reference || '—'}</td>
                  <td>{p.lastSentAt ? fmtDate(p.lastSentAt) : <span className="text-light">nunca</span>}</td>
                  <td className="text-right">
                    <Link className="btn btn-sm" to={`/patients/${p.id}?sendTo=${vet.id}`}>
                      ✉ Enviar el Expediente
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {vet.cases.length > 0 && (
        <div className="card">
          <h3 className="mt-2">Casos recibidos por el portal ({vet.cases.length})</h3>
          <table className="table">
            <thead>
              <tr><th>Referencia</th><th>Recibido el</th><th>Animal</th><th>Motivo</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {vet.cases.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/referrals/${c.id}`}>{c.reference}</Link></td>
                  <td>{fmtDate(c.createdAt)}</td>
                  <td>{c.patientName}</td>
                  <td>{c.reasonForReferral || '—'}</td>
                  <td><StatusBadge status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card">
        <h3 className="mt-2">Historias clínicas y radiografías enviadas ({vet.sends.length})</h3>
        {vet.sends.length === 0 ? (
          <div className="empty-state">
            Todavía no le enviaste documentos a este profesional. Elegí «Enviar historia clínica» junto al paciente para enviarle el PDF con las radiografías y los análisis que selecciones.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Fecha</th><th>Animal</th><th>Destinatario</th><th>Contenido</th><th>Objet</th></tr>
            </thead>
            <tbody>
              {vet.sends.map((sd) => (
                <tr key={sd.id}>
                  <td>{fmtDateTime(sd.sentAt)}</td>
                  <td>{sd.patientName || '—'}</td>
                  <td style={{ fontSize: 13 }}>{sd.toEmail}</td>
                  <td>{sd.summary || '—'}</td>
                  <td style={{ fontSize: 13 }}>{sd.subject || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
