import React, { useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

// Data
const MENU_ITEMS = [
  {
    id: 1,
    name: 'سبانش لاتيه بارد',
    description: 'مزيج مثالي من الإسبريسو والحليب المكثف المحلى',
    price: 25,
  },
  {
    id: 2,
    name: 'سولتيد كراميل ميكاتو',
    description: 'إسبريسو غني مع حليب بارد ونكهة الكراميل المملح المفضلة',
    price: 26,
  },
  {
    id: 3,
    name: 'آيس كامب لاتيه الأزرق',
    description: 'مشروب KAMB الخاص بنكهة الفانيلا الزرقاء المنعشة والقهوة',
    price: 28,
  },
  {
    id: 4,
    name: 'V60 كولومبي',
    description: 'قهوة مقطرة بعناية لتبرز الإيحاءات الفاكهية والشوكولاتة',
    price: 22,
  },
  {
    id: 5,
    name: 'فلات وايت',
    description: 'توازن مثالي بين طعم الإسبريسو القوي ورغوة الحليب المخملية',
    price: 19,
  },
  {
    id: 6,
    name: 'كرواسون باللوز',
    description: 'طازج ومقرمش يخبز يومياً في كافيه KAMB',
    price: 18,
  },
  {
    id: 7,
    name: 'تشيز كيك نيويورك',
    description: 'قوام كريمي غني يقدم مع صوص التوت البري الأزرق',
    price: 24,
  },
];

export default function Home() {
  // Input formatting
  const [cardNumber, setCardNumber] = useState('');
  
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    value = value.substring(0, 16);
    const groups = value.match(/.{1,4}/g);
    setCardNumber(groups ? groups.join(' ') : value);
  };

  const handleAddToCart = (name: string) => {
    toast(`تم إضافة ${name} إلى طلبك ☕`);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const loadingToastId = toast.loading('جاري تأكيد الطلب...');
    setTimeout(() => {
      toast.dismiss(loadingToastId);
      toast.success('✅ تم تأكيد طلبك بنجاح! شكراً لاختيارك KAMB');
    }, 2000);
  };

  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] font-sans flex flex-col text-[#2b2d42]">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md shadow-[0_4px_20px_rgba(0,150,199,0.08)]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center">
            <span className="text-3xl font-black text-[#03045e] tracking-tighter">KAMB</span>
          </div>
          <nav className="flex gap-8 text-lg font-semibold text-[#0077b6]">
            <a href="#hero" className="hover:text-[#0096c7] transition-colors">الرئيسية</a>
            <a href="#menu" className="hover:text-[#0096c7] transition-colors">المنيو</a>
            <a href="#checkout" className="hover:text-[#0096c7] transition-colors">طلب ودفع</a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section 
        id="hero" 
        className="relative pt-20 min-h-[100dvh] flex items-center justify-center bg-gradient-to-b from-white to-[#ade8f4]"
      >
        {/* Decorative background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-[10%] -right-[10%] w-[50%] h-[50%] rounded-full bg-white/40 blur-[100px]" />
          <div className="absolute bottom-[10%] -left-[10%] w-[60%] h-[60%] rounded-full bg-[#0096c7]/10 blur-[120px]" />
        </div>

        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.h1 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-7xl md:text-9xl font-black text-[#03045e] mb-6 tracking-tight"
          >
            KAMB
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="text-xl md:text-3xl text-[#0077b6] font-semibold mb-12"
          >
            حيث يلتقي هدوء البحر بنكهة القهوة الغنية
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
          >
            <a 
              href="#menu" 
              className="inline-flex items-center justify-center px-8 py-4 rounded-full bg-[#0096c7] text-white text-lg font-bold hover-lift hover:shadow-[0_8px_25px_rgba(0,150,199,0.4)]"
            >
              تصفح المنيو المحدث
            </a>
          </motion.div>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu" className="py-24 px-6 max-w-7xl mx-auto w-full">
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeUpVariant}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-black text-[#03045e] inline-block relative pb-4">
            منيو KAMB الجديد
            <span className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-[#0096c7] rounded-full"></span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {MENU_ITEMS.map((item, index) => (
            <motion.div
              key={item.id}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={{
                hidden: { opacity: 0, y: 30 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5, delay: index * 0.1 } }
              }}
              className="group bg-white rounded-2xl p-6 border-2 border-transparent hover:border-[#0096c7] hover:shadow-[0_10px_30px_rgba(0,150,199,0.15)] hover-lift flex flex-col h-full"
            >
              <div className="flex-1">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-2xl font-bold text-[#03045e]">{item.name}</h3>
                  <span className="text-xl font-bold text-[#0096c7] whitespace-nowrap mr-4">
                    {item.price} ر.س
                  </span>
                </div>
                <p className="text-[#2b2d42] mb-8 leading-relaxed opacity-80">
                  {item.description}
                </p>
              </div>
              <button 
                onClick={() => handleAddToCart(item.name)}
                className="w-full py-3 rounded-full bg-[#f8f9fa] text-[#0077b6] font-bold border border-[#ade8f4] group-hover:bg-[#0096c7] group-hover:text-white transition-colors duration-300"
              >
                إضافة للطلب
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Order & Checkout Section */}
      <section id="checkout" className="py-24 px-6 bg-[#ade8f4]/30 w-full relative">
        <div className="max-w-3xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUpVariant}
            className="text-center mb-12"
          >
            <h2 className="text-4xl font-black text-[#03045e] mb-4">إتمام الطلب والدفع</h2>
            <p className="text-[#0077b6] text-lg">أكمل بياناتك لنقوم بتجهيز طلبك فوراً</p>
          </motion.div>

          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUpVariant}
            className="bg-white rounded-3xl p-8 md:p-10 shadow-[0_20px_40px_rgba(3,4,94,0.05)] border border-[#ade8f4]"
          >
            <form onSubmit={handleCheckoutSubmit} className="space-y-10">
              {/* Address Section */}
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-[#0077b6] flex items-center gap-3">
                  <span className="bg-[#0096c7] text-white w-8 h-8 rounded-full flex items-center justify-center text-sm">1</span>
                  تفاصيل العنوان
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#03045e] mb-2">العنوان بالكامل</label>
                    <textarea 
                      required
                      placeholder="المدينة، الحي، الشارع، رقم المبنى..."
                      className="w-full min-h-[100px] p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#0096c7] focus:ring-1 focus:ring-[#0096c7] outline-none transition-all resize-none"
                    ></textarea>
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
              </div>

              <div className="h-px bg-gradient-to-r from-transparent via-[#ade8f4] to-transparent"></div>

              {/* Payment Section */}
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-[#0077b6] flex items-center gap-3">
                  <span className="bg-[#0096c7] text-white w-8 h-8 rounded-full flex items-center justify-center text-sm">2</span>
                  بطاقة الدفع البنكية
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#03045e] mb-2">الاسم على البطاقة</label>
                    <input 
                      type="text"
                      required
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
              </div>

              <button 
                type="submit"
                className="w-full py-5 rounded-xl bg-[#0096c7] text-white text-xl font-bold hover-lift hover:shadow-[0_8px_25px_rgba(0,150,199,0.4)] mt-8 transition-all"
              >
                تأكيد الدفع والطلب
              </button>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#03045e] py-8 text-center text-white mt-auto border-t border-[#0096c7]/20">
        <p className="font-semibold text-lg tracking-wide">
          جميع الحقوق محفوظة © 2026 لكافيه KAMB
        </p>
      </footer>
    </div>
  );
}
