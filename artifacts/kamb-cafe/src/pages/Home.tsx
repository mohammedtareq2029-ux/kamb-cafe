import React, { useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion';
import { toast } from 'sonner';
import { ShoppingCart, Plus, LogOut, ChevronDown } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import AuthModal from '@/components/AuthModal';
import beachHero from '@/assets/beach-hero_3.jpg';

const CATEGORIES = ['الكل', 'مشروبات ساخنة', 'مشروبات باردة', 'حلويات', 'وجبات خفيفة'];

const MENU_ITEMS = [
  // Hot Drinks
  { id: 1,  name: 'فلات وايت', description: 'توازن مثالي بين الإسبريسو القوي ورغوة الحليب المخملية الناعمة', price: 85,  emoji: '☕', category: 'مشروبات ساخنة' },
  { id: 2,  name: 'أوريو هوت لاتيه', description: 'لاتيه دافئ بنكهة الأوريو مع رغوة الحليب والكريمة فوق', price: 95,  emoji: '🍪', category: 'مشروبات ساخنة' },
  { id: 3,  name: 'V60 إثيوبي', description: 'قهوة مقطرة بعناية بنكهات فاكهية طبيعية وعطر زهري مميز', price: 110, emoji: '🫖', category: 'مشروبات ساخنة' },
  { id: 4,  name: 'موكا بالكراميل', description: 'إسبريسو غني مع شوكولاتة دافئة وصوص كراميل ذهبي', price: 90,  emoji: '🍫', category: 'مشروبات ساخنة' },
  // Cold Drinks
  { id: 5,  name: 'سبانش لاتيه بارد', description: 'مزيج مثالي من الإسبريسو والحليب المكثف المحلى على ثلج', price: 95,  emoji: '🥛', category: 'مشروبات باردة' },
  { id: 6,  name: 'آيس KAMB الأزرق', description: 'مشروب KAMB الخاص بنكهة الفانيلا الزرقاء المنعشة والقهوة', price: 105, emoji: '💙', category: 'مشروبات باردة' },
  { id: 7,  name: 'سولتد كراميل ميكاتو', description: 'إسبريسو بارد مع حليب وصوص الكراميل المملح المفضل', price: 100, emoji: '🍮', category: 'مشروبات باردة' },
  { id: 8,  name: 'بيوتيفول لاتيه', description: 'مزيج ورد الجوري والبرتقال مع الحليب والإسبريسو البارد', price: 110, emoji: '🌸', category: 'مشروبات باردة' },
  { id: 9,  name: 'ماتشا لاتيه بارد', description: 'شاي الماتشا الياباني مع حليب اللوز على ثلج مجروش', price: 120, emoji: '🍵', category: 'مشروبات باردة' },
  // Desserts
  { id: 10, name: 'تشيز كيك نيويورك', description: 'قوام كريمي غني يقدم مع صوص التوت البري الأزرق الطازج', price: 95,  emoji: '🍰', category: 'حلويات' },
  { id: 11, name: 'تيراميسو KAMB', description: 'الكلاسيكي الإيطالي بلمسة KAMB — يُقدم في كوب زجاجي أنيق', price: 105, emoji: '🍮', category: 'حلويات' },
  { id: 12, name: 'براونيز بالبندق', description: 'براونيز شوكولاتة غنية مع مكسرات البندق المحمص والكريمة', price: 80,  emoji: '🍫', category: 'حلويات' },
  { id: 13, name: 'كب كيك الفانيلا', description: 'كب كيك طازج يومي مع كريمة البتركريم والزهور السكرية', price: 65,  emoji: '🧁', category: 'حلويات' },
  // Snacks
  { id: 14, name: 'كرواسون باللوز', description: 'طازج ومقرمش يُخبز يومياً ومحشو بكريمة اللوز الفرنسية', price: 75,  emoji: '🥐', category: 'وجبات خفيفة' },
  { id: 15, name: 'سندويش أفوكادو', description: 'خبز محمص مع الأفوكادو الطازج والبيض المسلوق والسمسم', price: 120, emoji: '🥑', category: 'وجبات خفيفة' },
  { id: 16, name: 'باغيت جبن وزعتر', description: 'خبز باغيت فرنسي محمص مع جبن المزارعين والزعتر الجبلي', price: 85,  emoji: '🥖', category: 'وجبات خفيفة' },
];

export default function Home() {
  const { addItem, totalItems, totalPrice, items } = useCart();
  const { user, isLoggedIn, logout } = useAuth();
  const [, navigate] = useLocation();
  const [authOpen, setAuthOpen] = useState(false);
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [addedMap, setAddedMap] = useState<Record<number, boolean>>({});
  const [activeCategory, setActiveCategory] = useState('الكل');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  const { scrollY } = useScroll();
  const rawParallax = useTransform(scrollY, [0, 600], [0, 180]);
  const parallaxY = useSpring(rawParallax, { stiffness: 60, damping: 20 });
  const headerBg = useTransform(scrollY, [0, 80], ['rgba(255,255,255,0)', 'rgba(255,255,255,0.96)']);
  const headerShadow = useTransform(scrollY, [0, 80], ['0 0 0 rgba(0,150,199,0)', '0 4px 20px rgba(0,150,199,0.12)']);

  const handleAdd = (item: typeof MENU_ITEMS[0]) => {
    addItem({ id: item.id, name: item.name, price: item.price });
    setAddedMap(prev => ({ ...prev, [item.id]: true }));
    setTimeout(() => setAddedMap(prev => ({ ...prev, [item.id]: false })), 1800);
    toast(`تمت الإضافة — ${item.name}`, {
      style: { background: '#03045e', color: '#fff', border: 'none', direction: 'rtl' },
    });
  };

  const cartCount = (id: number) => items.find(i => i.id === id)?.quantity ?? 0;

  const filtered = activeCategory === 'الكل'
    ? MENU_ITEMS
    : MENU_ITEMS.filter(i => i.category === activeCategory);

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col text-[#2b2d42]">

      {/* ─── Header ─── */}
      <motion.header
        style={{ backgroundColor: headerBg, boxShadow: headerShadow }}
        className="fixed top-0 inset-x-0 z-50 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <span className="text-3xl font-black text-[#03045e] tracking-tighter">KAMB</span>
          <nav className="flex items-center gap-6 text-base font-semibold text-[#0077b6]">
            <a href="#hero" className="hover:text-[#0096c7] transition-colors">الرئيسية</a>
            <a href="#menu" className="hover:text-[#0096c7] transition-colors">المنيو</a>

            {isLoggedIn ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(o => !o)}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#0096c7]/10 border border-[#0096c7]/30 hover:bg-[#0096c7]/15 transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-[#0096c7] text-white font-black text-sm flex items-center justify-center">
                    {user!.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="text-[#03045e] font-bold text-sm">{user!.name}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#0096c7] transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.95 }}
                      className="absolute left-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-[#e0f0ff] overflow-hidden z-50"
                    >
                      <div className="px-4 py-3 border-b border-[#e0f0ff] bg-[#f8fbff]">
                        <p className="font-bold text-[#03045e] text-sm">{user!.name}</p>
                        <p className="text-xs text-[#0096c7]">@{user!.username}</p>
                      </div>
                      <button
                        onClick={() => { logout(); setUserMenuOpen(false); }}
                        className="w-full flex items-center gap-2 px-4 py-3 text-sm font-semibold text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        تسجيل الخروج
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="px-5 py-2 rounded-full bg-[#0096c7] text-white font-bold text-sm hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(0,150,199,0.35)] transition-all active:scale-95"
              >
                تسجيل الدخول
              </button>
            )}
          </nav>
        </div>
      </motion.header>

      {/* ─── Hero ─── */}
      <section id="hero" ref={heroRef} className="relative overflow-hidden min-h-[100dvh] flex items-center justify-center">
        <motion.div style={{ y: parallaxY }} className="absolute inset-0 scale-[1.25] origin-top">
          <img src={beachHero} alt="شاطئ KAMB" className="w-full h-full object-cover" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#03045e]/55 via-[#0096c7]/20 to-[#03045e]/70" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_60%,rgba(173,232,244,0.18)_0%,transparent_70%)] animate-pulse" />

        {/* ── Wooden sign — full-width, pinned just below header ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute top-20 inset-x-0 z-10"
        >
          {/* Rope hooks */}
          <div className="flex justify-between px-8 mb-[-2px] pointer-events-none select-none">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-0">
                <div className="w-1 h-4 bg-[#8B6914]/70 rounded-b" />
                <div className="w-3 h-3 rounded-full border-2 border-[#8B6914]/80 bg-[#c9a84c]/30" />
              </div>
            ))}
          </div>

          {/* The sign board */}
          <div
            className="mx-0 w-full flex items-center justify-between px-10 py-3.5 select-none"
            style={{
              background: 'linear-gradient(180deg, #7c4a1e 0%, #5c3310 40%, #7c4a1e 70%, #4a2508 100%)',
              borderTop: '3px solid #a0622a',
              borderBottom: '4px solid #3b1e08',
              boxShadow: '0 6px 24px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,200,100,0.15)',
            }}
          >
            {/* Wood grain lines */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
              backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 8px, rgba(255,255,255,0.08) 8px, rgba(255,255,255,0.08) 9px)',
            }} />

            {/* Left ornament */}
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[#f4c56a] text-xl opacity-80">✦</span>
              <div className="h-px w-16 bg-gradient-to-r from-transparent to-[#f4c56a]/50" />
            </div>

            {/* Main text */}
            <div className="flex items-center gap-3">
              <span
                className="font-black tracking-[0.25em] uppercase text-[#f4c56a]"
                style={{
                  fontSize: 'clamp(1.1rem, 2.8vw, 1.75rem)',
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  textShadow: '0 1px 4px rgba(0,0,0,0.7), 0 0 12px rgba(244,197,106,0.3)',
                  letterSpacing: '0.28em',
                }}
              >
                KAMB
              </span>
              <span className="text-[#f4c56a]/40 text-sm font-bold">|</span>
              <span
                className="font-semibold tracking-[0.2em] uppercase text-[#ffe9a8]"
                style={{
                  fontSize: 'clamp(0.85rem, 2vw, 1.3rem)',
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  textShadow: '0 1px 4px rgba(0,0,0,0.7)',
                  letterSpacing: '0.24em',
                }}
              >
                CAFÉ
              </span>
            </div>

            {/* Right ornament */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="h-px w-16 bg-gradient-to-l from-transparent to-[#f4c56a]/50" />
              <span className="text-[#f4c56a] text-xl opacity-80">✦</span>
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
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
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-xl md:text-2xl text-white/90 font-semibold mb-12 drop-shadow"
          >
            حيث يلتقي هدوء البحر بنكهة القهوة الغنية
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <a
              href="#menu"
              className="inline-flex items-center justify-center px-10 py-4 rounded-full bg-[#0096c7] text-white text-lg font-bold transition-all hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(0,150,199,0.5)] active:scale-95"
            >
              تصفح المنيو
            </a>
            <button
              onClick={() => setAuthOpen(true)}
              className="inline-flex items-center justify-center px-10 py-4 rounded-full border-2 border-white/60 text-white text-lg font-bold backdrop-blur-sm hover:bg-white/15 transition-all hover:-translate-y-1 active:scale-95"
            >
              {isLoggedIn ? `مرحباً ${user!.name} 👋` : 'تسجيل الدخول'}
            </button>
          </motion.div>
        </div>

        {/* Animated wave */}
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
            className="text-center mb-10"
          >
            <p className="text-[#0096c7] font-semibold tracking-widest uppercase text-sm mb-3">اختر ما يناسبك</p>
            <h2 className="text-5xl font-black text-[#03045e] inline-block relative pb-5">
              منيو KAMB
              <span className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-gradient-to-r from-transparent via-[#0096c7] to-transparent rounded-full" />
            </h2>
          </motion.div>

          {/* Category filter */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex flex-wrap justify-center gap-3 mb-12"
          >
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className="relative px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-200"
                style={{
                  color: activeCategory === cat ? '#fff' : '#0077b6',
                  background: activeCategory === cat ? '#0096c7' : '#f0f9ff',
                  border: `1.5px solid ${activeCategory === cat ? '#0096c7' : '#ade8f4'}`,
                  boxShadow: activeCategory === cat ? '0 6px 18px rgba(0,150,199,0.3)' : 'none',
                  transform: activeCategory === cat ? 'translateY(-2px)' : 'none',
                }}
              >
                {cat}
              </button>
            ))}
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {filtered.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  onHoverStart={() => setActiveCard(item.id)}
                  onHoverEnd={() => setActiveCard(null)}
                  className="group relative bg-white rounded-2xl overflow-hidden border-2 transition-all duration-300 cursor-default"
                  style={{
                    boxShadow: activeCard === item.id ? '0 16px 40px rgba(0,150,199,0.18)' : '0 4px 16px rgba(0,0,0,0.05)',
                    borderColor: activeCard === item.id ? '#0096c7' : 'transparent',
                    transform: activeCard === item.id ? 'translateY(-6px)' : 'translateY(0)',
                  }}
                >
                  <div className="h-1.5 bg-gradient-to-r from-[#ade8f4] via-[#0096c7] to-[#0077b6]" />

                  <div className="p-6 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-4">
                      <motion.span
                        animate={{ scale: activeCard === item.id ? 1.15 : 1, rotate: activeCard === item.id ? 8 : 0 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                        className="text-4xl select-none"
                      >
                        {item.emoji}
                      </motion.span>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#0096c7] bg-[#e0f7ff] px-2.5 py-1 rounded-full">
                          {item.category}
                        </span>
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
                    </div>

                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-[#03045e] leading-snug mb-2">{item.name}</h3>
                      <p className="text-[#2b2d42]/65 text-sm leading-relaxed mb-5">{item.description}</p>
                    </div>

                    <div className="flex items-center justify-between gap-3 mt-2">
                      <span className="text-2xl font-black text-[#0096c7]">
                        {item.price}
                        <span className="text-sm font-semibold text-[#0077b6]/80 mr-0.5"> ج.م</span>
                      </span>

                      <motion.button
                        onClick={() => handleAdd(item)}
                        whileTap={{ scale: 0.92 }}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm transition-colors duration-300"
                        style={{
                          background: addedMap[item.id] ? '#0077b6' : activeCard === item.id ? '#0096c7' : '#f0f9ff',
                          color: addedMap[item.id] || activeCard === item.id ? '#fff' : '#0077b6',
                          border: '1.5px solid',
                          borderColor: activeCard === item.id ? '#0096c7' : '#ade8f4',
                        }}
                      >
                        <AnimatePresence mode="wait">
                          {addedMap[item.id] ? (
                            <motion.span key="added" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                              تمت الإضافة ✓
                            </motion.span>
                          ) : (
                            <motion.span key="add" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex items-center gap-1.5">
                              <Plus className="w-3.5 h-3.5" />
                              إضافة للسلّة
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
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
              onClick={() => navigate('/cart')}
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
                {totalPrice} ج.م
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auth Modal */}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
