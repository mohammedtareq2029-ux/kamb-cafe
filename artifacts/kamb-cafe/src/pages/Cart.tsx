import React from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag, Coffee } from 'lucide-react';
import { useCart } from '@/context/CartContext';

const DELIVERY_FEE = 25;

const EMOJIS: Record<number, string> = {
  1: '☕', 2: '🍪', 3: '🫖', 4: '🍫',
  5: '🥛', 6: '💙', 7: '🍮', 8: '🌸', 9: '🍵',
  10: '🍰', 11: '🍮', 12: '🍫', 13: '🧁',
  14: '🥐', 15: '🥑', 16: '🥖',
};

export default function Cart() {
  const { items, removeItem, updateQuantity, totalItems, totalPrice } = useCart();
  const [, navigate] = useLocation();

  const grandTotal = totalPrice + DELIVERY_FEE;

  /* ── Empty cart ── */
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex flex-col">
        <Header onBack={() => navigate('/')} />
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="w-28 h-28 rounded-full bg-[#e0f7ff] flex items-center justify-center"
          >
            <ShoppingBag className="w-14 h-14 text-[#0096c7]" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <h2 className="text-3xl font-black text-[#03045e] mb-2">سلّتك فارغة</h2>
            <p className="text-[#0077b6] mb-8">أضف منتجات من المنيو لتبدأ طلبك</p>
            <button
              onClick={() => navigate('/')}
              className="px-10 py-3.5 rounded-full bg-[#0096c7] text-white font-bold text-base hover:-translate-y-1 hover:shadow-[0_8px_24px_rgba(0,150,199,0.4)] transition-all"
            >
              تصفح المنيو
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#2b2d42]">
      <Header onBack={() => navigate('/')} />

      <div className="max-w-3xl mx-auto px-4 py-10">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-8"
        >
          <ShoppingBag className="w-7 h-7 text-[#0096c7]" />
          <h1 className="text-3xl font-black text-[#03045e]">
            سلّتك
            <span className="mr-2 text-xl font-semibold text-[#0096c7]">({totalItems} منتج)</span>
          </h1>
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* ── Items list ── */}
          <div className="flex-1 space-y-4">
            <AnimatePresence initial={false}>
              {items.map((item, idx) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40, height: 0, marginBottom: 0, padding: 0 }}
                  transition={{ duration: 0.28, delay: idx * 0.04 }}
                  className="bg-white rounded-2xl p-5 shadow-[0_4px_16px_rgba(0,150,199,0.07)] border border-[#ade8f4]/50 flex items-center gap-4"
                >
                  {/* Emoji */}
                  <div className="w-14 h-14 rounded-xl bg-[#e0f7ff] flex items-center justify-center text-2xl shrink-0 select-none">
                    {EMOJIS[item.id] ?? '☕'}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#03045e] truncate">{item.name}</p>
                    <p className="text-[#0096c7] font-semibold text-sm mt-0.5">
                      {item.price} ج.م × {item.quantity} ={' '}
                      <span className="font-black">{item.price * item.quantity} ج.م</span>
                    </p>
                  </div>

                  {/* Qty controls */}
                  <div className="flex items-center gap-2 bg-[#f0f9ff] rounded-full px-2 py-1 border border-[#ade8f4]">
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[#0077b6] hover:bg-[#0096c7] hover:text-white transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </motion.button>
                    <motion.span
                      key={item.quantity}
                      initial={{ scale: 1.3 }}
                      animate={{ scale: 1 }}
                      className="w-7 text-center font-black text-[#03045e]"
                    >
                      {item.quantity}
                    </motion.span>
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[#0077b6] hover:bg-[#0096c7] hover:text-white transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>

                  {/* Remove */}
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => removeItem(item.id)}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors shrink-0"
                    title="إزالة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Continue shopping */}
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-[#0096c7] font-semibold text-sm hover:underline underline-offset-2 mt-2"
            >
              <Plus className="w-4 h-4" />
              أضف المزيد من المنيو
            </motion.button>
          </div>

          {/* ── Order summary ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="w-full lg:w-80 bg-white rounded-2xl p-6 shadow-[0_10px_30px_rgba(0,150,199,0.09)] border border-[#ade8f4]/60 sticky top-24"
          >
            <h2 className="text-lg font-black text-[#03045e] mb-5 flex items-center gap-2">
              <Coffee className="w-4 h-4 text-[#0096c7]" />
              ملخص الطلب
            </h2>

            <div className="space-y-3 text-sm mb-5">
              {items.map(item => (
                <div key={item.id} className="flex justify-between text-[#2b2d42]/70">
                  <span>{item.name} × {item.quantity}</span>
                  <span className="font-semibold">{item.price * item.quantity} ج.م</span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#e0f0ff] pt-4 space-y-2 mb-6">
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
                <motion.span
                  key={grandTotal}
                  initial={{ scale: 1.2, color: '#0096c7' }}
                  animate={{ scale: 1, color: '#03045e' }}
                  transition={{ duration: 0.3 }}
                >
                  {grandTotal} ج.م
                </motion.span>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/checkout')}
              className="w-full py-4 rounded-xl bg-[#0096c7] text-white font-black text-base hover:bg-[#0077b6] hover:shadow-[0_8px_24px_rgba(0,150,199,0.4)] transition-all flex items-center justify-center gap-2"
            >
              المتابعة للدفع
              <ArrowLeft className="w-5 h-5 rotate-180" />
            </motion.button>

            <p className="text-center text-xs text-[#0077b6]/50 mt-3">
              🔒 الدفع آمن ومشفّر بالكامل
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function Header({ onBack }: { onBack: () => void }) {
  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-[0_4px_20px_rgba(0,150,199,0.08)]">
      <div className="max-w-3xl mx-auto px-4 h-18 flex items-center justify-between py-4">
        <span className="text-2xl font-black text-[#03045e] tracking-tighter">KAMB</span>
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[#0077b6] font-semibold hover:text-[#0096c7] transition-colors text-sm"
        >
          <span>متابعة التسوق</span>
          <ArrowLeft className="w-4 h-4 rotate-180" />
        </button>
      </div>
    </header>
  );
}
