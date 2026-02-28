"use client";
import { useEffect, useState } from "react";
import { api, formatVND } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface Product { id: number; name: string; sku: string; sale_price: number; cost_price: number; stock_quantity: number; unit: string; }
interface CartItem extends Product { quantity: number; custom_price: number; }

export default function NewOrderPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "", notes: "" });
  const [taxRate, setTaxRate] = useState(0);
  const [otherFee, setOtherFee] = useState(0);
  const [otherFeeNote, setOtherFeeNote] = useState("");
  const router = useRouter();

  useEffect(() => { api.get("/products?limit=200").then((r) => setProducts(r.data)); }, []);

  const addProduct = (p: Product) => {
    const existing = cart.find((c) => c.id === p.id);
    if (existing) {
      setCart(cart.map((c) => c.id === p.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { ...p, quantity: 1, custom_price: p.sale_price }]);
    }
    setSearchOpen(false);
  };

  const updateQty = (id: number, qty: number) => {
    if (qty <= 0) setCart(cart.filter((c) => c.id !== id));
    else setCart(cart.map((c) => c.id === id ? { ...c, quantity: qty } : c));
  };

  const updatePrice = (id: number, price: number) => {
    setCart(cart.map((c) => c.id === id ? { ...c, custom_price: price } : c));
  };

  const subtotal = cart.reduce((sum, c) => sum + c.custom_price * c.quantity, 0);
  const taxAmount = Math.round(subtotal * taxRate / 100);
  const grandTotal = subtotal + taxAmount + otherFee;

  const submit = async () => {
    if (!customer.name) { toast.error("Vui lòng nhập tên khách hàng"); return; }
    if (cart.length === 0) { toast.error("Giỏ hàng trống"); return; }
    try {
      const noteParts = [
        customer.notes,
        taxRate > 0 ? "Thuế " + taxRate + "%: +" + formatVND(taxAmount) : "",
        otherFee > 0 ? (otherFeeNote || "Phí khác") + ": +" + formatVND(otherFee) : "",
      ].filter(Boolean).join(" | ");

      const res = await api.post("/orders", {
        customer_name: customer.name,
        customer_phone: customer.phone,
        customer_address: customer.address,
        notes: noteParts || null,
        items: cart.map((c) => ({
          product_id: c.id,
          quantity: c.quantity,
          unit_price: c.custom_price,
          cost_price: c.cost_price,
        })),
        extra_amount: taxAmount + otherFee,
      });
      toast.success("Đã tạo đơn " + res.data.order_number);
      router.push("/admin/orders/" + res.data.id);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Có lỗi xảy ra");
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800">Tạo đơn hàng mới</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Thông tin khách hàng</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1"><Label>Tên khách hàng *</Label><Input value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} /></div>
          <div className="space-y-1"><Label>Số điện thoại</Label><Input value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} /></div>
          <div className="space-y-1"><Label>Địa chỉ</Label><Input value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} /></div>
          <div className="col-span-2 space-y-1"><Label>Ghi chú</Label><Input value={customer.notes} onChange={(e) => setCustomer({ ...customer, notes: e.target.value })} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Sản phẩm</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Command className="border rounded-lg shadow-sm" shouldFilter={true}>
            <CommandInput placeholder="🔍 Gõ tên sản phẩm để tìm kiếm..."
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 150)} />
            {searchOpen && (
              <CommandList className="max-h-56 overflow-y-auto">
                <CommandEmpty>Không tìm thấy sản phẩm</CommandEmpty>
                <CommandGroup heading="Sản phẩm có sẵn">
                  {products.filter((p) => p.stock_quantity > 0).map((p) => (
                    <CommandItem key={p.id} value={p.name + " " + (p.sku || "")} onSelect={() => addProduct(p)} className="cursor-pointer">
                      <div className="flex items-center justify-between w-full gap-2">
                        <div>
                          <span className="font-medium">{p.name}</span>
                          {p.sku && <span className="text-xs text-muted-foreground ml-2">{p.sku}</span>}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-amber-700 font-medium text-sm">{formatVND(p.sale_price)}</span>
                          <span className="text-xs text-muted-foreground ml-2">còn {p.stock_quantity} {p.unit}</span>
                        </div>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            )}
          </Command>

          {cart.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Chưa có sản phẩm — tìm và chọn sản phẩm bên trên</p>
          )}

          {cart.length > 0 && (
            <div className="space-y-3">
              {cart.map((item) => (
                <div key={item.id} className="border rounded-lg p-3 bg-gray-50 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground">Niêm yết: {formatVND(item.sale_price)}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 -mt-1" onClick={() => updateQty(item.id, 0)}>
                      <Trash2 className="w-3.5 h-3.5 text-red-500" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Số lượng</Label>
                      <div className="flex items-center gap-1">
                        <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => updateQty(item.id, item.quantity - 1)}>−</Button>
                        <Input type="number" className="h-8 text-center w-14" value={item.quantity} min={1}
                          onChange={(e) => updateQty(item.id, parseInt(e.target.value) || 1)} />
                        <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => updateQty(item.id, item.quantity + 1)}>+</Button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Giá bán (đ)</Label>
                      <Input type="number" className="h-8" value={item.custom_price}
                        onChange={(e) => updatePrice(item.id, parseFloat(e.target.value) || 0)} />
                    </div>
                  </div>
                  <div className="flex justify-between text-sm pt-1 border-t">
                    <span className="text-muted-foreground">Thành tiền</span>
                    <span className="font-bold text-amber-700">{formatVND(item.custom_price * item.quantity)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Thuế & Phí</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Thuế VAT (%)</Label>
              <div className="relative">
                <Input type="number" min={0} max={100} value={taxRate}
                  onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)} className="pr-8" />
                <span className="absolute right-3 top-2 text-sm text-muted-foreground">%</span>
              </div>
              <p className="text-xs text-muted-foreground">Mặc định 0%</p>
            </div>
            <div className="space-y-1">
              <Label>Phí khác (đ)</Label>
              <Input type="number" min={0} value={otherFee || ""} placeholder="0"
                onChange={(e) => setOtherFee(parseFloat(e.target.value) || 0)} />
              <p className="text-xs text-muted-foreground">VD: phí ship, đóng gói...</p>
            </div>
          </div>
          {otherFee > 0 && (
            <div className="space-y-1">
              <Label>Tên phí khác</Label>
              <Input value={otherFeeNote} placeholder="VD: Phí vận chuyển"
                onChange={(e) => setOtherFeeNote(e.target.value)} />
            </div>
          )}
        </CardContent>
      </Card>

      {cart.length > 0 && (
        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tạm tính</span>
              <span>{formatVND(subtotal)}</span>
            </div>
            {taxRate > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Thuế VAT ({taxRate}%)</span>
                <span className="text-orange-600">+{formatVND(taxAmount)}</span>
              </div>
            )}
            {otherFee > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{otherFeeNote || "Phí khác"}</span>
                <span className="text-orange-600">+{formatVND(otherFee)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-amber-200">
              <span className="font-bold text-lg">Tổng cộng</span>
              <span className="font-bold text-2xl text-amber-700">{formatVND(grandTotal)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2 justify-end pb-6">
        <Button variant="outline" onClick={() => router.push("/admin/orders")}>Huỷ</Button>
        <Button className="bg-amber-600 hover:bg-amber-700" onClick={submit}>Tạo đơn hàng</Button>
      </div>
    </div>
  );
}
