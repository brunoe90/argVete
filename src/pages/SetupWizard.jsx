import React, { useEffect, useState } from 'react';

// Assistant de paramétrage rapide, affiché une seule fois à l'administrateur
// d'une installation neuve (réglage setupCompleted = '0'). Tout reste
// modifiable ensuite dans Paramètres.

const DAYS = [
  { v: '1', l: 'Lun' }, { v: '2', l: 'Mar' }, { v: '3', l: 'Mié' }, { v: '4', l: 'Jue' },
  { v: '5', l: 'Vie' }, { v: '6', l: 'Sáb' }, { v: '0', l: 'Dom' },
];

const STEPS = ['Clínica', 'Horarios', 'Correo electrónico', 'Facturación'];

const WIZARD_KEYS = [
  'clinicName', 'clinicAddress', 'clinicPostalCode', 'clinicCity', 'clinicPhone', 'clinicEmail',
  'clinicWebsite', 'clinicVatNumber',
  'cabinetOpenHour', 'cabinetCloseHour', 'cabinetClosedDays', 'publicBaseUrl',
  'smtpHost', 'smtpPort', 'smtpSecure', 'smtpUser', 'smtpFromEmail', 'smtpFromName',
  'invoicePrefix', 'invoiceCounter', 'invoiceCopyEmail',
];

function guessPublicUrl() {
  const { protocol, origin, hostname } = window.location;
  if (protocol !== 'https:' || hostname === 'localhost' || hostname === '127.0.0.1') return '';
  return origin;
}

export default function SetupWizard({ onDone }) {
  const [step, setStep] = useState(0);
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [testMsg, setTestMsg] = useState(null);

  useEffect(() => {
    window.api.settings.get().then((cur) => {
      setS({
        ...cur,
        clinicName: cur.clinicName === 'Mon cabinet vétérinaire' ? '' : (cur.clinicName || ''),
        publicBaseUrl: cur.publicBaseUrl || guessPublicUrl(),
        cabinetOpenHour: cur.cabinetOpenHour || '9',
        cabinetCloseHour: cur.cabinetCloseHour || '18',
        cabinetClosedDays: cur.cabinetClosedDays || '0,6',
        smtpPort: cur.smtpPort || '587',
        smtpSecure: cur.smtpSecure || '0',
      });
    }).catch((e) => setError(e.message));
  }, []);

  if (!s) {
    return <div className="auth-page"><div className="auth-card">{error || 'Cargando…'}</div></div>;
  }

  const set = (k, v) => setS((p) => ({ ...p, [k]: v }));
  const closed = new Set(s.cabinetClosedDays.split(',').map((x) => x.trim()).filter(Boolean));
  const toggleDay = (d) => {
    const next = new Set(closed);
    if (next.has(d)) next.delete(d); else next.add(d);
    set('cabinetClosedDays', [...next].join(','));
  };
  const field = (key, label, props = {}) => (
    <div className="form-group mt-2">
      <label>{label}</label>
      <input className="input" value={s[key] || ''} onChange={(e) => set(key, e.target.value)} {...props} />
    </div>
  );

  // N'envoie que les champs de l'assistant : un réglage modifié entre-temps
  // depuis un autre poste n'est pas écrasé.
  const save = async (extra = {}) => {
    const data = {};
    for (const k of WIZARD_KEYS) if (s[k] !== undefined) data[k] = s[k];
    if (s.smtpPass) data.smtpPass = s.smtpPass;
    await window.api.settings.save({ ...data, ...extra });
  };

  const next = async () => {
    setError(null);
    if (step === 0 && !s.clinicName.trim()) { setError('Indicá el Nombre de la clínica.'); return; }
    setBusy(true);
    try {
      if (step < STEPS.length - 1) {
        await save();
        setStep(step + 1);
      } else {
        await save({ setupCompleted: '1' });
        onDone();
      }
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  const later = async () => {
    setBusy(true);
    try {
      await window.api.settings.save({ setupCompleted: '1' });
      onDone();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const testEmail = async () => {
    setTestMsg('Enviando...');
    try {
      await save();
      const r = await window.api.reminders.testEmail(s.smtpFromEmail);
      setTestMsg(`✓ Correo electrónico de prueba Enviado a ${r.sentTo}`);
    } catch (e) {
      setTestMsg('✗ ' + e.message);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 560 }}>
        <h1>Configuración inicial</h1>
        <p className="text-light text-center" style={{ marginTop: 0 }}>
          Paso {step + 1} de {STEPS.length} — {STEPS[step]}. Podés cambiar estos datos más adelante en Configuración.
        </p>
        <div style={{ display: 'flex', gap: 6, margin: '12px 0 8px' }}>
          {STEPS.map((label, i) => (
            <div key={label} style={{
              flex: 1, height: 4, borderRadius: 2,
              background: i <= step ? 'var(--primary, #2563eb)' : 'var(--border, #e5e7eb)',
            }} />
          ))}
        </div>

        {step === 0 && (
          <>
            {field('clinicName', 'Nombre de la clínica *', { autoFocus: true, placeholder: 'Ex : Clínica veterinaria de los Tilleuls' })}
            {field('clinicAddress', 'Dirección')}
            <div className="form-row">
              <div style={{ flex: 1 }}>{field('clinicPostalCode', 'Código postal')}</div>
              <div style={{ flex: 2 }}>{field('clinicCity', 'Ciudad')}</div>
            </div>
            <div className="form-row">
              <div style={{ flex: 1 }}>{field('clinicPhone', 'Teléfono')}</div>
              <div style={{ flex: 1 }}>{field('clinicEmail', 'Correo electrónico', { type: 'email' })}</div>
            </div>
            {field('clinicWebsite', 'Sitio web', { placeholder: 'https://www.moncabinet.lu' })}
            {field('clinicVatNumber', 'N.º de IVA')}
          </>
        )}

        {step === 1 && (
          <>
            <div className="form-row">
              <div style={{ flex: 1 }}>{field('cabinetOpenHour', "Hora de apertura", { type: 'number', min: 0, max: 23 })}</div>
              <div style={{ flex: 1 }}>{field('cabinetCloseHour', 'Hora de cierre', { type: 'number', min: 1, max: 24 })}</div>
            </div>
            <div className="form-group mt-2">
              <label>Días de atención</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {DAYS.map((d) => (
                  <button key={d.v} type="button"
                    className={closed.has(d.v) ? 'btn' : 'btn btn-primary'}
                    style={closed.has(d.v) ? { textDecoration: 'line-through', opacity: 0.6 } : {}}
                    title={closed.has(d.v) ? 'Cerrado' : 'Abierto'}
                    onClick={() => toggleDay(d.v)}>{d.l}</button>
                ))}
              </div>
              <small className="text-light">Los días de atención se muestran en azul. Hacé clic en un día para cambiarlo.</small>
            </div>
            {field('publicBaseUrl', 'Dirección pública de Colveto', { placeholder: 'https://rdv.moncabinet.lu' })}
            <small className="text-light">
              Se usa para los enlaces de confirmación y cancelación y para la reserva de turnos online. Dejá este campo vacío si Colveto no está disponible en internet.
            </small>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-light" style={{ marginTop: 0 }}>
              Para enviar recordatorios de turnos y facturas, ingresá los datos del servidor SMTP de tu proveedor de correo. Podés omitir este paso.
            </p>
            <div className="form-row">
              <div style={{ flex: 2 }}>{field('smtpHost', 'Servidor SMTP', { placeholder: 'ex : smtp.monfournisseur.lu' })}</div>
              <div style={{ flex: 1 }}>{field('smtpPort', 'Puerto', { type: 'number' })}</div>
            </div>
            <div className="form-group mt-2">
              <label>Seguridad</label>
              <select className="select" value={s.smtpSecure} onChange={(e) => set('smtpSecure', e.target.value)}>
                <option value="0">STARTTLS (port 587)</option>
                <option value="1">SSL/TLS (port 465)</option>
              </select>
            </div>
            <div className="form-row">
              <div style={{ flex: 1 }}>{field('smtpUser', 'Usuario')}</div>
              <div style={{ flex: 1 }}>
                <div className="form-group mt-2">
                  <label>Contraseña</label>
                  <input className="input" type="password" value={s.smtpPass || ''}
                    onChange={(e) => set('smtpPass', e.target.value)} autoComplete="new-password" />
                </div>
              </div>
            </div>
            <div className="form-row">
              <div style={{ flex: 1 }}>{field('smtpFromEmail', "Correo del remitente", { type: 'email' })}</div>
              <div style={{ flex: 1 }}>{field('smtpFromName', "Nombre del remitente", { placeholder: s.clinicName })}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <button type="button" className="btn" onClick={testEmail} disabled={!s.smtpHost || !s.smtpFromEmail}>
                Enviar un correo electrónico de prueba
              </button>
              {testMsg && <small>{testMsg}</small>}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            {field('invoicePrefix', 'Prefijo de la numeración de facturas', { placeholder: 'F' })}
            {field('invoiceCounter', 'Próximo Número de factura', { type: 'number', min: 1 })}
            {field('invoiceCopyEmail', 'Correo del estudio contable para recibir copias de las facturas pagadas', {
              type: 'email', placeholder: 'Dejá el campo vacío para no enviar copias',
            })}
            <p className="text-light" style={{ marginTop: 12 }}>
              Luego podés agregar colaboradores en Usuarios, completar los catálogos de prestaciones y medicamentos, y activar las copias de seguridad automáticas en Configuración.
            </p>
          </>
        )}

        {error && <div className="auth-error">{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, gap: 8 }}>
          <button type="button" className="btn" onClick={later} disabled={busy}>Más tarde</button>
          <div style={{ display: 'flex', gap: 8 }}>
            {step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)} disabled={busy}>Volver</button>}
            <button type="button" className="btn btn-primary" onClick={next} disabled={busy}>
              {busy ? '…' : step < STEPS.length - 1 ? 'Siguiente' : 'Finalizar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
