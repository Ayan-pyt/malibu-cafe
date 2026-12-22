import { useState } from 'react';
import { store, DEMO } from '../../lib/store';
import { unlockAudio } from '../../lib/alerts';
import Logo3D, { Beans, Waves } from '../Logo3D';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    unlockAudio();
    setBusy(true); setError('');
    try { await store.login(email.trim(), password); } catch { setError('Wrong email or password.'); setBusy(false); }
  };

  return (
    <div className="login-wrap">
      <Beans />
      <Waves />
      <Logo3D />
      <form className="login-card" onSubmit={submit}>
        <p className="login-kicker">Cafe Malibu</p>
        <h1 className="display">Admin</h1>
        <p className="muted small login-sub">Sign in to manage orders, sales and the menu.</p>
        {!DEMO && (
          <label className="field"><span className="field-label">Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
        )}
        <label className="field"><span className="field-label">Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
