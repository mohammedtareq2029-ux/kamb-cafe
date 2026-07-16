import React, { useRef, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion';
import { toast } from 'sonner';
import { ShoppingCart, Plus } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import beachHero from '@/assets/beach-hero.jpg';

const MENU_ITEMS = [
  { id: 1, name: 'سبانش لاتيه بارد', description: 'مزيج مثالي من الإسبريسو والحليب المكثف المحلى', price: 25, emoji: '🥛' },
  { id: 2, name: 'سولتيد كراميل ميكاتو', description: 'إسبريسو غني مع حليب بارد ونكهة الكراميل المملح المفضلة', price: 26, emoji: '🍮' },
  { id: 3, name: 'آيس كامب لاتيه الأزرق', description: 'مشروب KAMB الخاص بنكهة الفانيلا الزرقاء المنعشة والقهوة', price: 28, emoji: '💙' },
  { id: 4, name: 'V60 كولومبي', description: 'قهوة مقطرة بعناية لتبرز الإيحاءات الفاكهية والشوكولاتة', price: 22, emoji: '☕' },
  { id: 5, name: 'فلات وايت', description: 'توازن مثالي بين طعم الإسبريسو القوي ورغوة الحليب المخملية', price: 19, emoji: '🤍' },
  { id: 6, name: 'كرواسون باللوز', description: 'طازج ومقرمش يخبز يومياً في كافيه KAMB', price: 18, emoji: '🥐' },
  { id: 7, name: 'تشيز كيك نيويورك', description: 'قوام كريمي غني يقدم مع صوص التوت البري الأزرق', price: 24, emoji: '🍰' },
];

export default function Home() {
  const { addItem, totalItems, totalPrice, items } = useCart();
  const [, navigate] = useLocation();
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [addedMap, setAddedMap] = useState<Record<number, boolean>>({});
  const heroRef = useRef<HTMLDivElement>(null);

  // Parallax for hero image
  const { scrollY } = useScroll();
  const rawParallax = useTransform(scrollY, [0, 600], [0, 180]);
  const parallaxY = useSpring(rawParallax, { stiffness: 60, damping: 20 });

  // Header opacity on scroll
  const headerBg = useTransform(scrollY, [0, 80], ['rgba(255,255,255,0)', 'rgba(255,255,255,0.95)']);
  const headerShadow = useTransform(scrollY, [0, 80], ['0 0 0 rgba(0,150,199,0)', '0 4px 20px rgba(0,150,199,0.12)']);

  const handleAdd = (item: typeof MENU_ITEMS[0]) => {
    addItem({ id: item.id, name: item.name, price: item.price });
    setAddedMap(prev => ({ ...prev, [item.id]: true }));
    setTimeout(() => setAddedMap(prev => ({ ...prev, [item.id]: false })), 1800);
    toast(`تمت الإضافة — ${item.name} ☕`, {
      style: { background: '#03045e', color: '#fff', border: 'none', direction: 'rtl' },
    });
  };

  const cartCount = (id: number) => items.find(i => i.id === id)?.quantity ?? 0;

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col text-[#2b2d42]">

      {/* ─── Header (fades in on scroll) ─── */}
      <motion.header
        style={{ backgroundColor: headerBg, boxShadow: headerShadow }}
        className="fixed top-0 inset-x-0 z-50 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <span className="text-3xl font-black text-[#03045e] tracking-tighter drop-shadow-sm">KAMB</span>
          <nav className="flex gap-8 text-base font-semibold text-[#0077b6]">
            <a href="#hero" className="hover:text-[#0096c7] transition-colors">الرئيسية</a>
            <a href="#menu" className="hover:text-[#0096c7] transition-colors">المنيو</a>
          </nav>
        </div>
      </motion.header>

      {/* ─── Hero with Beach Image + Parallax ─── */}
      <section
        id="hero"
        ref={heroRef}
        className="relative overflow-hidden min-h-[100dvh] flex items-center justify-center"
      >
        {/* Beach image — parallax */}
        <motion.div
          style={{ y: parallaxY }}
          className="absolute inset-0 scale-[1.25] origin-top"
        >
          <img
            src={beachHero}
            alt="شاطئ KAMB"
            className="w-full h-full object-cover"
          />
        </motion.div>

        {/* Dark + gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#03045e]/55 via-[#0096c7]/20 to-[#03045e]/70" />

        {/* Animated shimmer on water */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_60%,rgba(173,232,244,0.18)_0%,transparent_70%)] animate-pulse" />

        {/* Content */}
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="inline-block px-4 py-1.5 rounded-full border border-white/30 bg-white/10 backdrop-blur-sm text-white/80 text-sm font-semibold tracking-widest mb-6 uppercase"
          >
            كافيه على الشاطئ
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="text-[7rem] md:text-[11rem] font-black text-white leading-none mb-4 tracking-tight"
            style={{ textShadow: '0 4px 40px rgba(0,150,199,0.5)' }}
          >
            KAMB
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
            className="text-xl md:text-2xl text-white/90 font-semibold mb-12 drop-shadow"
          >
            حيث يلتقي هدوء البحر بنكهة القهوة الغنية
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: 'easeOut' }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <a
              href="#menu"
              className="inline-flex items-center justify-center px-10 py-4 rounded-full bg-[#0096c7] text-white text-lg font-bold transition-all hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(0,150,199,0.5)] active:scale-95"
            >
              تصفح المنيو
            </a>
            <a
              href="#menu"
              className="inline-flex items-center justify-center px-10 py-4 rounded-full border-2 border-white/60 text-white text-lg font-bold backdrop-blur-sm hover:bg-white/15 transition-all hover:-translate-y-1 active:scale-95"
            >
              اكتشف قصتنا
            </a>
          </motion.div>
        </div>

        {/* Animated wave at bottom */}
        <div className="absolute bottom-0 inset-x-0 leading-none pointer-events-none">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="w-full h-24 fill-[#f8f9fa]">
            <motion.path
              d="M0,60 C240,100 480,20 720,60 C960,100 1200,20 1440,60 L1440,100 L0,100 Z"
              animate={{ d: [
                'M0,60 C240,100 480,20 720,60 C960,100 1200,20 1440,60 L1440,100 L0,100 Z',
                'M0,40 C240,10  480,80 720,40 C960,10  1200,80 1440,40 L1440,100 L0,100 Z',
                'M0,60 C240,100 480,20 720,60 C960,100 1200,20 1440,60 L1440,100 L0,100 Z',
              ]}}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
        </div>
      </section>

      {/* ─── Menu ─── */}
      <section id="menu" className="py-28 px-6 w-full">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <p className="text-[#0096c7] font-semibold tracking-widest uppercase text-sm mb-3">اختر ما يناسبك</p>
            <h2 className="text-5xl font-black text-[#03045e] inline-block relative pb-5">
              منيو KAMB الجديد
              <span className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-gradient-to-r from-transparent via-[#0096c7] to-transparent rounded-full" />
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {MENU_ITEMS.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: index * 0.07 }}
                onHoverStart={() => setActiveCard(item.id)}
                onHoverEnd={() => setActiveCard(null)}
                className="group relative bg-white rounded-2xl overflow-hidden border-2 border-transparent transition-all duration-300 cursor-default"
                style={{
                  boxShadow: activeCard === item.id
                    ? '0 16px 40px rgba(0,150,199,0.18)'
                    : '0 4px 16px rgba(0,0,0,0.05)',
                  borderColor: activeCard === item.id ? '#0096c7' : 'transparent',
                  transform: activeCard === item.id ? 'translateY(-6px)' : 'translateY(0)',
                }}
              >
                {/* Top color bar */}
                <div className="h-1.5 bg-gradient-to-r from-[#ade8f4] via-[#0096c7] to-[#0077b6]" />

                <div className="p-6 flex flex-col h-full">
                  {/* Emoji + count badge */}
                  <div className="flex items-start justify-between mb-4">
                    <motion.span
                      animate={{ scale: activeCard === item.id ? 1.15 : 1, rotate: activeCard === item.id ? 8 : 0 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                      className="text-4xl select-none"
                    >
                      {item.emoji}
                    </motion.span>

                    <AnimatePresence>
                      {cartCount(item.id) > 0 && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          className="bg-[#0096c7] text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center"
                        >
                          {cartCount(item.id)}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold text-[#03045e] leading-snug">{item.name}</h3>
                    </div>
                    <p className="text-[#2b2d42]/65 text-sm leading-relaxed mb-5">{item.description}</p>
                  </div>

                  {/* Price + button */}
                  <div className="flex items-center justify-between gap-3 mt-2">
                    <span className="text-2xl font-black text-[#0096c7]">{item.price}
                      <span className="text-sm font-semibold text-[#0077b6]/80 mr-0.5"> ر.س</span>
                    </span>

                    <motion.button
                      onClick={() => handleAdd(item)}
                      whileTap={{ scale: 0.92 }}
                      className="relative flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm overflow-hidden transition-colors duration-300"
                      style={{
                        background: addedMap[item.id] ? '#0077b6' : activeCard === item.id ? '#0096c7' : '#f0f9ff',
                        color: addedMap[item.id] || activeCard === item.id ? '#fff' : '#0077b6',
                        border: '1.5px solid',
                        borderColor: activeCard === item.id ? '#0096c7' : '#ade8f4',
                      }}
                    >
                      <AnimatePresence mode="wait">
                        {addedMap[item.id] ? (
                          <motion.span
                            key="added"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            className="flex items-center gap-1.5"
                          >
                            <span>تمت الإضافة</span>
                          </motion.span>
                        ) : (
                          <motion.span
                            key="add"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            className="flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>إضافة للسلّة</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="mt-auto bg-[#03045e] py-8 text-center text-white border-t border-[#0096c7]/20">
        <p className="font-semibold tracking-wide">جميع الحقوق محفوظة © 2026 لكافيه KAMB</p>
      </footer>

      {/* ─── Floating Cart ─── */}
      <AnimatePresence>
        {totalItems > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 80, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
          >
            <motion.button
              onClick={() => navigate('/checkout')}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-3 px-7 py-4 rounded-full bg-[#03045e] text-white shadow-[0_8px_32px_rgba(3,4,94,0.38)] font-bold text-base"
            >
              <ShoppingCart className="w-5 h-5 text-[#ade8f4]" />
              <span>عرض السلّة</span>
              <motion.span
                key={totalItems}
                initial={{ scale: 1.5 }}
                animate={{ scale: 1 }}
                className="bg-[#0096c7] text-white text-xs font-black w-7 h-7 rounded-full flex items-center justify-center"
              >
                {totalItems}
              </motion.span>
              <span className="border-r border-white/25 pl-3 ml-1 text-[#ade8f4] font-semibold">
                {totalPrice} ر.س
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
