import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowLeft, ShoppingBag, Lock, CreditCard, MapPin } from 'lucide-react';
import { useCart } from '@/context/CartContext';

const DELIVERY_FEE = 25;

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (d = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: d, ease: 'easeOut' } }),
};

export default function Checkout() {
  const { items, clearCart, totalItems, totalPrice } = useCart();
  const [, navigate] = useLocation();
  const [cardNumber, setCardNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const grandTotal = totalPrice + DELIVERY_FEE;

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').substring(0, 16);
    const groups = value.match(/.{1,4}/g);
    setCardNumber(groups ? groups.join(' ') : value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast('السلّة فارغة! أضف منتجات أولاً.', {
        style: { background: '#03045e', color: '#fff', direction: 'rtl' },
      });
      return;
    }
    setIsSubmitting(true);
    const id = toast.loading('جاري معالجة الدفع...');
    setTimeout(() => {
      toast.dismiss(id);
      setIsSubmitting(false);
      setSubmitted(true);
      clearCart();
    }, 2200);
  };

  /* ── Success screen ── */
  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#f0f9ff] to-[#ade8f4]/40 flex flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.75 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, type: 'spring', stiffness: 200, damping: 20 }}
          className="bg-white rounded-3xl p-12 shadow-[0_20px_60px_rgba(0,150,199,0.15)] max-w-md w-full"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 300 }}
            className="w-24 h-24 rounded-full bg-[#e0f7ff] flex items-center justify-center mx-auto mb-6"
          >
            <span className="text-5xl">✅</span>
          </motion.div>
          <h2 className="text-3xl font-black text-[#03045e] mb-3">تم استلام طلبك!</h2>
          <p className="text-[#0077b6] text-lg mb-8 leading-relaxed">
            شكراً لاختيارك KAMB ☕<br />
            سيصلك طلبك في أقرب وقت.
          </p>
          <button
            onClick={() => navigate('/')}
            className="w-full py-4 rounded-full bg-[#0096c7] text-white font-bold text-lg hover:bg-[#0077b6] hover:-translate-y-1 hover:shadow-[0_8px_24px_rgba(0,150,199,0.4)] transition-all"
          >
            العودة للرئيسية
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#2b2d42]">

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-[0_4px_20px_rgba(0,150,199,0.08)]">
        <div className="max-w-5xl mx-auto px-6 h-18 flex items-center justify-between py-4">
          <span className="text-2xl font-black text-[#03045e] tracking-tighter">KAMB</span>
          <button
            onClick={() => navigate('/cart')}
            className="flex items-center gap-2 text-[#0077b6] font-semibold hover:text-[#0096c7] transition-colors text-sm"
          >
            <span>العودة للسلّة</span>
            <ArrowLeft className="w-4 h-4 rotate-180" />
          </button>
        </div>
      </header>

      {/* Redirect if cart is empty */}
      <AnimatePresence>
        {items.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-5xl mx-auto px-6 py-16 text-center"
          >
            <p className="text-xl text-[#0077b6] mb-4">لا توجد منتجات في السلّة</p>
            <button onClick={() => navigate('/')} className="text-[#0096c7] font-bold underline underline-offset-2">
              العودة للمنيو
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {items.length > 0 && (
        <div className="max-w-5xl mx-auto px-6 py-10">
          <motion.h1
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-black text-[#03045e] mb-8 text-center flex items-center justify-center gap-3"
          >
            <CreditCard className="w-7 h-7 text-[#0096c7]" />
            إتمام الدفع
          </motion.h1>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">

            {/* ── Order summary (sidebar) ── */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={0}
              className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-[0_10px_30px_rgba(0,150,199,0.07)] border border-[#ade8f4]/60"
            >
              <h2 className="text-lg font-black text-[#03045e] mb-4 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#0096c7]" />
                ملخص الطلب ({totalItems} منتج)
              </h2>

              <div className="space-y-2 mb-4">
                {items.map(item => (
                  <div key={item.id} className="flex justify-between items-center text-sm py-1.5 border-b border-[#f0f9ff] last:border-0">
                    <span className="text-[#2b2d42]/80">{item.name} <span className="text-[#0096c7] font-bold">× {item.quantity}</span></span>
                    <span className="font-semibold text-[#03045e]">{item.price * item.quantity} ج.م</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#ade8f4] pt-3 space-y-1.5">
                <div className="flex justify-between text-sm text-[#0077b6]">
                  <span>المجموع الفرعي</span>
                  <span>{totalPrice} ج.م</span>
                </div>
                <div className="flex justify-between text-sm text-[#0077b6]">
                  <span>رسوم التوصيل</span>
                  <span>{DELIVERY_FEE} ج.م</span>
                </div>
                <div className="flex justify-between font-black text-[#03045e] text-lg pt-1">
                  <span>الإجمالي</span>
                  <span>{grandTotal} ج.م</span>
                </div>
              </div>

              <button
                onClick={() => navigate('/cart')}
                className="mt-4 w-full py-2.5 rounded-xl border-2 border-[#ade8f4] text-[#0077b6] font-semibold text-sm hover:bg-[#f0f9ff] transition-colors"
              >
                تعديل السلّة
              </button>
            </motion.div>

            {/* ── Payment form ── */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={0.1}
              className="lg:col-span-3 bg-white rounded-2xl p-8 shadow-[0_10px_30px_rgba(0,150,199,0.07)] border border-[#ade8f4]/60"
            >
              <form onSubmit={handleSubmit} className="space-y-7">

                {/* Address */}
                <section className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0077b6] flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#0096c7] text-white flex items-center justify-center text-sm font-black">
                      <MapPin className="w-4 h-4" />
                    </span>
                    عنوان التوصيل
                  </h3>
                  <div>
                    <label className="block text-sm font-semibold text-[#03045e] mb-2">العنوان بالتفصيل</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="المدينة، الحي، الشارع، رقم المبنى..."
                      className="w-full p-4 rounded-xl border-2 border-[#e0f0ff] bg-[#f8fbff] focus:bg-white focus:border-[#0096c7] outline-none transition-all resize-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#03045e] mb-2">رقم الجوال</label>
                    <input
                      type="tel"
                      required
                      placeholder="01XXXXXXXXX"
                      dir="ltr"
                      className="w-full p-4 rounded-xl border-2 border-[#e0f0ff] bg-[#f8fbff] focus:bg-white focus:border-[#0096c7] outline-none transition-all text-right text-sm"
                    />
                  </div>
                </section>

                <div className="h-px bg-gradient-to-r from-transparent via-[#ade8f4] to-transparent" />

                {/* Payment */}
                <section className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0077b6] flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#0096c7] text-white flex items-center justify-center text-sm font-black">
                      <Lock className="w-4 h-4" />
                    </span>
                    بيانات البطاقة البنكية
                  </h3>
                  <div>
                    <label className="block text-sm font-semibold text-[#03045e] mb-2">الاسم على البطاقة</label>
                    <input
                      type="text"
                      required
                      placeholder="Ahmed Mohamed"
                      className="w-full p-4 rounded-xl border-2 border-[#e0f0ff] bg-[#f8fbff] focus:bg-white focus:border-[#0096c7] outline-none transition-all text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#03045e] mb-2">رقم البطاقة</label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      placeholder="**** **** **** ****"
                      className="w-full p-4 rounded-xl border-2 border-[#e0f0ff] bg-[#f8fbff] focus:bg-white focus:border-[#0096c7] outline-none transition-all text-center tracking-widest text-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-[#03045e] mb-2">تاريخ الانتهاء</label>
                      <input
                        type="text"
                        required
                        dir="ltr"
                        placeholder="MM/YY"
                        maxLength={5}
                        className="w-full p-4 rounded-xl border-2 border-[#e0f0ff] bg-[#f8fbff] focus:bg-white focus:border-[#0096c7] outline-none transition-all text-center text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#03045e] mb-2">رمز الأمان (CVV)</label>
                      <input
                        type="password"
                        required
                        dir="ltr"
                        maxLength={4}
                        placeholder="***"
                        className="w-full p-4 rounded-xl border-2 border-[#e0f0ff] bg-[#f8fbff] focus:bg-white focus:border-[#0096c7] outline-none transition-all text-center text-sm"
                      />
                    </div>
                  </div>
                </section>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-5 rounded-xl bg-[#0096c7] text-white text-xl font-black transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_28px_rgba(0,150,199,0.45)] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                        className="inline-block w-5 h-5 border-2 border-white/40 border-t-white rounded-full"
                      />
                      جاري المعالجة...
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5" />
                      تأكيد الدفع — {grandTotal} ج.م
                    </>
                  )}
                </motion.button>

                <p className="text-center text-xs text-[#0077b6]/50 flex items-center justify-center gap-1">
                  🔒 جميع بيانات الدفع مشفّرة وآمنة
                </p>
              </form>
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
}
