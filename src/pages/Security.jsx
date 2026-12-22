import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// Reusable TOTP enrollment flow. Calls onDone() once 2FA is active.
export function Enroll2FA({ onDone }) {
  const [step, setStep] = useState('start'); // start | scan | done
  const [data, setData] = useState(null);     // { secret, uri, qr }
  const [code, setCode] = useState('');
  const [backupCodes, setBackupCodes] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const begin = async () => {
    setError(null); setBusy(true);
    try {
      const r = await window.api.twofa.setup();
      setData(r);
      setStep('scan');
    } catch (e) { setError(e.message || 'Error'); }
    setBusy(false);
  };

  const confirm = async (e) => {
    e.preventDefault();
    setError(null); setBusy(true);
    try {
      const r = await window.api.twofa.confirm(code.trim());
      setBackupCodes(r.backupCodes || []);
      setStep('done');
    } catch (e) { setError(e.message || 'Código no válido'); }
    setBusy(false);
  };

  if (step === 'start') {
    return (
      <div>
        <p className="text-light mb-4">
          La autenticación en dos pasos (2FA) suma a tu contraseña un código de un solo uso generado por una aplicación como Google Authenticator o Microsoft Authenticator.
        </p>
        {error && <div className="auth-error" style={{ marginBottom: 12 }}>{error}</div>}
        <button className="btn btn-primary" onClick={begin} disabled={busy}>
          {busy ? '…' : 'Activar autenticación de dos factores'}
        </button>
      </div>
    );
  }

  if (step === 'scan') {
    return (
      <form onSubmit={confirm}>
        <ol style={{ paddingLeft: 18, lineHeight: 1.7 }}>
          <li>Abrí tu aplicación de autenticación.</li>
          <li>Escaneá este código QR o ingresá la clave manualmente.</li>
          <li>Ingresá el código de 6 dígitos que muestra la aplicación para confirmar.</li>
        </ol>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap', margin: '12px 0' }}>
          {data?.qr && <img src={data.qr} alt="QR código 2FA" style={{ width: 180, height: 180, border: '1px solid #e5e7eb', borderRadius: 8 }} />}
          <div>
            <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>Clave manual</div>
            <code style={{ fontSize: '0.95rem', wordBreak: 'break-all' }}>{data?.secret}</code>
          </div>
        </div>
        <div className="form-group" style={{ maxWidth: 220 }}>
          <label>Código a 6 chiffres</label>
          <input className="input" autoFocus value={code} inputMode="numeric" placeholder="123456"
            onChange={(e) => setCode(e.target.value)} required
            style={{ letterSpacing: '0.2em', textAlign: 'center', fontSize: '1.2rem' }} />
        </div>
        {error && <div className="auth-error" style={{ marginBottom: 12 }}>{error}</div>}
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? '…' : 'Confirmar'}</button>
      </form>
    );
  }

  // done — show backup codes
  return (
    <div>
      <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, padding: 12, marginBottom: 12 }}>
        ✅ <strong>Autenticación en dos pasos activada.</strong>
      </div>
      <p className="text-light">
        Guardá los <strong>códigos de recuperación</strong> en un lugar seguro. Cada código se puede usar <strong>una sola vez</strong>
        si perdés el acceso a la aplicación de autenticación. No volverán a mostrarse.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, max-content)', gap: '4px 24px', fontFamily: 'monospace', fontSize: '1rem', margin: '12px 0', padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e5e7eb' }}>
        {backupCodes.map((c) => <span key={c}>{c}</span>)}
      </div>
      <button className="btn btn-secondary" onClick={() => navigator.clipboard?.writeText(backupCodes.join('\n'))}>Copiar los codigos</button>{' '}
      <button className="btn btn-primary" onClick={() => onDone && onDone()}>He anotado mis códigos</button>
    </div>
  );
}

// Full-screen mandatory gate for admins without 2FA.
export function Mandatory2FA() {
  const { refreshUser, logout, user } = useAuth();
  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 560 }}>
        <h1>Se requiere seguridad</h1>
        <p className="text-light mb-4">
          Hola {user?.fullName}. Para continuar, activá la autenticación en dos pasos (2FA) en tu cuenta de <strong>administrador</strong>.
        </p>
        <Enroll2FA onDone={refreshUser} />
        <div style={{ marginTop: 16 }}>
          <button className="btn btn-secondary" onClick={logout}>Cerrar sesión</button>
        </div>
      </div>
    </div>
  );
}

function TwoFactorSection() {
  const { user, refreshUser } = useAuth();
  const [disabling, setDisabling] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const disable = async () => {
    setError(null);
    try {
      await window.api.twofa.disable(password);
      setPassword(''); setDisabling(false);
      await refreshUser();
    } catch (e) { setError(e.message || 'Error'); }
  };

  return (
    <div className="card">
      <h3>Autenticación de dos factores (2FA)</h3>
      {user?.totpEnabled ? (
        <div>
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, padding: 12, marginBottom: 12 }}>
            ✅ La 2FA esta <strong>activada</strong> sobre tu cuenta.
          </div>
          {user.role === 'admin' && (
            <p className="text-light" style={{ fontSize: '0.85rem' }}>
              La autenticación en dos pasos es obligatoria para las cuentas de administrador. Si la desactivás, tendrás que volver a configurarla al iniciar sesión.
            </p>
          )}
          {!disabling ? (
            <button className="btn btn-secondary" onClick={() => setDisabling(true)}>Desactivar autenticación de dos factores</button>
          ) : (
            <div style={{ maxWidth: 320 }}>
              <label style={{ fontSize: '0.78rem' }}>Confirmá con tu contraseña</label>
              <input className="input" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} />
              {error && <div className="auth-error" style={{ margin: '8px 0' }}>{error}</div>}
              <div style={{ marginTop: 8 }}>
                <button className="btn btn-secondary" onClick={() => { setDisabling(false); setError(null); }}>Cancelar</button>{' '}
                <button className="btn btn-primary" onClick={disable} disabled={!password}>Confirmar la desactivación</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <Enroll2FA onDone={refreshUser} />
      )}
    </div>
  );
}

function LoginJournal() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    window.api.security.loginEvents(200).then(setEvents).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="card">
      <h3>Registro de accesos</h3>
      <p className="text-light" style={{ fontSize: '0.85rem', marginBottom: 12 }}>
        Últimos 200 intentos de inicio de sesión, exitosos y fallidos.
      </p>
      {error && <div className="auth-error">{error}</div>}
      {!events ? <div className="empty-state">Cargando…</div> : events.length === 0 ? (
        <div className="empty-state">Sin eventos registrados.</div>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Fecha</th><th>Usuario</th><th>Resultado</th><th>Détail</th><th>IP</th></tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(e.createdAt)}</td>
                <td>{e.username || '—'}</td>
                <td style={{ color: e.success ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
                  {e.success ? 'Correcto' : 'Error'}
                </td>
                <td style={{ color: '#6b7280' }}>{e.reason || '—'}</td>
                <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{e.ip || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function Security() {
  const { user } = useAuth();
  return (
    <div>
      <div className="page-header"><h2>Seguridad</h2></div>
      <TwoFactorSection />
      {user?.role === 'admin' && <LoginJournal />}
    </div>
  );
}
