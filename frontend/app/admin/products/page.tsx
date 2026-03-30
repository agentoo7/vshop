"use client";
import { useEffect, useState, useRef } from "react";
import { api, formatVND } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Edit, Trash2, Upload, X, ImageIcon, Star } from "lucide-react";
import { toast } from "sonner";

interface Product {
  id: number; name: string; sku: string; category_id: number; category_name: string;
  cost_price: number; sale_price: number; stock_quantity: number; unit: string; is_active: boolean; is_featured: boolean;
  image_url?: string;
}
interface Category { id: number; name: string; }

const emptyForm = {
  name: "", sku: "", category_id: "", cost_price: "", sale_price: "",
  stock_quantity: "", unit: "cái", description: "", is_active: true, image_url: ""
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{id: number; name: string} | null>(null);
  const [form, setForm] = useState<any>(emptyForm);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleFeatured = async (id: number) => {
    const token = localStorage.getItem("token");
    await api.patch(`/products/${id}/featured`);
    load();
  };

  const load = () => {
    api.get(`/products?limit=200${search ? `&search=${search}` : ""}${catFilter !== "all" ? `&category_id=${catFilter}` : ""}`).then((r) => setProducts(r.data));
  };

  useEffect(() => { api.get("/categories").then((r) => setCategories(r.data)); }, []);
  useEffect(() => { load(); }, [search, catFilter]);

  const openNew = () => { setEditId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (p: Product) => {
    setEditId(p.id);
    setForm({
      name: p.name, sku: p.sku || "", category_id: p.category_id?.toString() || "",
      cost_price: p.cost_price, sale_price: p.sale_price, stock_quantity: p.stock_quantity,
      unit: p.unit, description: "", is_active: p.is_active, image_url: p.image_url || ""
    });
    setDialogOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post("/upload/image", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setForm((f: any) => ({ ...f, image_url: res.data.url }));
      toast.success("Đã upload ảnh");
    } catch {
      toast.error("Upload ảnh thất bại");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = async () => {
    const payload = {
      ...form,
      category_id: form.category_id ? parseInt(form.category_id) : null,
      cost_price: parseFloat(form.cost_price),
      sale_price: parseFloat(form.sale_price),
      stock_quantity: parseInt(form.stock_quantity)
    };
    try {
      if (editId) await api.put(`/products/${editId}`, payload);
      else await api.post("/products", payload);
      toast.success(editId ? "Đã cập nhật sản phẩm" : "Đã thêm sản phẩm");
      setDialogOpen(false); load();
    } catch { toast.error("Có lỗi xảy ra"); }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    await api.delete(`/products/${deleteTarget.id}`);
    toast.success("Đã xoá sản phẩm");
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Sản phẩm</h1>
        <Button className="bg-amber-600 hover:bg-amber-700" onClick={openNew}>
          <Plus className="w-4 h-4 mr-1" /> Thêm sản phẩm
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Tìm sản phẩm..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Danh mục" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {categories.map((c) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left p-3 w-12"></th>
                <th className="text-left p-3">Sản phẩm</th>
                <th className="text-left p-3 hidden md:table-cell">Danh mục</th>
                <th className="text-right p-3">Giá vốn</th>
                <th className="text-right p-3">Giá bán</th>
                <th className="text-center p-3">Tồn kho</th>
                <th className="text-center p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b hover:bg-gray-50">
                  <td className="p-3">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} className="rounded-md border border-brand/10 shrink-0 object-cover" style={{width:48,height:48,minWidth:48,minHeight:48}} />
                    ) : (
                      <div className="rounded-md border border-brand/10 bg-brand-light flex items-center justify-center shrink-0" style={{width:48,height:48,minWidth:48,minHeight:48}}>
                        <ImageIcon className="w-5 h-5 text-brand/30" />
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="font-medium">{p.name}</div>
                    {p.sku && <div className="text-xs text-muted-foreground">{p.sku}</div>}
                  </td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground">{p.category_name || "—"}</td>
                  <td className="p-3 text-right">{formatVND(p.cost_price)}</td>
                  <td className="p-3 text-right font-medium text-amber-700">{formatVND(p.sale_price)}</td>
                  <td className="p-3 text-center">
                    <Badge className={p.stock_quantity < 10 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}>
                      {p.stock_quantity} {p.unit}
                    </Badge>
                  </td>
                  <td className="p-3 text-center">
                    <div className="flex gap-1 justify-center">
                      <Button variant="ghost" size="icon" onClick={() => toggleFeatured(p.id)} title="Toggle nổi bật" className={p.is_featured ? "text-yellow-500" : "text-slate-300"}><Star className="w-4 h-4" fill={p.is_featured ? "currentColor" : "none"} /></Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(p)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => setDeleteTarget({id: p.id, name: p.name})}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {products.length === 0 && <p className="text-center py-8 text-muted-foreground">Không tìm thấy sản phẩm</p>}
        </div>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Sửa sản phẩm" : "Thêm sản phẩm"}</DialogTitle></DialogHeader>
          <div className="space-y-4">

            {/* Image upload */}
            <div className="space-y-2">
              <Label>Hình ảnh sản phẩm</Label>
              <div className="flex gap-3 items-start">
                {/* Preview */}
                <div className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                  {form.image_url ? (
                    <img src={form.image_url} alt="preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-gray-300" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                  <Button
                    type="button" variant="outline" className="w-full"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploading ? "Đang upload..." : "Chọn ảnh"}
                  </Button>
                  {form.image_url && (
                    <Button type="button" variant="ghost" size="sm" className="w-full text-red-500 hover:text-red-600"
                      onClick={() => setForm((f: any) => ({ ...f, image_url: "" }))}>
                      <X className="w-3 h-3 mr-1" /> Xoá ảnh
                    </Button>
                  )}
                  <p className="text-xs text-muted-foreground">JPG, PNG, WEBP · Tối đa 5MB</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1"><Label>Tên sản phẩm *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-1"><Label>Mã SKU</Label><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
              <div className="space-y-1"><Label>Đơn vị</Label>
                <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["cái", "hộp", "cuộn", "túi", "bộ", "kg"].map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Danh mục</Label>
                <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Chọn danh mục" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Tồn kho</Label><Input type="number" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} /></div>
              <div className="space-y-1"><Label>Giá vốn (đ)</Label><Input type="number" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} /></div>
              <div className="space-y-1"><Label>Giá bán (đ)</Label><Input type="number" value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} /></div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
              <Button className="bg-amber-600 hover:bg-amber-700" onClick={save}>Lưu</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-5">
            <div className="flex items-center justify-center size-14 rounded-2xl bg-red-50 mx-auto">
              <Trash2 className="w-7 h-7 text-red-500" />
            </div>
            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-900">Xoá sản phẩm?</h3>
              <p className="text-sm text-slate-500">Bạn sắp xoá sản phẩm</p>
              <p className="font-bold text-slate-800 bg-brand-light px-3 py-1.5 rounded-lg text-sm">{deleteTarget.name}</p>
              <p className="text-xs text-slate-400">Hành động này không thể hoàn tác.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all">
                Huỷ
              </button>
              <button onClick={remove} className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold transition-all shadow-lg shadow-red-500/20">
                Xoá sản phẩm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
