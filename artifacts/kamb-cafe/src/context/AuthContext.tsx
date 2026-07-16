import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface User {
  id: string;
  name: string;
  username: string;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  register: (name: string, username: string, password: string) => { ok: boolean; error?: string };
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  isLoggedIn: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEY = 'kamb_users';
const SESSION_KEY = 'kamb_session';

interface StoredUser extends User {
  passwordHash: string;
}

// Simple hash (not cryptographic — for demo/local auth only)
function simpleHash(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

function getUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // Restore session on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        const parsed: User = JSON.parse(saved);
        // Verify the user still exists in the store
        const users = getUsers();
        if (users.find(u => u.id === parsed.id)) {
          setUser(parsed);
        } else {
          localStorage.removeItem(SESSION_KEY);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const register = (name: string, username: string, password: string) => {
    const trimmedName = name.trim();
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedName || !trimmedUsername || !trimmedPassword) {
      return { ok: false, error: 'جميع الحقول مطلوبة' };
    }
    if (trimmedUsername.length < 3) {
      return { ok: false, error: 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل' };
    }
    if (trimmedPassword.length < 6) {
      return { ok: false, error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' };
    }

    const users = getUsers();
    if (users.find(u => u.username === trimmedUsername)) {
      return { ok: false, error: 'اسم المستخدم موجود بالفعل، اختر اسماً آخر' };
    }

    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name: trimmedName,
      username: trimmedUsername,
      createdAt: new Date().toISOString(),
      passwordHash: simpleHash(trimmedPassword),
    };
    saveUsers([...users, newUser]);

    const sessionUser: User = { id: newUser.id, name: newUser.name, username: newUser.username, createdAt: newUser.createdAt };
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    setUser(sessionUser);
    return { ok: true };
  };

  const login = (username: string, password: string) => {
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedPassword = password.trim();

    const users = getUsers();
    const found = users.find(u => u.username === trimmedUsername && u.passwordHash === simpleHash(trimmedPassword));
    if (!found) {
      return { ok: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة' };
    }

    const sessionUser: User = { id: found.id, name: found.name, username: found.username, createdAt: found.createdAt };
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    setUser(sessionUser);
    return { ok: true };
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, register, login, logout, isLoggedIn: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
