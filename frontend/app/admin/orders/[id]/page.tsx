"use client";
import { useEffect, useState } from "react";
import { api, formatVND, STATUS_MAP } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";
import { ArrowLeft, Printer, FileDown } from "lucide-react";
import Link from "next/link";

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [order, setOrder] = useState<any>(null);
  const [status, setStatus] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => { params.then((p) => setOrderId(p.id)); }, [params]);

  useEffect(() => {
    if (!orderId) return;
    api.get(`/orders/${orderId}`).then((r) => { setOrder(r.data); setStatus(r.data.status); });
  }, [orderId]);

  const updateStatus = async () => {
    try {
      await api.put(`/orders/${orderId}`, { status });
      toast.success("Đã cập nhật trạng thái");
      setOrder({ ...order, status });
    } catch { toast.error("Có lỗi xảy ra"); }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    if (!order || !orderId) return;
    const toastId = toast.loading("Đang tạo PDF...");
    try {
      const token = localStorage.getItem("token");
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/orders/${orderId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `don-hang-${order.order_number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.dismiss(toastId);
      toast.success("Đã tải PDF thành công!");
    } catch (e: any) {
      toast.dismiss(toastId);
      toast.error(`Lỗi xuất PDF: ${e?.message}`);
    }
  };

  if (!order) return <div className="flex items-center justify-center h-64 text-muted-foreground">Đang tải...</div>;

  const subtotal = order.subtotal_amount ?? order.items.reduce((s: number, i: any) => s + i.subtotal, 0);
  const extra = order.extra_amount ?? 0;

  return (
    <>
      {/* Print styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="space-y-4 max-w-2xl">
        <div className="flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <Link href="/admin/orders"><Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button></Link>
            <h1 className="text-2xl font-bold text-gray-800">{order.order_number}</h1>
            <Badge className={STATUS_MAP[order.status]?.color}>{STATUS_MAP[order.status]?.label}</Badge>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-1.5" /> In đơn
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportPDF} className="border-amber-500 text-amber-700 hover:bg-amber-50">
              <FileDown className="w-4 h-4 mr-1.5" /> Xuất PDF
            </Button>
          </div>
        </div>

        <div id="print-area">
          {/* Print header - visible when printing or exporting PDF */}
          <div id="pdf-header" className="hidden print:block text-center mb-6" style={{display:"none"}}>
            <h2 className="text-xl font-bold">VSHOP - HÓA ĐƠN BÁN HÀNG</h2>
            <p className="text-sm text-gray-600">Mã đơn: {order.order_number} | Ngày: {format(new Date(order.created_at), "dd/MM/yyyy HH:mm")}</p>
          </div>

          {/* Screen header - hidden when printing */}
          <div className="print:hidden flex items-center gap-2 mb-2">
            <h1 className="text-2xl font-bold text-gray-800 hidden">{order.order_number}</h1>
          </div>

          {/* Customer info */}
          <Card>
            <CardHeader><CardTitle className="text-base">Thông tin khách hàng</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-muted-foreground">Tên:</span> <span className="font-medium">{order.customer_name}</span></div>
              <div><span className="text-muted-foreground">SĐT:</span> <span>{order.customer_phone || "—"}</span></div>
              <div className="col-span-2"><span className="text-muted-foreground">Địa chỉ:</span> <span>{order.customer_address || "—"}</span></div>
              <div><span className="text-muted-foreground">Ngày tạo:</span> <span>{format(new Date(order.created_at), "dd/MM/yyyy HH:mm")}</span></div>
              {order.notes && <div className="col-span-2"><span className="text-muted-foreground">Ghi chú:</span> <span>{order.notes}</span></div>}
            </CardContent>
          </Card>

          {/* Order items */}
          <Card className="mt-4">
            <CardHeader><CardTitle className="text-base">Chi tiết đơn hàng</CardTitle></CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead className="border-b">
                  <tr>
                    <th className="text-left py-2">Sản phẩm</th>
                    <th className="text-center py-2">SL</th>
                    <th className="text-right py-2">Đơn giá</th>
                    <th className="text-right py-2">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item: any) => (
                    <tr key={item.id} className="border-b">
                      <td className="py-2">{item.product_name}</td>
                      <td className="py-2 text-center">{item.quantity}</td>
                      <td className="py-2 text-right">{formatVND(item.unit_price)}</td>
                      <td className="py-2 text-right font-medium">{formatVND(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Summary */}
              <div className="mt-3 space-y-1.5 text-sm border-t pt-3">
                <div className="flex justify-between text-muted-foreground">
                  <span>Tạm tính</span>
                  <span>{formatVND(subtotal)}</span>
                </div>
                {extra > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Thuế & Phí khác</span>
                    <span className="text-orange-600">+{formatVND(extra)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-1.5 border-t font-bold text-base">
                  <span>Tổng cộng</span>
                  <span className="text-xl text-amber-700">{formatVND(order.total_amount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Print footer */}
          <div className="hidden print:block text-center mt-8 text-sm text-gray-500 italic">
            Cảm ơn quý khách đã mua hàng tại VShop!
          </div>
        </div>

        {/* Status update - no print */}
        <Card className="no-print">
          <CardHeader><CardTitle className="text-base">Cập nhật trạng thái</CardTitle></CardHeader>
          <CardContent className="flex gap-3">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_MAP).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={updateStatus} className="bg-amber-600 hover:bg-amber-700" disabled={status === order.status}>Lưu</Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
