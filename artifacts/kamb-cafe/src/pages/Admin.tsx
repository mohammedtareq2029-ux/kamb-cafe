import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, LogOut, Save, RotateCcw, CheckCircle2, CheckCircle,
  ShieldCheck, Coffee, AlertTriangle, Eye, EyeOff,
  Bell, BellOff, Package, Check, X, Phone, MapPin,
  User, Clock, ShoppingBag, ChevronDown, ChevronUp,
  Loader2, Instagram, Facebook, Link, Settings,
  Plus, Pencil, Trash2, UploadCloud,
  Printer,
} from 'lucide-react';
import {
  DEFAULT_MENU,
  loadPriceOverrides,
  savePriceOverrides,
  resetPriceOverrides,
  PRICES_KEY,
} from '@/lib/menuData';

// ─── Constants ────────────────────────────────────────────────────────────────
// NOTE: No passwords are stored here. Login is validated server-side.
const SESSION_KEY  = 'kamb_admin_token'; // stores the JWT issued by the server
const POLL_MS      = 4000;

// ─── Types ────────────────────────────────────────────────────────────────────
type ToastKind = 'success' | 'error' | 'warning';
interface Toast { id: number; message: string; kind: ToastKind }

interface OrderItem { name: string; price: number; qty: number }
interface AdminOrder {
  id:           number;
  customerName: string;
  phone:        string;
  address:      string;
  items:        OrderItem[];
  total:        number;
  orderType:    'dine-in' | 'takeaway' | 'delivery';
  tableNumber:  string | null;
  deliveryFee:  number;
  status:       'pending' | 'accepted' | 'rejected' | 'preparing' | 'completed' | 'cancelled';
  paymentMethod: 'cash' | 'instapay';
  paymentReceiptUrl: string | null;
  createdAt:    string;
}

interface AdminProduct {
  id:            number;
  nameAr:        string;
  nameEn:        string;
  descriptionAr: string;
  descriptionEn: string;
  price:         number;
  category:      string;
  imageUrl:      string;
  inStock:       boolean;
  sortOrder:     number;
  createdAt:     string;
}

type ProductForm = {
  nameAr: string; nameEn: string;
  descriptionAr: string; descriptionEn: string;
  price: string; category: string; imageUrl: string;
};

const PRODUCT_CATEGORIES = [
  { ar: 'مشروبات ساخنة',        en: 'Hot Drinks' },
  { ar: 'مشروبات باردة وماتشا', en: 'Cold & Matcha' },
  { ar: 'سندوتشات وخفايف',      en: 'Sandwiches & Snacks' },
  { ar: 'الحلويات',              en: 'Desserts' },
];

const EMPTY_PF: ProductForm = {
  nameAr: '', nameEn: '', descriptionAr: '', descriptionEn: '',
  price: '', category: 'مشروبات ساخنة', imageUrl: '',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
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
  const o = fmt12h(openTime, isEn);
  const c = fmt12h(closeTime, isEn);
  if (!o && !c) return isEn ? 'Hours not set' : 'لم يُحدد بعد';
  return isEn ? `Daily: ${o} – ${c}` : `يومياً: ${o} – ${c}`;
}

function buildDraftPrices(): Record<string, number> {
  const overrides = loadPriceOverrides();
  const draft: Record<string, number> = {};
  for (const items of Object.values(DEFAULT_MENU)) {
    for (const item of items) {
      draft[item.name] = overrides[item.name] ?? item.price;
    }
  }
  return draft;
}

async function adminFetch(
  path: string,
  opts: RequestInit = {},
  onUnauthorized?: () => void,
) {
  const token = sessionStorage.getItem(SESSION_KEY) ?? '';
  const res = await fetch(`/api/admin${path}`, {
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${token}`,
      ...(opts.headers ?? {}),
    },
    ...opts,
  });
  // Token expired or invalid → trigger logout
  if (res.status === 403 && onUnauthorized) {
    onUnauthorized();
    throw new Error('انتهت جلسة الدخول — يرجى تسجيل الدخول مجدداً');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'خطأ في الخادم');
  return data;
}

// ─── Chime (Web Audio API) ────────────────────────────────────────────────────
function playChime() {
  try {
    const AudioCtx = window.AudioContext ?? (window as any).webkitAudioContext;
    const ctx = new AudioCtx();
    // Bright ascending major chord: C5 → E5 → G5 → C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.13;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  } catch { /* AudioContext not available */ }
}

// ─── Time formatter ───────────────────────────────────────────────────────────
function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}
function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
}

function escapeReceiptText(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function printOrderReceipt(order: AdminOrder) {
  const receiptWindow = window.open('', '_blank', 'width=420,height=720');
  if (!receiptWindow) return;
  const items = Array.isArray(order.items) ? order.items : [];
  const typeLabel = order.orderType === 'dine-in'
    ? `داخل الكافيه — طاولة ${escapeReceiptText(order.tableNumber || '—')}`
    : 'تيك أواي';
  receiptWindow.document.write(`<!doctype html>
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <title>إيصال طلب #${escapeReceiptText(order.id)}</title>
        <style>
          @page { size: 80mm auto; margin: 5mm; }
          * { box-sizing: border-box; }
          body { margin: 0; color: #111827; font-family: Arial, sans-serif; font-size: 13px; }
          header { text-align: center; border-bottom: 1px dashed #6b7280; padding-bottom: 10px; margin-bottom: 10px; }
          h1 { margin: 0 0 4px; font-size: 22px; }
          p { margin: 3px 0; }
          .meta { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; }
          .type { margin: 10px 0; padding: 8px; border: 1px solid #d1d5db; font-weight: bold; text-align: center; }
          .item { display: grid; grid-template-columns: 1fr auto auto; gap: 8px; padding: 7px 0; border-bottom: 1px dotted #d1d5db; }
          .total { display: flex; justify-content: space-between; font-size: 17px; font-weight: bold; padding-top: 10px; }
          footer { text-align: center; border-top: 1px dashed #6b7280; margin-top: 14px; padding-top: 10px; font-size: 11px; }
        </style>
      </head>
      <body>
        <header><h1>KAMB Cafe</h1><p>إيصال المطبخ / الباريستا</p></header>
        <div class="meta"><span>طلب #${escapeReceiptText(order.id)}</span><span>${escapeReceiptText(formatTime(order.createdAt))}</span></div>
        <p><strong>الاسم:</strong> ${escapeReceiptText(order.customerName || '—')}</p>
        <p><strong>الهاتف:</strong> ${escapeReceiptText(order.phone || '—')}</p>
        <div class="type">${typeLabel}</div>
        ${order.orderType !== 'dine-in' ? `<p><strong>العنوان:</strong> ${escapeReceiptText(order.address || '—')}</p>` : ''}
        <section>
          ${items.map(item => `<div class="item"><span>${escapeReceiptText(item.name)}</span><span>×${escapeReceiptText(item.qty)}</span><strong>${escapeReceiptText(item.price * item.qty)} ج.م</strong></div>`).join('')}
        </section>
        <div class="total"><span>الإجمالي</span><span>${escapeReceiptText(order.total)} ج.م</span></div>
        <footer>شكراً لطلبكم من KAMB Cafe</footer>
        <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); };</script>
      </body>
    </html>`);
  receiptWindow.document.close();
  receiptWindow.focus();
}

// ─── WhatsApp helper ──────────────────────────────────────────────────────────
function toWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0'))  return `20${digits.slice(1)}`;
  return `20${digits}`;
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: AdminOrder['status'] }) {
  const map: Record<AdminOrder['status'], { label: string; cls: string }> = {
    pending:   { label: 'قيد الانتظار', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
    accepted:  { label: 'مقبول',        cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    rejected:  { label: 'مرفوض',        cls: 'bg-red-500/15 text-red-400 border-red-500/30' },
    preparing: { label: 'جاري التحضير', cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
    completed: { label: 'مكتمل',        cls: 'bg-teal-500/15 text-teal-400 border-teal-500/30' },
    cancelled: { label: 'ملغي',         cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
  };
  const { label, cls } = map[status] ?? map['pending'];
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${cls}`}>
      {label}
    </span>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────
function OrderCard({
  order,
  onStatusChange,
  updating,
}: {
  order: AdminOrder;
  onStatusChange: (id: number, status: AdminOrder['status']) => void;
  updating: boolean;
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.18 } }}
      className={`rounded-2xl border overflow-hidden shadow-[0_6px_24px_rgba(0,0,0,0.25)] transition-colors ${
        order.status === 'pending'   ? 'bg-[#0f2040] border-[#38bdf8]/40' :
        order.status === 'accepted'  ? 'bg-[#0f2040] border-emerald-500/30' :
        order.status === 'preparing' ? 'bg-[#0f2040] border-blue-500/30' :
        order.status === 'completed' ? 'bg-[#0f2040] border-teal-500/20 opacity-80' :
        'bg-[#0f2040] border-red-500/20 opacity-70'
      }`}
    >
      {/* Card header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e3a5f]">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
            order.status === 'pending'
              ? 'bg-[#38bdf8]/15 text-[#38bdf8]'
              : order.status === 'accepted'
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-red-500/15 text-red-400'
          }`}>
            <Package className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-black text-white text-sm truncate">طلب #{order.id}</p>
            <p className="text-[#475569] text-xs font-medium">
              {formatDate(order.createdAt)} — {formatTime(order.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge status={order.status} />
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-7 h-7 rounded-lg bg-[#0a1628] flex items-center justify-center text-[#475569] hover:text-[#94a3b8] transition-colors"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-5 py-4 space-y-4">
              {/* Customer info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-[#38bdf8] mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[#475569] text-[10px] font-bold uppercase tracking-wider">الاسم</p>
                    <p className="text-white font-bold text-sm mt-0.5">{order.customerName || '—'}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#38bdf8]/10 border border-[#38bdf8]/25 text-[#7dd3fc] text-xs font-bold">
                    {order.orderType === 'dine-in' ? `داخل الكافيه · طاولة ${order.tableNumber || '—'}` : order.orderType === 'delivery' ? '🛵 توصيل' : 'تيك أواي'}
                  </span>
                  <button
                    type="button"
                    onClick={() => printOrderReceipt(order)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0a1628] border border-[#1e3a5f] text-[#94a3b8] text-xs font-bold hover:border-[#38bdf8] hover:text-[#38bdf8] transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" /> طباعة إيصال
                  </button>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#38bdf8] mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[#475569] text-[10px] font-bold uppercase tracking-wider">الهاتف</p>
                    <a
                      href={`https://wa.me/${toWhatsAppNumber(order.phone)}`}
                      target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-emerald-400 font-bold text-sm mt-0.5 font-mono hover:text-emerald-300 transition-colors"
                      dir="ltr"
                    >
                      {order.phone}
                      <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.555 4.116 1.527 5.845L0 24l6.335-1.505A11.955 11.955 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.782 9.782 0 01-5.034-1.395l-.361-.214-3.741.888.937-3.648-.236-.374A9.755 9.755 0 012.182 12C2.182 6.58 6.58 2.182 12 2.182S21.818 6.58 21.818 12 17.42 21.818 12 21.818z"/></svg>
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#38bdf8] mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[#475569] text-[10px] font-bold uppercase tracking-wider">العنوان</p>
                    <p className="text-white font-bold text-sm mt-0.5 leading-snug">{order.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="text-[#fbbf24] text-sm mt-0.5 flex-shrink-0">⚡</span>
                  <div>
                    <p className="text-[#475569] text-[10px] font-bold uppercase tracking-wider">طريقة الدفع</p>
                    <p className="text-white font-bold text-sm mt-0.5">
                      {order.paymentMethod === 'instapay' ? 'InstaPay' : 'نقداً'}
                    </p>
                    {order.paymentMethod === 'instapay' && order.paymentReceiptUrl && (
                      <a href={order.paymentReceiptUrl} target="_blank" rel="noopener noreferrer" className="block mt-2 rounded-lg overflow-hidden border border-amber-400/30 hover:border-amber-400/70 transition-colors">
                        <img src={order.paymentReceiptUrl} alt="إيصال الدفع" className="w-full max-h-32 object-cover" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="rounded-xl bg-[#0a1628] border border-[#1e3a5f] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#1e3a5f] flex items-center gap-2">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span className="text-xs font-black text-[#94a3b8] uppercase tracking-wide">الطلبات</span>
                </div>
                <div className="divide-y divide-[#1e3a5f]/60">
                  {(order.items as OrderItem[]).map((item, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2.5 gap-3">
                      <span className="text-white font-semibold text-sm flex-1 min-w-0 truncate">{item.name}</span>
                      <span className="text-[#64748b] text-xs font-bold flex-shrink-0">× {item.qty}</span>
                      <span className="text-[#38bdf8] font-black text-sm flex-shrink-0 font-mono">{item.price * item.qty} ج.م</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#1e3a5f]">
                  {order.orderType === 'delivery' && order.deliveryFee > 0 && (
                    <div className="flex items-center justify-between px-4 py-2 bg-[#38bdf8]/3 text-xs">
                      <span className="text-[#64748b] font-semibold">المنتجات</span>
                      <span className="text-[#64748b]">{order.total - order.deliveryFee} ج.م</span>
                    </div>
                  )}
                  {order.orderType === 'delivery' && order.deliveryFee > 0 && (
                    <div className="flex items-center justify-between px-4 py-2 bg-[#38bdf8]/3 text-xs border-t border-[#1e3a5f]/40">
                      <span className="text-[#64748b] font-semibold">رسوم التوصيل</span>
                      <span className="text-[#fbbf24]">{order.deliveryFee} ج.م</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between px-4 py-3 bg-[#38bdf8]/5">
                    <span className="text-[#94a3b8] font-bold text-sm">الإجمالي</span>
                    <span className="text-[#38bdf8] font-black text-lg">{order.total} ج.م</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              {order.status === 'pending' && (
                <div className="flex gap-3">
                  <button onClick={() => onStatusChange(order.id, 'accepted')} disabled={updating}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black text-sm shadow-[0_4px_16px_rgba(16,185,129,0.35)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none">
                    {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    قبول الطلب
                  </button>
                  <button onClick={() => onStatusChange(order.id, 'rejected')} disabled={updating}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0a1628] border-2 border-red-500/40 text-red-400 font-black text-sm hover:bg-red-500/10 hover:border-red-500/70 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none">
                    {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                    رفض الطلب
                  </button>
                </div>
              )}
              {order.status === 'accepted' && (
                <div className="flex gap-3">
                  <button onClick={() => onStatusChange(order.id, 'preparing')} disabled={updating}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-black text-sm shadow-[0_4px_16px_rgba(59,130,246,0.35)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none">
                    {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="text-base">👨‍🍳</span>}
                    جاري التحضير
                  </button>
                  <button onClick={() => onStatusChange(order.id, 'cancelled')} disabled={updating}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-red-500/40 text-red-400 font-bold text-sm hover:bg-red-500/10 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none">
                    {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                    إلغاء
                  </button>
                </div>
              )}
              {order.status === 'preparing' && (
                <div className="flex gap-3">
                  <button onClick={() => onStatusChange(order.id, 'completed')} disabled={updating}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 text-white font-black text-sm shadow-[0_4px_16px_rgba(20,184,166,0.35)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none">
                    {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    تم الاكتمال
                  </button>
                  <button onClick={() => onStatusChange(order.id, 'cancelled')} disabled={updating}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-red-500/40 text-red-400 font-bold text-sm hover:bg-red-500/10 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none">
                    {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── New Order Modal ──────────────────────────────────────────────────────────
function NewOrderModal({
  order,
  onAccept,
  onReject,
  onDismiss,
  updating,
}: {
  order: AdminOrder;
  onAccept: (id: number) => void;
  onReject: (id: number) => void;
  onDismiss: () => void;
  updating: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'rgba(10,22,40,0.85)', backdropFilter: 'blur(6px)' }}
    >
      <motion.div
        initial={{ scale: 0.88, y: 32, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, y: 16, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        className="w-full max-w-md bg-[#0f2040] rounded-3xl border-2 border-[#38bdf8]/60 shadow-[0_0_60px_rgba(56,189,248,0.3),0_24px_80px_rgba(0,0,0,0.7)] overflow-hidden"
      >
        {/* Animated top glow bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#38bdf8] via-[#34d399] to-[#38bdf8] animate-pulse" />

        {/* Header */}
        <div className="px-6 pt-6 pb-4 text-center border-b border-[#1e3a5f]">
          <div className="relative inline-flex items-center justify-center mb-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0369a1] to-[#38bdf8] flex items-center justify-center shadow-[0_8px_32px_rgba(56,189,248,0.4)]">
              <Bell className="w-8 h-8 text-white" />
            </div>
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#34d399] border-2 border-[#0f2040] animate-bounce" />
          </div>
          <h2 className="text-xl font-black text-white">طلب جديد وارد! 🎉</h2>
          <p className="text-[#38bdf8] text-sm font-semibold mt-1">طلب #{order.id} — {formatTime(order.createdAt)}</p>
        </div>

        {/* Order details */}
        <div className="px-6 py-4 space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-[#0a1628] border border-[#1e3a5f]">
              <User className="w-3.5 h-3.5 text-[#38bdf8]" />
              <p className="text-[#475569] text-[9px] font-bold uppercase tracking-wider">الاسم</p>
              <p className="text-white font-bold text-xs leading-snug break-all">{order.customerName}</p>
            </div>
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-[#0a1628] border border-[#1e3a5f]">
              <Phone className="w-3.5 h-3.5 text-[#38bdf8]" />
              <p className="text-[#475569] text-[9px] font-bold uppercase tracking-wider">الهاتف</p>
              <a href={`https://wa.me/${toWhatsAppNumber(order.phone)}`} target="_blank" rel="noopener noreferrer"
                className="text-emerald-400 font-bold text-xs leading-snug break-all hover:text-emerald-300 transition-colors" dir="ltr">
                {order.phone} 💬
              </a>
            </div>
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-[#0a1628] border border-[#1e3a5f]">
              <MapPin className="w-3.5 h-3.5 text-[#38bdf8]" />
              <p className="text-[#475569] text-[9px] font-bold uppercase tracking-wider">العنوان</p>
              <p className="text-white font-bold text-xs leading-snug break-all">{order.address}</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#38bdf8]/10 border border-[#38bdf8]/25 text-[#7dd3fc] text-xs font-bold">
            {order.orderType === 'dine-in' ? `داخل الكافيه · طاولة ${order.tableNumber || '—'}` : order.orderType === 'delivery' ? '🛵 توصيل' : 'تيك أواي'}
          </div>
          <div className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-xs font-bold ${
            order.paymentMethod === 'instapay'
              ? 'bg-amber-500/10 border-amber-400/30 text-amber-300'
              : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
          }`}>
            <span>{order.paymentMethod === 'instapay' ? '⚡ الدفع عبر InstaPay' : '💵 الدفع نقداً عند الاستلام'}</span>
            {order.paymentMethod === 'instapay' && order.paymentReceiptUrl && (
              <a href={order.paymentReceiptUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline hover:text-white">
                <Eye className="w-3.5 h-3.5" /> مراجعة الإيصال
              </a>
            )}
          </div>
          {order.paymentMethod === 'instapay' && order.paymentReceiptUrl && (
            <a href={order.paymentReceiptUrl} target="_blank" rel="noopener noreferrer" className="block rounded-xl overflow-hidden border border-amber-400/30 hover:border-amber-400/70 transition-colors">
              <img src={order.paymentReceiptUrl} alt="إيصال الدفع" className="w-full max-h-40 object-cover" />
            </a>
          )}

          {/* Items list */}
          <div className="rounded-xl bg-[#0a1628] border border-[#1e3a5f] overflow-hidden">
            {(order.items as OrderItem[]).map((item, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2 border-b border-[#1e3a5f]/60 last:border-0 gap-2">
                <span className="text-white text-xs font-semibold flex-1 min-w-0 truncate">{item.name}</span>
                <span className="text-[#64748b] text-xs flex-shrink-0">× {item.qty}</span>
                <span className="text-[#38bdf8] font-black text-xs flex-shrink-0">{item.price * item.qty} ج.م</span>
              </div>
            ))}
            {order.orderType === 'delivery' && order.deliveryFee > 0 && (
              <div className="flex items-center justify-between px-4 py-2 border-t border-[#1e3a5f]/60 gap-2">
                <span className="text-[#64748b] text-xs font-semibold flex-1">رسوم التوصيل</span>
                <span className="text-[#fbbf24] font-black text-xs">{order.deliveryFee} ج.م</span>
              </div>
            )}
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#38bdf8]/8 border-t border-[#1e3a5f]">
              <span className="text-[#94a3b8] font-bold text-sm">الإجمالي</span>
              <span className="text-[#38bdf8] font-black text-base">{order.total} ج.م</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="px-6 pb-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => printOrderReceipt(order)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#0a1628] border border-[#1e3a5f] text-[#94a3b8] font-bold hover:border-[#38bdf8] hover:text-[#38bdf8] transition-colors"
          >
            <Printer className="w-4 h-4" /> طباعة إيصال للمطبخ
          </button>
          <button
            onClick={() => onAccept(order.id)}
            disabled={updating}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black text-base shadow-[0_6px_24px_rgba(16,185,129,0.45)] hover:shadow-[0_8px_32px_rgba(16,185,129,0.6)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none"
          >
            {updating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
            قبول
          </button>
          <button
            onClick={() => onReject(order.id)}
            disabled={updating}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#0a1628] border-2 border-red-500/50 text-red-400 font-black text-base hover:bg-red-500/10 hover:border-red-500 active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none"
          >
            {updating ? <Loader2 className="w-5 h-5 animate-spin" /> : <X className="w-5 h-5" />}
            رفض
          </button>
          <button
            onClick={onDismiss}
            className="w-12 flex items-center justify-center rounded-2xl bg-[#0a1628] border border-[#1e3a5f] text-[#475569] hover:text-[#94a3b8] transition-colors"
            title="تأجيل"
          >
            <Clock className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function Admin() {
  // Auth — token is a JWT issued by the server; we check it hasn't expired locally
  const [authed, setAuthed] = useState(() => {
    const token = sessionStorage.getItem(SESSION_KEY);
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
    } catch { return false; }
  });
  const [pwInput, setPwInput]           = useState('');
  const [showPw, setShowPw]             = useState(false);
  const [loginError, setLoginError]     = useState('');
  const [loginShake, setLoginShake]     = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Prices draft
  const [draft, setDraft] = useState<Record<string, number>>(buildDraftPrices);
  const [dirty, setDirty] = useState(false);

  // Orders state
  const [orders, setOrders]           = useState<AdminOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [updatingId, setUpdatingId]   = useState<number | null>(null);
  const lastMaxIdRef                  = useRef<number>(0);

  // Image upload state
  const imageFileRef    = useRef<HTMLInputElement>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageDragging,  setImageDragging]  = useState(false);

  // Notification modal
  const [notifQueue, setNotifQueue]   = useState<AdminOrder[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);
  let toastId = 0;

  const addToast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, kind }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  // Shop settings
  type SettingsForm = {
    phone: string; phone2: string; address: string;
    locationUrl: string; instagramUrl: string; facebookUrl: string;
    openTime: string; closeTime: string;
    instapayNumber: string; instapayAddress: string;
    deliveryFee: string; freeDeliveryThreshold: string;
  };
  const [settingsForm, setSettingsForm]       = useState<SettingsForm>({ phone: '', phone2: '', address: '', locationUrl: '', instagramUrl: '', facebookUrl: '', openTime: '10:00', closeTime: '00:00', instapayNumber: '', instapayAddress: '', deliveryFee: '0', freeDeliveryThreshold: '' });
  const [settingsSaved, setSettingsSaved]     = useState<SettingsForm | null>(null);
  const [settingsDirty, setSettingsDirty]     = useState(false);
  const [settingsSaving, setSettingsSaving]   = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);

  // ── Product Management state ───────────────────────────────────────────────
  const [products, setProducts]             = useState<AdminProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [showAddForm, setShowAddForm]       = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [togglingStockId, setTogglingStockId] = useState<number | null>(null);
  const [savingProduct, setSavingProduct]   = useState(false);
  const [productForm, setProductForm]       = useState<ProductForm>(EMPTY_PF);

  function onSettingsChange(field: keyof SettingsForm, value: string) {
    setSettingsForm(f => ({ ...f, [field]: value }));
    setSettingsDirty(true);
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsSaving(true);
    try {
      const payload = {
        ...settingsForm,
        deliveryFee: settingsForm.deliveryFee === '' ? 0 : Number(settingsForm.deliveryFee),
        freeDeliveryThreshold: settingsForm.freeDeliveryThreshold === '' ? null : Number(settingsForm.freeDeliveryThreshold),
      };
      const data = await adminFetch('/settings', { method: 'PUT', body: JSON.stringify(payload) }, doLogout);
      setSettingsSaved(data.settings);
      setSettingsDirty(false);
      addToast('تم حفظ إعدادات الكافيه ✅', 'success');
    } catch {
      addToast('حدث خطأ أثناء الحفظ', 'error');
    } finally {
      setSettingsSaving(false);
    }
  }

  // RTL
  useEffect(() => {
    document.documentElement.dir  = 'rtl';
    document.documentElement.lang = 'ar';
  }, []);

  // ── Stable logout helper (defined early so effects can use it) ───────────
  const doLogout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setAuthed(false);
    setPwInput('');
  }, []);

  // ── Initial orders load + polling ────────────────────────────────────────
  useEffect(() => {
    if (!authed) return;

    // Load all orders once on mount
    setOrdersLoading(true);
    adminFetch('/orders', {}, doLogout)
      .then(data => {
        const all: AdminOrder[] = data.orders ?? [];
        setOrders(all);
        if (all.length > 0) {
          lastMaxIdRef.current = Math.max(...all.map(o => o.id));
        }
      })
      .catch(() => addToast('تعذّر تحميل الطلبات', 'error'))
      .finally(() => setOrdersLoading(false));

    // Load shop settings
    setSettingsLoading(true);
    adminFetch('/settings', {}, doLogout)
      .then(data => {
        if (data.settings) {
          setSettingsForm({
            phone:        data.settings.phone        ?? '',
            phone2:       data.settings.phone2       ?? '',
            address:      data.settings.address      ?? '',
            locationUrl:  data.settings.locationUrl  ?? '',
            instagramUrl: data.settings.instagramUrl ?? '',
            facebookUrl:  data.settings.facebookUrl  ?? '',
            openTime:     data.settings.openTime     ?? '10:00',
            closeTime:    data.settings.closeTime    ?? '00:00',
            instapayNumber: data.settings.instapayNumber ?? '',
            instapayAddress: data.settings.instapayAddress ?? '',
            deliveryFee: String(data.settings.deliveryFee ?? 0),
            freeDeliveryThreshold: data.settings.freeDeliveryThreshold != null ? String(data.settings.freeDeliveryThreshold) : '',
          });
          setSettingsSaved(data.settings);
        }
      })
      .catch(() => {})
      .finally(() => setSettingsLoading(false));

    // Load products
    setProductsLoading(true);
    adminFetch('/products', {}, doLogout)
      .then(data => { if (data.products) setProducts(data.products); })
      .catch(() => addToast('تعذّر تحميل المنتجات', 'error'))
      .finally(() => setProductsLoading(false));

    // Poll every 4 s for new orders
    const interval = setInterval(async () => {
      try {
        const data = await adminFetch(`/orders/poll?since=${lastMaxIdRef.current}`, {}, doLogout);
        const newOrders: AdminOrder[] = data.orders ?? [];
        if (newOrders.length > 0) {
          const maxId = Math.max(...newOrders.map(o => o.id));
          lastMaxIdRef.current = maxId;

           const existingIds = new Set(orders.map(o => o.id));
           const freshOrders = newOrders.filter(o => !existingIds.has(o.id));
           setOrders(prev => {
            const existingIds = new Set(prev.map(o => o.id));
            const fresh = newOrders.filter(o => !existingIds.has(o.id));
            return fresh.length > 0 ? [...fresh, ...prev] : prev;
          });

          // Queue notifications for truly new orders
           if (freshOrders.length > 0) {
             setNotifQueue(prev => [...prev, ...freshOrders]);
           }

           if (soundEnabled && freshOrders.length > 0) playChime();
        }
      } catch { /* silent — polling failures shouldn't interrupt the UI */ }
    }, POLL_MS);

    return () => clearInterval(interval);
  }, [authed]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Order status update ───────────────────────────────────────────────────
  const updateStatus = useCallback(async (id: number, status: AdminOrder['status'], fromModal = false) => {
    setUpdatingId(id);
    try {
      await adminFetch(`/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }, doLogout);
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
      const toastMsg: Record<AdminOrder['status'], string> = {
        accepted:  `✅ تم قبول طلب #${id}`,
        rejected:  `❌ تم رفض طلب #${id}`,
        preparing: `👨‍🍳 جاري تحضير طلب #${id}`,
        completed: `🎉 اكتمل طلب #${id}`,
        cancelled: `🚫 تم إلغاء طلب #${id}`,
        pending:   `⏳ طلب #${id} قيد الانتظار`,
      };
      addToast(toastMsg[status], ['accepted','preparing','completed'].includes(status) ? 'success' : 'warning');
      if (fromModal) {
        setNotifQueue(prev => prev.filter(o => o.id !== id));
      }
    } catch {
      addToast('حدث خطأ أثناء تحديث الطلب', 'error');
    } finally {
      setUpdatingId(null);
    }
  }, [addToast]);

  const dismissModal = () => setNotifQueue(prev => prev.slice(1));

  // ── Auth ──────────────────────────────────────────────────────────────────
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginSubmitting(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ password: pwInput }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error ?? 'كلمة المرور غير صحيحة، حاول مرة أخرى.');
        setLoginShake(true);
        setTimeout(() => setLoginShake(false), 600);
        setPwInput('');
        return;
      }
      sessionStorage.setItem(SESSION_KEY, data.token);
      setAuthed(true);
      setLoginError('');
    } catch {
      setLoginError('تعذّر الاتصال بالخادم، حاول مرة أخرى.');
      setLoginShake(true);
      setTimeout(() => setLoginShake(false), 600);
    } finally {
      setLoginSubmitting(false);
    }
  }

  const handleLogout = doLogout;

  // ── Image upload ──────────────────────────────────────────────────────────
  async function uploadImageFile(file: File) {
    if (!file.type.match(/image\/(jpeg|jpg|png|webp)/)) {
      addToast('يُقبل فقط: JPG، PNG، WEBP', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      addToast('حجم الصورة يجب أن يكون أقل من 5MB', 'error');
      return;
    }
    setImageUploading(true);
    const fd = new FormData();
    fd.append('image', file);
    const token = sessionStorage.getItem(SESSION_KEY) ?? '';
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setProductForm(f => ({ ...f, imageUrl: data.url }));
      addToast('تم رفع الصورة ✅', 'success');
    } catch {
      addToast('فشل رفع الصورة، حاول مرة أخرى', 'error');
    } finally {
      setImageUploading(false);
    }
  }

  // ── Price editing ─────────────────────────────────────────────────────────
  // Draft uses (number | string) so the field can be fully cleared while typing.
  // Validation only fires on explicit Save, not on every keystroke.
  function handlePriceChange(name: string, raw: string) {
    // Allow empty string so the user can clear and retype without the field locking
    if (raw === '') {
      setDraft(prev => ({ ...prev, [name]: '' as unknown as number }));
      setDirty(true);
      return;
    }
    const num = parseInt(raw, 10);
    if (isNaN(num) || num < 0) return;
    setDraft(prev => ({ ...prev, [name]: num }));
    setDirty(true);
  }

  function handleSave() {
    const invalid = Object.entries(draft).find(([, v]) => !v || Number(v) <= 0);
    if (invalid) { addToast(`السعر لا يمكن أن يكون صفراً أو فارغاً: ${invalid[0]}`, 'error'); return; }
    // Ensure we always persist clean numbers
    const numeric = Object.fromEntries(
      Object.entries(draft).map(([k, v]) => [k, Number(v)])
    ) as Record<string, number>;
    savePriceOverrides(numeric);
    window.dispatchEvent(new StorageEvent('storage', { key: PRICES_KEY }));
    setDirty(false);
    addToast('تم حفظ الأسعار بنجاح ✅', 'success');
  }

  function handleReset() {
    resetPriceOverrides();
    window.dispatchEvent(new StorageEvent('storage', { key: PRICES_KEY }));
    setDraft(buildDraftPrices());
    setDirty(false);
    addToast('تم استعادة الأسعار الأصلية', 'warning');
  }

  // ── Product management handlers ───────────────────────────────────────────
  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const data = await adminFetch('/products', {}, doLogout);
      if (data.products) setProducts(data.products);
    } catch { addToast('تعذّر تحميل المنتجات', 'error'); }
    finally { setProductsLoading(false); }
  }, [doLogout, addToast]);

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const price = parseFloat(productForm.price);
    if (!productForm.nameAr.trim()) { addToast('الاسم العربي مطلوب', 'error'); return; }
    if (!price || price <= 0)       { addToast('يجب إدخال سعر صحيح أكبر من صفر', 'error'); return; }
    if (!productForm.category)      { addToast('اختر الفئة', 'error'); return; }
    setSavingProduct(true);
    try {
      if (editingProduct) {
        await adminFetch(`/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify({ ...productForm, price }),
        }, doLogout);
        addToast('تم تعديل المنتج ✅', 'success');
      } else {
        await adminFetch('/products', {
          method: 'POST',
          body: JSON.stringify({ ...productForm, price }),
        }, doLogout);
        addToast('تم إضافة المنتج ✅', 'success');
      }
      setProductForm(EMPTY_PF);
      setEditingProduct(null);
      setShowAddForm(false);
      await refreshProducts();
    } catch (err: any) {
      addToast(err.message ?? 'حدث خطأ', 'error');
    } finally {
      setSavingProduct(false);
    }
  }

  async function deleteProduct(id: number) {
    try {
      await adminFetch(`/products/${id}`, { method: 'DELETE' }, doLogout);
      setProducts(prev => prev.filter(p => p.id !== id));
      setDeleteConfirmId(null);
      addToast('تم حذف المنتج', 'warning');
    } catch { addToast('حدث خطأ أثناء الحذف', 'error'); }
  }

  async function toggleStock(product: AdminProduct) {
    setTogglingStockId(product.id);
    try {
      const data = await adminFetch(`/products/${product.id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ inStock: !product.inStock }),
      }, doLogout);
      setProducts(prev => prev.map(p => p.id === product.id ? data.product : p));
    } catch { addToast('حدث خطأ أثناء تعديل المخزون', 'error'); }
    finally { setTogglingStockId(null); }
  }

  function startEdit(product: AdminProduct) {
    setEditingProduct(product);
    setProductForm({
      nameAr:        product.nameAr,
      nameEn:        product.nameEn,
      descriptionAr: product.descriptionAr,
      descriptionEn: product.descriptionEn,
      price:         String(product.price),
      category:      product.category,
      imageUrl:      product.imageUrl,
    });
    setShowAddForm(true);
    setTimeout(() =>
      document.getElementById('product-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }

  function cancelProductForm() {
    setShowAddForm(false);
    setEditingProduct(null);
    setProductForm(EMPTY_PF);
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const overrides    = loadPriceOverrides();
  const hasOverrides = Object.keys(overrides).length > 0;
  const pendingOrders   = orders.filter(o => o.status === 'pending');
  const processedOrders = orders.filter(o => o.status !== 'pending');
  const activeNotif     = notifQueue[0] ?? null;

  // ─────────────────────────────────────────────────────────────────────────
  // LOGIN SCREEN
  // ─────────────────────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div className="min-h-screen bg-[#0a1628] flex items-center justify-center p-6">
        <motion.div
          animate={loginShake ? { x: [0, -12, 12, -10, 10, -6, 6, 0] } : {}}
          transition={{ duration: 0.55 }}
          className="w-full max-w-md"
        >
          <div className="bg-[#0f2040] border border-[#1e3a5f] rounded-3xl p-8 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-[#0369a1] to-[#38bdf8] shadow-[0_8px_32px_rgba(56,189,248,0.3)] mb-4">
                <Coffee className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-2xl font-black text-white">KAMB Cafe</h1>
              <p className="text-[#38bdf8] font-semibold text-sm mt-1 tracking-wide">لوحة تحكم الإدارة</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-sm font-bold text-[#94a3b8]">كلمة المرور</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={pwInput}
                    onChange={e => { setPwInput(e.target.value); setLoginError(''); }}
                    placeholder="أدخل كلمة المرور"
                    autoFocus
                    className="w-full px-4 py-4 pr-12 rounded-2xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all"
                  />
                  <button type="button" onClick={() => setShowPw(s => !s)} className="absolute top-1/2 -translate-y-1/2 right-4 text-[#475569] hover:text-[#38bdf8] transition-colors" tabIndex={-1}>
                    {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <AnimatePresence>
                  {loginError && (
                    <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-red-400 text-sm font-semibold">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />{loginError}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="submit"
                disabled={loginSubmitting}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#0369a1] to-[#38bdf8] text-white font-black text-lg shadow-[0_6px_24px_rgba(56,189,248,0.3)] hover:shadow-[0_8px_32px_rgba(56,189,248,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:pointer-events-none"
              >
                {loginSubmitting
                  ? <><Loader2 className="w-5 h-5 animate-spin" />جاري التحقق…</>
                  : <><Lock className="w-5 h-5" />دخول</>
                }
              </button>
            </form>

            <p className="text-center text-[#334155] text-xs mt-6 font-medium">هذه الصفحة مخصصة للإدارة فقط</p>
          </div>
        </motion.div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ADMIN DASHBOARD
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0a1628] text-white">

      {/* ── New Order Modal ── */}
      <AnimatePresence>
        {activeNotif && (
          <NewOrderModal
            key={activeNotif.id}
            order={activeNotif}
            updating={updatingId === activeNotif.id}
            onAccept={id => updateStatus(id, 'accepted', true)}
            onReject={id => updateStatus(id, 'rejected', true)}
            onDismiss={dismissModal}
          />
        )}
      </AnimatePresence>

      {/* ── Top bar ── */}
      <header className="sticky top-0 z-30 bg-[#0f2040]/95 backdrop-blur-md border-b border-[#1e3a5f] shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0369a1] to-[#38bdf8] flex items-center justify-center shadow-[0_4px_12px_rgba(56,189,248,0.3)]">
              <Coffee className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-black text-white leading-none text-sm">KAMB Cafe</p>
              <p className="text-[#38bdf8] text-xs font-semibold leading-none mt-0.5">لوحة تحكم الإدارة</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sound toggle */}
            <button
              onClick={() => setSoundEnabled(s => !s)}
              title={soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                soundEnabled
                  ? 'bg-[#38bdf8]/10 border-[#38bdf8]/40 text-[#38bdf8] hover:bg-[#38bdf8]/20'
                  : 'bg-[#0a1628] border-[#1e3a5f] text-[#475569] hover:border-[#334155]'
              }`}
            >
              {soundEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? 'الصوت مفعّل' : 'الصوت مكتوم'}</span>
            </button>

            {/* Pending badge */}
            {pendingOrders.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold animate-pulse">
                <Bell className="w-3.5 h-3.5" />
                {pendingOrders.length} طلب قيد الانتظار
              </div>
            )}

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0a1628] border border-[#1e3a5f] text-[#34d399] text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />مسجّل دخول
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0a1628] border border-[#1e3a5f] text-[#94a3b8] text-sm font-bold hover:border-red-400 hover:text-red-400 transition-all active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Page body ── */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">

        {/* ══ ORDERS SECTION ══ */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
                <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#0369a1] to-[#38bdf8] shadow-[0_4px_16px_rgba(56,189,248,0.3)]">
                  <Package className="w-5 h-5 text-white" />
                </span>
                الطلبات الواردة
              </h1>
              <p className="text-[#64748b] text-sm font-medium mt-1">
                يتجدد تلقائياً كل {POLL_MS / 1000} ثوانٍ — الطلبات الجديدة تظهر بإشعار وصوت تنبيه
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#334155]">
              <span className="w-2 h-2 rounded-full bg-[#34d399] animate-pulse" />
              مباشر
            </div>
          </div>

          {ordersLoading ? (
            <div className="flex items-center justify-center py-16 gap-3 text-[#475569]">
              <Loader2 className="w-6 h-6 animate-spin text-[#38bdf8]" />
              <span className="font-semibold">جاري تحميل الطلبات…</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#0f2040] border border-[#1e3a5f] flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-[#334155]" />
              </div>
              <p className="text-[#475569] font-semibold">لا توجد طلبات بعد</p>
              <p className="text-[#334155] text-sm">ستظهر الطلبات الجديدة هنا فور وصولها</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Pending orders */}
              {pendingOrders.length > 0 && (
                <div className="space-y-3">
                  <h2 className="flex items-center gap-2 text-sm font-black text-amber-400 uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    قيد الانتظار ({pendingOrders.length})
                  </h2>
                  <AnimatePresence>
                    {pendingOrders.map(order => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        updating={updatingId === order.id}
                        onStatusChange={(id, status) => updateStatus(id, status)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}

              {/* Processed orders */}
              {processedOrders.length > 0 && (
                <div className="space-y-3">
                  <h2 className="flex items-center gap-2 text-sm font-black text-[#475569] uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-[#334155]" />
                    المعالجة ({processedOrders.length})
                  </h2>
                  <AnimatePresence>
                    {processedOrders.map(order => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        updating={updatingId === order.id}
                        onStatusChange={(id, status) => updateStatus(id, status)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="border-t-2 border-[#1e3a5f]" />

        {/* ══ SHOP SETTINGS SECTION ══ */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
                <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#34d399] to-[#10b981] shadow-[0_4px_16px_rgba(52,211,153,0.3)]">
                  <Settings className="w-5 h-5 text-white" />
                </span>
                إعدادات الكافيه
              </h1>
              <p className="text-[#64748b] text-sm font-medium mt-1">
                التعديلات تنعكس فوراً على الموقع بمجرد الحفظ.
              </p>
            </div>
          </div>

          {settingsLoading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#34d399]" />
              <span className="font-semibold text-sm">جاري تحميل الإعدادات…</span>
            </div>
          ) : (
            <form onSubmit={saveSettings} className="bg-[#0f2040] border border-[#1e3a5f] rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
              {/* Section: Contact */}
              <div className="px-6 py-5 border-b border-[#1e3a5f] bg-gradient-to-l from-[#0a1628] to-[#0f2040]">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#34d399]" />
                  <span className="text-sm font-black text-[#94a3b8] uppercase tracking-wider">معلومات التواصل</span>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {/* Primary Phone */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-bold text-[#94a3b8]">
                    <Phone className="w-3.5 h-3.5 text-[#38bdf8]" />
                    رقم الهاتف الأساسي
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    placeholder="01xxxxxxxxx"
                    value={settingsForm.phone}
                    onChange={e => onSettingsChange('phone', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all text-left"
                  />
                </div>

                {/* Secondary Phone */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-bold text-[#94a3b8]">
                    <Phone className="w-3.5 h-3.5 text-[#34d399]" />
                    رقم الهاتف الثانوي
                    <span className="text-[#334155] font-normal text-xs">(اختياري)</span>
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    placeholder="01xxxxxxxxx"
                    value={settingsForm.phone2}
                    onChange={e => onSettingsChange('phone2', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#34d399] focus:shadow-[0_0_0_4px_rgba(52,211,153,0.1)] transition-all text-left"
                  />
                  <p className="text-[#334155] text-xs font-medium">رقم اتصال إضافي — يظهر بشكل مستقل في الموقع.</p>
                </div>

                {/* Address text */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-bold text-[#94a3b8]">
                    <MapPin className="w-3.5 h-3.5 text-[#38bdf8]" />
                    نص العنوان
                  </label>
                  <input
                    type="text"
                    placeholder="مصر الجديدة، النزهة"
                    value={settingsForm.address}
                    onChange={e => onSettingsChange('address', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all"
                  />
                </div>

                {/* Location URL */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-bold text-[#94a3b8]">
                    <Link className="w-3.5 h-3.5 text-[#38bdf8]" />
                    رابط الموقع على الخريطة
                    <span className="text-[#334155] font-normal text-xs">(Google Maps)</span>
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    placeholder="https://maps.app.goo.gl/..."
                    value={settingsForm.locationUrl}
                    onChange={e => onSettingsChange('locationUrl', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all text-left"
                  />
                  <p className="text-[#334155] text-xs font-medium">اختياري — إذا أضفته سيصبح العنوان رابطاً قابلاً للضغط يفتح الخريطة.</p>
                </div>
              </div>

              {/* InstaPay */}
              <div className="px-6 py-5 border-t border-b border-[#1e3a5f] bg-gradient-to-l from-[#0a1628] to-[#0f2040]">
                <div className="flex items-center gap-2">
                  <span className="text-[#fbbf24] text-base">⚡</span>
                  <span className="text-sm font-black text-[#94a3b8] uppercase tracking-wider">إعدادات InstaPay</span>
                </div>
              </div>
              <div className="p-5 sm:p-6 space-y-4">
                <p className="text-[#64748b] text-xs font-medium">
                  تظهر هذه البيانات للعملاء عند اختيار الدفع عبر InstaPay.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-[#94a3b8]">رقم InstaPay</label>
                    <input
                      type="tel"
                      dir="ltr"
                      placeholder="01xxxxxxxxx"
                      value={settingsForm.instapayNumber}
                      onChange={e => onSettingsChange('instapayNumber', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#fbbf24] focus:shadow-[0_0_0_4px_rgba(251,191,36,0.1)] transition-all text-left"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-[#94a3b8]">عنوان IPA</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="name@instapay"
                      value={settingsForm.instapayAddress}
                      onChange={e => onSettingsChange('instapayAddress', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#fbbf24] focus:shadow-[0_0_0_4px_rgba(251,191,36,0.1)] transition-all text-left"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Fee */}
              <div className="px-6 py-5 border-t border-b border-[#1e3a5f] bg-gradient-to-l from-[#0a1628] to-[#0f2040]">
                <div className="flex items-center gap-2">
                  <span className="text-[#34d399] text-base">🛵</span>
                  <span className="text-sm font-black text-[#94a3b8] uppercase tracking-wider">إعدادات التوصيل</span>
                </div>
              </div>
              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-[#94a3b8]">رسوم التوصيل (ج.م)</label>
                    <input
                      type="number"
                      min="0"
                      dir="ltr"
                      placeholder="0"
                      value={settingsForm.deliveryFee}
                      onChange={e => onSettingsChange('deliveryFee', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#34d399] focus:shadow-[0_0_0_4px_rgba(52,211,153,0.1)] transition-all text-left"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-[#94a3b8]">حد التوصيل المجاني (ج.م)
                      <span className="text-[#334155] font-normal text-xs mr-1">(اختياري)</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      dir="ltr"
                      placeholder="مثال: 200"
                      value={settingsForm.freeDeliveryThreshold}
                      onChange={e => onSettingsChange('freeDeliveryThreshold', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#34d399] focus:shadow-[0_0_0_4px_rgba(52,211,153,0.1)] transition-all text-left"
                    />
                    <p className="text-[#334155] text-xs font-medium">إذا أضفت قيمة، سيكون التوصيل مجانياً عند بلوغ هذا المبلغ.</p>
                  </div>
                </div>
              </div>

              {/* Section: Social */}
              <div className="px-6 py-5 border-t border-b border-[#1e3a5f] bg-gradient-to-l from-[#0a1628] to-[#0f2040]">
                <div className="flex items-center gap-2">
                  <Instagram className="w-4 h-4 text-[#34d399]" />
                  <span className="text-sm font-black text-[#94a3b8] uppercase tracking-wider">السوشيال ميديا</span>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {/* Instagram */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-bold text-[#94a3b8]">
                    <Instagram className="w-3.5 h-3.5 text-[#f472b6]" />
                    رابط الانستجرام
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://instagram.com/kambcafe"
                      value={settingsForm.instagramUrl}
                      onChange={e => onSettingsChange('instagramUrl', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#f472b6] focus:shadow-[0_0_0_4px_rgba(244,114,182,0.1)] transition-all text-left"
                    />
                    {settingsForm.instagramUrl && (
                      <a href={settingsForm.instagramUrl} target="_blank" rel="noopener noreferrer" className="absolute top-1/2 -translate-y-1/2 left-3 text-[#f472b6] hover:text-pink-300 transition-colors">
                        <Link className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Facebook */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-bold text-[#94a3b8]">
                    <Facebook className="w-3.5 h-3.5 text-[#60a5fa]" />
                    رابط الفيسبوك
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://facebook.com/kambcafe"
                      value={settingsForm.facebookUrl}
                      onChange={e => onSettingsChange('facebookUrl', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold placeholder:text-[#334155] focus:outline-none focus:border-[#60a5fa] focus:shadow-[0_0_0_4px_rgba(96,165,250,0.1)] transition-all text-left"
                    />
                    {settingsForm.facebookUrl && (
                      <a href={settingsForm.facebookUrl} target="_blank" rel="noopener noreferrer" className="absolute top-1/2 -translate-y-1/2 left-3 text-[#60a5fa] hover:text-blue-300 transition-colors">
                        <Link className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Opening Hours */}
              <div className="px-5 sm:px-6 pb-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-black text-[#94a3b8] mb-1">
                  <Clock className="w-3.5 h-3.5 text-[#38bdf8]" />
                  مواعيد العمل
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#94a3b8]">وقت الفتح</label>
                    <input
                      type="time"
                      dir="ltr"
                      value={settingsForm.openTime}
                      onChange={e => onSettingsChange('openTime', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all text-left"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#94a3b8]">وقت الإغلاق</label>
                    <input
                      type="time"
                      dir="ltr"
                      value={settingsForm.closeTime}
                      onChange={e => onSettingsChange('closeTime', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#0a1628] border-2 border-[#1e3a5f] text-white font-semibold focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)] transition-all text-left"
                    />
                  </div>
                </div>
                {/* Live preview */}
                {(settingsForm.openTime || settingsForm.closeTime) && (
                  <p className="text-[#334155] text-xs font-medium pt-0.5">
                    معاينة: {formatHours(settingsForm.openTime, settingsForm.closeTime, false)} &nbsp;/&nbsp; {formatHours(settingsForm.openTime, settingsForm.closeTime, true)}
                  </p>
                )}
              </div>

              {/* Save footer */}
              <div className="px-5 sm:px-6 pb-6">
                <AnimatePresence>
                  {settingsDirty && (
                    <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-amber-400 text-sm font-semibold mb-4">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />يوجد تغييرات غير محفوظة
                    </motion.p>
                  )}
                </AnimatePresence>
                <button
                  type="submit"
                  disabled={settingsSaving || !settingsDirty}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-black text-base transition-all duration-200 ${
                    settingsDirty && !settingsSaving
                      ? 'bg-gradient-to-r from-[#34d399] to-[#10b981] text-white shadow-[0_6px_24px_rgba(52,211,153,0.4)] hover:shadow-[0_8px_32px_rgba(52,211,153,0.5)] hover:-translate-y-0.5 active:scale-95'
                      : 'bg-[#1e3a5f] text-[#334155] cursor-not-allowed'
                  }`}
                >
                  {settingsSaving
                    ? <><Loader2 className="w-5 h-5 animate-spin" />جاري الحفظ…</>
                    : <><Save className="w-5 h-5" />حفظ إعدادات الكافيه</>
                  }
                </button>
              </div>
            </form>
          )}
        </section>

        <div className="border-t-2 border-[#1e3a5f]" />

        {/* ══ PRICES SECTION ══ */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">إدارة أسعار المنيو</h1>
              <p className="text-[#64748b] text-sm font-medium mt-1">
                عدّل الأسعار ثم اضغط «حفظ التغييرات» — ستظهر فوراً على الموقع.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {hasOverrides && (
                <button onClick={handleReset} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f2040] border border-[#1e3a5f] text-[#94a3b8] text-sm font-bold hover:border-amber-500 hover:text-amber-400 transition-all active:scale-95">
                  <RotateCcw className="w-4 h-4" />استعادة الأصلية
                </button>
              )}
              <button
                onClick={handleSave}
                disabled={!dirty}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black shadow-lg transition-all duration-200 active:scale-95 ${
                  dirty
                    ? 'bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white hover:shadow-[0_6px_20px_rgba(56,189,248,0.4)] hover:-translate-y-0.5'
                    : 'bg-[#1e3a5f] text-[#334155] cursor-not-allowed'
                }`}
              >
                <Save className="w-4 h-4" />حفظ التغييرات
              </button>
            </div>
          </div>

          <AnimatePresence>
            {dirty && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-semibold mb-6">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />يوجد تغييرات غير محفوظة — اضغط «حفظ التغييرات» لتطبيقها.
              </motion.div>
            )}
          </AnimatePresence>

          {Object.entries(DEFAULT_MENU).map(([category, items]) => (
            <motion.div key={category} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-[#0f2040] border border-[#1e3a5f] rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3)] mb-6">
              <div className="flex items-center gap-3 px-6 py-4 bg-gradient-to-l from-[#0a1628] to-[#0f2040] border-b border-[#1e3a5f]">
                <div className="w-2 h-6 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0369a1]" />
                <h2 className="text-lg font-black text-white">{category}</h2>
                <span className="mr-auto text-xs font-bold text-[#334155] bg-[#0a1628] px-2.5 py-1 rounded-full border border-[#1e3a5f]">{items.length} عناصر</span>
              </div>
              <div className="divide-y divide-[#1e3a5f]/60">
                <div className="hidden sm:grid grid-cols-[1fr_140px_140px] gap-4 px-6 py-3 text-xs font-black text-[#475569] uppercase tracking-wider">
                  <span>اسم المنتج</span><span className="text-center">السعر الأصلي</span><span className="text-center">السعر الجديد</span>
                </div>
                {items.map((item) => {
                  const defaultPrice   = item.price;
                  const currentDraft   = draft[item.name] ?? defaultPrice;
                  const savedOverride  = overrides[item.name];
                  const isModified     = savedOverride !== undefined && savedOverride !== defaultPrice;
                  const isDraftChanged = currentDraft !== defaultPrice;
                  return (
                    <div key={item.name} className={`grid sm:grid-cols-[1fr_140px_140px] gap-3 sm:gap-4 items-center px-6 py-4 transition-colors ${isDraftChanged ? 'bg-[#38bdf8]/5' : 'hover:bg-[#0a1628]/50'}`}>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 flex-shrink-0 rounded-xl bg-gradient-to-br from-[#0a1628] to-[#0f2040] border border-[#1e3a5f] flex items-center justify-center text-base">☕</div>
                        <div className="min-w-0">
                          <p className="font-bold text-white text-sm truncate">{item.name}</p>
                          {isModified && <span className="text-[10px] font-bold text-[#38bdf8] bg-[#38bdf8]/10 px-1.5 py-0.5 rounded-md">معدّل</span>}
                        </div>
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-center gap-1 sm:gap-0">
                        <span className="sm:hidden text-xs font-bold text-[#475569]">الأصلي:</span>
                        <span className="text-[#334155] font-mono text-sm font-semibold line-through decoration-[#475569]">{defaultPrice} ج.م</span>
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-center gap-2 sm:gap-1.5">
                        <span className="sm:hidden text-xs font-bold text-[#475569]">الجديد:</span>
                        <div className="relative w-full sm:w-28">
                          <input
                            type="number" min={1} max={9999}
                            value={currentDraft}
                            onChange={e => handlePriceChange(item.name, e.target.value)}
                            className={`w-full px-3 py-2.5 pr-9 rounded-xl text-center font-black text-sm transition-all focus:outline-none ${isDraftChanged ? 'bg-[#38bdf8]/10 border-2 border-[#38bdf8] text-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.15)]' : 'bg-[#0a1628] border-2 border-[#1e3a5f] text-white focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.1)]'}`}
                          />
                          <span className="absolute top-1/2 -translate-y-1/2 left-2.5 text-[10px] font-bold text-[#475569] pointer-events-none">ج.م</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}

          {/* Bottom save bar */}
          <div className="sticky bottom-4 z-20">
            <AnimatePresence>
              {dirty && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="bg-[#0f2040]/95 backdrop-blur-lg border border-[#1e3a5f] rounded-2xl px-5 py-4 shadow-[0_8px_40px_rgba(0,0,0,0.5)] flex items-center justify-between gap-4">
                  <p className="text-[#94a3b8] text-sm font-semibold">يوجد تغييرات غير محفوظة</p>
                  <button onClick={handleSave} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-black text-sm shadow-[0_4px_20px_rgba(56,189,248,0.4)] hover:-translate-y-0.5 hover:shadow-[0_6px_28px_rgba(56,189,248,0.5)] active:scale-95 transition-all duration-200">
                    <Save className="w-4 h-4" />حفظ التغييرات الآن
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="text-center text-[#1e3a5f] text-xs pb-4 mt-4">الأسعار المحفوظة تظهر فوراً على صفحة المنيو الرئيسية في نفس المتصفح.</p>
        </section>
      </main>

        <div className="border-t-2 border-[#1e3a5f]" />

        {/* ══ PRODUCT MANAGEMENT SECTION ══ */}
        <section id="product-form" className="pb-10">

          {/* Section header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
                <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] to-[#fb923c] shadow-[0_4px_16px_rgba(249,115,22,0.35)]">
                  <Coffee className="w-5 h-5 text-white" />
                </span>
                إدارة المنتجات
              </h1>
              <p className="text-[#64748b] text-sm font-medium mt-1">
                أضف أو عدّل أو احذف منتجات المنيو — التغييرات تظهر فوراً للعملاء.
              </p>
            </div>
            <button
              onClick={() => { if (showAddForm && !editingProduct) { cancelProductForm(); } else { cancelProductForm(); setShowAddForm(true); } }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#fb923c] text-white font-black text-sm shadow-[0_4px_16px_rgba(249,115,22,0.35)] hover:shadow-[0_6px_24px_rgba(249,115,22,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              {showAddForm && !editingProduct ? 'إلغاء' : 'إضافة منتج جديد'}
            </button>
          </div>

          {/* ── Add / Edit Form ── */}
          <AnimatePresence>
            {showAddForm && (
              <motion.div
                initial={{ opacity: 0, y: -16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="mb-8 bg-[#f0f9ff] border-2 border-[#bae6fd] rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(56,189,248,0.15)]"
              >
                {/* Form header */}
                <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-gradient-to-l from-[#e0f2fe] to-[#f0f9ff] border-b-2 border-[#bae6fd]">
                  <div className="flex items-center gap-2">
                    {editingProduct
                      ? <Pencil className="w-4 h-4 text-[#0369a1]" />
                      : <Plus className="w-4 h-4 text-[#0369a1]" />}
                    <span className="font-black text-[#0369a1] text-base">
                      {editingProduct ? `تعديل: ${editingProduct.nameAr}` : 'إضافة منتج جديد'}
                    </span>
                  </div>
                  <button onClick={cancelProductForm} className="w-8 h-8 flex items-center justify-center rounded-full bg-[#e0f2fe] text-[#64748b] hover:bg-red-100 hover:text-red-500 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={saveProduct} className="p-5 sm:p-6 space-y-5">
                  {/* Row 1: Arabic name + English name */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-black text-[#0c2d4a]">
                        الاسم بالعربية <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={productForm.nameAr}
                        onChange={e => setProductForm(f => ({ ...f, nameAr: e.target.value }))}
                        placeholder="مثال: لاتيه بالماتشا"
                        className="w-full px-4 py-3 rounded-xl bg-white border-2 border-[#bae6fd] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-black text-[#0c2d4a]">الاسم بالإنجليزية</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={productForm.nameEn}
                        onChange={e => setProductForm(f => ({ ...f, nameEn: e.target.value }))}
                        placeholder="e.g. Matcha Latte"
                        className="w-full px-4 py-3 rounded-xl bg-white border-2 border-[#bae6fd] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all text-left"
                      />
                    </div>
                  </div>

                  {/* Row 2: Arabic description + English description */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-black text-[#0c2d4a]">الوصف بالعربية</label>
                      <textarea
                        rows={2}
                        value={productForm.descriptionAr}
                        onChange={e => setProductForm(f => ({ ...f, descriptionAr: e.target.value }))}
                        placeholder="وصف مختصر للمنتج"
                        className="w-full px-4 py-3 rounded-xl bg-white border-2 border-[#bae6fd] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all resize-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-black text-[#0c2d4a]">الوصف بالإنجليزية</label>
                      <textarea
                        dir="ltr"
                        rows={2}
                        value={productForm.descriptionEn}
                        onChange={e => setProductForm(f => ({ ...f, descriptionEn: e.target.value }))}
                        placeholder="Short product description"
                        className="w-full px-4 py-3 rounded-xl bg-white border-2 border-[#bae6fd] text-[#0c2d4a] font-semibold placeholder:text-[#94a3b8] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all resize-none text-left"
                      />
                    </div>
                  </div>

                  {/* Row 3: Price + Category */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-black text-[#0c2d4a]">
                        السعر (ج.م) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min={1}
                          value={productForm.price}
                          onChange={e => setProductForm(f => ({ ...f, price: e.target.value }))}
                          placeholder="0"
                          className="w-full px-4 py-3 pl-14 rounded-xl bg-white border-2 border-[#bae6fd] text-[#0c2d4a] font-black placeholder:text-[#94a3b8] focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all"
                        />
                        <span className="absolute top-1/2 -translate-y-1/2 left-4 text-[#64748b] text-sm font-black pointer-events-none">ج.م</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-black text-[#0c2d4a]">
                        الفئة <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={productForm.category}
                        onChange={e => setProductForm(f => ({ ...f, category: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl bg-white border-2 border-[#bae6fd] text-[#0c2d4a] font-semibold focus:outline-none focus:border-[#38bdf8] focus:shadow-[0_0_0_4px_rgba(56,189,248,0.12)] transition-all appearance-none cursor-pointer"
                      >
                        {PRODUCT_CATEGORIES.map(cat => (
                          <option key={cat.ar} value={cat.ar}>{cat.ar} — {cat.en}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Row 4: Image Upload */}
                  <div className="space-y-2">
                    <label className="block text-sm font-black text-[#0c2d4a]">صورة المنتج</label>

                    {/* Hidden file picker */}
                    <input
                      ref={imageFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) uploadImageFile(f);
                        e.target.value = ''; // allow re-selecting the same file
                      }}
                    />

                    {productForm.imageUrl ? (
                      /* ── Preview + change / remove controls ── */
                      <div className="flex items-start gap-4 p-4 rounded-2xl bg-[#f0f9ff] border-2 border-[#bae6fd]">
                        <img
                          src={productForm.imageUrl}
                          alt="معاينة"
                          className="w-20 h-20 flex-shrink-0 rounded-xl object-cover border-2 border-[#bae6fd] shadow"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-[#0369a1] mb-3">معاينة الصورة</p>
                          <div className="flex gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => imageFileRef.current?.click()}
                              disabled={imageUploading}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#38bdf8] text-white text-xs font-bold hover:bg-[#0ea5e9] active:scale-95 transition-all disabled:opacity-50"
                            >
                              {imageUploading
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <UploadCloud className="w-3.5 h-3.5" />}
                              تغيير الصورة
                            </button>
                            <button
                              type="button"
                              onClick={() => setProductForm(f => ({ ...f, imageUrl: '' }))}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-500 text-xs font-bold hover:bg-red-100 active:scale-95 transition-all"
                            >
                              <X className="w-3.5 h-3.5" />
                              حذف الصورة
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* ── Drag & Drop / Browse zone ── */
                      <div
                        onDragOver={e => { e.preventDefault(); setImageDragging(true); }}
                        onDragEnter={() => setImageDragging(true)}
                        onDragLeave={e => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) setImageDragging(false);
                        }}
                        onDrop={e => {
                          e.preventDefault();
                          setImageDragging(false);
                          const f = e.dataTransfer.files?.[0];
                          if (f) uploadImageFile(f);
                        }}
                        onClick={() => !imageUploading && imageFileRef.current?.click()}
                        className={`relative flex flex-col items-center justify-center gap-3 py-8 px-4 rounded-2xl border-2 border-dashed select-none transition-all cursor-pointer ${
                          imageDragging
                            ? 'border-[#38bdf8] bg-[#e0f2fe] scale-[1.01]'
                            : 'border-[#bae6fd] bg-[#f0f9ff] hover:border-[#38bdf8] hover:bg-[#e0f2fe]'
                        } ${imageUploading ? 'pointer-events-none' : ''}`}
                      >
                        {imageUploading ? (
                          <>
                            <Loader2 className="w-8 h-8 text-[#38bdf8] animate-spin" />
                            <p className="text-sm font-bold text-[#0369a1]">جاري رفع الصورة…</p>
                          </>
                        ) : (
                          <>
                            <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#bae6fd] flex items-center justify-center shadow">
                              <UploadCloud className="w-6 h-6 text-[#38bdf8]" />
                            </div>
                            <div className="text-center pointer-events-none">
                              <p className="text-sm font-black text-[#0369a1]">
                                {imageDragging ? 'أفلت الصورة هنا ↓' : 'اسحب الصورة هنا أو اضغط للاختيار'}
                              </p>
                              <p className="text-xs text-[#64748b] font-medium mt-1">PNG، JPG، WEBP — حتى 5MB</p>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-white font-black text-base shadow-[0_4px_20px_rgba(56,189,248,0.35)] hover:shadow-[0_6px_28px_rgba(56,189,248,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-70 disabled:pointer-events-none"
                    >
                      {savingProduct
                        ? <><Loader2 className="w-5 h-5 animate-spin" />{editingProduct ? 'جاري الحفظ…' : 'جاري الإضافة…'}</>
                        : editingProduct
                          ? <><Save className="w-5 h-5" />حفظ التعديلات</>
                          : <><Plus className="w-5 h-5" />إضافة المنتج</>
                      }
                    </button>
                    <button
                      type="button"
                      onClick={cancelProductForm}
                      className="px-6 py-3.5 rounded-2xl bg-white border-2 border-[#bae6fd] text-[#64748b] font-bold hover:border-red-300 hover:text-red-500 active:scale-95 transition-all"
                    >
                      إلغاء
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Products list ── */}
          {productsLoading ? (
            <div className="flex items-center justify-center py-16 gap-3 text-[#475569]">
              <Loader2 className="w-6 h-6 animate-spin text-[#f97316]" />
              <span className="font-semibold">جاري تحميل المنتجات…</span>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-4 bg-[#f0f9ff] rounded-3xl border-2 border-dashed border-[#bae6fd]">
              <div className="w-16 h-16 rounded-2xl bg-white border-2 border-[#bae6fd] flex items-center justify-center shadow">
                <Coffee className="w-7 h-7 text-[#38bdf8]" />
              </div>
              <p className="text-[#0369a1] font-black text-lg">لا توجد منتجات بعد</p>
              <p className="text-[#64748b] text-sm">اضغط «إضافة منتج جديد» لإضافة أول منتج في المنيو</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Group by category */}
              {PRODUCT_CATEGORIES.map(cat => {
                const catProducts = products.filter(p => p.category === cat.ar);
                if (catProducts.length === 0) return null;
                return (
                  <div key={cat.ar} className="bg-[#f0f9ff] border-2 border-[#bae6fd] rounded-3xl overflow-hidden shadow-[0_4px_16px_rgba(56,189,248,0.1)]">
                    {/* Category header */}
                    <div className="flex items-center gap-3 px-5 sm:px-6 py-3.5 bg-gradient-to-l from-[#e0f2fe] to-[#f0f9ff] border-b-2 border-[#bae6fd]">
                      <div className="w-2 h-6 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0369a1]" />
                      <h2 className="text-base font-black text-[#0369a1]">{cat.ar}</h2>
                      <span className="text-xs font-bold text-[#38bdf8] bg-white border border-[#bae6fd] px-2 py-0.5 rounded-full mr-auto">{cat.en}</span>
                      <span className="text-xs font-bold text-[#64748b] bg-white border border-[#e0f2fe] px-2 py-0.5 rounded-full">{catProducts.length} منتج</span>
                    </div>

                    {/* Product rows */}
                    <div className="divide-y divide-[#e0f2fe]">
                      {catProducts.map(product => (
                        <motion.div
                          key={product.id}
                          layout
                          className={`flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3.5 transition-all ${!product.inStock ? 'opacity-60' : ''}`}
                        >
                          {/* Image */}
                          <div className="flex-shrink-0">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.nameAr}
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-[#bae6fd] shadow"
                                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                              />
                            ) : (
                              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#e0f2fe] to-[#cffafe] border-2 border-[#bae6fd] flex items-center justify-center">
                                <Coffee className="w-6 h-6 text-[#38bdf8]" />
                              </div>
                            )}
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-black text-[#0c2d4a] text-sm sm:text-base truncate">{product.nameAr}</p>
                              {!product.inStock && (
                                <span className="text-[10px] font-black text-red-500 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full whitespace-nowrap">نفد المخزون</span>
                              )}
                            </div>
                            {product.nameEn && (
                              <p className="text-[#0ea5e9] text-xs font-semibold truncate" dir="ltr">{product.nameEn}</p>
                            )}
                            <p className="text-[#0369a1] font-black text-sm mt-0.5">{product.price} <span className="text-xs font-bold">ج.م</span></p>
                          </div>

                          {/* Controls */}
                          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">

                            {/* Stock toggle */}
                            <button
                              onClick={() => toggleStock(product)}
                              disabled={togglingStockId === product.id}
                              title={product.inStock ? 'تحديد كـ «نفد المخزون»' : 'تحديد كـ «متوفر»'}
                              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-black border-2 transition-all active:scale-95 whitespace-nowrap disabled:opacity-60 ${
                                product.inStock
                                  ? 'bg-[#d1fae5] border-[#6ee7b7] text-[#059669] hover:bg-[#bbf7d0]'
                                  : 'bg-red-50 border-red-200 text-red-500 hover:bg-red-100'
                              }`}
                            >
                              {togglingStockId === product.id
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : product.inStock
                                  ? <><Check className="w-3.5 h-3.5" /><span className="hidden sm:inline">متوفر</span></>
                                  : <><X className="w-3.5 h-3.5" /><span className="hidden sm:inline">نفد</span></>
                              }
                            </button>

                            {/* Edit */}
                            <button
                              onClick={() => startEdit(product)}
                              title="تعديل المنتج"
                              className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#e0f2fe] border-2 border-[#bae6fd] text-[#0369a1] hover:bg-[#38bdf8] hover:text-white hover:border-[#38bdf8] active:scale-95 transition-all"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>

                            {/* Delete */}
                            {deleteConfirmId === product.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => deleteProduct(product.id)}
                                  className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-red-500 text-white text-xs font-black hover:bg-red-600 active:scale-95 transition-all whitespace-nowrap"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">تأكيد</span>
                                </button>
                                <button
                                  onClick={() => setDeleteConfirmId(null)}
                                  className="flex items-center justify-center w-8 h-8 rounded-xl bg-white border-2 border-[#bae6fd] text-[#64748b] hover:border-[#94a3b8] active:scale-95 transition-all"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setDeleteConfirmId(product.id)}
                                title="حذف المنتج"
                                className="flex items-center justify-center w-9 h-9 rounded-xl bg-red-50 border-2 border-red-200 text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 active:scale-95 transition-all"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Products in unlisted categories */}
              {(() => {
                const knownCats = new Set(PRODUCT_CATEGORIES.map(c => c.ar));
                const other = products.filter(p => !knownCats.has(p.category));
                if (!other.length) return null;
                return (
                  <div className="bg-[#f0f9ff] border-2 border-[#bae6fd] rounded-3xl overflow-hidden">
                    <div className="flex items-center gap-3 px-5 sm:px-6 py-3.5 bg-gradient-to-l from-[#e0f2fe] to-[#f0f9ff] border-b-2 border-[#bae6fd]">
                      <div className="w-2 h-6 rounded-full bg-gradient-to-b from-[#a78bfa] to-[#7c3aed]" />
                      <h2 className="text-base font-black text-[#0369a1]">أخرى</h2>
                    </div>
                    <div className="divide-y divide-[#e0f2fe]">
                      {other.map(product => (
                        <div key={product.id} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3.5">
                          <div className="flex-1 min-w-0">
                            <p className="font-black text-[#0c2d4a] text-sm">{product.nameAr}</p>
                            <p className="text-[#64748b] text-xs">{product.category} · {product.price} ج.م</p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button onClick={() => startEdit(product)} className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#e0f2fe] border-2 border-[#bae6fd] text-[#0369a1] hover:bg-[#38bdf8] hover:text-white hover:border-[#38bdf8] active:scale-95 transition-all">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button onClick={() => setDeleteConfirmId(product.id)} className="flex items-center justify-center w-9 h-9 rounded-xl bg-red-50 border-2 border-red-200 text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 active:scale-95 transition-all">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </section>

      {/* ── Toast stack ── */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col-reverse gap-2 w-full max-w-sm px-4 pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 16, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.92 }} className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl font-bold text-sm text-white ${t.kind === 'success' ? 'bg-[#10b981]' : t.kind === 'error' ? 'bg-red-500' : 'bg-amber-500'}`}>
              {t.kind === 'success' && <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
              {t.kind === 'error'   && <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
              {t.kind === 'warning' && <RotateCcw     className="w-5 h-5 flex-shrink-0" />}
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
