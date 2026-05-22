import { createContext, useContext, useState } from 'react';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('cc_user')); }
    catch { return null; }
  });

  const login  = data => { sessionStorage.setItem('cc_user', JSON.stringify(data)); setUser(data); };
  const logout = ()   => { sessionStorage.removeItem('cc_user'); setUser(null); };

  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
