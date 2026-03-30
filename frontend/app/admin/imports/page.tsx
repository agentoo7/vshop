"use client";
import { useEffect, useState } from "react";
import { api, formatVND } from "@/lib/api";
import { toast } from "sonner";
import { Plus, Trash2, PackagePlus, ClipboardList } from "lucide-react";
import { format } from "date-fns";

interface Product { id: number; name: string; unit: string; cost_price: number; stock_quantity: number; }
interface Category { id: number; name: string; }
interface ImportRow {
  mode: "existing" | "new";
  product_id: string;
  product_name: string;
  sku: string;
  category_id: string;
  unit: string;
  quantity: string;
  cost_price: string;
  note: string;
}

const emptyRow = (): ImportRow => ({
  mode: "existing", product_id: "", product_name: "", sku: "", category_id: "",
  unit: "cái", quantity: "", cost_price: "", note: ""
});

export default function ImportsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [supplier, setSupplier] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([emptyRow()]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"new" | "history">("new");

  useEffect(() => {
    api.get("/products?limit=200").then(r => setProducts(r.data));
    api.get("/categories").then(r => setCategories(r.data));
    api.get("/inventory/imports").then(r => setLogs(r.data));
  }, []);

  const updateRow = (i: number, field: keyof ImportRow, value: string) => {
    const updated = [...rows];
    updated[i] = { ...updated[i], [field]: value };
    // Auto-fill cost_price when selecting existing product
    if (field === "product_id" && value) {
      const p = products.find(p => p.id === parseInt(value));
      if (p) updated[i].cost_price = p.cost_price.toString();
    }
    setRows(updated);
  };

  const submit = async () => {
    const items = rows.map(r => ({
      product_id: r.mode === "existing" && r.product_id ? parseInt(r.product_id) : undefined,
      product_name: r.mode === "new" ? r.product_name : undefined,
      sku: r.mode === "new" ? r.sku || undefined : undefined,
      category_id: r.category_id ? parseInt(r.category_id) : undefined,
      unit: r.unit,
      quantity: parseInt(r.quantity),
      cost_price: parseFloat(r.cost_price),
      note: r.note || undefined,
    }));

    // Validate
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.mode === "existing" && !r.product_id) { toast.error(`Dòng ${i+1}: Chưa chọn sản phẩm`); return; }
      if (r.mode === "new" && !r.product_name) { toast.error(`Dòng ${i+1}: Chưa nhập tên sản phẩm`); return; }
      if (!r.quantity || parseInt(r.quantity) <= 0) { toast.error(`Dòng ${i+1}: Số lượng không hợp lệ`); return; }
      if (!r.cost_price || parseFloat(r.cost_price) <= 0) { toast.error(`Dòng ${i+1}: Giá nhập không hợp lệ`); return; }
    }

    setLoading(true);
    try {
      const res = await api.post("/inventory/import", { supplier, note: "", items });
      toast.success(`Nhập thành công ${res.data.imported} mặt hàng!`);
      setRows([emptyRow()]);
      setSupplier("");
      api.get("/inventory/imports").then(r => setLogs(r.data));
      api.get("/products?limit=200").then(r => setProducts(r.data));
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  const totalCost = rows.reduce((s, r) => {
    const qty = parseInt(r.quantity) || 0;
    const price = parseFloat(r.cost_price) || 0;
    return s + qty * price;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Nhập hàng</h1>
          <p className="text-sm text-slate-500 mt-0.5">Nhập hàng mới hoặc bổ sung tồn kho</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab("new")} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${tab === "new" ? "bg-brand text-brand-dark" : "bg-white border border-brand/20 text-slate-600 hover:bg-brand/5"}`}>
            <PackagePlus className="w-4 h-4" /> Phiếu nhập mới
          </button>
          <button onClick={() => setTab("history")} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${tab === "history" ? "bg-brand text-brand-dark" : "bg-white border border-brand/20 text-slate-600 hover:bg-brand/5"}`}>
            <ClipboardList className="w-4 h-4" /> Lịch sử nhập
          </button>
        </div>
      </div>

      {tab === "new" ? (
        <div className="space-y-4">
          {/* Supplier */}
          <div className="bg-white rounded-xl border border-brand/10 shadow-sm p-5">
            <label className="text-sm font-semibold text-slate-700 block mb-1.5">Nhà cung cấp</label>
            <input
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand transition-colors bg-brand-light"
              placeholder="Tên nhà cung cấp (tuỳ chọn)"
              value={supplier}
              onChange={e => setSupplier(e.target.value)}
            />
          </div>

          {/* Items table */}
          <div className="bg-white rounded-xl border border-brand/10 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-brand/10 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Danh sách hàng nhập</h3>
              <button onClick={() => setRows([...rows, emptyRow()])} className="flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand/80 transition-colors">
                <Plus className="w-4 h-4" /> Thêm dòng
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-brand-light text-slate-600 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 text-left w-32">Loại</th>
                    <th className="px-4 py-3 text-left">Sản phẩm</th>
                    <th className="px-4 py-3 text-left w-28">SKU</th>
                    <th className="px-4 py-3 text-left w-36">Danh mục</th>
                    <th className="px-4 py-3 text-left w-24">Đơn vị</th>
                    <th className="px-4 py-3 text-left w-28">Số lượng</th>
                    <th className="px-4 py-3 text-left w-36">Giá nhập (₫)</th>
                    <th className="px-4 py-3 text-left w-32">Thành tiền</th>
                    <th className="px-4 py-3 text-left w-40">Ghi chú</th>
                    <th className="px-4 py-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, i) => {
                    const lineTotal = (parseInt(row.quantity) || 0) * (parseFloat(row.cost_price) || 0);
                    return (
                      <tr key={i} className="hover:bg-brand-light/50 transition-colors">
                        {/* Mode */}
                        <td className="px-4 py-3">
                          <select
                            className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white focus:outline-none focus:border-brand w-full"
                            value={row.mode}
                            onChange={e => updateRow(i, "mode", e.target.value)}
                          >
                            <option value="existing">Hàng cũ</option>
                            <option value="new">Hàng mới</option>
                          </select>
                        </td>

                        {/* Product */}
                        <td className="px-4 py-3">
                          {row.mode === "existing" ? (
                            <select
                              className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full min-w-[200px]"
                              value={row.product_id}
                              onChange={e => updateRow(i, "product_id", e.target.value)}
                            >
                              <option value="">-- Chọn sản phẩm --</option>
                              {products.map(p => (
                                <option key={p.id} value={p.id}>{p.name} (tồn: {p.stock_quantity})</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full min-w-[200px]"
                              placeholder="Tên sản phẩm mới"
                              value={row.product_name}
                              onChange={e => updateRow(i, "product_name", e.target.value)}
                            />
                          )}
                        </td>

                        {/* SKU - only for new products */}
                        <td className="px-4 py-3">
                          {row.mode === "new" ? (
                            <input
                              className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full"
                              placeholder="VD: SP-001"
                              value={row.sku}
                              onChange={e => updateRow(i, "sku", e.target.value)}
                            />
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>

                        {/* Category */}
                        <td className="px-4 py-3">
                          {row.mode === "new" ? (
                            <select
                              className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full"
                              value={row.category_id}
                              onChange={e => updateRow(i, "category_id", e.target.value)}
                            >
                              <option value="">-- Danh mục --</option>
                              {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>

                        {/* Unit */}
                        <td className="px-4 py-3">
                          <input
                            className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full"
                            value={row.mode === "existing" && row.product_id ? (products.find(p => p.id === parseInt(row.product_id))?.unit || row.unit) : row.unit}
                            onChange={e => updateRow(i, "unit", e.target.value)}
                            disabled={row.mode === "existing" && !!row.product_id}
                          />
                        </td>

                        {/* Quantity */}
                        <td className="px-4 py-3">
                          <input
                            type="number" min="1"
                            className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full"
                            placeholder="0"
                            value={row.quantity}
                            onChange={e => updateRow(i, "quantity", e.target.value)}
                          />
                        </td>

                        {/* Cost price */}
                        <td className="px-4 py-3">
                          <input
                            type="number" min="0"
                            className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full"
                            placeholder="0"
                            value={row.cost_price}
                            onChange={e => updateRow(i, "cost_price", e.target.value)}
                          />
                        </td>

                        {/* Line total */}
                        <td className="px-4 py-3 font-semibold text-brand">
                          {lineTotal > 0 ? formatVND(lineTotal) : "—"}
                        </td>

                        {/* Note */}
                        <td className="px-4 py-3">
                          <input
                            className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-brand w-full"
                            placeholder="Ghi chú"
                            value={row.note}
                            onChange={e => updateRow(i, "note", e.target.value)}
                          />
                        </td>

                        {/* Delete */}
                        <td className="px-4 py-3">
                          {rows.length > 1 && (
                            <button onClick={() => setRows(rows.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-brand/10 flex items-center justify-between bg-brand-light/50">
              <div className="text-sm text-slate-600">
                Tổng <span className="font-bold text-slate-900">{rows.length}</span> mặt hàng
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="text-xs text-slate-500">Tổng giá trị nhập</p>
                  <p className="text-xl font-black text-brand">{formatVND(totalCost)}</p>
                </div>
                <button
                  onClick={submit}
                  disabled={loading}
                  className="bg-brand hover:bg-brand/90 text-brand-dark px-6 py-3 rounded-xl font-black shadow-lg shadow-brand/20 transition-all disabled:opacity-60 flex items-center gap-2"
                >
                  <PackagePlus className="w-5 h-5" />
                  {loading ? "Đang nhập..." : "Xác nhận nhập hàng"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* History */
        <div className="bg-white rounded-xl border border-brand/10 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-brand/10">
            <h3 className="font-bold text-slate-900">Lịch sử nhập hàng</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-brand-light text-slate-600 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Thời gian</th>
                <th className="px-4 py-3 text-left">Sản phẩm</th>
                <th className="px-4 py-3 text-left">SKU</th>
                <th className="px-4 py-3 text-left">Số lượng</th>
                <th className="px-4 py-3 text-left">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-12 text-slate-400">Chưa có lịch sử nhập hàng</td></tr>
              ) : logs.map(log => (
                <tr key={log.id} className="hover:bg-brand-light/50 transition-colors">
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{format(new Date(log.created_at), "dd/MM/yyyy HH:mm")}</td>
                  <td className="px-4 py-3 font-medium">{log.product_name}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs font-mono">{log.product_sku || "—"}</td>
                  <td className="px-4 py-3"><span className="text-green-600 font-bold">+{log.quantity} {log.unit}</span></td>
                  <td className="px-4 py-3 text-slate-500">{log.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
