import React from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '@/context/CartContext';

const MENU_ITEMS = [
  { id: 1, name: 'سبانش لاتيه بارد', description: 'مزيج مثالي من الإسبريسو والحليب المكثف المحلى', price: 25 },
  { id: 2, name: 'سولتيد كراميل ميكاتو', description: 'إسبريسو غني مع حليب بارد ونكهة الكراميل المملح المفضلة', price: 26 },
  { id: 3, name: 'آيس كامب لاتيه الأزرق', description: 'مشروب KAMB الخاص بنكهة الفانيلا الزرقاء المنعشة والقهوة', price: 28 },
  { id: 4, name: 'V60 كولومبي', description: 'قهوة مقطرة بعناية لتبرز الإيحاءات الفاكهية والشوكولاتة', price: 22 },
  { id: 5, name: 'فلات وايت', description: 'توازن مثالي بين طعم الإسبريسو القوي ورغوة الحليب المخملية', price: 19 },
  { id: 6, name: 'كرواسون باللوز', description: 'طازج ومقرمش يخبز يومياً في كافيه KAMB', price: 18 },
  { id: 7, name: 'تشيز كيك نيويورك', description: 'قوام كريمي غني يقدم مع صوص التوت البري الأزرق', price: 24 },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

export default function Home() {
  const { addItem, totalItems, totalPrice } = useCart();
  const [, navigate] = useLocation();

  const handleAdd = (item: typeof MENU_ITEMS[0]) => {
    addItem(item);
    toast(`تمت إضافة ${item.name} إلى سلّتك ☕`, {
      style: { background: '#03045e', color: '#fff', border: 'none', direction: 'rtl' },
    });
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col text-[#2b2d42]">
      {/* ─── Header ─── */}
      <header className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md shadow-[0_4px_20px_rgba(0,150,199,0.08)]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <span className="text-3xl font-black text-[#03045e] tracking-tighter">KAMB</span>
          <nav className="flex gap-8 text-base font-semibold text-[#0077b6]">
            <a href="#hero" className="hover:text-[#0096c7] transition-colors">الرئيسية</a>
            <a href="#menu" className="hover:text-[#0096c7] transition-colors">المنيو</a>
          </nav>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section
        id="hero"
        className="relative pt-20 min-h-[100dvh] flex items-center justify-center bg-gradient-to-b from-white to-[#ade8f4]"
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-[10%] -right-[10%] w-[50%] h-[50%] rounded-full bg-white/40 blur-[100px]" />
          <div className="absolute bottom-[10%] -left-[10%] w-[60%] h-[60%] rounded-full bg-[#0096c7]/10 blur-[120px]" />
        </div>
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="text-8xl md:text-[10rem] font-black text-[#03045e] mb-6 tracking-tight leading-none"
          >
            KAMB
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
            className="text-xl md:text-3xl text-[#0077b6] font-semibold mb-12"
          >
            حيث يلتقي هدوء البحر بنكهة القهوة الغنية
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
          >
            <a
              href="#menu"
              className="inline-flex items-center justify-center px-10 py-4 rounded-full bg-[#0096c7] text-white text-lg font-bold transition-all hover:-translate-y-1 hover:shadow-[0_8px_25px_rgba(0,150,199,0.4)]"
            >
              تصفح المنيو
            </a>
          </motion.div>
        </div>
      </section>

      {/* ─── Menu ─── */}
      <section id="menu" className="py-24 px-6 w-full">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={fadeUp}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-black text-[#03045e] inline-block relative pb-4">
              منيو KAMB الجديد
              <span className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-[#0096c7] rounded-full" />
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {MENU_ITEMS.map((item, index) => (
              <motion.div
                key={item.id}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-50px' }}
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.5, delay: index * 0.08 } },
                }}
                className="group bg-white rounded-2xl p-6 border-2 border-transparent hover:border-[#0096c7] hover:shadow-[0_10px_30px_rgba(0,150,199,0.15)] transition-all hover:-translate-y-1 flex flex-col"
              >
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-bold text-[#03045e]">{item.name}</h3>
                    <span className="text-lg font-bold text-[#0096c7] whitespace-nowrap mr-3">
                      {item.price} ر.س
                    </span>
                  </div>
                  <p className="text-[#2b2d42]/70 text-sm leading-relaxed mb-6">{item.description}</p>
                </div>
                <button
                  onClick={() => handleAdd(item)}
                  className="w-full py-3 rounded-full bg-[#f0f9ff] text-[#0077b6] font-bold border border-[#ade8f4] group-hover:bg-[#0096c7] group-hover:text-white group-hover:border-[#0096c7] transition-all duration-300"
                >
                  إضافة للسلّة
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="mt-auto bg-[#03045e] py-8 text-center text-white border-t border-[#0096c7]/20">
        <p className="font-semibold text-base tracking-wide">
          جميع الحقوق محفوظة © 2026 لكافيه KAMB
        </p>
      </footer>

      {/* ─── Floating Cart Button ─── */}
      <AnimatePresence>
        {totalItems > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
          >
            <button
              onClick={() => navigate('/checkout')}
              className="flex items-center gap-3 px-6 py-4 rounded-full bg-[#03045e] text-white shadow-[0_8px_32px_rgba(3,4,94,0.35)] hover:bg-[#0077b6] transition-colors duration-300 font-bold text-base"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>عرض السلّة</span>
              <span className="bg-[#0096c7] text-white text-sm font-black w-7 h-7 rounded-full flex items-center justify-center">
                {totalItems}
              </span>
              <span className="border-r border-white/30 pr-3 mr-1 text-[#ade8f4] font-semibold">
                {totalPrice} ر.س
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
