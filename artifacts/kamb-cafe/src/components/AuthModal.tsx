import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Lock, Eye, EyeOff, Coffee } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Tab = 'login' | 'register';

export default function AuthModal({ open, onClose }: Props) {
  const { login, register } = useAuth();
  const [tab, setTab] = useState<Tab>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setName(''); setUsername(''); setPassword('');
    setError(''); setShowPass(false); setLoading(false);
  };

  const switchTab = (t: Tab) => { setTab(t); reset(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    await new Promise(r => setTimeout(r, 400)); // feel of async

    if (tab === 'register') {
      const result = register(name, username, password);
      if (!result.ok) { setError(result.error || 'حدث خطأ'); setLoading(false); return; }
      toast(`مرحباً بك في KAMB ☕ — ${name}`, {
        style: { background: '#03045e', color: '#fff', border: 'none', direction: 'rtl' },
      });
    } else {
      const result = login(username, password);
      if (!result.ok) { setError(result.error || 'حدث خطأ'); setLoading(false); return; }
      toast('أهلاً بعودتك! ☕', {
        style: { background: '#03045e', color: '#fff', border: 'none', direction: 'rtl' },
      });
    }

    setLoading(false);
    reset();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.88, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 40 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="fixed inset-0 z-[101] flex items-center justify-center p-4"
          >
            <div className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl">

              {/* Top bar */}
              <div className="relative bg-gradient-to-br from-[#03045e] via-[#0077b6] to-[#0096c7] px-8 pt-10 pb-16 text-center">
                <button
                  onClick={onClose}
                  className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm mb-3 shadow-lg">
                  <Coffee className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-black text-white">KAMB Café</h2>
                <p className="text-white/75 text-sm mt-1">
                  {tab === 'login' ? 'سعيدون بعودتك 👋' : 'انضم إلى عائلة KAMB ☕'}
                </p>
              </div>

              {/* Tabs pill */}
              <div className="absolute top-[170px] left-1/2 -translate-x-1/2 z-10 flex bg-white rounded-full shadow-lg p-1 gap-1 border border-[#e0f0ff]">
                {(['login', 'register'] as Tab[]).map(t => (
                  <button
                    key={t}
                    onClick={() => switchTab(t)}
                    className="relative px-6 py-2 rounded-full text-sm font-bold transition-colors duration-200"
                    style={{ color: tab === t ? '#fff' : '#0077b6' }}
                  >
                    {tab === t && (
                      <motion.div
                        layoutId="tab-pill"
                        className="absolute inset-0 bg-[#0096c7] rounded-full"
                        style={{ zIndex: -1 }}
                      />
                    )}
                    {t === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}
                  </button>
                ))}
              </div>

              {/* Form area */}
              <div className="px-8 pt-14 pb-8">
                <AnimatePresence mode="wait">
                  <motion.form
                    key={tab}
                    initial={{ opacity: 0, x: tab === 'login' ? -20 : 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: tab === 'login' ? 20 : -20 }}
                    transition={{ duration: 0.22 }}
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-4"
                  >
                    {tab === 'register' && (
                      <Field
                        label="الاسم الكامل"
                        icon={<User className="w-4 h-4" />}
                        type="text"
                        value={name}
                        onChange={setName}
                        placeholder="مثلاً: أحمد محمد"
                      />
                    )}

                    <Field
                      label="اسم المستخدم"
                      icon={<User className="w-4 h-4" />}
                      type="text"
                      value={username}
                      onChange={setUsername}
                      placeholder="مثلاً: ahmed123"
                    />

                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-semibold text-[#03045e]">كلمة المرور</label>
                      <div className="relative">
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#0096c7]">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          type={showPass ? 'text' : 'password'}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pr-10 pl-10 py-3 border-2 border-[#e0f0ff] rounded-xl text-sm focus:outline-none focus:border-[#0096c7] transition-colors bg-[#f8fbff]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(!showPass)}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0096c7] hover:text-[#0077b6]"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Error */}
                    <AnimatePresence>
                      {error && (
                        <motion.p
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          className="text-red-500 text-sm font-medium bg-red-50 border border-red-200 rounded-xl px-4 py-2.5"
                        >
                          ⚠️ {error}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    {/* Submit */}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      disabled={loading}
                      className="mt-1 w-full py-3.5 rounded-xl bg-[#0096c7] text-white font-black text-base transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,150,199,0.4)] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                            className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full"
                          />
                          جاري المعالجة...
                        </span>
                      ) : tab === 'login' ? 'دخول ☕' : 'إنشاء الحساب 🎉'}
                    </motion.button>

                    <p className="text-center text-sm text-[#2b2d42]/60">
                      {tab === 'login' ? 'ليس لديك حساب؟ ' : 'لديك حساب بالفعل؟ '}
                      <button
                        type="button"
                        onClick={() => switchTab(tab === 'login' ? 'register' : 'login')}
                        className="text-[#0096c7] font-bold hover:underline"
                      >
                        {tab === 'login' ? 'أنشئ حساباً الآن' : 'سجّل دخولك'}
                      </button>
                    </p>
                  </motion.form>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Field({
  label, icon, type, value, onChange, placeholder,
}: {
  label: string;
  icon: React.ReactNode;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-[#03045e]">{label}</label>
      <div className="relative">
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#0096c7]">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pr-10 py-3 border-2 border-[#e0f0ff] rounded-xl text-sm focus:outline-none focus:border-[#0096c7] transition-colors bg-[#f8fbff]"
        />
      </div>
    </div>
  );
}
