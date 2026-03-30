"use client";
import { useEffect, useState } from "react";
import { api, formatVND } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { format } from "date-fns";
import { SlidersHorizontal, Package, History } from "lucide-react";

export default function InventoryPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [form, setForm] = useState({ product_id: "", quantity: "", note: "" });
  const [tab, setTab] = useState<"stock" | "logs">("stock");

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Kho hàng</h1>
          <p className="text-sm text-slate-500 mt-0.5">Quản lý tồn kho và lịch sử xuất nhập</p>
        </div>
        <button
          onClick={() => setAdjustOpen(true)}
          className="flex items-center gap-2 bg-brand hover:bg-brand/90 text-brand-dark px-4 py-2.5 rounded-xl font-bold shadow-lg shadow-brand/20 transition-all text-sm"
        >
          <SlidersHorizontal className="w-4 h-4" /> Điều chỉnh kho
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab("stock")} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab === "stock" ? "bg-brand text-brand-dark" : "bg-white border border-brand/20 text-slate-600 hover:bg-brand/5"}`}>
          <Package className="w-4 h-4" /> Tồn kho
        </button>
        <button onClick={() => setTab("logs")} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab === "logs" ? "bg-brand text-brand-dark" : "bg-white border border-brand/20 text-slate-600 hover:bg-brand/5"}`}>
          <History className="w-4 h-4" /> Lịch sử
        </button>
      </div>

      {tab === "stock" && (
        <div className="bg-white rounded-xl border border-brand/10 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-brand-light text-slate-600 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3">Sản phẩm</th>
                <th className="text-right px-4 py-3">Giá vốn</th>
                <th className="text-right px-4 py-3">Giá bán</th>
                <th className="text-center px-4 py-3">Tồn kho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-brand-light/50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    {p.sku && <p className="text-xs text-slate-400 font-mono mt-0.5">{p.sku}</p>}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{formatVND(p.cost_price)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-brand">{formatVND(p.sale_price)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${p.stock_quantity === 0 ? "bg-red-100 text-red-700" : p.stock_quantity < 10 ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                      {p.stock_quantity} {p.unit}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "logs" && (
        <div className="bg-white rounded-xl border border-brand/10 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-brand-light text-slate-600 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3">Thời gian</th>
                <th className="text-left px-4 py-3">Sản phẩm</th>
                <th className="text-center px-4 py-3">Loại</th>
                <th className="text-center px-4 py-3">Số lượng</th>
                <th className="text-left px-4 py-3 hidden md:table-cell">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-slate-400">Chưa có lịch sử</td></tr>
              ) : logs.map((log) => (
                <tr key={log.id} className="hover:bg-brand-light/50 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{format(new Date(log.created_at), "dd/MM HH:mm")}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{log.product_name}</p>
                    {log.product_sku && <p className="text-xs text-slate-400 font-mono mt-0.5">{log.product_sku}</p>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${typeLabel[log.type]?.color}`}>
                      {typeLabel[log.type]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-mono font-bold">
                    <span className={log.quantity > 0 ? "text-green-600" : "text-red-500"}>
                      {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-xs hidden md:table-cell">{log.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Adjust Dialog */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Điều chỉnh kho</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <Label>Sản phẩm</Label>
              <Select value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
                <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                <SelectContent>
                  {products.map((p) => <SelectItem key={p.id} value={p.id.toString()}>{p.name} (tồn: {p.stock_quantity})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Số lượng <span className="text-slate-400 font-normal">(+ nhập / - xuất)</span></Label>
              <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="Ví dụ: 50 hoặc -10" />
            </div>
            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Lý do điều chỉnh..." />
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setAdjustOpen(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all">Huỷ</button>
              <button onClick={adjust} className="flex-1 py-2.5 rounded-xl bg-brand hover:bg-brand/90 text-brand-dark text-sm font-bold transition-all shadow-lg shadow-brand/20">Lưu</button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
