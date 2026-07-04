import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '../types';
import { getUser, issueTokens, login as apiLogin, register as apiRegister } from '../lib/store';

interface Session { userId: number; access: string; refresh: string; }

interface AuthCtx {
  user: User | null;
  login: (email: string, password: string) => User;
  register: (name: string, email: string, password: string, phone: string) => User;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>(null!);
const SKEY = 'stayhub_session';

function loadSession(): User | null {
  try {
    const raw = localStorage.getItem(SKEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    const payload = JSON.parse(atob(s.refresh.split('.')[1]));
    if (payload.exp < Date.now()) { localStorage.removeItem(SKEY); return null; }
    return getUser(s.userId);
  } catch { return null; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadSession);

  useEffect(() => {
    // silent access-token refresh simulation every 10 min
    const t = setInterval(() => {
      const raw = localStorage.getItem(SKEY);
      if (!raw || !user) return;
      const s = JSON.parse(raw) as Session;
      const { access } = issueTokens(user);
      localStorage.setItem(SKEY, JSON.stringify({ ...s, access }));
    }, 10 * 60_000);
    return () => clearInterval(t);
  }, [user]);

  const start = (u: User) => {
    const tokens = issueTokens(u);
    localStorage.setItem(SKEY, JSON.stringify({ userId: u.id, ...tokens }));
    setUser(u);
    return u;
  };

  return (
    <Ctx.Provider
      value={{
        user,
        login: (e, p) => start(apiLogin(e, p)),
        register: (n, e, p, ph) => start(apiRegister(n, e, p, ph)),
        logout: () => { localStorage.removeItem(SKEY); setUser(null); },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
