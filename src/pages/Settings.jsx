import { displayDate } from 'clinic-dates';
import React, { useEffect, useState } from 'react';
import { getApiBase, setApiBase } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { useUpdateState } from '../components/UpdateBanner.jsx';
import { TermsText } from '../components/TermsOfUse.jsx';

export default function Settings() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState({});
  const [settingsReady, setSettingsReady] = useState(false);
  const [savingReminders, setSavingReminders] = useState(false);
  const [services, setServices] = useState([]);
  const [newService, setNewService] = useState({ code: '', name: '', priceHT: '', vatRate: 20, accountCode: '706000' });
  const [saved, setSaved] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBase());
  const [defaultServerUrl, setDefaultServerUrl] = useState(null);
  const [localServer, setLocalServer] = useState(null);
  const activeUrl = getApiBase();
  const usesLocalServer = !activeUrl || activeUrl === defaultServerUrl ||
    activeUrl === `http://127.0.0.1:${localServer?.port}` ||
    localServer?.addresses.some(({ url }) => url === activeUrl);

  const copyAddress = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Dirección copiada', 'success');
    } catch {
      showToast('Seleccioná la dirección y presioná Ctrl+C para copiarla.', 'error');
    }
  };
  const [publicAccess, setPublicAccess] = useState(null); // appli de bureau uniquement

  // Backup state
  const [backupConfig, setBackupConfig] = useState({ enabled: false, time: '22:00', destinations: [] });
  const [backupStatus, setBackupStatus] = useState(null);
  const [backupList, setBackupList] = useState([]);
  const [newDestination, setNewDestination] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);

  // Appointment types state
  const [apptTypes, setApptTypes] = useState([]);
  const [newType, setNewType] = useState({ name: '', defaultDuration: 30, color: '#2563eb' });

  const loadApptTypes = () => window.api.appointmentTypes.list().then(setApptTypes);

  const loadBackup = async () => {
    try {
      const status = await window.api.backup.status();
      setBackupConfig({
        enabled: status.enabled,
        time: status.time,
        destinations: status.destinations,
      });
      setBackupStatus(status);
      const list = await window.api.backup.list();
      setBackupList(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    let active = true;
    window.api.settings.get().then((data) => {
      if (!active) return;
      setSettings(data);
      setSettingsReady(true);
    }).catch((e) => {
      if (active) showToast('No se pudo cargar la configuración. ' + e.message, 'error');
    });
    window.api.services.list().then(setServices);
    if (window.electronApi) {
      window.electronApi.getConfig().then((cfg) => {
        setDefaultServerUrl(cfg.defaultApiUrl);
        setLocalServer({
          running: cfg.serverRunning,
          port: cfg.port,
          addresses: cfg.lanAddresses.map(({ name, address }) => ({
            name, url: `http://${address}:${cfg.port}`,
          })),
        });
        setPublicAccess({ port: cfg.publicPort, running: !!cfg.publicAccessRunning });
      });
    }
    loadBackup();
    loadApptTypes();
    return () => { active = false; };
  }, []);

  const addApptType = async () => {
    if (!newType.name) return;
    await window.api.appointmentTypes.create({
      name: newType.name,
      defaultDuration: parseInt(newType.defaultDuration, 10) || 30,
      color: newType.color,
      sortOrder: apptTypes.length + 1,
    });
    setNewType({ name: '', defaultDuration: 30, color: '#2563eb' });
    loadApptTypes();
  };

  const updateApptType = async (id, patch) => {
    const t = apptTypes.find((x) => x.id === id);
    if (!t) return;
    await window.api.appointmentTypes.update(id, { ...t, ...patch });
    loadApptTypes();
  };

  const deleteApptType = async (id) => {
    if (!confirm('¿Eliminar este tipo de turno? Los turnos existentes se conservarán, pero quedarán sin tipo asignado.')) return;
    await window.api.appointmentTypes.delete(id);
    loadApptTypes();
  };

  // Sélection des types réservables en ligne (settings.publicBookableTypeIds = CSV d'ids ; vide = tous réservables)
  const bookableIds = () => (settings.publicBookableTypeIds || '').split(',').map((s) => s.trim()).filter(Boolean);
  const isBookable = (id) => {
    const l = bookableIds();
    return l.length === 0 || l.includes(id);
  };
  const toggleBookable = async (id) => {
    const current = bookableIds();
    const base = current.length ? current : apptTypes.map((t) => t.id);
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    const csv = next.join(',');
    setSettings((s) => ({ ...s, publicBookableTypeIds: csv }));
    await window.api.settings.save({ publicBookableTypeIds: csv });
  };

  // Motifs autorisés pour un client coché « référé par un vétérinaire » sur sa
  // fiche (settings.referredAllowedTypeIds = CSV d'ids ; vide = aucune restriction).
  const referredIds = () => (settings.referredAllowedTypeIds || '').split(',').map((s) => s.trim()).filter(Boolean);
  const isReferredAllowed = (id) => referredIds().includes(id);
  const toggleReferredAllowed = async (id) => {
    const current = referredIds();
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    const csv = next.join(',');
    setSettings((s) => ({ ...s, referredAllowedTypeIds: csv }));
    await window.api.settings.save({ referredAllowedTypeIds: csv });
  };

  const [testEmailRecipient, setTestEmailRecipient] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);


  const sendTestEmail = async () => {
    setEmailBusy(true);
    try {
      // Save current SMTP config first
      await window.api.settings.save({
        smtpHost: settings.smtpHost,
        smtpPort: settings.smtpPort,
        smtpSecure: settings.smtpSecure,
        smtpUser: settings.smtpUser,
        smtpPass: settings.smtpPass,
        smtpFromEmail: settings.smtpFromEmail,
        smtpFromName: settings.smtpFromName,
      });
      const result = await window.api.reminders.testEmail(testEmailRecipient || settings.smtpFromEmail);
      showToast(`Correo electrónico de prueba Enviado a ${result.sentTo} ✓`, 'success', 6000);
    } catch (e) {
      showToast('Error : ' + e.message, 'error', 8000);
    }
    setEmailBusy(false);
  };

  const saveBackupConfig = async () => {
    setBackupBusy(true);
    try {
      await window.api.backup.saveConfig(backupConfig);
      showToast('Se guardó la configuración de las copias de seguridad.', 'success');
      await loadBackup();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
    setBackupBusy(false);
  };

  const runBackupNow = async () => {
    if (backupConfig.destinations.length === 0) {
      showToast('Primero agregá al menos un destino para las copias de seguridad.', 'warning');
      return;
    }
    setBackupBusy(true);
    try {
      const result = await window.api.backup.runNow();
      if (result.ok) {
        showToast(`Copia de seguridad guardada en ${result.written.length} destino(s)`, 'success');
      } else {
        showToast('Error al crear la copia de seguridad: ' + (result.errors?.[0]?.error || 'error desconocido'), 'error');
      }
      await loadBackup();
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
    setBackupBusy(false);
  };

  const addDestination = () => {
    const path = newDestination.trim();
    if (!path) return;
    if (backupConfig.destinations.includes(path)) {
      showToast('Esta destination es ya en la lista', 'warning');
      return;
    }
    setBackupConfig({
      ...backupConfig,
      destinations: [...backupConfig.destinations, path],
    });
    setNewDestination('');
  };

  const removeDestination = (path) => {
    setBackupConfig({
      ...backupConfig,
      destinations: backupConfig.destinations.filter((d) => d !== path),
    });
  };

  const fmtSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const fmtRelativeTime = (iso) => {
    if (!iso) return 'Nunca';
    const diff = Date.now() - new Date(iso).getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'ahora mismo';
    if (min < 60) return `Hace ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `Hace ${h} h`;
    const d = Math.floor(h / 24);
    if (d < 7) return `Hace ${d} día(s)`;
    return displayDate(iso);
  };

  const saveServerUrl = () => {
    setApiBase(serverUrl.replace(/\/+$/, ''));
    if (confirm('Se guardó la URL del servidor. ¿Volver a cargar la aplicación ahora?')) {
      window.location.reload();
    }
  };

  const changeReminders = async (value) => {
    if (value === '1' && !window.confirm(
      '¿Activar los recordatorios automáticos? Se podrán enviar correos de turnos y seguimientos pendientes, incluidos los vencidos, con la configuración de correo guardada.'
    )) return;
    setSavingReminders(true);
    try {
      const result = await window.api.settings.save({ reminderEnabled: value });
      if (result?.reminderEnabled !== value) throw new Error('El servidor no confirmó el cambio.');
      setSettings((prev) => ({ ...prev, reminderEnabled: value }));
      showToast(value === '1' ? 'Recordatorios activados' : 'Recordatorios desactivados', 'success');
    } catch (e) {
      showToast('No se pudo confirmar el cambio de recordatorios. ' + e.message, 'error', 8000);
    } finally {
      setSavingReminders(false);
    }
  };

  const save = async () => {
    // The switch is saved separately. A stale form must not change it again.
    const { reminderEnabled, ...otherSettings } = settings;
    try {
      await window.api.settings.save(otherSettings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      showToast('No se pudo guardar la configuración. ' + e.message, 'error', 8000);
    }
  };

  const addService = async () => {
    if (!newService.name || !newService.priceHT) return;
    await window.api.services.create({
      ...newService,
      priceHT: parseFloat(newService.priceHT),
      vatRate: parseFloat(newService.vatRate),
    });
    setNewService({ code: '', name: '', priceHT: '', vatRate: 20, accountCode: '706000' });
    window.api.services.list().then(setServices);
  };

  const deleteService = async (id) => {
    if (!confirm('¿Eliminar este servicio?')) return;
    await window.api.services.delete(id);
    window.api.services.list().then(setServices);
  };

  const set = (k, v) => setSettings((prev) => ({ ...prev, [k]: v }));

  return (
    <div>
      <div className="page-header">
        <h2>Configuración</h2>
      </div>

      <div className="card" style={{ background: '#eef2ff' }}>
        <h3 className="mt-2" style={{ marginTop: 0 }}>Servidor (varios equipos)</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Podés usar Colveto en varias computadoras conectadas al mismo servidor.
        </p>

        {localServer && (
          <div className="mb-4" style={{
            padding: 12, background: 'white', borderRadius: 6, fontSize: 13,
          }}>
            {!usesLocalServer ? (
              <strong>Servidor configurado: <code>{activeUrl}</code></strong>
            ) : !localServer.running ? (
              <strong>El servidor local no está activo.</strong>
            ) : (
              <>
                <strong style={{ color: '#166534' }}>● Servidor activo en esta computadora</strong>
                {localServer.addresses.length ? (
                  <>
                    <p>Dejá Colveto abierto. En las otras computadoras, pegá en «URL del servidor» la dirección de la red que comparten y guardá los cambios.</p>
                    {localServer.addresses.map(({ name, url }) => (
                      <div key={url} className="flex-row mt-2" style={{ flexWrap: 'wrap', gap: 10 }}>
                        <span>{name}</span>
                        <code style={{ userSelect: 'all' }}>{url}</code>
                        <button type="button" className="btn" onClick={() => copyAddress(url)}>Copiar dirección</button>
                      </div>
                    ))}
                  </>
                ) : (
                  <p>Sin dirección de red disponible. Conectate por Wi-Fi o cable y volvé a abrir Configuración.</p>
                )}
              </>
            )}
          </div>
        )}

        <div className="form-group">
          <label>URL del servidor</label>
          <input className="input" value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)} />
          <small className="text-light">
            {defaultServerUrl && <>Valor predeterminado: <code>{defaultServerUrl}</code> (el servidor de este PC).</>}
            {' '}Para usar el servidor de otro equipo, ingresá su dirección (por ejemplo, <code>http://192.168.1.10:3737</code>).
          </small>
        </div>
        <div className="flex-row mt-2" style={{ justifyContent: 'flex-end' }}>
          <button className="btn" onClick={() => { setServerUrl(defaultServerUrl); }}>
            Restablecer este PC
          </button>
          <button className="btn btn-primary" onClick={saveServerUrl}>
            Guardar y volver a cargar
          </button>
        </div>
      </div>

      <div className="card" style={{ background: '#f0fdf4' }}>
        <h3 className="mt-2" style={{ marginTop: 0 }}>✉️ Recordatorios automáticos por correo electrónico</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Enviá recordatorios por correo a los propietarios antes de cada turno. Configurá el servidor de correo (SMTP) y activá los recordatorios.
        </p>

        <h4 style={{ margin: '16px 0 8px 0', fontSize: 14 }}>Servidor SMTP (envío de correos)</h4>
        <div className="form-row">
          <div className="form-group">
            <label>Servidor SMTP *</label>
            <input className="input" value={settings.smtpHost || ''}
              onChange={(e) => set('smtpHost', e.target.value)}
              placeholder="ex : smtp.gmail.com, smtp.orange.fr, ssl0.ovh.net" />
          </div>
          <div className="form-group">
            <label>Puerto</label>
            <input className="input" type="number" value={settings.smtpPort || '587'}
              onChange={(e) => set('smtpPort', e.target.value)}
              placeholder="587 (TLS) o 465 (SSL)" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Conexión segura</label>
            <select className="select" value={settings.smtpSecure || '0'}
              onChange={(e) => set('smtpSecure', e.target.value)}>
              <option value="0">STARTTLS (port 587)</option>
              <option value="1">SSL/TLS (port 465)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Usuario (correo electrónico)</label>
            <input className="input" value={settings.smtpUser || ''}
              onChange={(e) => set('smtpUser', e.target.value)}
              placeholder="cabinet@example.fr" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Contraseña</label>
            <input className="input" type="password" value={settings.smtpPass || ''}
              onChange={(e) => set('smtpPass', e.target.value)}
              placeholder="••••••••" />
            <small className="text-light">
              Para Gmail, creá una contraseña de aplicación en tu cuenta de Google → Seguridad → Contraseñas de aplicaciones.
            </small>
          </div>
          <div className="form-group">
            <label>Correo del remitente (visible)</label>
            <input className="input" value={settings.smtpFromEmail || ''}
              onChange={(e) => set('smtpFromEmail', e.target.value)}
              placeholder="cabinet@example.fr" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Nombre del remitente (visible)</label>
            <input className="input" value={settings.smtpFromName || ''}
              onChange={(e) => set('smtpFromName', e.target.value)}
              placeholder="Clínica Colveto" />
          </div>
        </div>

        <div className="flex-row mt-2" style={{ alignItems: 'flex-end', gap: 8 }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Dirección para test</label>
            <input className="input" value={testEmailRecipient}
              onChange={(e) => setTestEmailRecipient(e.target.value)}
              placeholder={settings.smtpFromEmail || 'votre-email@example.fr'} />
          </div>
          <button className="btn" disabled={emailBusy || !settings.smtpHost} onClick={sendTestEmail}>
            {emailBusy ? 'Enviando…' : '📧 Enviar un correo electrónico de prueba'}
          </button>
        </div>

        <h4 style={{ margin: '24px 0 8px 0', fontSize: 14 }}>Configuración de los recordatorios</h4>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="reminderEnabled">Activar los recordatorios automáticos</label>
            <select id="reminderEnabled" className="select" value={settingsReady ? settings.reminderEnabled || '0' : ''}
              disabled={!settingsReady || savingReminders}
              onChange={(e) => changeReminders(e.target.value)}>
              {!settingsReady && <option value="">Sin cargar</option>}
              <option value="1">Sí</option>
              <option value="0">No</option>
            </select>
            <small role="status" className="text-light">
              {savingReminders ? 'Guardando…' : 'Esta opción se guarda automáticamente. Incluye turnos y vacunaciones.'}
            </small>
          </div>
          <div className="form-group">
            <label>Anticipación para los turnos (en horas)</label>
            <input className="input" type="number" min="1" max="168"
              value={settings.reminderHoursBefore || '24'}
              onChange={(e) => set('reminderHoursBefore', e.target.value)} />
            <small className="text-light">Standard : 24 (día anterior). Máximo : 168 (una semana).</small>
          </div>
        </div>

        <div className="form-group mt-2">
          <label>Dirección pública del servidor para confirmar y cancelar turnos</label>
          <input className="input" value={settings.publicBaseUrl || ''}
            onChange={(e) => set('publicBaseUrl', e.target.value)}
            placeholder="Ej.: https://turnos.miclinica.com.ar — Dejá el campo vacío para desactivar los enlaces" />
          <small className="text-light">
            ⚠ Para que los clientes puedan confirmar el turno desde su casa, el servidor debe ser accesible desde internet. Sin una URL pública, el correo solo incluirá el recordatorio, sin enlaces. Podés usar Tailscale, Cloudflare Tunnel o un dominio que apunte a tu IP pública.
          </small>
        </div>

        <h4 style={{ margin: '24px 0 8px 0', fontSize: 14 }}>📌 Plantilla de correo electrónico para recordatorios de seguimiento (vacunación, control…)</h4>
        <p className="text-light" style={{ fontSize: 12, marginTop: 0 }}>
          Variables : <code>{'{{ownerFirstName}}'}</code>, <code>{'{{patientName}}'}</code>,
          <code>{'{{title}}'}</code>, <code>{'{{notes}}'}</code>, <code>{'{{type}}'}</code>,
          <code>{'{{cabinetName}}'}</code>, <code>{'{{cabinetPhone}}'}</code>.
        </p>
        <div className="form-group">
          <label>Asunto (recordatorio de seguimiento)</label>
          <input className="input" value={settings.followUpEmailSubject || ''}
            onChange={(e) => set('followUpEmailSubject', e.target.value)}
            placeholder="Recordatorio para {{patientName}} : {{title}}" />
        </div>
        <div className="form-group mt-2">
          <label>Corps (recordatorio de seguimiento)</label>
          <textarea className="textarea" value={settings.followUpEmailBody || ''}
            onChange={(e) => set('followUpEmailBody', e.target.value)}
            rows={8}
            placeholder="Dejá el campo vacío para usar la plantilla predeterminada" />
        </div>

        <h4 style={{ margin: '24px 0 8px 0', fontSize: 14 }}>📩 Plantilla de correo electrónico para recordatorios de Turno</h4>
        <p className="text-light" style={{ fontSize: 12, marginTop: 0 }}>
          Variables disponibles: <code>{'{{ownerFirstName}}'}</code>, <code>{'{{ownerLastName}}'}</code>,
          <code>{'{{patientName}}'}</code>, <code>{'{{date}}'}</code>, <code>{'{{dayName}}'}</code>,
          <code>{'{{time}}'}</code>, <code>{'{{type}}'}</code>, <code>{'{{cabinetName}}'}</code>,
          <code>{'{{cabinetPhone}}'}</code>, <code>{'{{confirmUrl}}'}</code>, <code>{'{{cancelUrl}}'}</code>. Usá <code>{'{{#confirmUrl}}'}…{'{{/confirmUrl}}'}</code> para mostrar un bloque solo cuando esté configurada la URL de confirmación.
        </p>
        <div className="form-group">
          <label>Asunto del correo electrónico</label>
          <input className="input" value={settings.reminderEmailSubject || ''}
            onChange={(e) => set('reminderEmailSubject', e.target.value)}
            placeholder="Recordatorio de turno en {{cabinetName}} para el {{dayName}} {{date}}" />
        </div>
        <div className="form-group mt-2">
          <label>Cuerpo del correo</label>
          <textarea className="textarea" value={settings.reminderEmailBody || ''}
            onChange={(e) => set('reminderEmailBody', e.target.value)}
            rows={12}
            placeholder="Dejá el campo vacío para usar la plantilla predeterminada" />
          <small className="text-light">
            Si dejás este campo vacío, se usará la plantilla predeterminada.
          </small>
        </div>

        <h4 style={{ margin: '24px 0 8px 0', fontSize: 14 }}>🧾 Plantilla de correo electrónico para enviar facturas</h4>
        <p className="text-light" style={{ fontSize: 12, marginTop: 0 }}>
          Variables : <code>{'{{ownerFirstName}}'}</code>, <code>{'{{ownerLastName}}'}</code>,
          <code>{'{{patientName}}'}</code>, <code>{'{{invoiceNumber}}'}</code>,
          <code>{'{{invoiceDate}}'}</code>, <code>{'{{dueDate}}'}</code>,
          <code>{'{{invoiceTotal}}'}</code>, <code>{'{{invoiceTotalHT}}'}</code>,
          <code>{'{{cabinetName}}'}</code>, <code>{'{{cabinetPhone}}'}</code>,
          <code>{'{{clinicIban}}'}</code>, <code>{'{{clinicBic}}'}</code>. También podés editar el asunto y el cuerpo de cada correo antes de enviarlo.
        </p>
        <div className="form-group">
          <label>Asunto del correo electrónico</label>
          <input className="input" value={settings.invoiceEmailSubject || ''}
            onChange={(e) => set('invoiceEmailSubject', e.target.value)}
            placeholder="Tu factura {{invoiceNumber}} — {{cabinetName}}" />
        </div>
        <div className="form-group mt-2">
          <label>Cuerpo del correo</label>
          <textarea className="textarea" value={settings.invoiceEmailBody || ''}
            onChange={(e) => set('invoiceEmailBody', e.target.value)}
            rows={12}
            placeholder="Dejá el campo vacío para usar la plantilla predeterminada" />
          <small className="text-light">
            La factura en PDF se adjunta automáticamente al correo.
          </small>
        </div>

        <h4 style={{ margin: '24px 0 8px 0', fontSize: 14 }}>📋 Plantilla de correo electrónico para enviar informes de consulta</h4>
        <p className="text-light" style={{ fontSize: 12, marginTop: 0 }}>
          Variables : <code>{'{{patientName}}'}</code>, <code>{'{{ownerFirstName}}'}</code>, <code>{'{{ownerLastName}}'}</code>,
          <code>{'{{recordDate}}'}</code>, <code>{'{{recordType}}'}</code>, <code>{'{{recordTitle}}'}</code>,
          <code>{'{{cabinetName}}'}</code>, <code>{'{{cabinetPhone}}'}</code>.
        </p>
        <div className="form-group">
          <label>Asunto del correo electrónico</label>
          <input className="input" value={settings.medicalRecordEmailSubject || ''}
            onChange={(e) => set('medicalRecordEmailSubject', e.target.value)}
            placeholder="Informe del {{recordDate}} para {{patientName}} — {{cabinetName}}" />
        </div>
        <div className="form-group mt-2">
          <label>Cuerpo del correo</label>
          <textarea className="textarea" value={settings.medicalRecordEmailBody || ''}
            onChange={(e) => set('medicalRecordEmailBody', e.target.value)}
            rows={10}
            placeholder="Dejá el campo vacío para usar la plantilla predeterminada" />
          <small className="text-light">
            El informe en PDF se adjunta automáticamente con los datos del paciente y el detalle de la prestación.
          </small>
        </div>

        <h4 style={{ margin: '24px 0 8px 0', fontSize: 14 }}>🐾 Plantilla de correo electrónico para enviar historias clínicas</h4>
        <p className="text-light" style={{ fontSize: 12, marginTop: 0 }}>
          Variables : <code>{'{{patientName}}'}</code>, <code>{'{{patientSpecies}}'}</code>,
          <code>{'{{ownerFirstName}}'}</code>, <code>{'{{ownerLastName}}'}</code>,
          <code>{'{{cabinetName}}'}</code>, <code>{'{{cabinetPhone}}'}</code>,
          <code>{'{{cabinetEmail}}'}</code>.
        </p>
        <div className="form-group">
          <label>Asunto del correo electrónico</label>
          <input className="input" value={settings.patientRecordEmailSubject || ''}
            onChange={(e) => set('patientRecordEmailSubject', e.target.value)}
            placeholder="Historia clínica de {{patientName}} — {{cabinetName}}" />
        </div>
        <div className="form-group mt-2">
          <label>Cuerpo del correo</label>
          <textarea className="textarea" value={settings.patientRecordEmailBody || ''}
            onChange={(e) => set('patientRecordEmailBody', e.target.value)}
            rows={12}
            placeholder="Dejá el campo vacío para usar la plantilla predeterminada" />
          <small className="text-light">
            La historia clínica completa en PDF se adjunta automáticamente al correo.
          </small>
        </div>

        <h4 style={{ margin: '24px 0 8px 0', fontSize: 14 }}>🔬 Plantilla de correo electrónico para enviar análisis</h4>
        <p className="text-light" style={{ fontSize: 12, marginTop: 0 }}>
          Variables : <code>{'{{patientName}}'}</code>, <code>{'{{ownerFirstName}}'}</code>, <code>{'{{ownerLastName}}'}</code>,
          <code>{'{{runDate}}'}</code>, <code>{'{{instrument}}'}</code>,
          <code>{'{{cabinetName}}'}</code>, <code>{'{{cabinetPhone}}'}</code>.
        </p>
        <div className="form-group">
          <label>Asunto del correo electrónico</label>
          <input className="input" value={settings.labResultEmailSubject || ''}
            onChange={(e) => set('labResultEmailSubject', e.target.value)}
            placeholder="Resultados de análisis de {{patientName}} — {{cabinetName}}" />
        </div>
        <div className="form-group mt-2">
          <label>Cuerpo del correo</label>
          <textarea className="textarea" value={settings.labResultEmailBody || ''}
            onChange={(e) => set('labResultEmailBody', e.target.value)}
            rows={10}
            placeholder="Dejá el campo vacío para usar la plantilla predeterminada" />
          <small className="text-light">
            El informe del laboratorio en PDF se adjunta automáticamente al correo.
          </small>
        </div>
      </div>


      <div className="card">
        <h3 className="mt-2">📅 Horarios de la clínica</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Este horario determina qué horas se muestran en la agenda. Los turnos fuera de ese horario siguen visibles. Si elegís solo las horas de atención, la agenda ocupa menos espacio.
        </p>
        <div className="form-row cols-3">
          <div className="form-group">
            <label>Hora de apertura</label>
            <input className="input" type="number" min="0" max="23"
              value={settings.cabinetOpenHour || '9'}
              onChange={(e) => set('cabinetOpenHour', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Hora de cierre</label>
            <input className="input" type="number" min="1" max="24"
              value={settings.cabinetCloseHour || '18'}
              onChange={(e) => set('cabinetCloseHour', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Intervalo (min)</label>
            <select className="select" value={settings.cabinetSlotMinutes || '15'}
              onChange={(e) => set('cabinetSlotMinutes', e.target.value)}>
              <option value="15">15 minutos</option>
              <option value="20">20 minutos</option>
              <option value="30">30 minutos</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="mt-2">🌐 Reserva de turnos online</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Configuración de la página pública de reserva de turnos.
        </p>
        {publicAccess && (
          <div className="form-group" style={{ background: '#f0f9ff', padding: 12, borderRadius: 8 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
              <input type="checkbox" checked={settings.publicAccessEnabled === '1'}
                onChange={(e) => set('publicAccessEnabled', e.target.checked ? '1' : '0')} />
              Activar la reserva pública de turnos por internet
            </label>
            <small className="text-light">
              Abre el puerto {publicAccess.port} de este equipo para la página de turnos y los enlaces de los correos. Las historias clínicas y la aplicación permanecen privadas. Consultá docs/TURNOS-EN-LINEA.md para publicar el servicio en internet. Guardá y reiniciá Colveto.{' '}
              <strong>État actual : {publicAccess.running ? 'actif' : 'inactif'}.</strong>
            </small>
          </div>
        )}
        <div className="form-group">
          <label>Anticipación mínima para reservar (horas)</label>
          <input className="input" type="number" min="0" max="720" step="0.5"
            value={settings.publicBookingMinAdvanceHours || '1'}
            onChange={(e) => set('publicBookingMinAdvanceHours', e.target.value)}
            style={{ maxWidth: 160 }} />
          <small className="text-light">
            La página de reservas oculta los turnos que no cumplen la anticipación mínima. El valor inicial es 1 hora. Usá 0 para permitir reservas hasta último momento o 24 para exigir un día de anticipación.
          </small>
        </div>
      </div>

      <div className="card">
        <h3 className="mt-2">🏷️ Tipos de turno</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Cada tipo de turno tiene un color y una duración que se aplica automáticamente en la agenda. La columna <strong>«En línea»</strong> controla
          los motivos que aparecen en la página pública de turnos. <strong>«Orden»</strong> determina en qué orden se muestran, de menor a mayor.
        </p>
        <p className="text-light" style={{ marginTop: 0 }}>
          La columna <strong>« Derivados »</strong> indica los motivos que puede elegir un cliente marcado como «Derivado por un veterinario», tanto en la agenda como en la reserva online. Así se evita que un paciente derivado reserve una consulta general.
          {referredIds().length === 0 && (
            <strong> Si no marcás ninguna casilla, la restricción queda desactivada.</strong>
          )}
        </p>
        <table className="table">
          <thead>
            <tr><th>Color</th><th>Nombre</th><th>Duración (min)</th><th>Orden</th><th>En línea</th><th>Derivados</th><th></th></tr>
          </thead>
          <tbody>
            {apptTypes.map((t) => (
              <tr key={t.id}>
                <td>
                  <input type="color" value={t.color}
                    onChange={(e) => updateApptType(t.id, { color: e.target.value })}
                    style={{ width: 40, height: 30, border: 'none', cursor: 'pointer' }} />
                </td>
                <td>
                  <input className="input" defaultValue={t.name}
                    onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== t.name && updateApptType(t.id, { name: e.target.value.trim() })} />
                </td>
                <td>
                  <input className="input" type="number" defaultValue={t.defaultDuration}
                    onBlur={(e) => parseInt(e.target.value, 10) !== t.defaultDuration && updateApptType(t.id, { defaultDuration: parseInt(e.target.value, 10) })}
                    style={{ width: 80 }} />
                </td>
                <td>
                  <input className="input" type="number" defaultValue={t.sortOrder}
                    onBlur={(e) => (parseInt(e.target.value, 10) || 0) !== t.sortOrder && updateApptType(t.id, { sortOrder: parseInt(e.target.value, 10) || 0 })}
                    style={{ width: 70 }} />
                </td>
                <td className="text-center">
                  <input type="checkbox" checked={isBookable(t.id)}
                    onChange={() => toggleBookable(t.id)}
                    title="Proposer este motif sobre la page de Reserva de turnos online"
                    style={{ width: 18, height: 18, cursor: 'pointer' }} />
                </td>
                <td className="text-center">
                  <input type="checkbox" checked={isReferredAllowed(t.id)}
                    onChange={() => toggleReferredAllowed(t.id)}
                    title="Permitir este motivo a los clientes derivados por un veterinario"
                    style={{ width: 18, height: 18, cursor: 'pointer' }} />
                </td>
                <td className="text-right">
                  <button className="btn btn-sm btn-danger" onClick={() => deleteApptType(t.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
            <tr style={{ background: '#f9fafb' }}>
              <td>
                <input type="color" value={newType.color}
                  onChange={(e) => setNewType({ ...newType, color: e.target.value })}
                  style={{ width: 40, height: 30, border: 'none', cursor: 'pointer' }} />
              </td>
              <td>
                <input className="input" placeholder="Nombre (ej.: teleconsulta)" value={newType.name}
                  onChange={(e) => setNewType({ ...newType, name: e.target.value })} />
              </td>
              <td>
                <input className="input" type="number" value={newType.defaultDuration}
                  onChange={(e) => setNewType({ ...newType, defaultDuration: e.target.value })}
                  style={{ width: 80 }} />
              </td>
              <td></td>
              <td></td>
              <td></td>
              <td><button className="btn btn-sm btn-primary" onClick={addApptType}>+ Agregar</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 className="mt-2">Clínica</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Nombre de la clínica</label>
            <input className="input" value={settings.clinicName || ''}
              onChange={(e) => set('clinicName', e.target.value)} />
          </div>
          <div className="form-group">
            <label>N.º de empresa (RCS / SIRET)</label>
            <input className="input" value={settings.clinicSiret || ''}
              onChange={(e) => set('clinicSiret', e.target.value)} />
          </div>
        </div>
        <div className="form-row cols-1">
          <div className="form-group">
            <label>Dirección</label>
            <input className="input" value={settings.clinicAddress || ''}
              onChange={(e) => set('clinicAddress', e.target.value)} />
          </div>
        </div>
        <div className="form-row cols-3">
          <div className="form-group">
            <label>Código postal</label>
            <input className="input" value={settings.clinicPostalCode || ''}
              onChange={(e) => set('clinicPostalCode', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Ciudad</label>
            <input className="input" value={settings.clinicCity || ''}
              onChange={(e) => set('clinicCity', e.target.value)} />
          </div>
          <div className="form-group">
            <label>N.º de IVA</label>
            <input className="input" value={settings.clinicVatNumber || ''}
              onChange={(e) => set('clinicVatNumber', e.target.value)} />
          </div>
        </div>
        <div className="form-row cols-3">
          <div className="form-group">
            <label>Teléfono</label>
            <input className="input" value={settings.clinicPhone || ''}
              onChange={(e) => set('clinicPhone', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Correo electrónico</label>
            <input className="input" type="email" value={settings.clinicEmail || ''}
              onChange={(e) => set('clinicEmail', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Sitio web</label>
            <input className="input" value={settings.clinicWebsite || ''}
              onChange={(e) => set('clinicWebsite', e.target.value)}
              placeholder="https://www.moncabinet.lu" />
          </div>
        </div>
        <div className="form-group">
          <label>Firma de los correos</label>
          <textarea className="input" rows={4} value={settings.emailSignature || ''}
            onChange={(e) => set('emailSignature', e.target.value)}
            placeholder={'Dejar en blanco para: Nombre de la clínica, sitio web y teléfono.'} />
        </div>
      </div>

      <div className="card">
        <h3 className="mt-2">Facturación</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Prefijo de factura</label>
            <input className="input" value={settings.invoicePrefix || ''}
              onChange={(e) => set('invoicePrefix', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Próximo número</label>
            <input className="input" type="number" value={settings.invoiceCounter || '1'}
              onChange={(e) => set('invoiceCounter', e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label>Correo para la copia contable de facturas pagadas</label>
          <input className="input" type="email" value={settings.invoiceCopyEmail || ''}
            onChange={(e) => set('invoiceCopyEmail', e.target.value)}
            placeholder="Correo del estudio contable. Dejá el campo vacío para desactivar." />
          <small className="text-light">Cuando marcás una factura como pagada, se envía una copia en PDF a esa dirección.</small>
        </div>
      </div>

      <UpdatesCard settings={settings} set={set} />

      <div className="card">
        <h3 className="mt-2" style={{ marginTop: 0 }}>📜 Condiciones de uso</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          {settings.termsAcceptedAt
            ? <>Aceptadas el {displayDate(settings.termsAcceptedAt)}{settings.termsAcceptedBy ? ` por ${settings.termsAcceptedBy}` : ''}.</>
            : 'Pendientes de aceptación.'}
        </p>
        <TermsText />
      </div>

      <DataExportCard showToast={showToast} />

      <div className="card">
        <h3 className="mt-2">📥 Importar datos</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Importá clientes y animales desde Excel o CSV. Podés ver una vista previa, evitar duplicados y deshacer la importación.
        </p>
        <a className="btn btn-primary" href="#/import">Abrir el assistant de importación</a>
      </div>

      <div className="card">
        <h3 className="mt-2">🇧🇪 VAMREG — antibiotiques (Belgique)</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Las clínicas belgas con depósito veterinario pueden declarar automáticamente los antibióticos recibidos y dispensados en VAMREG. Esta opción está desactivada de forma predeterminada.
        </p>
        <a className="btn btn-primary" href="#/vamreg">Configurar VAMREG</a>
      </div>

      <div className="card">
        <h3 className="mt-2">Contabilidad Sage</h3>
        <div className="form-row cols-3">
          <div className="form-group">
            <label>Código de diario</label>
            <input className="input" value={settings.sageJournalCode || ''}
              onChange={(e) => set('sageJournalCode', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Cuenta de IVA cobrado</label>
            <input className="input" value={settings.sageVatAccount || ''}
              onChange={(e) => set('sageVatAccount', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Cuenta de clientes</label>
            <input className="input" value={settings.sageClientAccount || ''}
              onChange={(e) => set('sageClientAccount', e.target.value)} />
          </div>
        </div>
      </div>

      <div className="flex-row mb-4" style={{ justifyContent: 'flex-end' }}>
        {saved && <span style={{ color: 'var(--success)' }}>✓ Guardado</span>}
        <button className="btn btn-primary" disabled={!settingsReady || savingReminders} onClick={save}>Guardar configuración</button>
      </div>

      <div className="card" style={{ background: '#fefce8' }}>
        <h3 className="mt-2" style={{ marginTop: 0 }}>💾 Copia de seguridad de la base de datos</h3>
        <p className="text-light" style={{ marginTop: 0 }}>
          Copias automáticas de pacientes, propietarios, turnos y facturas. Elegí uno o varios destinos (memoria USB, iCloud Drive, OneDrive…).
        </p>

        <div className="form-row">
          <div className="form-group">
            <label>Activar copias automáticas</label>
            <select className="select" value={backupConfig.enabled ? '1' : '0'}
              onChange={(e) => setBackupConfig({ ...backupConfig, enabled: e.target.value === '1' })}>
              <option value="1">Sí</option>
              <option value="0">No</option>
            </select>
          </div>
          <div className="form-group">
            <label>Hora de la copia diaria</label>
            <input className="input" type="time" value={backupConfig.time}
              onChange={(e) => setBackupConfig({ ...backupConfig, time: e.target.value })} />
          </div>
        </div>

        <div className="form-group mt-2">
          <label>Destinos de las copias de seguridad</label>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input className="input" value={newDestination}
              onChange={(e) => setNewDestination(e.target.value)}
              placeholder="Ex : E:\Sauvegarde   ou   C:\Users\VotreNom\iCloudDrive\Clínica"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addDestination(); } }} />
            <button className="btn btn-primary" onClick={addDestination} type="button">+ Agregar</button>
          </div>
          <small className="text-light">
            Para usar una memoria USB, conectala y buscá la letra de la unidad en el Explorador de archivos (por ejemplo, <code>E:</code>). Para iCloud Drive, el Ruta es habituellement <code>C:\Users\VotreNom\iCloudDrive</code>.
          </small>

          {backupConfig.destinations.length === 0 ? (
            <div className="empty-state" style={{ padding: 16 }}>No hay ningún destino configurado.</div>
          ) : (
            <table className="table" style={{ background: 'white', marginTop: 8 }}>
              <thead>
                <tr><th>Ruta</th><th></th></tr>
              </thead>
              <tbody>
                {backupConfig.destinations.map((d) => (
                  <tr key={d}>
                    <td><code>{d}</code></td>
                    <td className="text-right">
                      <button className="btn btn-sm btn-danger" type="button"
                        onClick={() => removeDestination(d)}>Quitar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex-row mt-4" style={{ justifyContent: 'space-between' }}>
          <div className="text-light" style={{ fontSize: 13 }}>
            <strong>Última copia de seguridad : </strong>
            {backupStatus?.lastBackupAt ? (
              <>
                {fmtRelativeTime(backupStatus.lastBackupAt)}
                {backupStatus.lastBackupResult?.ok === false && (
                  <span style={{ color: 'var(--danger)' }}> ⚠ Error</span>
                )}
              </>
            ) : 'Nunca'}
          </div>
          <div className="flex-row">
            <button className="btn" onClick={runBackupNow} disabled={backupBusy}>
              {backupBusy ? 'En proceso…' : '💾 Guardar ahora'}
            </button>
            <button className="btn btn-primary" onClick={saveBackupConfig} disabled={backupBusy}>
              Guardar la config
            </button>
          </div>
        </div>

        {backupList.length > 0 && (
          <div className="mt-4">
            <strong style={{ fontSize: 13 }}>Historial de los copias de seguridad ({backupList.length})</strong>
            <table className="table" style={{ background: 'white', marginTop: 8, fontSize: 13 }}>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Destino</th>
                  <th>Tamaño</th>
                  <th>Archivo</th>
                </tr>
              </thead>
              <tbody>
                {backupList.slice(0, 10).map((b) => (
                  <tr key={b.path}>
                    <td>{new Date(b.createdAt).toLocaleString('es-AR')}</td>
                    <td><code style={{ fontSize: 11 }}>{b.destination}</code></td>
                    <td>{fmtSize(b.size)}</td>
                    <td style={{ fontSize: 11 }}><code>{b.filename}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {backupList.length > 10 && (
              <small className="text-light">… y {backupList.length - 10} copia(s) de seguridad anteriores.</small>
            )}
            <small className="text-light" style={{ display: 'block', marginTop: 8 }}>
              Se conservan las últimas 30 copias diarias y una por mes durante 5 años. Las anteriores se eliminan automáticamente.
            </small>
          </div>
        )}

        <div className="mt-4" style={{
          padding: 12, background: '#eff6ff', borderRadius: 6, fontSize: 12,
        }}>
          <strong>¿Cómo restauro una copia de seguridad?</strong>
          <ol style={{ marginBottom: 0 }}>
            <li>Cerrá la aplicación por completo</li>
            <li>Recupera el archivo <code>.db</code> de la Copia de seguridad voulue (sobre la clave USB o en iCloud)</li>
            <li>Abrí la carpeta de datos de Colveto ES.
              <br />En Windows, presioná Windows + R y escribí <code>%APPDATA%\Colveto ES</code>
              <br />En Mac, abrí Finder → Ir → Ir a la carpeta y escribí <code>~/Library/Application Support/Colveto ES</code>
              <br />Servidor (VPS) : <code>/var/lib/vet-clinic</code></li>
            <li>Cambiá el nombre del archivo <code>vet-clinic.db</code> existente a <code>vet-clinic.db.old</code></li>
            <li>Copiá el archivo de la copia de seguridad en esta carpeta y cambiale el nombre a <code>vet-clinic.db</code></li>
            <li>Volvé a abrir la aplicación</li>
          </ol>
        </div>
      </div>

      <div className="card">
        <h3 className="mt-2">Catalogo de servicios</h3>
        <table className="table">
          <thead>
            <tr><th>Código</th><th>Nombre</th><th>Precio sin IVA</th><th>IVA</th><th>Cuenta</th><th></th></tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id}>
                <td>{s.code || '—'}</td>
                <td>{s.name}</td>
                <td>{s.priceHT.toFixed(2)} $</td>
                <td>{s.vatRate} %</td>
                <td>{s.accountCode}</td>
                <td className="text-right">
                  <button className="btn btn-sm btn-danger" onClick={() => deleteService(s.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
            <tr style={{ background: '#f9fafb' }}>
              <td><input className="input" placeholder="Code" value={newService.code}
                onChange={(e) => setNewService({ ...newService, code: e.target.value })} /></td>
              <td><input className="input" placeholder="Nombre del service *" value={newService.name}
                onChange={(e) => setNewService({ ...newService, name: e.target.value })} /></td>
              <td><input className="input" type="number" step="0.01" placeholder="0.00" value={newService.priceHT}
                onChange={(e) => setNewService({ ...newService, priceHT: e.target.value })} /></td>
              <td><input className="input" type="number" step="0.1" value={newService.vatRate}
                onChange={(e) => setNewService({ ...newService, vatRate: e.target.value })} /></td>
              <td><input className="input" value={newService.accountCode}
                onChange={(e) => setNewService({ ...newService, accountCode: e.target.value })} /></td>
              <td><button className="btn btn-sm btn-primary" onClick={addService}>+ Agregar</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Export complet des données du cabinet : JSON (tout) ou CSV (une table).
function DataExportCard({ showToast }) {
  const [data, setData] = useState(null);
  const [table, setTable] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const d = await window.api.dataExport.all();
      setData(d);
      setTable(Object.keys(d.tables)[0] || '');
      return d;
    } catch (e) {
      showToast('Exportación no se puede : ' + e.message, 'error');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const downloadJSON = async () => {
    const d = data || await load();
    if (d) window.api.dataExport.downloadJSON(d);
  };
  const downloadClientsAnimals = async () => {
    const d = data || await load();
    if (d) window.api.dataExport.downloadClientsAnimalsCSV(d);
  };

  return (
    <div className="card">
      <h3 className="mt-2">📤 Exportar los datos</h3>
      <p className="text-light" style={{ marginTop: 0 }}>
        Exportá los datos de la clínica (clientes, animales, historias clínicas, turnos, facturas e inventario) en un formato que podés leer sin Colveto. Se excluyen las contraseñas y claves secretas. Las radiografías, fotos y otros adjuntos permanecen en la carpeta de datos del servidor.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={downloadJSON} disabled={loading}>
          {loading ? 'Preparación…' : 'Todo descargar (JSON)'}
        </button>
        <button className="btn" onClick={downloadClientsAnimals} disabled={loading}
          title="Un archivo con una fila por animal. Podés volver a importarlo en otra instalación de Colveto.">
          Clientes y animales (CSV)
        </button>
        {!data ? (
          <button className="btn btn-secondary" onClick={load} disabled={loading}>Exportar una table en CSV…</button>
        ) : (
          <>
            <select className="input" style={{ width: 'auto' }} value={table} onChange={(e) => setTable(e.target.value)}>
              {Object.entries(data.tables).map(([name, rows]) => (
                <option key={name} value={name}>{name} ({rows.length})</option>
              ))}
            </select>
            <button className="btn btn-secondary" onClick={() => window.api.dataExport.downloadCSV(data, table)} disabled={!table}>
              Descargar en CSV
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// Mises à jour automatiques (application de bureau uniquement).
function UpdatesCard({ settings, set }) {
  const [st, setSt] = useUpdateState();
  const [busy, setBusy] = useState(false);
  if (!st) return null;
  const check = async () => {
    setBusy(true);
    try { setSt(await window.electronApi.checkForUpdates()); } finally { setBusy(false); }
  };
  const label = {
    idle: '', checking: 'Buscando…', 'up-to-date': 'Tenés la última versión.',
    available: `Versión ${st.latest} disponible.`, downloading: `Téléchargement de la versión ${st.latest}…`,
    ready: `Versión ${st.latest} lista para instalar (ver el aviso superior).`,
    unconfigured: 'Las actualizaciones no están configuradas en esta versión.', error: `Error : ${st.error}`,
  }[st.status] || '';
  return (
    <div className="card">
      <h3 className="mt-2" style={{ marginTop: 0 }}>🔄 Actualizaciones</h3>
      <p className="text-light" style={{ marginTop: 0 }}>
        Versión instalada : <strong>{st.current}</strong>. {label}
      </p>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
        <input type="checkbox" checked={settings.updateCheckEnabled !== '0'}
          onChange={(e) => set('updateCheckEnabled', e.target.checked ? '1' : '0')} />
        Buscar actualizaciones al iniciar la aplicación y cada 6 horas
      </label>
      <small className="text-light" style={{ display: 'block', marginBottom: 10 }}>
        Colveto consulta las versiones publicadas en GitHub sin enviar datos de la clínica.
        {st.platform === 'win32'
          ? ' En Windows, la nueva versión se descarga automáticamente y se instala cuando hacés clic en « Reiniciar e instalar ».'
          : ' En Mac, descargá la nueva versión desde el enlace y arrastrala a la carpeta Aplicaciones.'}
        {' '}Antes de cada instalación se guarda una copia de la base de datos.
      </small>
      <button className="btn" onClick={check} disabled={busy || !st.configured}>
        {busy ? 'Recherche…' : 'Buscar ahora'}
      </button>
    </div>
  );
}
