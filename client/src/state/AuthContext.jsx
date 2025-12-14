import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../utils/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = window.localStorage.getItem('habit-tracker-token');
    const userStored = window.localStorage.getItem('habit-tracker-user');
    if (stored) setToken(stored);
    if (userStored) setUser(JSON.parse(userStored));
  }, []);

  function saveAuth(nextToken, nextUser) {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken) window.localStorage.setItem('habit-tracker-token', nextToken);
    if (nextUser)
      window.localStorage.setItem('habit-tracker-user', JSON.stringify(nextUser));
  }

  function logout() {
    setToken(null);
    setUser(null);
    window.localStorage.removeItem('habit-tracker-token');
    window.localStorage.removeItem('habit-tracker-user');
  }

  async function loginOrRegister(path, payload) {
    const res = await api.post(path, payload);
    saveAuth(res.data.token, res.data.user);
    return res.data;
  }

  const value = {
    token,
    user,
    logout,
    login: (payload) => loginOrRegister('/auth/login', payload),
    register: (payload) => loginOrRegister('/auth/register', payload),
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
