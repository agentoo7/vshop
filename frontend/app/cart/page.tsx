"use client";
import { useEffect, useState } from "react";
import { api, formatVND } from "@/lib/api";
import { getCart, saveCart, clearCart, cartTotal, CartItem } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, ShoppingBag, ArrowLeft, CheckCircle } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "", notes: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ order_number: string; total: number } | null>(null);

  useEffect(() => { setCart(getCart()); }, []);

  const updateQty = (id: number, qty: number) => {
    const updated = qty <= 0 ? cart.filter((c) => c.id !== id) : cart.map((c) => c.id === id ? { ...c, quantity: qty } : c);
    setCart(updated);
    saveCart(updated);
  };

  const removeItem = (id: number) => {
    const updated = cart.filter((c) => c.id !== id);
    setCart(updated);
    saveCart(updated);
  };

  const submit = async () => {
    if (!customer.name) { toast.error("Vui lòng nhập họ tên"); return; }
    if (!customer.phone) { toast.error("Vui lòng nhập số điện thoại"); return; }
    if (cart.length === 0) { toast.error("Giỏ hàng trống"); return; }
    setLoading(true);
    try {
      const res = await api.post("/public/orders", {
        customer_name: customer.name,
        customer_phone: customer.phone,
        customer_address: customer.address,
        notes: customer.notes,
        items: cart.map((c) => ({
          product_id: c.id,
          quantity: c.quantity,
          unit_price: c.sale_price,
          cost_price: c.cost_price,
        })),
      });
      clearCart();
      setCart([]);
      setDone({ order_number: res.data.order_number, total: res.data.total_amount });
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  // Success screen
  if (done) {
    return (
      <div className="min-h-screen bg-amber-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center shadow-xl">
          <CardContent className="p-8 space-y-4">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
            <h2 className="text-2xl font-bold text-gray-800">Đặt hàng thành công!</h2>
            <p className="text-muted-foreground">Cảm ơn bạn đã mua hàng 🎉</p>
            <div className="bg-amber-50 rounded-lg p-4 space-y-1">
              <p className="text-sm text-muted-foreground">Mã đơn hàng</p>
              <p className="text-2xl font-bold text-amber-700">{done.order_number}</p>
              <p className="text-sm text-muted-foreground mt-2">Tổng tiền</p>
              <p className="text-xl font-bold">{formatVND(done.total)}</p>
            </div>
            <p className="text-sm text-muted-foreground">Chúng tôi sẽ liên hệ xác nhận đơn hàng sớm nhất.</p>
            <Link href="/">
              <Button className="w-full bg-amber-600 hover:bg-amber-700">Tiếp tục mua sắm</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const total = cartTotal(cart);

  return (
    <div className="min-h-screen bg-amber-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <span className="text-2xl">🪺</span>
          <div className="font-bold text-amber-800 text-lg">Giỏ hàng</div>
          {cart.length > 0 && <span className="text-sm text-muted-foreground">({cart.reduce((s,c) => s+c.quantity,0)} sản phẩm)</span>}
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {cart.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">Giỏ hàng trống</p>
            <Link href="/"><Button className="bg-amber-600 hover:bg-amber-700">Mua sắm ngay</Button></Link>
          </div>
        ) : (
          <>
            {/* Cart items */}
            <Card>
              <CardContent className="p-0">
                {cart.map((item, idx) => (
                  <div key={item.id} className={`flex items-center gap-3 p-4 ${idx < cart.length - 1 ? "border-b" : ""}`}>
                    <div className="text-3xl">
                      {item.name.includes("Giấy") ? "📦" : item.name.includes("Nhựa") ? "🧴" : item.name.includes("Băng") ? "🎀" : "🛍️"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.name}</p>
                      <p className="text-amber-700 font-bold">{formatVND(item.sale_price)}/{item.unit}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="w-7 h-7 rounded-full border flex items-center justify-center hover:bg-gray-100 text-sm"
                        onClick={() => updateQty(item.id, item.quantity - 1)}>−</button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <button className="w-7 h-7 rounded-full border flex items-center justify-center hover:bg-gray-100 text-sm"
                        onClick={() => updateQty(item.id, item.quantity + 1)}>+</button>
                    </div>
                    <div className="text-right w-24">
                      <p className="font-bold text-sm">{formatVND(item.sale_price * item.quantity)}</p>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="text-red-400 hover:text-red-600 ml-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="flex justify-between items-center px-4 py-3 bg-amber-50 rounded-b-lg">
                  <span className="font-bold">Tổng cộng</span>
                  <span className="text-xl font-bold text-amber-700">{formatVND(total)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Customer info */}
            <Card>
              <CardHeader><CardTitle className="text-base">Thông tin giao hàng</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 space-y-1">
                    <Label>Họ tên *</Label>
                    <Input placeholder="Nguyễn Văn A" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Số điện thoại *</Label>
                    <Input placeholder="0901234567" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Địa chỉ</Label>
                    <Input placeholder="Địa chỉ nhận hàng" value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label>Ghi chú</Label>
                    <Input placeholder="Ghi chú thêm (nếu có)" value={customer.notes} onChange={(e) => setCustomer({ ...customer, notes: e.target.value })} />
                  </div>
                </div>
                <Button className="w-full bg-amber-600 hover:bg-amber-700 h-12 text-base" onClick={submit} disabled={loading}>
                  {loading ? "Đang đặt hàng..." : `🛒 Đặt hàng — ${formatVND(total)}`}
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
