import { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import { Phone, MapPin, Clock, Instagram, Facebook, ShoppingCart, Plus, Minus, X, Trash2, ChevronRight, CheckCircle2, LogIn, History, AlertCircle, Copy, Check, UploadCloud, Image as ImageIcon, Loader2 } from 'lucide-react';
import beachHero from '@/assets/beach-hero_4.jpg';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import AuthModal    from '@/components/AuthModal';
import OrderHistory from '@/components/OrderHistory';

// ─── Types ────────────────────────────────────────────────────────────────────
interface CartItem { name: string; nameEn: string; price: number; qty: number }
type OrderType = 'dine-in' | 'takeaway' | 'delivery';
type PaymentMethod = 'cash' | 'instapay';
type CheckoutStep = 'cart' | 'form' | 'success';

export interface DbProduct {
  id: number;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  price: number;
  category: string;
  imageUrl: string;
  inStock: boolean;
  sortOrder: number;
}

const FILTER_BUTTONS = [
  { labelAr: 'الكل',                labelEn: 'All',               key: 'الكل' },
  { labelAr: 'مشروبات ساخنة',         labelEn: 'Hot Drinks',        key: 'مشروبات ساخنة' },
  { labelAr: 'مشروبات باردة وماتشا',  labelEn: 'Cold & Matcha',     key: 'مشروبات باردة وماتشا' },
  { labelAr: 'حلويات وخفايف',         labelEn: 'Sweets & Snacks',   key: 'حلويات وخفايف' },
];

const CATEGORY_EN_MAP: Record<string, string> = {
  'مشروبات ساخنة':        'Hot Drinks',
  'مشروبات باردة وماتشا': 'Cold & Matcha',
  'سندوتشات وخفايف':      'Sandwiches & Snacks',
  'الحلويات':             'Desserts',
};

function fmt12h(t: string, isEn: boolean): string {
  if (!t) return '';
  const [hStr, mStr = '00'] = t.split(':');
  let h = parseInt(hStr, 10);
  const isPm = h >= 12;
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  const suffix = isEn ? (isPm ? 'PM' : 'AM') : (isPm ? 'م' : 'ص');
  return `${h}:${mStr} ${suffix}`;
}

function formatHours(openTime: string, closeTime: string, isEn: boolean): string {
  const o = fmt12h(openTime,  isEn);
  const c = fmt12h(closeTime, isEn);
  if (!o && !c) return isEn ? 'Hours not set' : 'لم يُحدد بعد';
  return isEn ? `Daily\n${o} – ${c}` : `يومياً\n${o} – ${c}`;
}

function groupByCategory(products: DbProduct[], active: string): [string, DbProduct[]][] {
  let filtered = products;
  if (active !== 'الكل') {
    if (active === 'حلويات وخفايف') {
      filtered = products.filter(p => p.category === 'الحلويات' || p.category === 'سندوتشات وخفايف');
    } else {
      filtered = products.filter(p => p.category === active);
    }
  }
  const map = new Map<string, DbProduct[]>();
  for (const p of filtered) {
    if (!map.has(p.category)) map.set(p.category, []);
    map.get(p.category)!.push(p);
  }
  return [...map.entries()];
}

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const [activeFilter, setActiveFilter] = useState('الكل');

  const CART_KEY  = 'kamb_cart';
  const ORDER_KEY = 'kamb_active_order';

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch { return []; }
  });
  const [cartOpen, setCartOpen]       = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('cart');
  const [form, setForm]               = useState({
    name: '', phone: '', address: '', orderType: 'takeaway' as OrderType, tableNumber: '',
    paymentMethod: 'cash' as PaymentMethod, paymentReceiptUrl: '',
  });
  const [formErrors, setFormErrors]   = useState<Record<string, string>>({});
  const [justAdded, setJustAdded]     = useState<string | null>(null);

  const [trackedOrderId, setTrackedOrderId] = useState<number | null>(() => {
    try { const s = localStorage.getItem(ORDER_KEY); return s ? JSON.parse(s).id : null; }
    catch { return null; }
  });
  const [orderNotif, setOrderNotif] = useState<'accepted' | 'rejected' | null>(null);

  const { isEn, toggleLang } = useLanguage();
  const { user }             = useAuth();
  const [authOpen,    setAuthOpen]  = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [dbProducts, setDbProducts] = useState<DbProduct[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);

  // Live Database Fetch with Cache Busting
  const fetchMenu = useCallback(() => {
    fetch(`/api/menu?v=${Date.now()}`)
      .then(r => r.json())
      .then(d => { if (d.products) setDbProducts(d.products); })
      .catch(() => {})
      .finally(() => setMenuLoading(false));
  }, []);

  useEffect(() => {
    fetchMenu();
    const iv = setInterval(fetchMenu, 30_000);
    return () => clearInterval(iv);
  }, [fetchMenu]);

  const [settings, setSettings] = useState({
    phone: '',
    phone2: '',
    address: 'مصر الجديدة، النزهة',
    locationUrl: '',
    instagramUrl: '',
    facebookUrl: '',
    openTime:  '10:00',
    closeTime: '00:00',
    instapayNumber: '',
    instapayAddress: '',
    deliveryFee: 0,
    freeDeliveryThreshold: null as number | null,
  });

  const fetchSettings = useCallback(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => { if (d.settings) setSettings(d.settings); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchSettings();
    const iv = setInterval(fetchSettings, 60_000);
    return () => clearInterval(iv);
  }, [fetchSettings]);

  const { scrollY } = useScroll();
  const rawParallax  = useTransform(scrollY, [0, 800], [0, 250]);
  const parallaxY    = useSpring(rawParallax, { stiffness: 50, damping: 20 });
  const headerBg     = useTransform(scrollY, [0, 100], ['rgba(240,249,255,0)', 'rgba(240,249,255,0.97)']);
  const headerShadow = useTransform(scrollY, [0, 100], ['0 0 0 rgba(0,0,0,0)', '0 4px 24px rgba(12,45,74,0.08)']);

  const scrollToSection = useCallback((id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), []);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const deliveryFee = useMemo(() => {
    if (form.orderType !== 'delivery') return 0;
    const threshold = settings.freeDeliveryThreshold;
    if (threshold !== null && threshold !== undefined && cartTotal >= threshold) return 0;
    return Math.max(0, Number(settings.deliveryFee) || 0);
  }, [cartTotal, form.orderType, settings.deliveryFee, settings.freeDeliveryThreshold]);
  const orderTotal = cartTotal + deliveryFee;

  const addToCart = useCallback((product: DbProduct) => {
    if (!product.inStock) return;
    setCart(prev => {
      const exists = prev.find(c => c.name === product.nameAr);
      if (exists) return prev.map(c => c.name === product.nameAr ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { name: product.nameAr, nameEn: product.nameEn, price: product.price, qty: 1 }];
    });
    setJustAdded(product.nameAr);
    setTimeout(() => setJustAdded(null), 900);
  }, []);

  const updateQty = useCallback((name: string, delta: number) => {
    setCart(prev =>
      prev
        .map(c => c.name === name ? { ...c, qty: c.qty + delta } : c)
        .filter(c => c.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((name: string) => {
    setCart(prev => prev.filter(c => c.name !== name));
  }, []);

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  }, [cart]);

  const clearCart = useCallback(() => {
    setCart([]);
    try { localStorage.removeItem(CART_KEY); } catch {}
  }, []);

  const openCart = useCallback(() => {
    setCheckoutStep('cart');
    setCartOpen(true);
  }, []);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [copiedPayment, setCopiedPayment] = useState<'number' | 'ipa' | null>(null);
  const [submittedPaymentMethod, setSubmittedPaymentMethod] = useState<PaymentMethod>('cash');

  function validateForm() {
    const errors: Record<string, string> = {};
    if (!form.name.trim())    errors.name    = isEn ? 'Name is required'          : 'الاسم مطلوب';
    if (!/^[+]?[0-9٠-٩][0-9٠-٩\s().-]{7,19}$/.test(form.phone.trim())) {
      errors.phone = isEn ? 'Enter a valid phone number' : 'أدخل رقم هاتف صحيح';
    }
    if (form.orderType === 'dine-in' && !form.tableNumber.trim()) {
      errors.tableNumber = isEn ? 'Table number is required' : 'رقم الطاولة مطلوب';
    }
    if (form.orderType === 'delivery' && !form.address.trim()) {
      errors.address = isEn ? 'Delivery address is required' : 'عنوان التوصيل مطلوب';
    }
    if (cart.length === 0 || cartTotal <= 0) {
      errors.items = isEn ? 'Your cart is empty' : 'السلة فارغة';
    }
    if (form.paymentMethod === 'instapay' && !form.paymentReceiptUrl) {
      errors.paymentReceipt = isEn ? 'Upload your InstaPay receipt' : 'ارفع صورة إيصال InstaPay';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.name,
          phone:        form.phone,
          address:      form.address,
          items:        cart,
          total:        orderTotal,
          orderType:    form.orderType,
          tableNumber:  form.orderType === 'dine-in' ? form.tableNumber : null,
          deliveryFee,
          paymentMethod: form.paymentMethod,
          paymentReceiptUrl: form.paymentReceiptUrl,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'حدث خطأ، حاول مرة أخرى');
      }
      const data = await res.json();
      if (data.order?.id) {
        const payload = JSON.stringify({ id: data.order.id });
        try { localStorage.setItem(ORDER_KEY, payload); } catch {}
        setTrackedOrderId(data.order.id);
      }
      setSubmittedPaymentMethod(form.paymentMethod);
      setCheckoutStep('success');
      clearCart();
      setForm({ name: '', phone: '', address: '', orderType: 'takeaway', tableNumber: '', paymentMethod: 'cash', paymentReceiptUrl: '' });
      setFormErrors({});
    } catch (err: any) {
      setSubmitError(err?.message ?? 'حدث خطأ في إرسال الطلب');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReceiptUpload(file: File) {
    if (!/^image\/(jpeg|jpg|png|webp)$/.test(file.type)) {
      setFormErrors(er => ({ ...er, paymentReceipt: isEn ? 'Use JPG, PNG, or WEBP' : 'استخدم صورة JPG أو PNG أو WEBP' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormErrors(er => ({ ...er, paymentReceipt: isEn ? 'Image must be 5MB or smaller' : 'يجب ألا تتجاوز الصورة 5 ميجابايت' }));
      return;
    }
    setReceiptUploading(true);
    setFormErrors(er => ({ ...er, paymentReceipt: '' }));
    try {
      const body = new FormData();
      body.append('receipt', file);
      const res = await fetch('/api/uploads/payment-receipt', { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error ?? 'تعذر رفع الإيصال');
      setForm(f => ({ ...f, paymentReceiptUrl: data.url }));
    } catch (err: any) {
      setFormErrors(er => ({ ...er, paymentReceipt: err?.message ?? 'تعذر رفع الإيصال' }));
    } finally {
      setReceiptUploading(false);
    }
  }

  async function copyPaymentValue(kind: 'number' | 'ipa', value: string) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPayment(kind);
      setTimeout(() => setCopiedPayment(null), 1500);
    } catch {}
  }

  const closeCart = useCallback(() => {
    setCartOpen(false);
    setTimeout(() => setCheckoutStep('cart'), 350);
  }, []);

  const dismissOrderNotif = useCallback(() => {
    setOrderNotif(null);
    setTrackedOrderId(null);
    try { localStorage.removeItem(ORDER_KEY); } catch {}
  }, []);

  // Poll active order status for the dynamic Pop-up
  useEffect(() => {
    if (!trackedOrderId) return;
    let cancelled = false;

    async function checkStatus() {
      try {
        const res = await fetch(`/api/orders/${trackedOrderId}/status?t=${Date.now()}`);
        if (!res.ok || cancelled) return;
        const data: { id: number; status: string } = await res.json();
        if (data.status === 'accepted' || data.status === 'rejected') {
          if (!cancelled) {
            setOrderNotif(data.status as 'accepted' | 'rejected');
            setTrackedOrderId(null);
            try { localStorage.removeItem(ORDER_KEY); } catch {}
          }
        }
      } catch {}
    }

    checkStatus();
    const iv = setInterval(checkStatus, 4_000);
    return () => { cancelled = true; clearInterval(iv); };
  }, [trackedOrderId]);

  const filtered = useMemo(
    () => groupByCategory(dbProducts, activeFilter),
    [dbProducts, activeFilter],
  );

  return (
    <div className="min-h-screen bg-[#f0f9ff] text-[#0c2d4a]" dir={isEn ? 'ltr' : 'rtl'}>

      {/* HEADER */}
      <motion.header
        style={{ backgroundColor: headerBg, boxShadow: headerShadow }}
        className="fixed top-0 inset-x-0 z-50 backdrop-blur-lg"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="text-xl sm:text-2xl">☕</span>
            <span className="text-lg sm:text-2xl font-black text-[#0369a1] tracking-widest">KAMB</span>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-base font-bold">
            <button onClick={() => scrollToSection('home')}    className="text-[#0ea5e9] hover:text-[#0369a1] transition-colors whitespace-nowrap">{isEn ? 'Home' : 'الرئيسية'}</button>
            <button onClick={() => scrollToSection('menu')}    className="text-[#0ea5e9] hover:text-[#0369a1] transition-colors whitespace-nowrap">{isEn ? 'Menu' : 'المنيو'}</button>
            <button onClick={() => scrollToSection('contact')} className="text-[#0ea5e9] hover:text-[#0369a1] transition-colors whitespace-nowrap">{isEn ? 'Branches & Contact' : 'فروعنا والتواصل'}</button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">

            <button
              onClick={toggleLang}
              className="flex items-center justify-center w-14 py-2 rounded-full font-black text-sm tracking-wide border-2 border-[#f97316] bg-[#fff7ed] text-[#c2410c] hover:bg-[#f97316] hover:text-white transition-all active:scale-95 shadow-sm hover:shadow-[0_4px_14px_rgba(249,115,22,0.35)]"
              aria-label="Switch language"
            >
              {isEn ? 'AR' : 'EN'}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => setHistoryOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full border border-[#bae6fd] text-[#0369a1] text-sm font-bold hover:bg-[#e0f2fe] transition-all active:scale-95"
                >
                  <History className="w-4 h-4 flex-shrink-0" />
                  <span className="hidden sm:inline">{isEn ? 'My Orders' : 'طلباتي'}</span>
                </button>
                <span className="hidden lg:block text-sm font-semibold text-[#0ea5e9] max-w-[90px] truncate">
                  {user.name}
                </span>
              </div>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full border-2 border-[#38bdf8] text-[#0369a1] font-bold text-sm hover:bg-[#e0f2fe] hover:border-[#0369a1] transition-all active:scale-95"
              >
                <LogIn className="w-4 h-4 flex-shrink-0" />
                <span className="hidden sm:inline">{isEn ? 'Sign In' : 'دخول'}</span>
              </button>
            )}

            <button
              onClick={openCart}
              className="relative flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-bold shadow-md hover:shadow-[0_4px_16px_rgba(56,189,248,0.4)] hover:-translate-y-0.5 transition-all active:scale-95"
            >
              <ShoppingCart className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline">{isEn ? 'Cart' : 'السلة'}</span>
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-[#34d399] text-[#0c2d4a] text-[11px] font-black flex items-center justify-center shadow"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </motion.header>

      {/* HERO SECTION */}
      <section id="home" ref={heroRef} className="relative overflow-hidden min-h-[100dvh] flex items-center justify-center">
        <motion.div style={{ y: parallaxY }} className="absolute inset-0 scale-110 origin-center">
          <img src={beachHero} alt="كامب كافيه" className="w-full h-full object-cover" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c2d4a]/65 via-[#0369a1]/30 to-[#0c2d4a]/75" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_60%,rgba(186,230,253,0.15)_0%,transparent_70%)]" />

        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto mt-20 sm:mt-28">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center justify-center gap-2 mb-6"
          >
            <div className="flex items-center gap-3 w-full justify-center">
              <span className="flex-1 max-w-[60px] sm:max-w-[100px] h-px bg-gradient-to-r from-transparent to-[#38bdf8]/70 rounded-full" />
              <span className="text-[#7dd3fc] text-xs font-bold tracking-[0.35em] uppercase opacity-90">est. 2024</span>
              <span className="flex-1 max-w-[60px] sm:max-w-[100px] h-px bg-gradient-to-l from-transparent to-[#38bdf8]/70 rounded-full" />
            </div>

            <h2
              className="text-[clamp(4rem,18vw,10rem)] font-black tracking-[0.18em] leading-none select-none"
              style={{
                background: 'linear-gradient(135deg, #ffffff 0%, #bae6fd 40%, #38bdf8 70%, #7dd3fc 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                filter: 'drop-shadow(0 6px 24px rgba(56,189,248,0.45))',
              }}
            >
              KAMB
            </h2>

            <div className="flex items-center gap-2">
              <span className="w-5 h-px bg-[#38bdf8]/60" />
              <span className="text-[#bae6fd] text-[0.65rem] sm:text-xs font-bold tracking-[0.3em] uppercase">Summer Café</span>
              <span className="text-[#34d399] text-base">✦</span>
              <span className="text-[#bae6fd] text-[0.65rem] sm:text-xs font-bold tracking-[0.3em] uppercase">Heliopolis</span>
              <span className="w-5 h-px bg-[#38bdf8]/60" />
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
            className="text-3xl sm:text-5xl md:text-6xl font-black text-white leading-tight mb-6"
            style={{ textShadow: '0 4px 30px rgba(12,45,74,0.5)' }}
          >
            {isEn ? 'Welcome to KAMB Cafe' : 'أهلاً بكم في كامب كافيه'}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.3 }}
            className="text-xl md:text-2xl text-[#bae6fd]/95 font-semibold mb-12 leading-relaxed max-w-3xl mx-auto"
          >
            {isEn
              ? 'Your peaceful spot for the perfect cup of coffee and innovative drinks for your day'
              : 'مساحتكم الهادئة لفنجان قهوة مظبوط ومشروبات مبتكرة تناسب يومكم'}
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5 }}>
            <button
              onClick={() => scrollToSection('menu')}
              className="inline-flex items-center justify-center px-12 py-5 rounded-full bg-[#38bdf8] text-[#0c2d4a] text-lg font-black transition-all hover:bg-[#7dd3fc] hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(56,189,248,0.45)] active:scale-95"
            >
              {isEn ? 'Browse Menu' : 'تصفح المنيو'}
            </button>
          </motion.div>
        </div>

        <div className="absolute bottom-0 inset-x-0 leading-none pointer-events-none">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-32 fill-[#f0f9ff]">
            <motion.path
              d="M0,70 C360,120 720,30 1080,70 C1260,90 1380,50 1440,70 L1440,120 L0,120 Z"
              animate={{ d: [
                'M0,70 C360,120 720,30 1080,70 C1260,90 1380,50 1440,70 L1440,120 L0,120 Z',
                'M0,50 C360,20 720,100 1080,50 C1260,30 1380,90 1440,50 L1440,120 L0,120 Z',
                'M0,70 C360,120 720,30 1080,70 C1260,90 1380,50 1440,70 L1440,120 L0,120 Z',
              ]}}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
        </div>
      </section>

      {/* MENU SECTION */}
      <section id="menu" className="py-24 px-6 w-full">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.7 }}
            className="text-center mb-12"
          >
            <p className="text-[#0ea5e9] font-bold tracking-widest uppercase text-sm mb-4">{isEn ? 'WHAT WE OFFER' : 'ما نقدمه لكم'}</p>
            <h2 className="text-5xl md:text-6xl font-black text-[#0c2d4a] inline-block relative pb-6">
              {isEn ? 'Drinks & Food Menu' : 'قائمة المشروبات والمأكولات'}
              <span className="absolute bottom-0 left-1/4 right-1/4 h-1.5 bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent rounded-full" />
            </h2>
          </motion.div>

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
                    background: isActive ? 'linear-gradient(135deg, #38bdf8 0%, #34d399 100%)' : '#ffffff',
                    color: isActive ? '#0c2d4a' : '#0369a1',
                    border: isActive ? '2px solid transparent' : '2px solid #bae6fd',
                    boxShadow: isActive ? '0 8px 24px rgba(56,189,248,0.38), 0 2px 6px rgba(52,211,153,0.22)' : '0 2px 8px rgba(12,45,74,0.06)',
                    transform: isActive ? 'translateY(-3px)' : 'translateY(0)',
                  }}
                >
                  {isActive && (
                    <motion.span
                      layoutId="filter-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'linear-gradient(135deg, #38bdf8 0%, #34d399 100%)', zIndex: -1 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  {isEn ? btn.labelEn : btn.labelAr}
                </motion.button>
              );
            })}
          </motion.div>

          {menuLoading && dbProducts.length === 0 ? (
            <div className="flex justify-center items-center py-20 gap-3 text-[#0ea5e9]">
              <svg className="animate-spin w-7 h-7" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              <span className="font-bold text-lg">{isEn ? 'Loading menu…' : 'جاري تحميل المنيو…'}</span>
            </div>
          ) : dbProducts.length === 0 ? (
            <div className="text-center py-20 text-[#94a3b8] font-semibold text-lg">{isEn ? 'No products yet' : 'لا توجد منتجات بعد'}</div>
          ) : (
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
                      {isEn ? (CATEGORY_EN_MAP[category] ?? category) : category}
                    </h3>

                    <div className="space-y-3">
                      {items.map((item) => {
                        const inCart    = cart.find(c => c.name === item.nameAr);
                        const isFlash   = justAdded === item.nameAr;
                        const outStock  = !item.inStock;
                        return (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, x: -16 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.35 }}
                            className={`flex items-center gap-3 py-3 border-b border-[#e0f2fe] last:border-0 rounded-2xl px-3 -mx-3 transition-all duration-200 ${
                              outStock ? 'opacity-55' : 'group hover:bg-[#e0f2fe]/50'
                            }`}
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.nameAr}
                                loading="lazy"
                                decoding="async"
                                className={`w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 rounded-2xl object-cover border border-[#bae6fd] shadow-[0_4px_14px_rgba(56,189,248,0.18)] transition-all duration-200 ${outStock ? '' : 'group-hover:scale-[1.04]'}`}
                              />
                            ) : (
                              <div className={`w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 rounded-2xl border border-[#bae6fd] shadow-[0_4px_14px_rgba(56,189,248,0.18)] bg-gradient-to-br from-[#e0f2fe] via-[#cffafe] to-[#d1fae5] flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${outStock ? '' : 'group-hover:scale-[1.04]'}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6 text-[#38bdf8]/70">
                                  <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                                  <circle cx="12" cy="13" r="3" />
                                </svg>
                                <span className="text-[8px] sm:text-[9px] font-bold text-[#0ea5e9]/60 leading-none">صورة</span>
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <p className="text-[#0c2d4a] font-bold text-sm sm:text-base leading-snug group-hover:text-[#0369a1] transition-colors truncate">
                                {isEn && item.nameEn ? item.nameEn : item.nameAr}
                              </p>
                              {isEn
                                ? item.nameAr && <p className="text-[#0ea5e9] text-xs font-semibold opacity-70 truncate">{item.nameAr}</p>
                                : item.nameEn && <p className="text-[#0ea5e9] text-xs font-semibold opacity-70 truncate" dir="ltr">{item.nameEn}</p>
                              }
                              {isEn
                                ? item.descriptionEn && <p className="text-[#64748b] text-[10px] leading-snug mt-0.5 line-clamp-2" dir="ltr">{item.descriptionEn}</p>
                                : item.descriptionAr && <p className="text-[#64748b] text-[10px] leading-snug mt-0.5 line-clamp-2">{item.descriptionAr}</p>
                              }
                            </div>

                            {outStock && (
                              <span className="flex-shrink-0 text-[10px] font-black text-red-400 bg-red-50 border border-red-200 px-2 py-1 rounded-full whitespace-nowrap">
                                {isEn ? 'Out of Stock' : 'نفد المخزون'}
                              </span>
                            )}

                            <span className="text-[#0369a1] font-black text-base sm:text-lg whitespace-nowrap flex-shrink-0">
                              {item.price}<span className="text-xs font-bold ms-0.5">ج.م</span>
                            </span>

                            <motion.button
                              whileTap={outStock ? {} : { scale: 0.88 }}
                              onClick={() => addToCart(item)}
                              disabled={outStock}
                              className={`flex-shrink-0 flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl font-black text-sm transition-all duration-300 shadow-sm ${
                                outStock
                                  ? 'bg-[#f1f5f9] text-[#cbd5e1] cursor-not-allowed'
                                  : isFlash
                                    ? 'bg-[#34d399] text-white scale-110 shadow-[0_4px_12px_rgba(52,211,153,0.5)]'
                                    : inCart
                                      ? 'bg-[#e0f2fe] text-[#0369a1] hover:bg-[#38bdf8] hover:text-white'
                                      : 'bg-gradient-to-br from-[#38bdf8] to-[#0ea5e9] text-white hover:shadow-[0_4px_14px_rgba(56,189,248,0.4)] hover:-translate-y-0.5'
                              }`}
                              aria-label={outStock ? 'نفد المخزون' : `أضف ${item.nameAr} إلى السلة`}
                            >
                              {outStock
                                ? <AlertCircle className="w-4 h-4" />
                                : isFlash
                                  ? <CheckCircle2 className="w-4 h-4" />
                                  : inCart
                                    ? <span className="text-xs font-black">{inCart.qty}+</span>
                                    : <Plus className="w-4 h-4" />
                              }
                            </motion.button>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="py-24 px-6 w-full bg-gradient-to-b from-[#f0f9ff] to-[#e0f2fe]">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.7 }}
            className="text-center mb-16"
          >
            <p className="text-[#0ea5e9] font-bold tracking-widest uppercase text-sm mb-4">{isEn ? 'VISIT US' : 'نورونا'}</p>
            <h2 className="text-5xl md:text-6xl font-black text-[#0c2d4a] inline-block relative pb-6">
              {isEn ? 'Our Branches & Contact' : 'فروعنا وتواصل معنا'}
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
                <h3 className="text-lg font-black text-[#0c2d4a]">{isEn ? 'Address' : 'العنوان'}</h3>
                {settings.locationUrl ? (
                  <a href={settings.locationUrl} target="_blank" rel="noopener noreferrer" className="text-[#0369a1] font-semibold leading-relaxed hover:text-[#0ea5e9] underline underline-offset-2 transition-colors">
                    {settings.address || (isEn ? 'Heliopolis, El-Nozha' : 'مصر الجديدة، النزهة')}
                  </a>
                ) : (
                  <p className="text-[#0369a1] font-semibold leading-relaxed">{settings.address || (isEn ? 'Heliopolis, El-Nozha' : 'مصر الجديدة، النزهة')}</p>
                )}
              </div>

              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#bae6fd]/60 flex items-center justify-center mb-2">
                  <Clock className="w-7 h-7 text-[#0369a1]" />
                </div>
                <h3 className="text-lg font-black text-[#0c2d4a]">{isEn ? 'Working Hours' : 'مواعيد العمل'}</h3>
                <p className="text-[#0369a1] font-semibold leading-relaxed whitespace-pre-line">
                  {formatHours(settings.openTime, settings.closeTime, isEn)}
                </p>
              </div>

              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#bae6fd]/60 flex items-center justify-center mb-2">
                  <Phone className="w-7 h-7 text-[#0369a1]" />
                </div>
                <h3 className="text-lg font-black text-[#0c2d4a]">{isEn ? 'Phone Number' : 'رقم الهاتف'}</h3>
                {settings.phone ? (
                  <a href={`tel:${settings.phone}`} className="text-[#0369a1] font-semibold hover:text-[#0ea5e9] transition-colors" dir="ltr">{settings.phone}</a>
                ) : (
                  <p className="text-[#64748b] font-semibold text-sm" dir={isEn ? 'ltr' : 'rtl'}>{isEn ? 'Not added yet' : 'لم يُضف بعد'}</p>
                )}
                {settings.phone2 && (
                  <a href={`tel:${settings.phone2}`} className="text-[#0369a1] font-semibold hover:text-[#0ea5e9] transition-colors" dir="ltr">{settings.phone2}</a>
                )}
              </div>
            </div>

            <div className="mt-10 pt-8 border-t-2 border-[#bae6fd] flex flex-wrap items-center justify-center gap-4">
              {settings.instagramUrl ? (
                <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-95">
                  <Instagram className="w-5 h-5" />{isEn ? 'Instagram' : 'الانستجرام'}
                </a>
              ) : (
                <span className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#e0f2fe] text-[#94a3b8] font-bold cursor-default">
                  <Instagram className="w-5 h-5" />{isEn ? 'Instagram' : 'الانستجرام'}
                </span>
              )}
              {settings.facebookUrl ? (
                <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#4267B2] to-[#385898] text-white font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-95">
                  <Facebook className="w-5 h-5" />{isEn ? 'Facebook' : 'الفيسبوك'}
                </a>
              ) : (
                <span className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#e0f2fe] text-[#94a3b8] font-bold cursor-default">
                  <Facebook className="w-5 h-5" />{isEn ? 'Facebook' : 'الفيسبوك'}
                </span>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto bg-[#0c2d4a] py-8 text-center text-white border-t-4 border-[#0369a1]">
        <p className="font-bold text-lg tracking-wide">{isEn ? 'All rights reserved © KAMB Cafe 2026' : 'جميع الحقوق محفوظة © كامب كافيه 2026'}</p>
      </footer>

      {/* FLOATING CART BUTTON */}
      <AnimatePresence>
        {cartCount > 0 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.6, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 24 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={openCart}
            className="fixed bottom-6 left-6 z-40 flex items-center gap-3 px-5 py-3.5 rounded-2xl
                       bg-gradient-to-r from-[#0369a1] to-[#0284c7]
                       text-white font-black text-base
                       shadow-[0_8px_32px_rgba(3,105,161,0.45)]
                       hover:shadow-[0_12px_40px_rgba(3,105,161,0.55)]
                       hover:-translate-y-1 active:scale-95 transition-all duration-200"
            aria-label="افتح السلة"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>السلة</span>
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#34d399] text-[#0c2d4a] text-sm font-black">
              {cartCount}
            </span>
            <span className="text-[#bae6fd] font-semibold text-sm">{cartTotal} ج.م</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* CART DRAWER */}
      <AnimatePresence>
        {cartOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={closeCart}
              className="fixed inset-0 z-50 bg-[#0c2d4a]/40 backdrop-blur-sm"
            />

            <motion.div
              key="drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed top-0 right-0 z-50 h-full w-full sm:w-[420px] bg-white shadow-[-12px_0_60px_rgba(12,45,74,0.15)] flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#e0f2fe] bg-gradient-to-l from-[#e0f2fe] to-white flex-shrink-0">
                <div className="flex items-center gap-3">
                  {checkoutStep === 'form' && (
                    <button
                      onClick={() => setCheckoutStep('cart')}
                      className="w-8 h-8 rounded-full bg-[#e0f2fe] flex items-center justify-center hover:bg-[#bae6fd] transition-colors"
                    >
                      <ChevronRight className="w-4 h-4 text-[#0369a1]" />
                    </button>
                  )}
                  <h2 className="text-xl font-black text-[#0c2d4a]">
                    {checkoutStep === 'cart'    && 'سلة طلباتك 🛒'}
                    {checkoutStep === 'form'    && 'بيانات الطلب 🧾'}
                    {checkoutStep === 'success' && 'تم الطلب! ✅'}
                  </h2>
                </div>
                <button
                  onClick={closeCart}
                  className="w-9 h-9 rounded-full bg-[#f0f9ff] border border-[#bae6fd] flex items-center justify-center hover:bg-[#e0f2fe] transition-colors"
                >
                  <X className="w-4 h-4 text-[#0369a1]" />
                </button>
              </div>

              <AnimatePresence mode="wait">
                {checkoutStep === 'cart' && (
                  <motion.div
                    key="cart-step"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.22 }}
                    className="flex flex-col flex-1 min-h-0"
                  >
                    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
                      {cart.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-48 text-center gap-3">
                          <span className="text-5xl">☕</span>
                          <p className="text-[#0369a1] font-semibold text-lg">سلتك فاضية دلوقتي</p>
                          <p className="text-[#64748b] text-sm">أضف منتجات من المنيو</p>
                        </div>
                      ) : (
                        <AnimatePresence initial={false}>
                          {cart.map((item) => (
                            <motion.div
                              key={item.name}
                              layout
                              initial={{ opacity: 0, y: -12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: 60, transition: { duration: 0.2 } }}
                              className="flex items-center gap-3 p-3 rounded-2xl bg-[#f0f9ff] border border-[#e0f2fe]"
                            >
                              <div className="w-10 h-10 flex-shrink-0 rounded-xl bg-gradient-to-br from-[#bae6fd] to-[#cffafe] flex items-center justify-center">
                                <span className="text-lg">☕</span>
                              </div>

                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-[#0c2d4a] text-sm leading-tight truncate">{item.name}</p>
                                <p className="text-[#0369a1] font-black text-base mt-0.5">
                                  {item.price * item.qty}
                                  <span className="text-xs font-bold ms-0.5">ج.م</span>
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <button
                                  onClick={() => updateQty(item.name, -1)}
                                  className="w-7 h-7 rounded-lg bg-white border border-[#bae6fd] flex items-center justify-center hover:bg-[#e0f2fe] transition-colors active:scale-90"
                                >
                                  <Minus className="w-3 h-3 text-[#0369a1]" />
                                </button>
                                <span className="w-6 text-center font-black text-[#0c2d4a] text-sm">{item.qty}</span>
                                <button
                                  onClick={() => updateQty(item.name, 1)}
                                  className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#38bdf8] to-[#0ea5e9] flex items-center justify-center hover:shadow-md transition-all active:scale-90"
                                >
                                  <Plus className="w-3 h-3 text-white" />
                                </button>
                              </div>

                              <button
                                onClick={() => removeFromCart(item.name)}
                                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 text-[#94a3b8] hover:text-red-400 transition-colors active:scale-90 flex-shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      )}
                    </div>

                    {cart.length > 0 && (
                      <div className="px-6 py-5 border-t border-[#e0f2fe] bg-gradient-to-t from-white to-[#f8fcff] flex-shrink-0 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[#64748b] font-semibold">الإجمالي</span>
                          <span className="text-2xl font-black text-[#0c2d4a]">
                            {cartTotal}<span className="text-sm font-bold ms-1">ج.م</span>
                          </span>
                        </div>
                        <button
                          onClick={() => setCheckoutStep('form')}
                          className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-black text-lg shadow-[0_6px_24px_rgba(56,189,248,0.4)] hover:shadow-[0_8px_30px_rgba(56,189,248,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
                        >
                          إكمال الطلب 🚀
                        </button>
                        <button
                          onClick={clearCart}
                          className="w-full py-2.5 rounded-xl text-[#94a3b8] text-sm font-semibold hover:text-red-400 hover:bg-red-50 transition-colors"
                        >
                          تفراغ السلة
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}

                {checkoutStep === 'form' && (
                  <motion.form
                    key="form-step"
                    onSubmit={handleSubmit}
                    noValidate
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.22 }}
                    className="flex flex-col flex-1 min-h-0"
                  >
                    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                      <div className="p-4 rounded-2xl bg-[#f0f9ff] border border-[#bae6fd] space-y-2">
                        <p className="text-xs font-bold text-[#0369a1] uppercase tracking-wide mb-2">ملخص طلبك</p>
                        {cart.map(i => (
                          <div key={i.name} className="flex justify-between text-sm">
                            <span className="text-[#0c2d4a] font-semibold">{i.name} <span className="text-[#64748b]">× {i.qty}</span></span>
                            <span className="text-[#0369a1] font-black">{i.price * i.qty} ج.م</span>
                          </div>
                        ))}
                         {form.orderType === 'delivery' && (
                           <div className="pt-2 border-t border-[#bae6fd] space-y-1 text-sm">
                             <div className="flex justify-between text-[#64748b]">
                               <span>قيمة المنتجات</span><span>{cartTotal} ج.م</span>
                             </div>
                             <div className="flex justify-between text-[#64748b]">
                               <span>رسوم التوصيل</span>
                               <span>{deliveryFee === 0 ? 'مجاني' : `${deliveryFee} ج.م`}</span>
                             </div>
                           </div>
                         )}
                         <div className="pt-2 border-t border-[#bae6fd] flex justify-between font-black text-[#0c2d4a]">
                           <span>الإجمالي</span>
                           <span>{orderTotal} ج.م</span>
                         </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-sm font-bold text-[#0c2d4a]">الاسم الكريم *</label>
                        <input
                          type="text"
                          placeholder="أدخل اسمك"
                          value={form.name}
                          onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setFormErrors(er => ({ ...er, name: '' })); }}
                          className={`w-full px-4 py-3.5 rounded-2xl border-2 text-[#0c2d4a] font-semibold bg-[#f8fcff] placeholder:text-[#94a3b8] placeholder:font-normal focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all ${formErrors.name ? 'border-red-300 bg-red-50' : 'border-[#bae6fd]'}`}
                        />
                        {formErrors.name && <p className="text-red-400 text-xs font-semibold">{formErrors.name}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-sm font-bold text-[#0c2d4a]">رقم الهاتف *</label>
                        <input
                          type="tel"
                          placeholder="01xxxxxxxxx"
                          dir="ltr"
                          value={form.phone}
                          onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); setFormErrors(er => ({ ...er, phone: '' })); }}
                          className={`w-full px-4 py-3.5 rounded-2xl border-2 text-[#0c2d4a] font-semibold bg-[#f8fcff] placeholder:text-[#94a3b8] placeholder:font-normal focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all ${formErrors.phone ? 'border-red-300 bg-red-50' : 'border-[#bae6fd]'}`}
                        />
                        {formErrors.phone && <p className="text-red-400 text-xs font-semibold">{formErrors.phone}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-sm font-bold text-[#0c2d4a]">
                           {form.orderType === 'delivery' ? 'عنوان التوصيل *' : 'ملاحظات الطلب (اختياري)'}
                        </label>
                        <textarea
                          rows={3}
                           placeholder={form.orderType === 'delivery' ? 'أدخل عنوان التوصيل بالتفصيل' : 'أي ملاحظات إضافية؟'}
                          value={form.address}
                          onChange={e => { setForm(f => ({ ...f, address: e.target.value })); setFormErrors(er => ({ ...er, address: '' })); }}
                          className={`w-full px-4 py-3.5 rounded-2xl border-2 text-[#0c2d4a] font-semibold bg-[#f8fcff] placeholder:text-[#94a3b8] placeholder:font-normal focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all resize-none ${formErrors.address ? 'border-red-300 bg-red-50' : 'border-[#bae6fd]'}`}
                        />
                        {formErrors.address && <p className="text-red-400 text-xs font-semibold">{formErrors.address}</p>}
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-bold text-[#0c2d4a]">نوع الطلب *</label>
                        <div className="grid grid-cols-2 gap-3">
                           {([
                            { value: 'takeaway' as OrderType, title: 'تيك أواي', subtitle: 'استلام من الكافيه', icon: '🥡' },
                            { value: 'dine-in' as OrderType, title: 'داخل الكافيه', subtitle: 'تناول على الطاولة', icon: '🪑' },
                            { value: 'delivery' as OrderType, title: 'توصيل', subtitle: 'توصيل للعنوان', icon: '🛵' },
                          ]).map(option => {
                            const selected = form.orderType === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                  setForm(f => ({ ...f, orderType: option.value }));
                                  setFormErrors(er => ({ ...er, address: '', tableNumber: '' }));
                                }}
                                className={`text-right p-3.5 rounded-2xl border-2 transition-all ${
                                  selected
                                    ? 'border-[#38bdf8] bg-[#e0f2fe] shadow-[0_0_0_3px_rgba(56,189,248,0.12)]'
                                    : 'border-[#bae6fd] bg-white hover:bg-[#f0f9ff]'
                                }`}
                              >
                                <span className="text-xl">{option.icon}</span>
                                <span className="block mt-1 font-black text-[#0c2d4a] text-sm">{option.title}</span>
                                <span className="block text-[#64748b] text-[11px] font-medium">{option.subtitle}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {form.orderType === 'dine-in' && (
                        <div className="space-y-1.5">
                          <label className="block text-sm font-bold text-[#0c2d4a]">رقم الطاولة *</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="مثال: 12"
                            value={form.tableNumber}
                            onChange={e => {
                              setForm(f => ({ ...f, tableNumber: e.target.value }));
                              setFormErrors(er => ({ ...er, tableNumber: '' }));
                            }}
                            className={`w-full px-4 py-3.5 rounded-2xl border-2 text-[#0c2d4a] font-semibold bg-[#f8fcff] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#38bdf8] transition-all ${formErrors.tableNumber ? 'border-red-300 bg-red-50' : 'border-[#bae6fd]'}`}
                          />
                          {formErrors.tableNumber && <p className="text-red-400 text-xs font-semibold">{formErrors.tableNumber}</p>}
                        </div>
                      )}

                      <div className="space-y-2">
                        <label className="block text-sm font-bold text-[#0c2d4a]">طريقة الدفع *</label>
                         <div className="grid grid-cols-3 gap-2">
                          {([
                            { value: 'cash' as PaymentMethod, title: 'نقداً', subtitle: 'الدفع عند الاستلام', icon: '💵' },
                            { value: 'instapay' as PaymentMethod, title: 'InstaPay', subtitle: 'تحويل فوري', icon: '⚡' },
                          ]).map(option => {
                            const selected = form.paymentMethod === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                  setForm(f => ({ ...f, paymentMethod: option.value }));
                                  setFormErrors(er => ({ ...er, paymentReceipt: '' }));
                                }}
                                className={`text-right p-3.5 rounded-2xl border-2 transition-all ${selected ? 'border-[#34d399] bg-[#f0fdf4] shadow-[0_0_0_3px_rgba(52,211,153,0.12)]' : 'border-[#bae6fd] bg-white hover:bg-[#f0f9ff]'}`}
                              >
                                <span className="text-xl">{option.icon}</span>
                                <span className="block mt-1 font-black text-[#0c2d4a] text-sm">{option.title}</span>
                                <span className="block text-[#64748b] text-[11px] font-medium">{option.subtitle}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {form.paymentMethod === 'instapay' && (
                        <div className="space-y-4 p-4 rounded-2xl border-2 border-[#fbbf24]/50 bg-[#fffbeb]">
                          <div>
                            <p className="font-black text-[#92400e] text-sm">حوّل المبلغ عبر InstaPay</p>
                            <p className="text-[#92400e]/75 text-xs mt-1">بعد التحويل، ارفع صورة الإيصال لتأكيد طلبك.</p>
                          </div>
                          <div className="space-y-2">
                            {[
                              { key: 'number' as const, label: 'رقم InstaPay', value: settings.instapayNumber },
                              { key: 'ipa' as const, label: 'IPA', value: settings.instapayAddress },
                            ].map(item => (
                              <div key={item.key} className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#fde68a]">
                                <div className="flex-1 min-w-0">
                                  <p className="text-[10px] font-bold text-[#92400e]">{item.label}</p>
                                  <p className="font-black text-[#0c2d4a] truncate" dir="ltr">{item.value || 'لم يضف المسؤول البيانات بعد'}</p>
                                </div>
                                <button type="button" disabled={!item.value} onClick={() => copyPaymentValue(item.key, item.value)} className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#fef3c7] text-[#92400e] text-xs font-black disabled:opacity-40">
                                  {copiedPayment === item.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                  {copiedPayment === item.key ? 'تم النسخ' : 'نسخ'}
                                </button>
                              </div>
                            ))}
                          </div>
                          <label className="block cursor-pointer">
                            <span className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-[#f59e0b] bg-white text-[#92400e] font-black text-sm hover:bg-[#fef3c7] transition-colors">
                              {receiptUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                              {receiptUploading ? 'جاري رفع الإيصال…' : form.paymentReceiptUrl ? 'تم رفع الإيصال — اختر صورة أخرى' : 'رفع صورة إيصال التحويل'}
                              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={receiptUploading} onChange={e => { const file = e.target.files?.[0]; if (file) handleReceiptUpload(file); e.target.value = ''; }} />
                            </span>
                          </label>
                          {form.paymentReceiptUrl && (
                            <a href={form.paymentReceiptUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs font-bold text-[#0369a1] underline">
                              <ImageIcon className="w-4 h-4" /> معاينة الإيصال المرفوع
                            </a>
                          )}
                          {formErrors.paymentReceipt && <p className="text-red-500 text-xs font-bold">{formErrors.paymentReceipt}</p>}
                        </div>
                      )}
                    </div>

                    <div className="px-6 py-5 border-t border-[#e0f2fe] bg-gradient-to-t from-white to-[#f8fcff] flex-shrink-0 space-y-3">
                      {submitError && (
                        <p className="text-red-500 text-sm font-semibold text-center bg-red-50 rounded-xl px-4 py-2.5 border border-red-200">
                          ⚠️ {submitError}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={submitting}
                        className={`w-full py-4 rounded-2xl font-black text-lg transition-all duration-200 flex items-center justify-center gap-2 ${
                          submitting
                            ? 'bg-[#a7f3d0] text-[#065f46] cursor-not-allowed'
                            : 'bg-gradient-to-r from-[#34d399] to-[#10b981] text-white shadow-[0_6px_24px_rgba(52,211,153,0.4)] hover:shadow-[0_8px_30px_rgba(52,211,153,0.5)] hover:-translate-y-0.5 active:scale-95'
                        }`}
                      >
                        {submitting ? (
                          <>
                            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                            </svg>
                            جاري إرسال الطلب…
                          </>
                        ) : 'تأكيد الطلب ✅'}
                      </button>
                    </div>
                  </motion.form>
                )}

                {checkoutStep === 'success' && (
                  <motion.div
                    key="success-step"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-6"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                      className="w-24 h-24 rounded-full bg-gradient-to-br from-[#34d399] to-[#10b981] flex items-center justify-center shadow-[0_8px_32px_rgba(52,211,153,0.45)]"
                    >
                      <CheckCircle2 className="w-12 h-12 text-white" />
                    </motion.div>

                    <div className="space-y-2">
                      <h3 className="text-2xl font-black text-[#0c2d4a]">تم استلام طلبك! 🎉</h3>
                      <p className="text-[#0369a1] font-semibold leading-relaxed">
                        شكراً لطلبك من كامب كافيه.<br />
                        هنتواصل معك قريباً لتأكيد التوصيل.
                      </p>
                    </div>

                    <div className="w-full p-4 rounded-2xl bg-[#f0fdf4] border-2 border-[#34d399]/50 text-center">
                      <p className="text-sm font-bold text-[#0c2d4a]">طريقة الدفع</p>
                       <p className="text-[#10b981] font-black mt-1">
                         {submittedPaymentMethod === 'instapay' ? '⚡ تم الدفع عبر InstaPay' : '💵 الدفع عند الاستلام'}
                       </p>
                    </div>

                    <button
                      onClick={closeCart}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-black text-lg shadow-[0_6px_24px_rgba(56,189,248,0.4)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
                    >
                      متابعة التصفح ☕
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* AUTH MODAL */}
      <AnimatePresence>
        {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
      </AnimatePresence>

      {/* ORDER HISTORY DRAWER */}
      <AnimatePresence>
        {historyOpen && <OrderHistory onClose={() => setHistoryOpen(false)} />}
      </AnimatePresence>

      {/* ORDER STATUS NOTIFICATION POP-UP */}
      <AnimatePresence>
        {orderNotif && (
          <motion.div
            key="order-notif-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 sm:p-6"
            style={{ backgroundColor: 'rgba(12,45,74,0.55)', backdropFilter: 'blur(6px)' }}
            onClick={e => { if (e.target === e.currentTarget) dismissOrderNotif(); }}
          >
            <motion.div
              key="order-notif-card"
              initial={{ opacity: 0, y: 60, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="relative w-full max-w-sm rounded-3xl overflow-hidden shadow-[0_24px_64px_rgba(12,45,74,0.35)]"
            >
              {orderNotif === 'accepted' ? (
                <div className="bg-gradient-to-br from-[#f0fdf4] via-white to-[#e0f2fe] px-6 pt-8 pb-6 text-center space-y-4">
                  <div className="relative mx-auto w-24 h-24">
                    <motion.div
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
                      className="w-24 h-24 rounded-full bg-gradient-to-br from-[#34d399] to-[#0ea5e9] flex items-center justify-center shadow-[0_8px_32px_rgba(52,211,153,0.5)]"
                    >
                      <span className="text-4xl">☕</span>
                    </motion.div>
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0.2, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, delay: 0.3 }}
                      className="absolute inset-0 rounded-full border-4 border-[#34d399]"
                    />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-[#0c2d4a] leading-tight">
                      {isEn ? 'Order Accepted! ✨' : 'تم قبول طلبك! ✨'}
                    </h3>
                    <p className="text-[#0369a1] font-semibold leading-relaxed text-sm sm:text-base">
                      {isEn
                        ? 'Your order has been accepted and is being prepared! ☕✨'
                        : 'تم قبول طلبك وجاري تحضيره الآن! ☕✨'}
                    </p>
                  </div>

                  <div className="flex gap-1 justify-center pt-1">
                    {['#38bdf8','#34d399','#fbbf24','#f97316','#38bdf8'].map((c, i) => (
                      <motion.div
                        key={i}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ delay: 0.4 + i * 0.07, type: 'spring', stiffness: 300 }}
                        className="w-6 h-1.5 rounded-full"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  <button
                    onClick={dismissOrderNotif}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-black text-base shadow-[0_6px_20px_rgba(56,189,248,0.4)] hover:shadow-[0_8px_28px_rgba(56,189,248,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
                  >
                    {isEn ? 'Great, thanks! ☕' : 'رائع، شكراً! ☕'}
                  </button>
                </div>
              ) : (
                <div className="bg-gradient-to-br from-[#fff7ed] via-white to-[#f0f9ff] px-6 pt-8 pb-6 text-center space-y-4">
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
                    className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-[#fde68a] to-[#f97316] flex items-center justify-center shadow-[0_8px_32px_rgba(249,115,22,0.35)]"
                  >
                    <span className="text-4xl">😔</span>
                  </motion.div>

                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-[#0c2d4a]">
                      {isEn ? 'Order Not Accepted' : 'تعذّر قبول طلبك'}
                    </h3>
                    <p className="text-[#64748b] font-semibold leading-relaxed text-sm sm:text-base">
                      {isEn
                        ? 'Sorry, your order could not be accepted at this moment. Please try again or contact us directly.'
                        : 'عذراً، تعذّر قبول طلبك في الوقت الحالي. يمكنك المحاولة مرة أخرى أو التواصل معنا مباشرةً.'}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      onClick={dismissOrderNotif}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#f97316] to-[#ea580c] text-white font-black text-base shadow-[0_6px_20px_rgba(249,115,22,0.35)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
                    >
                      {isEn ? 'Got it' : 'حسناً'}
                    </button>
                  </div>
                </div>
              )}

              <button
                onClick={dismissOrderNotif}
                aria-label="Close"
                className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/80 backdrop-blur border border-[#e0f2fe] flex items-center justify-center text-[#64748b] hover:text-[#0c2d4a] hover:bg-white transition-all shadow-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}