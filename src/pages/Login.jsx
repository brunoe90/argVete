import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needTotp, setNeedTotp] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await login(username.trim().toLowerCase(), password, needTotp ? code.trim() : undefined);
      if (r?.needTotp) {
        setNeedTotp(true);
        setError(null);
      }
    } catch (err) {
      setError(err.message || 'Error de conexión');
    }
    setBusy(false);
  };

  const resetToLogin = () => {
    setNeedTotp(false);
    setCode('');
    setError(null);
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-logo">
          <img
            src="colveto-logo.png"
            alt="Colveto"
            onError={(e) => { e.currentTarget.src = 'colveto-logo.svg'; }}
            style={{ width: 96, height: 96, objectFit: 'contain' }}
          />
        </div>
        <h1>Colveto</h1>

        {!needTotp ? (
          <>
            <p className="text-light text-center mb-4">Iniciá sesión para continuar</p>
            <div className="form-group">
              <label>Usuario</label>
              <input className="input" autoFocus value={username}
                onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div className="form-group mt-2">
              <label>Contraseña</label>
              <input className="input" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} required />
            </div>
          </>
        ) : (
          <>
            <p className="text-light text-center mb-4">
              Ingresá el código de 6 dígitos de tu aplicación de autenticación
              <br />(o un código de recuperación).
            </p>
            <div className="form-group">
              <label>Código de verificación</label>
              <input className="input" autoFocus value={code} inputMode="numeric"
                placeholder="123456"
                onChange={(e) => setCode(e.target.value)} required
                style={{ letterSpacing: '0.2em', textAlign: 'center', fontSize: '1.2rem' }} />
            </div>
          </>
        )}

        {error && (
          <div className="auth-error">{error}</div>
        )}

        <button className="btn btn-primary" type="submit" disabled={busy}
          style={{ width: '100%', marginTop: 16, justifyContent: 'center' }}>
          {busy ? 'Conexión…' : (needTotp ? 'Verificar' : 'Iniciar sesión')}
        </button>

        {needTotp && (
          <button type="button" className="btn btn-secondary" onClick={resetToLogin}
            style={{ width: '100%', marginTop: 8, justifyContent: 'center' }}>
            ← Volver
          </button>
        )}
      </form>
    </div>
  );
}
