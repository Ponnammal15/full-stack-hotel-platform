import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { navigate } from '../lib/router';
import { Field, inputCls } from '../components/ui';

export function Auth({ params }: { params: URLSearchParams }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(
    params.get('mode') === 'register' ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const next = params.get('next') || '/';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setInfo('');
    try {
      if (mode === 'login') {
        const u = login(email, password);
        navigate(u.role === 'customer' ? next : '/admin');
      } else if (mode === 'register') {
        register(name, email, password, phone);
        navigate(next);
      } else {
        setInfo(`If an account exists for ${email}, a password reset link has been emailed. (Simulated — check your inbox in production.)`);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const demo = (em: string, pw: string) => {
    setError('');
    try { const u = login(em, pw); navigate(u.role === 'customer' ? next : '/admin'); }
    catch (err) { setError((err as Error).message); }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-10 px-4 py-14 lg:grid-cols-2">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : 'Reset your password'}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {mode === 'forgot'
            ? 'Enter your email and we will send you a reset link.'
            : 'Book faster, track your stays and unlock member-only deals.'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <Field label="Full name">
                <input className={inputCls} required value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" />
              </Field>
              <Field label="Phone">
                <input className={inputCls} required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 000 0000" />
              </Field>
            </>
          )}
          <Field label="Email">
            <input type="email" className={inputCls} required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field>
          {mode !== 'forgot' && (
            <Field label="Password">
              <input type="password" className={inputCls} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </Field>
          )}

          {error && <p className="rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-600">{error}</p>}
          {info && <p className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{info}</p>}

          <button className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow hover:bg-teal-700">
            {mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Send reset link'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
          {mode === 'login' ? (
            <>
              <button onClick={() => setMode('register')} className="font-semibold text-teal-600 hover:underline">New here? Create an account</button>
              <button onClick={() => setMode('forgot')} className="text-slate-500 hover:underline">Forgot password?</button>
            </>
          ) : (
            <button onClick={() => setMode('login')} className="font-semibold text-teal-600 hover:underline">← Back to sign in</button>
          )}
        </div>
      </div>

      {/* Demo accounts */}
      {false && (
        <div className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="font-bold text-slate-900">Demo accounts</h2>
          <p className="mb-4 mt-1 text-xs text-slate-500">One-click sign in to explore each role of the platform.</p>
          <div className="space-y-2">
            {[
              ['Customer', 'aisha@example.com', 'password', 'Book stays, write reviews, apply coupons'],
              ['Hotel Owner', 'owner@stayhub.com', 'owner123', 'Property performance & bookings'],
              ['Staff', 'staff@stayhub.com', 'staff123', 'Check-in / check-out management'],
              ['Admin', 'admin@stayhub.com', 'admin123', 'Full dashboard, users, coupons & reports'],
            ].map(([role, em, pw, desc]) => (
              <button
                key={em}
                onClick={() => demo(em, pw)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-teal-400 hover:shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{role}</span>
                  <span className="font-mono text-[11px] text-slate-400">{em}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
              </button>
            ))}
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
            🔐 In production, passwords are hashed with bcrypt, sessions use short-lived JWT access tokens with rotating refresh tokens, and email verification is required.
          </p>
        </div>
      )}
    </div>
  );
}
