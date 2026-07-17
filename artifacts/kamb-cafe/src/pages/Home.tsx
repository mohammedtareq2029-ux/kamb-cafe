import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import { Phone, MapPin, Clock, Instagram, Facebook } from 'lucide-react';
import beachHero from '@/assets/beach-hero_4.jpg';

const MENU_DATA: Record<string, { name: string; price: number }[]> = {
  'مشروبات ساخنة': [
    { name: 'إسبريسو', price: 35 },
    { name: 'لاتيه', price: 50 },
    { name: 'كابتشينو', price: 50 },
    { name: 'أمريكانو', price: 40 },
  ],
  'مشروبات باردة وماتشا': [
    { name: 'آيس لاتيه', price: 55 },
    { name: 'سبانش لاتيه بارد', price: 60 },
    { name: 'آيس ماتشا لاتيه', price: 65 },
    { name: 'موهيتو منعش', price: 45 },
  ],
  'سندوتشات وخفايف': [
    { name: 'سندوتش تيركي مدخن', price: 70 },
    { name: 'كرواسون جبنة', price: 40 },
    { name: 'سندوتش كلوب', price: 80 },
  ],
  'الحلويات': [
    { name: 'مولتن كيك', price: 60 },
    { name: 'تشيز كيك', price: 65 },
    { name: 'براونيز', price: 45 },
  ],
};

const FILTER_BUTTONS = [
  { label: 'الكل', key: 'الكل' },
  { label: 'مشروبات ساخنة', key: 'مشروبات ساخنة' },
  { label: 'مشروبات باردة وماتشا', key: 'مشروبات باردة وماتشا' },
  { label: 'حلويات وخفايف', key: 'حلويات وخفايف' },
];

function getFilteredCategories(active: string): [string, { name: string; price: number }[]][] {
  if (active === 'الكل') return Object.entries(MENU_DATA);
  if (active === 'حلويات وخفايف') {
    return Object.entries(MENU_DATA).filter(
      ([cat]) => cat === 'الحلويات' || cat === 'سندوتشات وخفايف'
    );
  }
  return Object.entries(MENU_DATA).filter(([cat]) => cat === active);
}

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const [activeFilter, setActiveFilter] = useState('الكل');
  const { scrollY } = useScroll();

  const rawParallax = useTransform(scrollY, [0, 800], [0, 250]);
  const parallaxY = useSpring(rawParallax, { stiffness: 50, damping: 20 });
  const headerBg = useTransform(scrollY, [0, 100], ['rgba(240,249,255,0)', 'rgba(240,249,255,0.97)']);
  const headerShadow = useTransform(scrollY, [0, 100], ['0 0 0 rgba(0,0,0,0)', '0 4px 24px rgba(12,45,74,0.08)']);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: 'smooth' });
  };

  const filtered = getFilteredCategories(activeFilter);

  return (
    <div className="min-h-screen bg-[#f0f9ff] text-[#0c2d4a]">

      {/* ─── HEADER ─── */}
      <motion.header
        style={{ backgroundColor: headerBg, boxShadow: headerShadow }}
        className="fixed top-0 inset-x-0 z-50 backdrop-blur-lg"
      >
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">☕</span>
            <span className="text-2xl font-black text-[#0369a1] tracking-tight">Kamb Cafe</span>
          </div>

          <nav className="flex items-center gap-8 text-base font-bold">
            <button onClick={() => scrollToSection('home')} className="text-[#0ea5e9] hover:text-[#0369a1] transition-colors">
              الرئيسية
            </button>
            <button onClick={() => scrollToSection('menu')} className="text-[#0ea5e9] hover:text-[#0369a1] transition-colors">
              المنيو
            </button>
            <button onClick={() => scrollToSection('contact')} className="text-[#0ea5e9] hover:text-[#0369a1] transition-colors">
              فروعنا والتواصل
            </button>
          </nav>
        </div>
      </motion.header>

      {/* ─── HERO SECTION ─── */}
      <section id="home" ref={heroRef} className="relative overflow-hidden min-h-[100dvh] flex items-center justify-center">
        <motion.div style={{ y: parallaxY }} className="absolute inset-0 scale-110 origin-center">
          <img src={beachHero} alt="كامب كافيه" className="w-full h-full object-cover" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c2d4a]/65 via-[#0369a1]/30 to-[#0c2d4a]/75" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_60%,rgba(186,230,253,0.15)_0%,transparent_70%)]" />

        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-6xl md:text-8xl font-black text-white leading-tight mb-6"
            style={{ textShadow: '0 4px 30px rgba(12,45,74,0.5)' }}
          >
            أهلاً بكم في كامب كافيه
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.3 }}
            className="text-xl md:text-2xl text-[#bae6fd]/95 font-semibold mb-12 leading-relaxed max-w-3xl mx-auto"
          >
            مساحتكم الهادئة لفنجان قهوة مظبوط ومشروبات مبتكرة تناسب يومكم
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <button
              onClick={() => scrollToSection('menu')}
              className="inline-flex items-center justify-center px-12 py-5 rounded-full bg-[#38bdf8] text-[#0c2d4a] text-lg font-black transition-all hover:bg-[#7dd3fc] hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(56,189,248,0.45)] active:scale-95"
            >
              تصفح المنيو
            </button>
          </motion.div>
        </div>

        {/* Decorative bottom curve */}
        <div className="absolute bottom-0 inset-x-0 leading-none pointer-events-none">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-32 fill-[#f0f9ff]">
            <motion.path
              d="M0,70 C360,120 720,30 1080,70 C1260,90 1380,50 1440,70 L1440,120 L0,120 Z"
              animate={{
                d: [
                  'M0,70 C360,120 720,30 1080,70 C1260,90 1380,50 1440,70 L1440,120 L0,120 Z',
                  'M0,50 C360,20 720,100 1080,50 C1260,30 1380,90 1440,50 L1440,120 L0,120 Z',
                  'M0,70 C360,120 720,30 1080,70 C1260,90 1380,50 1440,70 L1440,120 L0,120 Z',
                ],
              }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
        </div>
      </section>

      {/* ─── MENU SECTION ─── */}
      <section id="menu" className="py-24 px-6 w-full">
        <div className="max-w-6xl mx-auto">

          {/* Section heading */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.7 }}
            className="text-center mb-12"
          >
            <p className="text-[#0ea5e9] font-bold tracking-widest uppercase text-sm mb-4">ما نقدمه لكم</p>
            <h2 className="text-5xl md:text-6xl font-black text-[#0c2d4a] inline-block relative pb-6">
              قائمة المشروبات والمأكولات
              <span className="absolute bottom-0 left-1/4 right-1/4 h-1.5 bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent rounded-full" />
            </h2>
          </motion.div>

          {/* ── FILTER BUTTONS ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="flex flex-wrap justify-center gap-3 mb-14"
          >
            {FILTER_BUTTONS.map((btn) => {
              const isActive = activeFilter === btn.key;
              return (
                <motion.button
                  key={btn.key}
                  onClick={() => setActiveFilter(btn.key)}
                  whileTap={{ scale: 0.95 }}
                  className="relative min-w-[7rem] px-6 py-3.5 rounded-full text-base md:text-lg font-bold transition-all duration-250 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
                  style={{
                    background: isActive
                      ? 'linear-gradient(135deg, #38bdf8 0%, #34d399 100%)'
                      : '#ffffff',
                    color: isActive ? '#0c2d4a' : '#0369a1',
                    border: isActive ? '2px solid transparent' : '2px solid #bae6fd',
                    boxShadow: isActive
                      ? '0 8px 24px rgba(56,189,248,0.38), 0 2px 6px rgba(52,211,153,0.22)'
                      : '0 2px 8px rgba(12,45,74,0.06)',
                    transform: isActive ? 'translateY(-3px)' : 'translateY(0)',
                  }}
                >
                  {/* Active glow ring */}
                  {isActive && (
                    <motion.span
                      layoutId="filter-pill"
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: 'linear-gradient(135deg, #38bdf8 0%, #34d399 100%)',
                        zIndex: -1,
                      }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  {btn.label}
                </motion.button>
              );
            })}
          </motion.div>

          {/* ── MENU CARDS (animated on filter change) ── */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFilter}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="grid md:grid-cols-2 gap-12"
            >
              {filtered.map(([category, items], catIndex) => (
                <motion.div
                  key={category}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: catIndex * 0.08 }}
                  className="bg-white rounded-3xl p-8 shadow-[0_8px_30px_rgba(12,45,74,0.07)] border border-[#bae6fd]"
                >
                  <h3 className="text-2xl font-black text-[#0369a1] mb-6 pb-4 border-b-2 border-[#38bdf8]">
                    {category}
                  </h3>

                  <div className="space-y-3">
                    {items.map((item, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.35, delay: idx * 0.05 }}
                        className="flex items-center gap-4 py-3 border-b border-[#e0f2fe] last:border-0 group hover:bg-[#e0f2fe]/50 rounded-2xl px-3 -mx-3 transition-all duration-200"
                      >
                        {/*
                          ── IMAGE PLACEHOLDER ─────────────────────────────────────
                          To swap in a real photo, replace this <div> with an <img>:

                            <img
                              src="/photos/espresso.jpg"
                              alt={item.name}
                              className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0
                                         rounded-2xl object-cover
                                         border border-[#bae6fd]
                                         shadow-[0_4px_14px_rgba(56,189,248,0.18)]"
                            />
                          ──────────────────────────────────────────────────────────
                        */}
                        <div
                          data-slot="menu-item-image"
                          className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-2xl
                                     border border-[#bae6fd]
                                     shadow-[0_4px_14px_rgba(56,189,248,0.18)]
                                     bg-gradient-to-br from-[#e0f2fe] via-[#cffafe] to-[#d1fae5]
                                     flex flex-col items-center justify-center gap-1
                                     group-hover:shadow-[0_6px_20px_rgba(56,189,248,0.3)]
                                     group-hover:scale-[1.04]
                                     transition-all duration-200 overflow-hidden"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-6 h-6 sm:w-7 sm:h-7 text-[#38bdf8]/70"
                          >
                            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                            <circle cx="12" cy="13" r="3" />
                          </svg>
                          <span className="text-[9px] sm:text-[10px] font-bold text-[#0ea5e9]/60 leading-none tracking-wide">
                            صورة
                          </span>
                        </div>

                        {/* Item name + price */}
                        <div className="flex flex-1 items-center justify-between min-w-0 gap-2">
                          <span className="text-[#0c2d4a] font-semibold text-base sm:text-lg leading-snug group-hover:text-[#0369a1] transition-colors truncate">
                            {item.name}
                          </span>
                          <span className="text-[#0369a1] font-black text-lg sm:text-xl whitespace-nowrap flex-shrink-0">
                            {item.price}
                            <span className="text-xs sm:text-sm font-bold mr-0.5">ج.م</span>
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>

        </div>
      </section>

      {/* ─── CONTACT SECTION ─── */}
      <section id="contact" className="py-24 px-6 w-full bg-gradient-to-b from-[#f0f9ff] to-[#e0f2fe]">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.7 }}
            className="text-center mb-16"
          >
            <p className="text-[#0ea5e9] font-bold tracking-widest uppercase text-sm mb-4">نورونا</p>
            <h2 className="text-5xl md:text-6xl font-black text-[#0c2d4a] inline-block relative pb-6">
              فروعنا وتواصل معنا
              <span className="absolute bottom-0 left-1/4 right-1/4 h-1.5 bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent rounded-full" />
            </h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-white rounded-3xl p-10 shadow-[0_12px_40px_rgba(12,45,74,0.09)] border-2 border-[#bae6fd]"
          >
            <div className="grid md:grid-cols-3 gap-8">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#bae6fd]/60 flex items-center justify-center mb-2">
                  <MapPin className="w-7 h-7 text-[#0369a1]" />
                </div>
                <h3 className="text-lg font-black text-[#0c2d4a]">العنوان</h3>
                <p className="text-[#0369a1] font-semibold leading-relaxed">
                  مصر الجديدة، النزهة
                </p>
              </div>

              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#bae6fd]/60 flex items-center justify-center mb-2">
                  <Clock className="w-7 h-7 text-[#0369a1]" />
                </div>
                <h3 className="text-lg font-black text-[#0c2d4a]">مواعيد العمل</h3>
                <p className="text-[#0369a1] font-semibold leading-relaxed">
                  يومياً من 8 صباحاً<br />حتى 12 منتصف الليل
                </p>
              </div>

              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#bae6fd]/60 flex items-center justify-center mb-2">
                  <Phone className="w-7 h-7 text-[#0369a1]" />
                </div>
                <h3 className="text-lg font-black text-[#0c2d4a]">رقم الهاتف</h3>
                <p className="text-[#0369a1] font-semibold" dir="ltr">
                  01xxxxxxxxx
                </p>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t-2 border-[#bae6fd] flex items-center justify-center gap-6">
              <a
                href="#"
                className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-95"
              >
                <Instagram className="w-5 h-5" />
                الانستجرام
              </a>
              <a
                href="#"
                className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#4267B2] to-[#385898] text-white font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-95"
              >
                <Facebook className="w-5 h-5" />
                الفيسبوك
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="mt-auto bg-[#0c2d4a] py-8 text-center text-white border-t-4 border-[#0369a1]">
        <p className="font-bold text-lg tracking-wide">
          جميع الحقوق محفوظة © كامب كافيه 2026
        </p>
      </footer>
    </div>
  );
}
