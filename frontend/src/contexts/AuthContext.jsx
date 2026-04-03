import { createContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.js';
import { authStorage } from '../utils/authStorage.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authStorage.get());
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (!session?.token) {
        setInitialized(true);
        return;
      }

      try {
        const result = await authApi.getProfile();

        if (!active) {
          return;
        }

        const nextSession = {
          token: session.token,
          user: result.user,
        };

        authStorage.set(nextSession);
        setSession(nextSession);
      } catch {
        if (!active) {
          return;
        }

        authStorage.clear();
        setSession(null);
      } finally {
        if (active) {
          setInitialized(true);
        }
      }
    }

    bootstrap();

    return () => {
      active = false;
    };
  }, []);

  function saveSession(nextSession) {
    authStorage.set(nextSession);
    setSession(nextSession);
  }

  async function login(payload) {
    const result = await authApi.login(payload);
    saveSession(result);
    return result.user;
  }

  async function register(payload) {
    const result = await authApi.register(payload);
    saveSession(result);
    return result.user;
  }

  function logout() {
    authStorage.clear();
    setSession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        initialized,
        session,
        token: session?.token ?? '',
        user: session?.user ?? null,
        isAuthenticated: Boolean(session?.token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
