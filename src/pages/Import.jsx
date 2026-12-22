import { speciesLabel } from '../lib/species.js';
import React, { useEffect, useState } from 'react';
import { useToast } from '../components/Toast.jsx';

// Assistant d'import : clients et animaux depuis l'export (Excel/CSV) de
// n'importe quel autre logiciel. Le serveur lit le fichier, devine les
// colonnes ; l'utilisateur corrige, vérifie (essai sans rien enregistrer),
// puis importe. Chaque import peut être annulé.

const GROUPS = [['client', 'Cliente'], ['animal', 'Animal']];

export default function Import() {
  const { showToast } = useToast();
  const [file, setFile] = useState(null);       // réponse de /parse
  const [mapping, setMapping] = useState([]);
  const [toNotes, setToNotes] = useState(true);
  const [report, setReport] = useState(null);   // dernier essai ou import
  const [busy, setBusy] = useState(false);
  const [batches, setBatches] = useState([]);

  const loadBatches = () => window.api.dataImport.batches().then(setBatches).catch(() => {});
  useEffect(() => { loadBatches(); }, []);

  const onFile = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true); setReport(null);
    try {
      const r = await window.api.dataImport.parse(f);
      setFile(r);
      setMapping(r.suggestions);
    } catch (err) {
      showToast(err.message, 'error', 10000);
    }
    setBusy(false);
  };

  const setCol = (i, value) => {
    setReport(null);
    setMapping((m) => m.map((v, j) => {
      if (j === i) return value;
      // Un champ ne peut être associé qu'à une seule colonne.
      if (value && value !== '-' && v === value) return '';
      return v;
    }));
  };

  const run = async (dryRun) => {
    if (!dryRun && !confirm(`¿Importar ${report.ownersCreated} cliente(s) y ${report.patientsCreated} animal(es)?`)) return;
    setBusy(true);
    try {
      const r = await window.api.dataImport.run(file.token, mapping, { unmappedToNotes: toNotes }, dryRun);
      setReport(r);
      if (!dryRun) {
        showToast(`Importación finalizada: ${r.ownersCreated} cliente(s), ${r.patientsCreated} animal(es)`, 'success', 8000);
        loadBatches();
      }
    } catch (err) {
      showToast(err.message, 'error', 10000);
      if (/expiré/.test(err.message)) { setFile(null); setReport(null); }
    }
    setBusy(false);
  };

  const undo = async (b) => {
    if (!confirm(`¿Deshacer la importación «${b.fileName}» del ${new Date(b.createdAt).toLocaleString('es-AR')}?\n\nSe eliminarán las fichas creadas en esta importación, salvo las que ya se usaron en turnos, facturas o historias clínicas.`)) return;
    try {
      const r = await window.api.dataImport.undo(b.id);
      const kept = r.kept.owners + r.kept.patients;
      showToast(`Importación deshecha. Se eliminaron ${r.removedOwners} cliente(s) y ${r.removedPatients} animal(es)`
        + (kept ? ` — Se conservaron ${kept} ficha(s) que ya estaban en uso.` : ''), 'success', 10000);
      loadBatches();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const reset = () => { setFile(null); setMapping([]); setReport(null); };
  const done = report && !report.dryRun;

  return (
    <div>
      <div className="page-header">
        <h2>Importar datos</h2>
      </div>

      {!file && (
        <div className="card">
          <h3 className="mt-2" style={{ marginTop: 0 }}>1. Exportá los datos de tu sistema anterior</h3>
          <ul className="text-light" style={{ lineHeight: 1.7, marginTop: 0 }}>
            <li>En tu sistema anterior, buscá la opción <strong>Exportar</strong> (generalmente en la lista de clientes o animales) y elegí el formato <strong>Excel</strong> o <strong>CSV</strong>. Si no encontrás esa opción, pedile al proveedor del sistema que exporte los clientes y los animales en Excel o CSV.</li>
            <li>Lo ideal es usar <strong>un solo archivo</strong> con una fila por animal y los datos de contacto del cliente en esa misma fila. También podés usar dos archivos separados. Importá primero <strong>los clientes</strong> (con su número de cliente) y después <strong>los animales</strong> (con el mismo número de cliente).</li>
            <li>Archivo <code>.xls</code> (Excel antiguo), <code>.ods</code> o <code>.numbers</code>. Abrilo y elegí «Guardar como» en formato <code>.xlsx</code> o CSV.</li>
          </ul>
          <h3 className="mt-2">2. Subí el archivo</h3>
          <input type="file" accept=".csv,.txt,.tsv,.xlsx,.xls,text/csv" onChange={onFile} disabled={busy} />
          {busy && <p className="text-light">Leyendo el archivo…</p>}
        </div>
      )}

      {file && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h3 className="mt-2" style={{ marginTop: 0 }}>
              {done ? 'Importación finalizada' : '3. Asigná las columnas'} — <span className="text-light">{file.fileName}, {file.totalRows} ítems</span>
            </h3>
            <button className="btn" onClick={reset} disabled={busy}>{done ? 'Importar otro archivo' : 'Cambiar archivo'}</button>
          </div>

          {!done && (
            <>
              <p className="text-light" style={{ marginTop: 0 }}>
                Revisá las columnas detectadas y corregilas si hace falta. Las columnas sin asignar se copiarán en las observaciones del animal o del cliente.
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr><th>Columna del archivo</th><th>Ejemplos</th><th>Campo de Colveto</th></tr>
                  </thead>
                  <tbody>
                    {file.headers.map((h, i) => (
                      <tr key={i}>
                        <td><strong>{h}</strong></td>
                        <td className="text-light" style={{ fontSize: 12, maxWidth: 320 }}>
                          {file.sampleRows.map((r) => r[i]).filter(Boolean).slice(0, 3).join(' · ') || '—'}
                        </td>
                        <td>
                          <select className="select" value={mapping[i] || ''} onChange={(e) => setCol(i, e.target.value)}
                            style={{ minWidth: 240 }}>
                            <option value="">{toNotes ? '→ recopier en los remarques' : '→ ignorer'}</option>
                            <option value="-">Ignorar esta columna</option>
                            {GROUPS.map(([g, label]) => (
                              <optgroup key={g} label={label}>
                                {Object.entries(file.fields).filter(([, f]) => f.group === g).map(([k, f]) => (
                                  <option key={k} value={k}>{f.label}</option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '12px 0' }}>
                <input type="checkbox" checked={toNotes} onChange={(e) => { setToNotes(e.target.checked); setReport(null); }} />
                Copiar las columnas sin asignar en las observaciones
              </label>
              <button className="btn btn-primary" onClick={() => run(true)} disabled={busy}>
                {busy ? 'Verificando…' : 'Verificar sin guardar'}
              </button>
            </>
          )}

          {report && <ImportReport report={report} />}

          {report && report.dryRun && (report.ownersCreated + report.patientsCreated > 0) && (
            <div style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => run(false)} disabled={busy}>
                {busy ? 'Importando…' : `Importar ${report.ownersCreated} cliente(s) y ${report.patientsCreated} animal(es)`}
              </button>
            </div>
          )}
          {done && (
            <p style={{ marginTop: 12 }}>
              <a href="#/owners">Ver los clientes</a> · <a href="#/patients">Ver los animales</a>
            </p>
          )}
        </div>
      )}

      {batches.length > 0 && (
        <div className="card">
          <h3 className="mt-2" style={{ marginTop: 0 }}>Importaciones anteriores</h3>
          <table className="table">
            <thead><tr><th>Fecha</th><th>Archivo</th><th>Registros creados</th><th></th></tr></thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id}>
                  <td>{new Date(b.createdAt).toLocaleString('es-AR')}</td>
                  <td>{b.fileName}</td>
                  <td>{b.ownersCreated} cliente(s), {b.patientsCreated} animal(es)</td>
                  <td style={{ textAlign: 'right' }}>
                    {b.undoneAt
                      ? <span className="text-light">Cancelado el {new Date(b.undoneAt).toLocaleDateString('es-AR')}</span>
                      : <button className="btn btn-sm" onClick={() => undo(b)}>Cancelar este importación</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ImportReport({ report: r }) {
  const [showAll, setShowAll] = useState(false);
  const issues = [...r.errors.map((e) => ({ ...e, kind: 'Omitida' })), ...r.warnings.map((w) => ({ ...w, kind: 'Atención' }))]
    .sort((a, b) => a.line - b.line);
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ background: r.dryRun ? '#f0f9ff' : '#ecfdf5', borderRadius: 8, padding: 12 }}>
        <strong>{r.dryRun ? 'Resultado de la verificación (todavía no se guardaron los datos)' : 'Importación guardada'}</strong>
        <ul style={{ margin: '8px 0 0', lineHeight: 1.7 }}>
          <li>Clientes nuevos: {r.ownersCreated}. Animales nuevos: {r.patientsCreated}.</li>
          {(r.ownersExisting > 0 || r.patientsExisting > 0) && (
            <li>Ya registrados en Colveto (sin cambios): {r.ownersExisting} cliente(s), {r.patientsExisting} animal(es)</li>
          )}
          {r.rowsSkipped > 0 && <li>Filas omitidas: {r.rowsSkipped}</li>}
        </ul>
      </div>

      {issues.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <strong>Puntos para revisar</strong>
          <ul className="text-light" style={{ fontSize: 13, lineHeight: 1.6 }}>
            {(showAll ? issues : issues.slice(0, 10)).map((x, i) => (
              <li key={i}>Renglón {x.line} — {x.kind} : {x.message}</li>
            ))}
          </ul>
          {issues.length > 10 && !showAll && (
            <button className="btn btn-sm" onClick={() => setShowAll(true)}>Todo afficher ({issues.length})</button>
          )}
        </div>
      )}

      {r.dryRun && r.sample.length > 0 && (
        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <strong>Vista previa de las primeras filas</strong>
          <table className="table" style={{ fontSize: 13 }}>
            <thead><tr><th>Renglón</th><th>Cliente</th><th>Contact</th><th>Animal</th><th>Especie / sexo</th><th>Nacimiento</th><th>Microchip</th></tr></thead>
            <tbody>
              {r.sample.map((s) => (
                <tr key={s.line}>
                  <td>{s.line}</td>
                  <td>{s.owner}</td>
                  <td className="text-light">{[s.email, s.phone].filter(Boolean).join(' · ')}</td>
                  <td>{s.patient ? s.patient.name : <span className="text-light">—</span>}</td>
                  <td>{s.patient ? `${speciesLabel(s.patient.species)}${s.patient.sex ? ' · ' + (s.patient.sex === 'M' ? 'macho' : 'hembra') : ''}${s.patient.sterilized ? ' · castrado' : ''}` : ''}</td>
                  <td>{s.patient && s.patient.birthDate ? new Date(s.patient.birthDate).toLocaleDateString('es-AR') : ''}</td>
                  <td className="text-light">{s.patient && s.patient.microchip}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <small className="text-light">Las filas marcadas como «Ya en Colveto» no se cuentan como animales nuevos.</small>
        </div>
      )}
    </div>
  );
}
