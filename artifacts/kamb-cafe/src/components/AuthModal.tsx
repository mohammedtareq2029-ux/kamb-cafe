import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User, LogIn, UserPlus, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface Props { onClose: () => void }

type Tab = 'login' | 'register';

export default function AuthModal({ onClose }: Props) {
  const { login, register, loading } = useAuth();

  const [tab, setTab]       = useState<Tab>('login');
  const [error, setError]   = useState('');
  const [showPw, setShowPw] = useState(false);

  // Form fields
  const [email,    setEmail]    = useState('');
  const [name,     setName]     = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');

  function switchTab(t: Tab) { setTab(t); setError(''); setShowPw(false); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (tab === 'login') {
        await login(email, password);
      } else {
        if (password !== confirm) { setError('كلمتا المرور غير متطابقتين'); return; }
        await register(email, name, password);
      }
      onClose();
    } catch (err: any) {
      setError(err.message ?? 'حدث خطأ');
    }
  }

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0c2d4a]/50 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-white rounded-3xl shadow-[0_24px_80px_rgba(12,45,74,0.22)] overflow-hidden"
      >
        {/* Header */}
        <div className="relative bg-gradient-to-l from-[#e0f2fe] to-[#f0f9ff] px-8 pt-8 pb-0">
          <button
            onClick={onClose}
            className="absolute top-5 left-5 w-9 h-9 rounded-full bg-white border border-[#bae6fd] flex items-center justify-center hover:bg-[#e0f2fe] transition-colors"
          >
            <X className="w-4 h-4 text-[#0369a1]" />
          </button>

          <div className="text-center mb-6">
            <span className="text-4xl">☕</span>
            <h2 className="text-xl font-black text-[#0c2d4a] mt-2">
              {tab === 'login' ? 'مرحباً بك مجدداً' : 'إنشاء حساب جديد'}
            </h2>
            <p className="text-[#0ea5e9] text-sm font-semibold mt-1">كامب كافيه</p>
          </div>

          {/* Tab switcher */}
          <div className="flex bg-white rounded-2xl p-1 border-2 border-[#e0f2fe] gap-1 mb-0">
            {(['login', 'register'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => switchTab(t)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-black transition-all duration-200 ${
                  tab === t
                    ? 'bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white shadow-md'
                    : 'text-[#64748b] hover:text-[#0369a1]'
                }`}
              >
                {t === 'login' ? '🔑 تسجيل الدخول' : '✨ حساب جديد'}
              </button>
            ))}
          </div>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: tab === 'login' ? -16 : 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Name (register only) */}
              {tab === 'register' && (
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-[#0c2d4a]">الاسم الكامل</label>
                  <div className="relative">
                    <User className="absolute top-1/2 -translate-y-1/2 right-3.5 w-4 h-4 text-[#94a3b8]" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="اكتب اسمك هنا"
                      className="w-full pl-4 pr-10 py-3.5 rounded-2xl border-2 border-[#e0f2fe] bg-[#f8fcff] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] placeholder:font-normal focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all"
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-[#0c2d4a]">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail className="absolute top-1/2 -translate-y-1/2 right-3.5 w-4 h-4 text-[#94a3b8]" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    className="w-full pl-4 pr-10 py-3.5 rounded-2xl border-2 border-[#e0f2fe] bg-[#f8fcff] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] placeholder:font-normal focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all text-left"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-[#0c2d4a]">كلمة المرور</label>
                <div className="relative">
                  <Lock className="absolute top-1/2 -translate-y-1/2 right-3.5 w-4 h-4 text-[#94a3b8]" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? '6 أحرف على الأقل' : 'أدخل كلمة المرور'}
                    className="w-full px-10 py-3.5 rounded-2xl border-2 border-[#e0f2fe] bg-[#f8fcff] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] placeholder:font-normal focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(s => !s)}
                    className="absolute top-1/2 -translate-y-1/2 left-3.5 text-[#94a3b8] hover:text-[#38bdf8] transition-colors"
                    tabIndex={-1}
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm password (register only) */}
              {tab === 'register' && (
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-[#0c2d4a]">تأكيد كلمة المرور</label>
                  <div className="relative">
                    <Lock className="absolute top-1/2 -translate-y-1/2 right-3.5 w-4 h-4 text-[#94a3b8]" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      value={confirm}
                      onChange={e => setConfirm(e.target.value)}
                      placeholder="أعد كتابة كلمة المرور"
                      className="w-full pl-4 pr-10 py-3.5 rounded-2xl border-2 border-[#e0f2fe] bg-[#f8fcff] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] placeholder:font-normal focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-semibold"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-black text-base shadow-[0_6px_24px_rgba(56,189,248,0.35)] hover:shadow-[0_8px_32px_rgba(56,189,248,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : tab === 'login' ? (
              <><LogIn className="w-5 h-5" />دخول</>
            ) : (
              <><UserPlus className="w-5 h-5" />إنشاء الحساب</>
            )}
          </button>

          {/* Switch tab hint */}
          <p className="text-center text-[#64748b] text-sm">
            {tab === 'login' ? 'مش عندك حساب؟ ' : 'عندك حساب؟ '}
            <button
              type="button"
              onClick={() => switchTab(tab === 'login' ? 'register' : 'login')}
              className="text-[#0369a1] font-black hover:text-[#38bdf8] transition-colors"
            >
              {tab === 'login' ? 'سجّل دلوقتي' : 'سجّل الدخول'}
            </button>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
