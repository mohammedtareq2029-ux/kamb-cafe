import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingBag, Clock, MapPin, Package, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth, type Order } from '@/contexts/AuthContext';

interface Props { onClose: () => void }

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(iso));
  } catch { return iso; }
}

function OrderCard({ order }: { order: Order }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-[#e0f2fe] shadow-[0_4px_16px_rgba(12,45,74,0.06)] overflow-hidden">
      {/* Card header */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 hover:bg-[#f0f9ff]/60 transition-colors text-right"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 flex-shrink-0 rounded-xl bg-gradient-to-br from-[#bae6fd] to-[#cffafe] flex items-center justify-center">
            <Package className="w-5 h-5 text-[#0369a1]" />
          </div>
          <div className="min-w-0 text-right">
            <p className="font-black text-[#0c2d4a] text-sm">
              {order.items.length} منتج
            </p>
            <div className="flex items-center gap-1 text-[#64748b] text-xs mt-0.5">
              <Clock className="w-3 h-3" />
              <span>{formatDate(order.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="font-black text-[#0369a1] text-base">
            {order.total} <span className="text-xs font-bold">ج.م</span>
          </span>
          {expanded
            ? <ChevronUp  className="w-4 h-4 text-[#94a3b8]" />
            : <ChevronDown className="w-4 h-4 text-[#94a3b8]" />
          }
        </div>
      </button>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 space-y-3 border-t border-[#e0f2fe] pt-4">
              {/* Items list */}
              <div className="space-y-2">
                {order.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-[#0c2d4a] font-semibold">
                      {item.name}
                      <span className="text-[#64748b] font-normal mr-1">× {item.qty}</span>
                    </span>
                    <span className="text-[#0369a1] font-bold">{item.price * item.qty} ج.م</span>
                  </div>
                ))}
              </div>

              {/* Divider + total */}
              <div className="pt-2 border-t border-[#e0f2fe] flex justify-between font-black text-[#0c2d4a] text-sm">
                <span>الإجمالي</span>
                <span className="text-[#0369a1]">{order.total} ج.م</span>
              </div>

              {/* Address */}
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-[#f0f9ff] border border-[#e0f2fe]">
                <MapPin className="w-4 h-4 text-[#0ea5e9] flex-shrink-0 mt-0.5" />
                <p className="text-[#0369a1] text-xs font-semibold leading-relaxed">{order.address}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function OrderHistory({ onClose }: Props) {
  const { user, fetchOrders } = useAuth();
  const [orders,  setOrders]  = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    fetchOrders()
      .then(setOrders)
      .catch(e => setError(e.message ?? 'حدث خطأ'))
      .finally(() => setLoading(false));
  }, [fetchOrders]);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-[#0c2d4a]/40 backdrop-blur-sm"
      />

      {/* Drawer */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="fixed top-0 right-0 z-50 h-full w-full sm:w-[440px] bg-[#f0f9ff] shadow-[-12px_0_60px_rgba(12,45,74,0.15)] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#e0f2fe] bg-white flex-shrink-0">
          <div>
            <h2 className="text-xl font-black text-[#0c2d4a]">سجل الطلبات 📦</h2>
            <p className="text-[#0ea5e9] text-sm font-semibold mt-0.5">
              أهلاً، {user?.name} 👋
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#f0f9ff] border border-[#bae6fd] flex items-center justify-center hover:bg-[#e0f2fe] transition-colors"
          >
            <X className="w-4 h-4 text-[#0369a1]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading && (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <div className="w-10 h-10 border-3 border-[#e0f2fe] border-t-[#38bdf8] rounded-full animate-spin" />
              <p className="text-[#64748b] font-semibold text-sm">جاري تحميل الطلبات…</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center h-48 gap-2 text-center">
              <span className="text-4xl">😕</span>
              <p className="text-red-400 font-semibold text-sm">{error}</p>
            </div>
          )}

          {!loading && !error && orders.length === 0 && (
            <div className="flex flex-col items-center justify-center h-56 gap-4 text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#bae6fd] to-[#cffafe] flex items-center justify-center">
                <ShoppingBag className="w-10 h-10 text-[#0369a1]" />
              </div>
              <div>
                <p className="text-[#0c2d4a] font-black text-lg">لا يوجد طلبات بعد</p>
                <p className="text-[#64748b] text-sm mt-1">اطلب من المنيو وهيظهر هنا!</p>
              </div>
            </div>
          )}

          {!loading && !error && orders.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#64748b] uppercase tracking-wide mb-4">
                {orders.length} طلب {orders.length === 1 ? 'سابق' : 'سابقة'}
              </p>
              {orders.map(order => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
