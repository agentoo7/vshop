"use client";
import { useEffect, useState } from "react";
import { api, formatVND } from "@/lib/api";
import { getCart, saveCart, clearCart, cartTotal, CartItem } from "@/lib/cart";
import Link from "next/link";
import StoreHeader from "@/components/layout/StoreHeader";
import { toast } from "sonner";

const SHIPPING_FEE = 30000;
const FREE_SHIPPING_THRESHOLD = 1000000;

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "", notes: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ order_number: string; total: number } | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => { setCart(getCart()); }, []);

  const updateQty = (id: number, qty: number) => {
    const updated = qty <= 0 ? cart.filter((c) => c.id !== id) : cart.map((c) => c.id === id ? { ...c, quantity: qty } : c);
    setCart(updated); saveCart(updated);
  };

  const removeItem = (id: number) => {
    const updated = cart.filter((c) => c.id !== id);
    setCart(updated); saveCart(updated);
  };

  const submit = async () => {
    if (!customer.name) { toast.error("Vui lòng nhập họ tên"); return; }
    if (!customer.phone) { toast.error("Vui lòng nhập số điện thoại"); return; }
    if (cart.length === 0) { toast.error("Giỏ hàng trống"); return; }
    setLoading(true);
    try {
      const res = await api.post("/public/orders", {
        customer_name: customer.name, customer_phone: customer.phone,
        customer_address: customer.address, notes: customer.notes,
        items: cart.map((c) => ({ product_id: c.id, quantity: c.quantity, unit_price: c.sale_price, cost_price: c.cost_price })),
      });
      clearCart(); setCart([]);
      setDone({ order_number: res.data.order_number, total: res.data.total_amount });
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Có lỗi xảy ra, vui lòng thử lại");
    } finally { setLoading(false); }
  };

  const subtotal = cartTotal(cart);
  const totalQty = cart.reduce((s, c) => s + c.quantity, 0);
  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const total = subtotal + (freeShipping ? 0 : SHIPPING_FEE);

  // Success
  if (done) return (
    <div className="min-h-screen bg-brand-light font-sans flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-10 max-w-md w-full text-center flex flex-col items-center gap-5">
        <span className="material-symbols-outlined text-6xl text-brand">check_circle</span>
        <h2 className="text-2xl font-extrabold">Đặt hàng thành công!</h2>
        <p className="text-slate-500">Cảm ơn bạn đã mua hàng 🎉</p>
        <div className="bg-brand-light rounded-xl p-5 w-full space-y-1">
          <p className="text-sm text-slate-500">Mã đơn hàng</p>
          <p className="text-2xl font-black text-brand">{done.order_number}</p>
          <p className="text-sm text-slate-500 mt-2">Tổng tiền</p>
          <p className="text-xl font-bold">{formatVND(done.total)}</p>
        </div>
        <p className="text-sm text-slate-500">Chúng tôi sẽ liên hệ xác nhận đơn hàng sớm nhất.</p>
        <Link href="/" className="w-full bg-brand hover:bg-brand/90 text-brand-dark font-black py-3 rounded-xl text-center block transition-all">
          Tiếp tục mua sắm
        </Link>
      </div>
    </div>
  );

  return (
    <div className="bg-brand-light dark:bg-brand-dark font-sans text-slate-900 dark:text-slate-100 min-h-screen flex flex-col">

      <StoreHeader />

      <main className="flex-1 max-w-[1200px] mx-auto w-full px-4 md:px-10 lg:px-20 py-10">
        <div className="flex flex-col gap-8">

          {/* Page title */}
          <div className="flex flex-col gap-2 border-b border-brand/10 pb-6">
            <h1 className="text-3xl font-extrabold tracking-tight">Giỏ hàng của bạn</h1>
            <p className="text-slate-500 dark:text-slate-400">
              Bạn đang có <span className="text-brand font-bold">{totalQty} sản phẩm</span> trong giỏ hàng
            </p>
          </div>

          {cart.length === 0 ? (
            <div className="text-center py-24 flex flex-col items-center gap-5">
              <span className="material-symbols-outlined text-7xl text-slate-300">shopping_cart</span>
              <p className="text-slate-500 text-lg">Giỏ hàng của bạn đang trống</p>
              <Link href="/" className="inline-flex items-center gap-2 bg-brand text-brand-dark px-6 py-3 rounded-xl font-bold hover:bg-brand/90 transition-all">
                <span className="material-symbols-outlined text-sm">arrow_back</span>
                Mua sắm ngay
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

              {/* Products */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                {cart.map((item) => (
                  <div key={item.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-6 bg-white dark:bg-slate-800/40 p-4 rounded-xl border border-brand/5 shadow-sm">
                    <div className="shrink-0">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="size-24 object-cover rounded-lg border border-brand/10" />
                      ) : (
                        <div className="size-24 rounded-lg border border-brand/10 bg-brand/5 flex items-center justify-center">
                          <span className="material-symbols-outlined text-3xl text-brand/40">inventory_2</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 flex flex-col gap-1">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{item.name}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Đơn vị: {item.unit}</p>
                      <p className="text-brand font-bold mt-1">{formatVND(item.sale_price)}</p>
                    </div>
                    <div className="flex items-center justify-between w-full sm:w-auto gap-8">
                      <div className="flex items-center border border-brand/20 rounded-lg bg-brand-light dark:bg-brand-dark/50">
                        <button className="size-9 flex items-center justify-center hover:text-brand transition-colors" onClick={() => updateQty(item.id, item.quantity - 1)}>
                          <span className="material-symbols-outlined text-sm">remove</span>
                        </button>
                        <span className="w-8 text-center font-bold">{item.quantity}</span>
                        <button className="size-9 flex items-center justify-center hover:text-brand transition-colors" onClick={() => updateQty(item.id, item.quantity + 1)}>
                          <span className="material-symbols-outlined text-sm">add</span>
                        </button>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <p className="font-bold text-lg">{formatVND(item.sale_price * item.quantity)}</p>
                        <button onClick={() => removeItem(item.id)} className="text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1 text-xs">
                          <span className="material-symbols-outlined text-sm">delete</span>
                          Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="mt-4">
                  <Link href="/" className="inline-flex items-center gap-2 text-brand hover:gap-3 transition-all font-semibold">
                    <span className="material-symbols-outlined text-sm">arrow_back</span>
                    Tiếp tục mua sắm
                  </Link>
                </div>

                {/* Checkout form */}
                {showCheckout && (
                  <div className="bg-white dark:bg-slate-800/40 p-6 rounded-2xl border border-brand/10 shadow-sm flex flex-col gap-4">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <span className="material-symbols-outlined text-brand">local_shipping</span>
                      Thông tin giao hàng
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2 flex flex-col gap-1">
                        <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">Họ tên *</label>
                        <input className="border border-brand/20 rounded-lg px-3 py-2.5 bg-brand-light dark:bg-brand-dark/50 focus:outline-none focus:border-brand transition-colors text-sm" placeholder="Nguyễn Văn A" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">Số điện thoại *</label>
                        <input className="border border-brand/20 rounded-lg px-3 py-2.5 bg-brand-light dark:bg-brand-dark/50 focus:outline-none focus:border-brand transition-colors text-sm" placeholder="0901234567" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">Địa chỉ</label>
                        <input className="border border-brand/20 rounded-lg px-3 py-2.5 bg-brand-light dark:bg-brand-dark/50 focus:outline-none focus:border-brand transition-colors text-sm" placeholder="Địa chỉ nhận hàng" value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />
                      </div>
                      <div className="sm:col-span-2 flex flex-col gap-1">
                        <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">Ghi chú</label>
                        <input className="border border-brand/20 rounded-lg px-3 py-2.5 bg-brand-light dark:bg-brand-dark/50 focus:outline-none focus:border-brand transition-colors text-sm" placeholder="Ghi chú thêm (nếu có)" value={customer.notes} onChange={(e) => setCustomer({ ...customer, notes: e.target.value })} />
                      </div>
                    </div>
                    <button className="w-full bg-brand hover:bg-brand/90 text-brand-dark py-4 rounded-xl font-black text-lg shadow-lg shadow-brand/20 transition-all flex items-center justify-center gap-3 disabled:opacity-60" onClick={submit} disabled={loading}>
                      {loading ? "Đang đặt hàng..." : "Xác nhận đặt hàng"}
                      {!loading && <span className="material-symbols-outlined">check_circle</span>}
                    </button>
                  </div>
                )}
              </div>

              {/* Summary */}
              <div className="lg:col-span-4">
                <div className="bg-white dark:bg-slate-800/40 p-6 rounded-2xl border border-brand/20 shadow-xl sticky top-28">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <span className="material-symbols-outlined text-brand">receipt_long</span>
                    Tóm tắt đơn hàng
                  </h2>
                  <div className="space-y-4 border-b border-brand/10 pb-6 mb-6">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Tạm tính ({totalQty} sản phẩm)</span>
                      <span>{formatVND(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Phí vận chuyển</span>
                      <span>{formatVND(SHIPPING_FEE)}</span>
                    </div>
                    {freeShipping && (
                      <div className="flex justify-between text-green-600 dark:text-green-400 text-sm">
                        <span>Giảm giá vận chuyển</span>
                        <span>-{formatVND(SHIPPING_FEE)}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-6">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold">Tổng cộng</span>
                      <div className="text-right">
                        <p className="text-2xl font-black text-brand">{formatVND(total)}</p>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest">Đã bao gồm VAT</p>
                      </div>
                    </div>
                    <button
                      className="w-full bg-brand hover:bg-brand/90 text-brand-dark py-4 rounded-xl font-black text-lg shadow-lg shadow-brand/20 transition-all flex items-center justify-center gap-3"
                      onClick={() => { setShowCheckout(true); setTimeout(() => document.getElementById("checkout-form")?.scrollIntoView({ behavior: "smooth" }), 100); }}
                    >
                      Thanh toán ngay
                      <span className="material-symbols-outlined">payments</span>
                    </button>
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 bg-brand-light dark:bg-brand-dark/50 p-3 rounded-lg">
                        <span className="material-symbols-outlined text-brand text-lg">verified_user</span>
                        Bảo mật thông tin thanh toán 100%
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 bg-brand-light dark:bg-brand-dark/50 p-3 rounded-lg">
                        <span className="material-symbols-outlined text-brand text-lg">local_shipping</span>
                        Miễn phí vận chuyển cho đơn trên 1tr
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-brand-dark border-t border-brand/10 py-10 px-4 md:px-10 lg:px-40">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="material-symbols-outlined text-brand font-bold">nest_eco_leaf</span>
              <h3 className="font-bold text-lg">Phụ Kiện Yến Sào</h3>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Chuyên cung cấp các loại phụ kiện, dụng cụ ngành yến sào cao cấp, uy tín hàng đầu Việt Nam.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <h4 className="font-bold text-sm uppercase tracking-widest text-brand">Liên hệ</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400">Người liên hệ: Vinh Tran</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Hotline: 0903 128 139</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Email: vinh@vshop.vn</p>
          </div>
          <div className="flex flex-col gap-4">
            <h4 className="font-bold text-sm uppercase tracking-widest text-brand">Kết nối</h4>
            <div className="flex items-center justify-center md:justify-start gap-4">
              <a href="#" className="size-8 rounded-full bg-brand/10 flex items-center justify-center hover:bg-brand hover:text-brand-dark transition-all">
                <span className="material-symbols-outlined text-sm">public</span>
              </a>
              <a href="#" className="size-8 rounded-full bg-brand/10 flex items-center justify-center hover:bg-brand hover:text-brand-dark transition-all">
                <span className="material-symbols-outlined text-sm">share</span>
              </a>
              <a href="#" className="size-8 rounded-full bg-brand/10 flex items-center justify-center hover:bg-brand hover:text-brand-dark transition-all">
                <span className="material-symbols-outlined text-sm">mail</span>
              </a>
            </div>
          </div>
        </div>
        <div className="max-w-[1200px] mx-auto mt-10 pt-6 border-t border-brand/5 text-center text-xs text-slate-400">
          © 2024 Phụ Kiện Yến Sào. Tất cả quyền được bảo lưu.
        </div>
      </footer>

    </div>
  );
}
