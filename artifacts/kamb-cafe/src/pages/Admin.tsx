import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, LogOut, Save, RotateCcw, CheckCircle2,
  ShieldCheck, Coffee, AlertTriangle, Eye, EyeOff,
} from 'lucide-react';
import {
  DEFAULT_MENU,
  loadPriceOverrides,
  savePriceOverrides,
  resetPriceOverrides,
  PRICES_KEY,
} from '@/lib/menuData';

// ─── Constants ────────────────────────────────────────────────────────────────
const PASSWORD     = 'Kamb2026';
const SESSION_KEY  = 'kamb_admin_authed';

// ─── Types ────────────────────────────────────────────────────────────────────
type ToastKind = 'success' | 'error' | 'warning';
interface Toast { id: number; message: string; kind: ToastKind }

// ─── Helpers ─────────────────────────────────────────────────────────────────
function buildDraftPrices(): Record<string, number> {
  const overrides = loadPriceOverrides();
  const draft: Record<string, number> = {};
  for (const items of Object.values(DEFAULT_MENU)) {
    for (const item of items) {
      draft[item.name] = overrides[item.name] ?? item.price;
    }
  }
  return draft;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function Admin() {
  // Auth
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === '1');
  const [pwInput, setPwInput]     = useState('');
  const [showPw, setShowPw]       = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginShake, setLoginShake] = useState(false);

  // Prices draft (item name → price being edited)
  const [draft, setDraft] = useState<Record<string, number>>(buildDraftPrices);
  const [dirty, setDirty] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);
  let toastId = 0;

  // Keep RTL on admin too
  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
  }, []);

  // ── Auth ──────────────────────────────────────────────────────────────────
  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (pwInput === PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, '1');
      setAuthed(true);
      setLoginError('');
    } else {
      setLoginError('كلمة المرور غير صحيحة، حاول مرة أخرى.');
      setLoginShake(true);
      setTimeout(() => setLoginShake(false), 600);
      setPwInput('');
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    setAuthed(false);
    setPwInput('');
  }

  // ── Price editing ─────────────────────────────────────────────────────────
  function handlePriceChange(name: string, raw: string) {
    const num = parseInt(raw, 10);
    if (isNaN(num) || num < 0) return;
    setDraft(prev => ({ ...prev, [name]: num }));
    setDirty(true);
  }

  // ── Toast helper ──────────────────────────────────────────────────────────
  const addToast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, kind }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  // ── Save ──────────────────────────────────────────────────────────────────
  function handleSave() {
    // Validate: no price can be 0
    const zero = Object.entries(draft).find(([, v]) => v === 0);
    if (zero) {
      addToast(`السعر لا يمكن أن يكون صفر: ${zero[0]}`, 'error');
      return;
    }
    savePriceOverrides(draft);
    // Dispatch storage event so Home tab reacts in real-time (same-tab)
    window.dispatchEvent(new StorageEvent('storage', { key: PRICES_KEY }));
    setDirty(false);
    addToast('تم حفظ الأسعار بنجاح ✅', 'success');
  }

  // ── Reset ─────────────────────────────────────────────────────────────────
  function handleReset() {
    resetPriceOverrides();
    window.dispatchEvent(new StorageEvent('storage', { key: PRICES_KEY }));
    setDraft(buildDraftPrices());
    setDirty(false);
    addToast('تم استعادة الأسعار الأصلية', 'warning');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Login screen
  // ─────────────────────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div className="min-h-screen bg-[#0a1628] flex items-center justify-center p-6">
        <motion.div
          animate={loginShake ? { x: [0, -12, 12, -10, 10, -6, 6, 0] } : {}}
          transition={{ duration: 0.55 }}
          className="w-full max-w-md"
        >
          <div className="bg-[#0f2040] border border-[#1e3a5f] rounded-3xl p-8 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            {/* Logo */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-[#0369a1] to-[#38bdf8] shadow-[0_8px_32px_rgba(56,189,248,0.3)] mb-4">
                <Coffee className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-2xl font-black text-white">Kamb Cafe</h1>
              <p className="text-[#38bdf8] font-semibold text-sm mt-1 tracking-wide">لوحة تحكم الإدارة</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {/* Password */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-[#94a3b8]">كلمة المرور</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={pwInput}
                    onChange={e => { setPwInput(e.target.value); setLoginError(''); }}
                    placeholder="أدخل كلمة المرور"
                    autoFocus
                    className="w-full px-4 py-4 pr-12 rounded-2xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(s => !s)}
                    className="absolute top-1/2 -translate-y-1/2 right-4 text-[#475569] hover:text-[#38bdf8] transition-colors"
                    tabIndex={-1}
                  >
                    {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <AnimatePresence>
                  {loginError && (
                    <motion.p
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2 text-red-400 text-sm font-semibold"
                    >
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      {loginError}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#0369a1] to-[#38bdf8] text-white font-black text-lg shadow-[0_6px_24px_rgba(56,189,248,0.3)] hover:shadow-[0_8px_32px_rgba(56,189,248,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2"
              >
                <Lock className="w-5 h-5" />
                دخول
              </button>
            </form>

            <p className="text-center text-[#334155] text-xs mt-6 font-medium">
              هذه الصفحة مخصصة للإدارة فقط
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Admin dashboard
  // ─────────────────────────────────────────────────────────────────────────
  const overrides = loadPriceOverrides();
  const hasOverrides = Object.keys(overrides).length > 0;

  return (
    <div className="min-h-screen bg-[#0a1628] text-white">

      {/* ── Top bar ── */}
      <header className="sticky top-0 z-30 bg-[#0f2040]/95 backdrop-blur-md border-b border-[#1e3a5f] shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0369a1] to-[#38bdf8] flex items-center justify-center shadow-[0_4px_12px_rgba(56,189,248,0.3)]">
              <Coffee className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-black text-white leading-none text-sm">Kamb Cafe</p>
              <p className="text-[#38bdf8] text-xs font-semibold leading-none mt-0.5">لوحة تحكم الأسعار</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0a1628] border border-[#1e3a5f] text-[#34d399] text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              مسجّل دخول
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0a1628] border border-[#1e3a5f] text-[#94a3b8] text-sm font-bold hover:border-red-400 hover:text-red-400 transition-all active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Page body ── */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* Page title + action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">إدارة أسعار المنيو</h1>
            <p className="text-[#64748b] text-sm font-medium mt-1">
              عدّل الأسعار ثم اضغط «حفظ التغييرات» — ستظهر فوراً على الموقع.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {hasOverrides && (
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f2040] border border-[#1e3a5f] text-[#94a3b8] text-sm font-bold hover:border-amber-500 hover:text-amber-400 transition-all active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
                استعادة الأصلية
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!dirty}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black shadow-lg transition-all duration-200 active:scale-95 ${
                dirty
                  ? 'bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white hover:shadow-[0_6px_20px_rgba(56,189,248,0.4)] hover:-translate-y-0.5'
                  : 'bg-[#1e3a5f] text-[#334155] cursor-not-allowed'
              }`}
            >
              <Save className="w-4 h-4" />
              حفظ التغييرات
            </button>
          </div>
        </div>

        {/* Status banner */}
        <AnimatePresence>
          {dirty && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-semibold"
            >
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              يوجد تغييرات غير محفوظة — اضغط «حفظ التغييرات» لتطبيقها.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Menu category tables */}
        {Object.entries(DEFAULT_MENU).map(([category, items]) => (
          <motion.div
            key={category}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#0f2040] border border-[#1e3a5f] rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
          >
            {/* Category header */}
            <div className="flex items-center gap-3 px-6 py-4 bg-gradient-to-l from-[#0a1628] to-[#0f2040] border-b border-[#1e3a5f]">
              <div className="w-2 h-6 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0369a1]" />
              <h2 className="text-lg font-black text-white">{category}</h2>
              <span className="mr-auto text-xs font-bold text-[#334155] bg-[#0a1628] px-2.5 py-1 rounded-full border border-[#1e3a5f]">
                {items.length} عناصر
              </span>
            </div>

            {/* Items table */}
            <div className="divide-y divide-[#1e3a5f]/60">
              {/* Table head */}
              <div className="hidden sm:grid grid-cols-[1fr_140px_140px] gap-4 px-6 py-3 text-xs font-black text-[#475569] uppercase tracking-wider">
                <span>اسم المنتج</span>
                <span className="text-center">السعر الأصلي</span>
                <span className="text-center">السعر الجديد</span>
              </div>

              {items.map((item) => {
                const defaultPrice  = item.price;
                const currentDraft  = draft[item.name] ?? defaultPrice;
                const savedOverride = overrides[item.name];
                const isModified    = savedOverride !== undefined && savedOverride !== defaultPrice;
                const isDraftChanged = currentDraft !== defaultPrice;

                return (
                  <div
                    key={item.name}
                    className={`grid sm:grid-cols-[1fr_140px_140px] gap-3 sm:gap-4 items-center px-6 py-4 transition-colors ${
                      isDraftChanged ? 'bg-[#38bdf8]/5' : 'hover:bg-[#0a1628]/50'
                    }`}
                  >
                    {/* Name */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 flex-shrink-0 rounded-xl bg-gradient-to-br from-[#0a1628] to-[#0f2040] border border-[#1e3a5f] flex items-center justify-center text-base">
                        ☕
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-white text-sm truncate">{item.name}</p>
                        {isModified && (
                          <span className="text-[10px] font-bold text-[#38bdf8] bg-[#38bdf8]/10 px-1.5 py-0.5 rounded-md">
                            معدّل
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Default price (read-only) */}
                    <div className="flex sm:flex-col items-center sm:items-center gap-1 sm:gap-0">
                      <span className="sm:hidden text-xs font-bold text-[#475569]">الأصلي:</span>
                      <span className="text-[#334155] font-mono text-sm font-semibold line-through decoration-[#475569]">
                        {defaultPrice} ج.م
                      </span>
                    </div>

                    {/* Editable price */}
                    <div className="flex sm:flex-col items-center sm:items-center gap-2 sm:gap-1.5">
                      <span className="sm:hidden text-xs font-bold text-[#475569]">الجديد:</span>
                      <div className="relative w-full sm:w-28">
                        <input
                          type="number"
                          min={1}
                          max={9999}
                          value={currentDraft}
                          onChange={e => handlePriceChange(item.name, e.target.value)}
                          className={`w-full px-3 py-2.5 pr-9 rounded-xl text-center font-black text-sm transition-all focus:outline-none
                            ${isDraftChanged
                              ? 'bg-[#38bdf8]/10 border-2 border-[#38bdf8] text-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.15)]'
                              : 'bg-[#0a1628] border-2 border-[#1e3a5f] text-white focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)]'
                            }`}
                        />
                        <span className="absolute top-1/2 -translate-y-1/2 left-2.5 text-[10px] font-bold text-[#475569] pointer-events-none">
                          ج.م
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ))}

        {/* Bottom save bar */}
        <div className="sticky bottom-4 left-0 right-0 z-20">
          <AnimatePresence>
            {dirty && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="bg-[#0f2040]/95 backdrop-blur-lg border border-[#1e3a5f] rounded-2xl px-5 py-4 shadow-[0_8px_40px_rgba(0,0,0,0.5)] flex items-center justify-between gap-4"
              >
                <p className="text-[#94a3b8] text-sm font-semibold">
                  يوجد تغييرات غير محفوظة
                </p>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-black text-sm shadow-[0_4px_20px_rgba(56,189,248,0.4)] hover:-translate-y-0.5 hover:shadow-[0_6px_28px_rgba(56,189,248,0.5)] active:scale-95 transition-all duration-200"
                >
                  <Save className="w-4 h-4" />
                  حفظ التغييرات الآن
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer hint */}
        <p className="text-center text-[#1e3a5f] text-xs pb-4">
          الأسعار المحفوظة تظهر فوراً على صفحة المنيو الرئيسية في نفس المتصفح.
        </p>
      </main>

      {/* ── Toast stack ── */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col-reverse gap-2 w-full max-w-sm px-4 pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.92 }}
              className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl font-bold text-sm text-white ${
                t.kind === 'success' ? 'bg-[#10b981]' :
                t.kind === 'error'   ? 'bg-red-500'   :
                                       'bg-amber-500'
              }`}
            >
              {t.kind === 'success' && <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
              {t.kind === 'error'   && <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
              {t.kind === 'warning' && <RotateCcw     className="w-5 h-5 flex-shrink-0" />}
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
