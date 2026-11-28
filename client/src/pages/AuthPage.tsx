import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus } from 'lucide-react';
import { Alert, Badge, Card, Field, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { user, login, register } = useAuth();
  const { notify } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return (
      <Card>
        <StatePanel kind="success" title={`Signed in as ${user.name}`} description="Your preferences will be synced across devices." action={<Link className="btn btn-primary btn-sm" to="/profile">Open profile</Link>} />
      </Card>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password);
      notify(mode === 'login' ? 'Welcome back.' : 'Account created.', 'success');
      navigate('/profile');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Account access</Badge>
        <h1>{mode === 'login' ? 'Sign in to ClearPath' : 'Create your account'}</h1>
        <p>Account access is optional for public reports, but recommended for saving accessibility preferences and notification settings.</p>
      </div>

      <div style={{ maxWidth: 540 }}>
        <Card>
          <div className="row" style={{ marginBottom: 20 }}>
            <button className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setMode('login'); setError(null); }}><LogIn size={15} /> Sign in</button>
            <button className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setMode('register'); setError(null); }}><UserPlus size={15} /> Register</button>
          </div>
          <form onSubmit={submit}>
            {mode === 'register' && (
              <Field label="Full name" required><input className="input" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></Field>
            )}
            <Field label="Email address" required><input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></Field>
            <Field label="Password" required hint={mode === 'register' ? 'At least 8 characters.' : undefined}>
              <input className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </Field>
            {error && <Alert tone="danger" title="Authentication failed">{error}</Alert>}
            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          </form>
          <p className="muted small" style={{ marginTop: 14 }}>Credentials are stored as a bcrypt hash. Sessions use a signed JWT stored in this browser.</p>
        </Card>
      </div>
    </div>
  );
}
