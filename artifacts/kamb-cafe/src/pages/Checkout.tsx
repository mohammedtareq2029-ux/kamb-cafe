import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowLeft, Lock, CreditCard, ShoppingBag, MapPin } from 'lucide-react';
import { useCart } from '@/context/CartContext';

const DELIVERY_FEE = 25;

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay, ease: 'easeOut' },
});

export default function Checkout() {
  const { items, clearCart, totalItems, totalPrice } = useCart();
  const [, navigate] = useLocation();
  const [cardNumber, setCardNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const grandTotal = totalPrice + DELIVERY_FEE;

  // Retrieve address saved from Address page
  const savedAddress = (() => {
    try { return JSON.parse(sessionStorage.getItem('kamb_address') || 'null'); } catch { return null; }
  })();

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
      sessionStorage.removeItem('kamb_address');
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

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-[#0077b6] mb-4">السلة فارغة</p>
          <button onClick={() => navigate('/')} className="text-[#0096c7] font-bold underline underline-offset-2">
            العودة للمنيو
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#2b2d42]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-[0_4px_20px_rgba(0,150,199,0.08)]">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <span className="text-2xl font-black text-[#03045e] tracking-tighter">KAMB</span>
          <button
            onClick={() => navigate('/address')}
            className="flex items-center gap-2 text-[#0077b6] font-semibold hover:text-[#0096c7] transition-colors text-sm"
          >
            <span>العودة للعنوان</span>
            <ArrowLeft className="w-4 h-4 rotate-180" />
          </button>
        </div>
      </header>

      {/* Progress bar */}
      <div className="bg-white border-b border-[#e0f0ff]">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[#0096c7]/50 font-medium">السلّة</span>
            <div className="flex-1 h-0.5 bg-[#ade8f4]" />
            <span className="text-[#0096c7]/50 font-medium">العنوان</span>
            <div className="flex-1 h-0.5 bg-[#ade8f4]" />
            <span className="bg-[#0096c7] text-white px-3 py-0.5 rounded-full font-bold text-xs">الدفع</span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-10">
        <motion.div {...fadeUp(0)} className="flex items-center gap-3 mb-8">
          <CreditCard className="w-7 h-7 text-[#0096c7]" />
          <h1 className="text-3xl font-black text-[#03045e]">الدفع</h1>
        </motion.div>

        {/* Saved address card */}
        {savedAddress && (
          <motion.div {...fadeUp(0.05)} className="bg-[#f0f9ff] rounded-xl p-4 border border-[#ade8f4] mb-6 flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#0096c7] mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-[#03045e] text-sm">{savedAddress.name} — {savedAddress.phone}</p>
              <p className="text-[#0077b6] text-sm mt-0.5">
                {[savedAddress.city, savedAddress.district, savedAddress.street, savedAddress.building].filter(Boolean).join('، ')}
              </p>
              {savedAddress.notes && <p className="text-[#0077b6]/70 text-xs mt-1">{savedAddress.notes}</p>}
            </div>
            <button
              onClick={() => navigate('/address')}
              className="text-[#0096c7] text-xs font-bold hover:underline shrink-0"
            >
              تعديل
            </button>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Order mini-summary */}
          <motion.div {...fadeUp(0.08)} className="bg-white rounded-2xl p-5 border border-[#ade8f4]/60 shadow-[0_4px_16px_rgba(0,150,199,0.07)]">
            <p className="text-sm font-bold text-[#03045e] mb-3 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#0096c7]" />
              ملخص الطلب ({totalItems} منتج)
            </p>
            <div className="space-y-1.5 mb-3">
              {items.map(item => (
                <div key={item.id} className="flex justify-between text-sm text-[#2b2d42]/70">
                  <span>{item.name} × {item.quantity}</span>
                  <span className="font-semibold text-[#03045e]">{item.price * item.quantity} ج.م</span>
                </div>
              ))}
            </div>
            <div className="border-t border-[#e0f0ff] pt-2 space-y-1">
              <div className="flex justify-between text-sm text-[#0077b6]">
                <span>المجموع الفرعي</span>
                <span>{totalPrice} ج.م</span>
              </div>
              <div className="flex justify-between text-sm text-[#0077b6]">
                <span>رسوم التوصيل</span>
                <span>{DELIVERY_FEE} ج.م</span>
              </div>
              <div className="flex justify-between font-black text-[#03045e] text-base pt-1">
                <span>الإجمالي</span>
                <span>{grandTotal} ج.م</span>
              </div>
            </div>
          </motion.div>

          {/* Card details */}
          <motion.div {...fadeUp(0.12)} className="bg-white rounded-2xl p-6 border border-[#ade8f4]/60 shadow-[0_4px_16px_rgba(0,150,199,0.07)] space-y-4">
            <h3 className="text-lg font-bold text-[#03045e] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#0096c7]" />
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
          </motion.div>

          <motion.button
            {...fadeUp(0.16)}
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
      </div>
    </div>
  );
}
