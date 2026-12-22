import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { TermsText, TermsCheckbox, TERMS_VERSION } from '../components/TermsOfUse.jsx';

// Application de bureau : chaque PC a son propre serveur intégré. Sur le 2e PC
// d'un cabinet, il faut rejoindre le serveur principal, pas créer un second
// cabinet (sinon rendez-vous et factures se retrouvent dans deux bases).
const isDesktop = typeof window !== 'undefined' && !!window.electronApi;

function Logo() {
  return (
    <div className="auth-logo">
      <img
        src="colveto-logo.png"
        alt="Colveto"
        onError={(e) => { e.currentTarget.src = 'colveto-logo.svg'; }}
        style={{ width: 96, height: 96, objectFit: 'contain' }}
      />
    </div>
  );
}

export default function FirstRun() {
  const [mode, setMode] = useState(isDesktop ? 'choose' : 'new');

  if (mode === 'choose') {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ maxWidth: 520 }}>
          <Logo />
          <h1>Bienvenido a Colveto</h1>
          <p className="text-light text-center mb-4">¿Cómo vas a usar este equipo?</p>
          <button className="btn btn-primary" onClick={() => setMode('new')}
            style={{ width: '100%', justifyContent: 'center', padding: '14px 16px' }}>
            Crear una clínica para usar Colveto por primera vez
          </button>
          <button className="btn" onClick={() => setMode('join')}
            style={{ width: '100%', justifyContent: 'center', padding: '14px 16px', marginTop: 10 }}>
            Conectarse a una clínica que ya usa Colveto en otro equipo
          </button>
        </div>
      </div>
    );
  }
  if (mode === 'join') return <JoinServer onBack={() => setMode('choose')} />;
  return <NewClinic onBack={isDesktop ? () => setMode('choose') : null} />;
}

function JoinServer({ onBack }) {
  const { reconfigureServer } = useAuth();
  const [url, setUrl] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const join = async (e) => {
    e.preventDefault();
    setError(null);
    let cleaned = url.trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(cleaned)) cleaned = 'http://' + cleaned;
    if (/^http:\/\/[^/:]+$/i.test(cleaned)) cleaned += ':3737';
    setBusy(true);
    try {
      const ping = await fetch(`${cleaned}/api/ping`).catch(() => null);
      if (!ping || !ping.ok) throw new Error('El servidor de Colveto no responde. Revisá la dirección y comprobá que la computadora principal esté encendida.');
      const r = await fetch(`${cleaned}/api/auth/has-any-user`).then((x) => x.json());
      if (!r.hasAny) throw new Error('Primero configurá la clínica en la computadora principal.');
      await reconfigureServer(cleaned);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={join} style={{ maxWidth: 520 }}>
        <Logo />
        <h1>Conectarse a una clínica</h1>
        <p className="text-light text-center mb-4">
          Este equipo usará los datos de la computadora principal de tu clínica o del servidor en línea.
        </p>
        <div className="form-group">
          <label>Dirección del servidor Colveto</label>
          <input className="input" autoFocus value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="Ejemplo: 192.168.1.10:3737 o https://rdv.moncabinet.lu" required />
          <small className="text-light">
            Encontrá la dirección en Configuración → Servidor (varios equipos) en la computadora principal.
          </small>
        </div>
        {error && <div className="auth-error">{error}</div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, gap: 8 }}>
          <button type="button" className="btn" onClick={onBack} disabled={busy}>Volver</button>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Conexión…' : 'Conectar'}
          </button>
        </div>
      </form>
    </div>
  );
}

function NewClinic({ onBack }) {
  const { completeSetup } = useAuth();
  const [form, setForm] = useState({
    setupCode: '', fullName: '', username: '', email: '', password: '', confirmPassword: '',
  });
  const [codeRequired, setCodeRequired] = useState(false);
  const [accepted, setAccepted] = useState(false);
  useEffect(() => {
    window.api.auth.setupStatus().then((r) => setCodeRequired(!!r.setupCodeRequired)).catch(() => {});
  }, []);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }
    if (form.password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    if (!accepted) {
      setError("Leé y aceptá las condiciones de uso");
      return;
    }
    setBusy(true);
    try {
      await completeSetup({
        setupCode: codeRequired ? form.setupCode.trim() : undefined,
        fullName: form.fullName.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim() || null,
        password: form.password,
        acceptTerms: true,
        termsVersion: TERMS_VERSION,
      });
    } catch (err) {
      setError(err.message || 'Error al crear la cuenta');
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} style={{ maxWidth: 560 }}>
        <Logo />
        <h1>Bienvenido a Colveto</h1>
        <p className="text-light text-center mb-4">
          Creá la cuenta del administrador principal. Podrás agregar colaboradores más adelante.
        </p>

        {codeRequired && (
          <div className="form-group">
            <label>Código de instalación *</label>
            <input className="input" autoFocus value={form.setupCode}
              onChange={(e) => setForm({ ...form, setupCode: e.target.value })}
              placeholder="XXXX-XXXX" autoComplete="off" required
              style={{ fontFamily: 'monospace', letterSpacing: 2, textTransform: 'uppercase' }} />
            <small className="text-light">
              El código aparece al finalizar la instalación y evita que otra persona cree la cuenta de administrador. Para consultarlo, ejecutá en el servidor <code>cat /var/lib/vet-clinic/setup-code.txt</code>
            </small>
          </div>
        )}
        <div className="form-group mt-2">
          <label>Nombre completo *</label>
          <input className="input" autoFocus={!codeRequired} value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Ex : Dr. Marie Dupont" required />
        </div>
        <div className="form-group mt-2">
          <label>Usuario para iniciar sesión *</label>
          <input className="input" value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="Ex : marie o mdupont"
            pattern="[-a-zA-Z0-9._]+" required />
          <small className="text-light">Usá letras, números, puntos y guiones, sin espacios.</small>
        </div>
        <div className="form-group mt-2">
          <label>Correo electrónico (opcional)</label>
          <input className="input" type="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="form-group mt-2">
          <label>Contraseña *</label>
          <input className="input" type="password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            minLength={8} required />
          <small className="text-light">Mínimo 8 caracteres</small>
        </div>
        <div className="form-group mt-2">
          <label>Confirmar contraseña *</label>
          <input className="input" type="password" value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            minLength={8} required />
        </div>

        <div className="form-group mt-2">
          <label>Condiciones de uso</label>
          <TermsText />
          <TermsCheckbox checked={accepted} onChange={setAccepted} />
        </div>

        {error && <div className="auth-error">{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={busy || !accepted}
          style={{ width: '100%', marginTop: 16, justifyContent: 'center' }}>
          {busy ? 'Creando…' : 'Crear cuenta de administrador'}
        </button>
        {onBack && (
          <button type="button" className="btn" onClick={onBack} disabled={busy}
            style={{ width: '100%', marginTop: 8, justifyContent: 'center' }}>
            Volver
          </button>
        )}
      </form>
    </div>
  );
}
