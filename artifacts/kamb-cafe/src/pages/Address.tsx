import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Phone, User } from 'lucide-react';
import { useCart } from '@/context/CartContext';

const DELIVERY_FEE = 25;

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay, ease: 'easeOut' },
});

export default function Address() {
  const { items, totalPrice } = useCart();
  const [, navigate] = useLocation();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    district: '',
    street: '',
    building: '',
    notes: '',
  });

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Save address to sessionStorage so checkout page can show it
    sessionStorage.setItem('kamb_address', JSON.stringify(form));
    navigate('/checkout');
  };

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
            onClick={() => navigate('/cart')}
            className="flex items-center gap-2 text-[#0077b6] font-semibold hover:text-[#0096c7] transition-colors text-sm"
          >
            <span>العودة للسلّة</span>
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
            <span className="bg-[#0096c7] text-white px-3 py-0.5 rounded-full font-bold text-xs">العنوان</span>
            <div className="flex-1 h-0.5 bg-[#e0f0ff]" />
            <span className="text-[#0096c7]/50 font-medium">الدفع</span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-10">
        <motion.div {...fadeUp(0)} className="flex items-center gap-3 mb-8">
          <MapPin className="w-7 h-7 text-[#0096c7]" />
          <h1 className="text-3xl font-black text-[#03045e]">عنوان التوصيل</h1>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name + Phone */}
          <motion.div {...fadeUp(0.05)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="الاسم الكامل"
              icon={<User className="w-4 h-4" />}
              type="text"
              value={form.name}
              onChange={set('name')}
              placeholder="أحمد محمد"
              required
            />
            <Field
              label="رقم الجوال"
              icon={<Phone className="w-4 h-4" />}
              type="tel"
              value={form.phone}
              onChange={set('phone')}
              placeholder="01XXXXXXXXX"
              required
              dir="ltr"
            />
          </motion.div>

          {/* City + District */}
          <motion.div {...fadeUp(0.08)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="المدينة / المحافظة"
              icon={<MapPin className="w-4 h-4" />}
              type="text"
              value={form.city}
              onChange={set('city')}
              placeholder="القاهرة"
              required
            />
            <Field
              label="الحي / المنطقة"
              icon={<MapPin className="w-4 h-4" />}
              type="text"
              value={form.district}
              onChange={set('district')}
              placeholder="المعادي"
              required
            />
          </motion.div>

          {/* Street + Building */}
          <motion.div {...fadeUp(0.11)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="الشارع"
              icon={<MapPin className="w-4 h-4" />}
              type="text"
              value={form.street}
              onChange={set('street')}
              placeholder="شارع مثلاً"
              required
            />
            <Field
              label="رقم المبنى / الشقة"
              icon={<MapPin className="w-4 h-4" />}
              type="text"
              value={form.building}
              onChange={set('building')}
              placeholder="مبنى 5 ، شقة 3"
            />
          </motion.div>

          {/* Notes */}
          <motion.div {...fadeUp(0.14)}>
            <label className="block text-sm font-semibold text-[#03045e] mb-2">ملاحظات إضافية (اختياري)</label>
            <textarea
              value={form.notes}
              onChange={set('notes')}
              rows={3}
              placeholder="أي تعليمات للمندوب، مثلاً: الباب الأزرق..."
              className="w-full p-4 rounded-xl border-2 border-[#e0f0ff] bg-[#f8fbff] focus:bg-white focus:border-[#0096c7] outline-none transition-all resize-none text-sm"
            />
          </motion.div>

          {/* Order summary mini */}
          <motion.div {...fadeUp(0.17)} className="bg-white rounded-2xl p-5 border border-[#ade8f4]/60 shadow-[0_4px_16px_rgba(0,150,199,0.07)]">
            <p className="text-sm font-bold text-[#03045e] mb-3">ملخص الطلب</p>
            <div className="flex justify-between text-sm text-[#0077b6] mb-1">
              <span>المجموع الفرعي</span>
              <span>{totalPrice} ج.م</span>
            </div>
            <div className="flex justify-between text-sm text-[#0077b6] mb-2">
              <span>رسوم التوصيل</span>
              <span>{DELIVERY_FEE} ج.م</span>
            </div>
            <div className="flex justify-between font-black text-[#03045e]">
              <span>الإجمالي</span>
              <span>{totalPrice + DELIVERY_FEE} ج.م</span>
            </div>
          </motion.div>

          <motion.button
            {...fadeUp(0.2)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            type="submit"
            className="w-full py-4 rounded-xl bg-[#0096c7] text-white font-black text-lg hover:bg-[#0077b6] hover:shadow-[0_8px_24px_rgba(0,150,199,0.4)] transition-all flex items-center justify-center gap-2"
          >
            المتابعة للدفع
            <ArrowLeft className="w-5 h-5 rotate-180" />
          </motion.button>
        </form>
      </div>
    </div>
  );
}

function Field({
  label, icon, type, value, onChange, placeholder, required, dir,
}: {
  label: string;
  icon: React.ReactNode;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  dir?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#03045e] mb-2">{label}</label>
      <div className="relative">
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#0096c7]">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          dir={dir}
          className="w-full pr-10 py-3.5 border-2 border-[#e0f0ff] rounded-xl text-sm focus:outline-none focus:border-[#0096c7] transition-colors bg-[#f8fbff] focus:bg-white"
        />
      </div>
    </div>
  );
}
