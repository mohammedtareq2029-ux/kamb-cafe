import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

export default function Checkout() {
  const { items, removeItem, updateQuantity, clearCart, totalItems, totalPrice } = useCart();
  const [, navigate] = useLocation();
  const [cardNumber, setCardNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '').substring(0, 16);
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
    const id = toast.loading('جاري معالجة طلبك...');
    setTimeout(() => {
      toast.dismiss(id);
      setIsSubmitting(false);
      setSubmitted(true);
      clearCart();
    }, 2000);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-white to-[#ade8f4] flex flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, type: 'spring' }}
          className="bg-white rounded-3xl p-12 shadow-[0_20px_60px_rgba(0,150,199,0.15)] max-w-md w-full"
        >
          <div className="w-20 h-20 rounded-full bg-[#0096c7]/10 flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="w-10 h-10 text-[#0096c7]" />
          </div>
          <h2 className="text-3xl font-black text-[#03045e] mb-3">تم استلام طلبك!</h2>
          <p className="text-[#0077b6] text-lg mb-8">
            شكراً لاختيارك KAMB — سيصلك طلبك في أقرب وقت.
          </p>
          <button
            onClick={() => navigate('/')}
            className="w-full py-4 rounded-full bg-[#0096c7] text-white font-bold text-lg hover:bg-[#0077b6] transition-colors"
          >
            العودة للرئيسية
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#2b2d42]">
      {/* ─── Header ─── */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-[0_4px_20px_rgba(0,150,199,0.08)]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <span className="text-3xl font-black text-[#03045e] tracking-tighter">KAMB</span>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-[#0077b6] font-semibold hover:text-[#0096c7] transition-colors"
          >
            <span>متابعة التسوق</span>
            <ArrowLeft className="w-5 h-5 rotate-180" />
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-12">
        <motion.h1
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-black text-[#03045e] mb-10 text-center"
        >
          إتمام الطلب
        </motion.h1>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">

          {/* ─── Cart Summary ─── */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-[0_10px_30px_rgba(0,150,199,0.06)] border border-[#ade8f4]/60"
          >
            <h2 className="text-xl font-bold text-[#03045e] mb-5 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#0096c7]" />
              سلّتك ({totalItems} منتج)
            </h2>

            {items.length === 0 ? (
              <div className="text-center py-10 text-[#0077b6]/60">
                <p className="text-lg">السلّة فارغة</p>
                <button
                  onClick={() => navigate('/')}
                  className="mt-4 text-[#0096c7] font-bold underline underline-offset-2"
                >
                  أضف منتجات من المنيو
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {items.map(item => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#f8f9fa] border border-[#ade8f4]/40"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-[#03045e] text-sm truncate">{item.name}</p>
                        <p className="text-[#0096c7] font-semibold text-sm">{item.price} ر.س</p>
                      </div>
                      {/* Quantity controls */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 rounded-full border border-[#ade8f4] flex items-center justify-center text-[#0077b6] hover:bg-[#0096c7] hover:text-white hover:border-[#0096c7] transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold text-[#03045e] text-sm">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 rounded-full border border-[#ade8f4] flex items-center justify-center text-[#0077b6] hover:bg-[#0096c7] hover:text-white hover:border-[#0096c7] transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-red-400 hover:bg-red-50 transition-colors mr-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>

                <div className="border-t border-[#ade8f4] pt-4 mt-2">
                  <div className="flex justify-between items-center text-[#0077b6] text-sm mb-1">
                    <span>المجموع الفرعي</span>
                    <span>{totalPrice} ر.س</span>
                  </div>
                  <div className="flex justify-between items-center text-[#0077b6] text-sm mb-3">
                    <span>رسوم التوصيل</span>
                    <span>15 ر.س</span>
                  </div>
                  <div className="flex justify-between items-center font-black text-[#03045e] text-lg">
                    <span>الإجمالي</span>
                    <span>{totalPrice + 15} ر.س</span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* ─── Payment Form ─── */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{ ...fadeUp, visible: { ...fadeUp.visible, transition: { duration: 0.5, delay: 0.1, ease: 'easeOut' } } }}
            className="lg:col-span-3 bg-white rounded-3xl p-8 shadow-[0_10px_30px_rgba(0,150,199,0.06)] border border-[#ade8f4]/60"
          >
            <form onSubmit={handleSubmit} className="space-y-8">

              {/* ── Address ── */}
              <div className="space-y-5">
                <h3 className="text-xl font-bold text-[#0077b6] flex items-center gap-3">
                  <span className="bg-[#0096c7] text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-black">
                    1
                  </span>
                  تفاصيل العنوان
                </h3>
                <div>
                  <label className="block text-sm font-semibold text-[#03045e] mb-2">العنوان بالكامل</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="المدينة، الحي، الشارع، رقم المبنى..."
                    className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#0096c7] focus:ring-1 focus:ring-[#0096c7] outline-none transition-all resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#03045e] mb-2">رقم الجوال</label>
                  <input
                    type="tel"
                    required
                    placeholder="05XXXXXXXX"
                    dir="ltr"
                    className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#0096c7] focus:ring-1 focus:ring-[#0096c7] outline-none transition-all text-right"
                  />
                </div>
              </div>

              <div className="h-px bg-gradient-to-r from-transparent via-[#ade8f4] to-transparent" />

              {/* ── Payment ── */}
              <div className="space-y-5">
                <h3 className="text-xl font-bold text-[#0077b6] flex items-center gap-3">
                  <span className="bg-[#0096c7] text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-black">
                    2
                  </span>
                  بطاقة الدفع البنكية
                </h3>
                <div>
                  <label className="block text-sm font-semibold text-[#03045e] mb-2">الاسم على البطاقة</label>
                  <input
                    type="text"
                    required
                    placeholder="John Doe"
                    className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#0096c7] focus:ring-1 focus:ring-[#0096c7] outline-none transition-all"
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
                    className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#0096c7] focus:ring-1 focus:ring-[#0096c7] outline-none transition-all text-center tracking-widest text-lg"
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
                      className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#0096c7] focus:ring-1 focus:ring-[#0096c7] outline-none transition-all text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#03045e] mb-2">رمز التحقق (CVV)</label>
                    <input
                      type="password"
                      required
                      dir="ltr"
                      maxLength={4}
                      placeholder="***"
                      className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#0096c7] focus:ring-1 focus:ring-[#0096c7] outline-none transition-all text-center"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || items.length === 0}
                className="w-full py-5 rounded-xl bg-[#0096c7] text-white text-xl font-bold transition-all hover:-translate-y-1 hover:shadow-[0_8px_25px_rgba(0,150,199,0.4)] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              >
                {isSubmitting ? 'جاري المعالجة...' : `تأكيد الدفع والطلب — ${totalPrice + 15} ر.س`}
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
