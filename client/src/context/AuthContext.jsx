import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getMeRequest, loginRequest } from '../api/auth.js';
import {
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setIsInitializing(false);
      return;
    }

    const controller = new AbortController();
    setIsInitializing(true);

    getMeRequest(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) {
          return;
        }
        setUser(res.data);
        setToken(existingToken);
        setIsInitializing(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return;
        }
        logout();
        setIsInitializing(false);
      });

    return () => controller.abort();
  }, [logout]);

  const login = useCallback(async ({ email, password }) => {
    const res = await loginRequest({ email, password });
    const nextToken = res.data.token;
    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isInitializing,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
