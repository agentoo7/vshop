"use client";
import { useEffect, useState } from "react";
import { api, formatVND } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { format } from "date-fns";
import { SlidersHorizontal } from "lucide-react";

export default function InventoryPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [form, setForm] = useState({ product_id: "", quantity: "", note: "" });

  const load = () => {
    api.get("/products?limit=200").then((r) => setProducts(r.data));
    api.get("/inventory/logs?limit=100").then((r) => setLogs(r.data));
  };

  useEffect(() => { load(); }, []);

  const adjust = async () => {
    if (!form.product_id || !form.quantity) { toast.error("Vui lòng điền đầy đủ"); return; }
    await api.post("/inventory/adjust", { product_id: parseInt(form.product_id), quantity: parseInt(form.quantity), note: form.note });
    toast.success("Đã điều chỉnh kho");
    setAdjustOpen(false);
    setForm({ product_id: "", quantity: "", note: "" });
    load();
  };

  const typeLabel: Record<string, { label: string; color: string }> = {
    in: { label: "Nhập kho", color: "bg-green-100 text-green-700" },
    out: { label: "Xuất kho", color: "bg-red-100 text-red-700" },
    adjustment: { label: "Điều chỉnh", color: "bg-blue-100 text-blue-700" },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Kho hàng</h1>
        <Button className="bg-amber-600 hover:bg-amber-700" onClick={() => setAdjustOpen(true)}>
          <SlidersHorizontal className="w-4 h-4 mr-1" /> Điều chỉnh kho
        </Button>
      </div>

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Tồn kho</TabsTrigger>
          <TabsTrigger value="logs">Lịch sử</TabsTrigger>
        </TabsList>

        <TabsContent value="stock">
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-3">Sản phẩm</th>
                    <th className="text-left p-3 hidden md:table-cell">SKU</th>
                    <th className="text-right p-3">Giá vốn</th>
                    <th className="text-right p-3">Giá bán</th>
                    <th className="text-center p-3">Tồn kho</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">{p.name}</td>
                      <td className="p-3 hidden md:table-cell text-muted-foreground text-xs">{p.sku || "—"}</td>
                      <td className="p-3 text-right">{formatVND(p.cost_price)}</td>
                      <td className="p-3 text-right text-amber-700">{formatVND(p.sale_price)}</td>
                      <td className="p-3 text-center">
                        <Badge className={p.stock_quantity < 10 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}>
                          {p.stock_quantity} {p.unit}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-3">Thời gian</th>
                    <th className="text-left p-3">Sản phẩm</th>
                    <th className="text-center p-3">Loại</th>
                    <th className="text-center p-3">Số lượng</th>
                    <th className="text-left p-3 hidden md:table-cell">Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 text-xs text-muted-foreground">{format(new Date(log.created_at), "dd/MM HH:mm")}</td>
                      <td className="p-3">{log.product_name}</td>
                      <td className="p-3 text-center"><Badge className={typeLabel[log.type]?.color}>{typeLabel[log.type]?.label}</Badge></td>
                      <td className="p-3 text-center font-mono">{log.quantity > 0 ? `+${log.quantity}` : log.quantity}</td>
                      <td className="p-3 text-muted-foreground hidden md:table-cell text-xs">{log.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {logs.length === 0 && <p className="text-center py-8 text-muted-foreground">Chưa có lịch sử</p>}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Điều chỉnh kho</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Sản phẩm</Label>
              <Select value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
                <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                <SelectContent>
                  {products.map((p) => <SelectItem key={p.id} value={p.id.toString()}>{p.name} (tồn: {p.stock_quantity})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Số lượng (+ nhập / - xuất)</Label><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="Ví dụ: 50 hoặc -10" /></div>
            <div className="space-y-1"><Label>Ghi chú</Label><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Lý do điều chỉnh..." /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setAdjustOpen(false)}>Huỷ</Button><Button className="bg-amber-600 hover:bg-amber-700" onClick={adjust}>Lưu</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
