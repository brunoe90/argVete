import { localYmd } from 'clinic-dates';
import React, { useState } from 'react';

export default function SageExport() {
  const today = new Date();
  const firstDayOfMonth = localYmd(new Date(today.getFullYear(), today.getMonth(), 1));
  const lastDayOfMonth = localYmd(new Date(today.getFullYear(), today.getMonth() + 1, 0));

  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(lastDayOfMonth);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const exportFEC = async () => {
    setBusy(true); setMessage(null);
    try {
      const res = await window.api.sage.exportFEC({ startDate, endDate });
      if (res.canceled) setMessage({ type: 'info', text: 'Exportación cancelada.' });
      else setMessage({ type: 'success', text: `FEC exportado: ${res.path}` });
    } catch (e) {
      setMessage({ type: 'error', text: 'Error : ' + e.message });
    }
    setBusy(false);
  };

  const exportCSV = async () => {
    setBusy(true); setMessage(null);
    try {
      const res = await window.api.sage.exportCSV({ startDate, endDate });
      if (res.canceled) setMessage({ type: 'info', text: 'Exportación cancelada.' });
      else setMessage({ type: 'success', text: `CSV exportado: ${res.path}` });
    } catch (e) {
      setMessage({ type: 'error', text: 'Error : ' + e.message });
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="page-header">
        <h2>Exportación Sage Cloud Démat</h2>
      </div>

      <div className="card">
        <h3 className="mt-2">Período de exportación</h3>
        <p className="text-light">
          Elegí el período para generar el archivo contable FEC o un resumen en CSV de las facturas emitidas.
        </p>
        <div className="form-row">
          <div className="form-group">
            <label>Desde</label>
            <input className="input" type="date" value={startDate}
              onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Hasta</label>
            <input className="input" type="date" value={endDate}
              onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        <div className="flex-row mt-4">
          <button className="btn btn-primary" disabled={busy} onClick={exportFEC}>
            📄 Exportar FEC (Sage)
          </button>
          <button className="btn" disabled={busy} onClick={exportCSV}>
            📊 Exportar CSV facturas
          </button>
        </div>

        {message && (
          <div className="mt-4" style={{
            padding: 12, borderRadius: 6,
            background: message.type === 'success' ? '#d1fae5' :
                        message.type === 'error' ? '#fee2e2' : '#dbeafe',
            color: message.type === 'success' ? '#065f46' :
                   message.type === 'error' ? '#991b1b' : '#1e40af',
          }}>
            {message.text}
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="mt-2">Formato FEC (Archivo de los Écritures Comptables)</h3>
        <p className="text-light">
          El archivo FEC sigue el formato exigido por la administración tributaria francesa (artículo L.47 A-I del LPF). Podés importarlo en <strong>Sage Cloud Démat</strong> y la plupart de los logiciels comptables.
        </p>
        <ul className="text-light">
          <li>Formato : texte tabulé (TXT), encodage UTF-8</li>
          <li>Columnas: 18 campos reglamentarios (JournalCode, EcritureDate, CompteNum, Debit, Credit, etc.)</li>
          <li>Asientos generados: ventas (706000), IVA cobrado (445710) y créditos por cobrar (411000)</li>
          <li>Cuentas auxiliares: una cuenta 411XXXXXX por cliente, basada en el identificador del propietario</li>
        </ul>
        <p className="text-light">
          Podés personalizar el código de diario y las cuentas predeterminadas en <strong>Configuración</strong>.
        </p>
      </div>

      <div className="card">
        <h3 className="mt-2">Intégration API Sage Cloud Démat (a venir)</h3>
        <p className="text-light">
          La integración directa con la API de Sage está en desarrollo. Permitirá
        </p>
        <ul className="text-light">
          <li>Sincronizar las facturas automáticamente</li>
          <li>Envío de los PDF a Sage Démat</li>
          <li>Récupération de los statuts de Pago</li>
        </ul>
        <p className="text-light">
          Por ahora, exportá el archivo FEC e importalo en Sage Cloud desde el módulo de importación contable.
        </p>
      </div>
    </div>
  );
}
