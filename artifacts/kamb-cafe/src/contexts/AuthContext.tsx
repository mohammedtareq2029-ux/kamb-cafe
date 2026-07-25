import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface AuthUser  { id: number; email: string; name: string }
export interface OrderItem { name: string; price: number; qty: number }
export interface Order {
  id:        number;
  userId:    number;
  items:     OrderItem[];
  total:     number;
  address:   string;
  phone:     string;
  orderType: 'dine-in' | 'takeaway';
  tableNumber: string;
  paymentMethod: 'cash' | 'instapay';
  paymentReceiptUrl: string | null;
  createdAt: string;
}

interface AuthContextValue {
  user:        AuthUser | null;
  token:       string | null;
  loading:     boolean;
  login:       (email: string, password: string) => Promise<void>;
  register:    (email: string, name: string, password: string) => Promise<void>;
  logout:      () => void;
  saveOrder:   (payload: { items: OrderItem[]; total: number; address: string; phone: string; orderType: 'dine-in' | 'takeaway'; tableNumber?: string; paymentMethod?: 'cash' | 'instapay'; paymentReceiptUrl?: string }) => Promise<void>;
  fetchOrders: () => Promise<Order[]>;
}

// ─── Storage keys ─────────────────────────────────────────────────────────────
const TOKEN_KEY = 'kamb_auth_token';
const USER_KEY  = 'kamb_auth_user';

// ─── API helper ───────────────────────────────────────────────────────────────
async function apiFetch(path: string, opts: RequestInit = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers ?? {}) },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'حدث خطأ غير متوقع');
  return data;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,    setUser]    = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  });
  const [token,   setToken]   = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(false);

  // Validate stored token on mount
  useEffect(() => {
    if (!token) return;
    apiFetch('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(d => setUser(d.user))
      .catch(() => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); setToken(null); setUser(null); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (tok: string, usr: AuthUser) => {
    localStorage.setItem(TOKEN_KEY, tok);
    localStorage.setItem(USER_KEY, JSON.stringify(usr));
    setToken(tok);
    setUser(usr);
  };

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      persist(data.token, data.user);
    } finally { setLoading(false); }
  }, []);

  const register = useCallback(async (email: string, name: string, password: string) => {
    setLoading(true);
    try {
      const data = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ email, name, password }) });
      persist(data.token, data.user);
    } finally { setLoading(false); }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const saveOrder = useCallback(async (payload: { items: OrderItem[]; total: number; address: string; phone: string; orderType: 'dine-in' | 'takeaway'; tableNumber?: string; paymentMethod?: 'cash' | 'instapay'; paymentReceiptUrl?: string }) => {
    if (!token) return;
    await apiFetch('/orders', {
      method:  'POST',
      headers: { Authorization: `Bearer ${token}` },
      body:    JSON.stringify(payload),
    });
  }, [token]);

  const fetchOrders = useCallback(async (): Promise<Order[]> => {
    if (!token) return [];
    const data = await apiFetch('/orders', { headers: { Authorization: `Bearer ${token}` } });
    return data.orders ?? [];
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, saveOrder, fetchOrders }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
