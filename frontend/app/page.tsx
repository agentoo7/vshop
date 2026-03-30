"use client";
import { useEffect, useState, useCallback } from "react";
import { api, formatVND } from "@/lib/api";
import { addToCart, getCart, cartTotal, CartItem } from "@/lib/cart";
import Link from "next/link";
import StoreHeader from "@/components/layout/StoreHeader";
import { toast } from "sonner";

interface Product {
  id: number; name: string; sale_price: number; cost_price: number;
  stock_quantity: number; unit: string; category_name: string; description: string;
  image_url?: string;
}
interface Category { id: number; name: string; }

const FALLBACK_IMAGES: Record<string, string> = {
  "Hộp Giấy": "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=400&q=80",
  "Hộp Nhựa": "https://images.unsplash.com/photo-1585664811087-47f65abbad64?w=400&q=80",
  "Băng & Nhãn": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&q=80",
  "Túi & Bao Bì": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400&q=80",
};
const getProductImage = (p: Product) => p.image_url || FALLBACK_IMAGES[p.category_name] || FALLBACK_IMAGES["Hộp Giấy"];

const CAT_ICONS: Record<string, string> = {
  "Hộp Giấy": "inventory_2", "Hộp Nhựa": "local_drink",
  "Băng & Nhãn": "label", "Túi & Bao Bì": "shopping_bag",
};

const PRIMARY = "#eebd2b";
const BG_DARK = "#221d10";

export default function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [justAdded, setJustAdded] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [featured, setFeatured] = useState<Product[]>([]);

  const refreshCart = useCallback(() => setCart(getCart()), []);

  useEffect(() => {
    api.get("/public/categories").then((r) => setCategories(r.data));
    api.get("/public/featured-products").then((r) => setFeatured(r.data));
    refreshCart();
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100" });
    if (search) params.append("search", search);
    if (catFilter) params.append("category_id", catFilter.toString());
    api.get(`/public/products?${params}`)
      .then((r) => { setProducts(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [search, catFilter]);

  const handleAdd = (p: Product) => {
    if (p.stock_quantity === 0) return;
    addToCart({ id: p.id, name: p.name, sale_price: p.sale_price, cost_price: p.cost_price, unit: p.unit, image_url: getProductImage(p) }, 1);
    refreshCart();
    setJustAdded(p.id);
    setTimeout(() => setJustAdded(null), 1500);
    toast.success(`Đã thêm "${p.name}" vào giỏ`, { duration: 1500 });
  };

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const cartValue = cartTotal(cart);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden" style={{ backgroundColor: "#f8f7f6", color: "#0f172a" }}>

      {/* ── Navigation ── */}
      <StoreHeader search={search} onSearch={setSearch} />

      <main className="flex-1">
        {/* ── Hero ── */}
        <section className="relative px-6 py-12 lg:px-10 lg:py-20">
          <div className="mx-auto max-w-[1280px]">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div className="flex flex-col gap-8">
                <div className="space-y-4">
                  <span className="text-xs font-bold uppercase tracking-[0.3em]" style={{ color: PRIMARY }}>Thành lập 2024 · Chất lượng vượt trội</span>
                  <h1 className="text-5xl font-black leading-tight text-slate-900 lg:text-7xl">
                    Nghệ thuật<br /><span style={{ color: PRIMARY }}>Yến Sào</span>
                  </h1>
                  <p className="max-w-lg text-lg leading-relaxed text-slate-600">
                    Nâng tầm sản phẩm Yến Sào với bộ sưu tập phụ kiện đóng gói cao cấp — hộp giấy thủ công, dụng cụ làm sạch và bao bì quà tặng sang trọng.
                  </p>
                </div>
                <div className="flex flex-wrap gap-4">
                  <a href="#products" className="flex h-14 items-center rounded-lg px-8 text-base font-bold transition-transform hover:scale-105"
                    style={{ backgroundColor: PRIMARY, color: BG_DARK }}>
                    Khám phá bộ sưu tập
                  </a>
                  <a href="#contact" className="flex h-14 items-center rounded-lg border-2 px-8 text-base font-bold transition-all hover:opacity-80"
                    style={{ borderColor: `${PRIMARY}33`, color: "#0f172a" }}>
                    Liên hệ chúng tôi
                  </a>
                </div>
              </div>

              <div className="relative aspect-square overflow-hidden rounded-2xl shadow-2xl">
                <div className="absolute inset-0 z-10" style={{ background: `linear-gradient(to top right, ${BG_DARK}33, transparent)` }} />
                {products[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={getProductImage(products[0])} alt="VShop hero"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-110" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center" style={{ backgroundColor: `${PRIMARY}1a` }}>
                    <span className="material-symbols-outlined text-8xl" style={{ color: `${PRIMARY}66` }}>diamond</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── Sản phẩm nổi bật ── */}
        <section id="products" style={{ backgroundColor: `${PRIMARY}0d` }} className="py-20">
          <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
            <div className="mb-12 flex items-end justify-between">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tight text-slate-900">Sản phẩm nổi bật</h2>
                <p className="text-slate-600">Phụ kiện được tuyển chọn cho người sành điệu.</p>
              </div>
              <a href="#all-products" className="group flex items-center gap-2 text-sm font-bold" style={{ color: PRIMARY }}>
                Xem tất cả <span className="material-symbols-outlined transition-transform group-hover:translate-x-1">arrow_forward</span>
              </a>
            </div>

            {/* Featured 3 */}
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {loading ? [1,2,3].map(i => (
                <div key={i} className="rounded-xl bg-white p-4 shadow-sm animate-pulse">
                  <div className="aspect-square rounded-lg bg-slate-200 mb-4" />
                  <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-10 bg-slate-200 rounded" />
                </div>
              )) : featured.map(p => (
                <div key={p.id} className="group relative flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm transition-all hover:shadow-xl">
                  <Link href={`/products/${p.id}`} className="block">
                  <div className="aspect-square overflow-hidden rounded-lg bg-slate-100 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={getProductImage(p)} alt={p.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    {p.stock_quantity === 0 && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-white text-slate-700 text-xs font-bold px-3 py-1 rounded-full">Hết hàng</span>
                      </div>
                    )}
                  </div>
                  </Link>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <Link href={`/products/${p.id}`}><h3 className="text-lg font-bold text-slate-900 hover:underline cursor-pointer">{p.name}</h3></Link>
                      <span className="font-bold" style={{ color: PRIMARY }}>{formatVND(p.sale_price)}</span>
                    </div>
                    <p className="text-sm text-slate-500 leading-snug">{p.category_name}</p>
                  </div>
                  <button onClick={() => handleAdd(p)} disabled={p.stock_quantity === 0}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold transition-opacity hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: justAdded === p.id ? "#22c55e" : PRIMARY, color: justAdded === p.id ? "white" : BG_DARK }}>
                    <span className="material-symbols-outlined text-lg">{justAdded === p.id ? "check_circle" : "add_shopping_cart"}</span>
                    {justAdded === p.id ? "Đã thêm vào giỏ" : "Thêm vào giỏ"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Tất cả sản phẩm ── */}
        <section id="all-products" className="py-20 px-6 lg:px-10">
          <div className="mx-auto max-w-[1280px]">
            <div className="mb-6 flex items-end justify-between">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tight text-slate-900">Tất cả sản phẩm</h2>
                {!loading && <p className="text-slate-500">{products.length} sản phẩm</p>}
              </div>
            </div>

            {/* Category filter */}
            <div className="flex gap-2 flex-wrap mb-8">
              <button onClick={() => setCatFilter(null)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all border"
                style={catFilter === null ? { backgroundColor: PRIMARY, color: BG_DARK, borderColor: PRIMARY } : { backgroundColor: "white", color: "#475569", borderColor: "#e2e8f0" }}>
                <span className="material-symbols-outlined text-sm">apps</span> Tất cả
              </button>
              {categories.map(c => (
                <button key={c.id} onClick={() => setCatFilter(catFilter === c.id ? null : c.id)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all border"
                  style={catFilter === c.id ? { backgroundColor: PRIMARY, color: BG_DARK, borderColor: PRIMARY } : { backgroundColor: "white", color: "#475569", borderColor: "#e2e8f0" }}>
                  <span className="material-symbols-outlined text-sm">{CAT_ICONS[c.name] || "category"}</span> {c.name}
                </button>
              ))}
            </div>

            {/* Search box */}
            <div className="relative mb-8">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
              <input
                className="w-full h-12 rounded-xl border pl-12 pr-10 text-sm focus:outline-none focus:ring-2 bg-white"
                style={{ borderColor: "#e2e8f0" }}
                placeholder="Tìm kiếm sản phẩm..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {Array.from({length: 8}).map((_,i) => (
                  <div key={i} className="bg-white rounded-xl overflow-hidden animate-pulse">
                    <div className="aspect-square bg-slate-100" />
                    <div className="p-4 space-y-2">
                      <div className="h-4 bg-slate-100 rounded w-3/4" />
                      <div className="h-10 bg-slate-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20">
                <span className="material-symbols-outlined text-6xl text-slate-300">search_off</span>
                <p className="text-slate-400 mt-3">Không tìm thấy sản phẩm phù hợp</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {products.map(p => (
                  <div key={p.id} className="group flex flex-col rounded-xl bg-white shadow-sm hover:shadow-xl transition-all overflow-hidden">
                    <Link href={`/products/${p.id}`} className="block">
                    <div className="relative aspect-square overflow-hidden bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={getProductImage(p)} alt={p.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      {p.stock_quantity === 0 && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <span className="bg-white text-slate-700 text-xs font-bold px-3 py-1 rounded-full">Hết hàng</span>
                        </div>
                      )}
                      {p.stock_quantity > 0 && p.stock_quantity <= 5 && (
                        <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">Còn {p.stock_quantity}</span>
                      )}
                    </div>
                    </Link>
                    <div className="flex flex-col gap-2 p-4 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/products/${p.id}`}><h3 className="text-sm font-bold text-slate-900 line-clamp-2 hover:underline cursor-pointer">{p.name}</h3></Link>
                        <span className="font-extrabold text-sm whitespace-nowrap" style={{ color: PRIMARY }}>{formatVND(p.sale_price)}</span>
                      </div>
                      <button onClick={() => handleAdd(p)} disabled={p.stock_quantity === 0}
                        className="mt-auto flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition-opacity hover:opacity-90 disabled:opacity-50"
                        style={{ backgroundColor: justAdded === p.id ? "#22c55e" : PRIMARY, color: justAdded === p.id ? "white" : BG_DARK }}>
                        <span className="material-symbols-outlined text-lg">{justAdded === p.id ? "check_circle" : "add_shopping_cart"}</span>
                        {justAdded === p.id ? "Đã thêm" : "Thêm vào giỏ"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── CTA / Newsletter ── */}
        <section id="contact" className="px-6 py-20 lg:px-10">
          <div className="mx-auto max-w-[1280px] rounded-3xl px-10 py-16 text-center text-white" style={{ backgroundColor: BG_DARK }}>
            <div className="mx-auto max-w-2xl space-y-6">
              <h2 className="text-4xl font-black">Trải nghiệm sự khác biệt cao cấp</h2>
              <p className="text-slate-400">Tham gia cộng đồng của chúng tôi để nhận ưu đãi độc quyền và thông tin sản phẩm mới nhất.</p>
              <div className="grid sm:grid-cols-2 gap-4 text-left pt-2">
                {[
                  { icon: "person", label: "Người liên hệ", value: "Vinh Tran" },
                  { icon: "phone", label: "Điện thoại / Zalo", value: "0903 128 139" },
                  { icon: "location_on", label: "Địa chỉ", value: "111/28 Lý Thánh Tông, Phú Thạnh, TP.HCM" },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-3">
                    <span className="material-symbols-outlined mt-0.5" style={{ color: PRIMARY }}>{item.icon}</span>
                    <div>
                      <p className="text-xs text-slate-500">{item.label}</p>
                      <p className="text-sm font-semibold">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form className="flex flex-col gap-3 sm:flex-row pt-2" onSubmit={e => e.preventDefault()}>
                <input className="flex-1 rounded-lg border-none bg-white/10 px-6 py-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 text-sm"
                   placeholder="Địa chỉ email của bạn" type="email" />
                <button className="rounded-lg px-10 py-4 font-bold transition-transform hover:scale-105" style={{ backgroundColor: PRIMARY, color: BG_DARK }}>
                  Đăng ký
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="py-12" style={{ borderTop: `1px solid ${PRIMARY}1a`, backgroundColor: "#f8f7f6" }}>
        <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded" style={{ backgroundColor: PRIMARY, color: BG_DARK }}>
                  <span className="material-symbols-outlined text-xl">diamond</span>
                </div>
                <h2 className="text-lg font-extrabold tracking-tight uppercase">VShop</h2>
              </div>
              <p className="text-sm text-slate-600">Định nghĩa tiêu chuẩn phụ kiện Yến Sào từ năm 2024.</p>
              <div className="flex gap-4">
                {[["public","#"],["alternate_email","#"],["call","tel:0903128139"]].map(([icon, href]) => (
                  <a key={icon} href={href} className="text-slate-400 hover:text-slate-700 transition-colors">
                    <span className="material-symbols-outlined">{icon}</span>
                  </a>
                ))}
              </div>
            </div>
            {[
              { title: "Sản phẩm", links: ["Hộp Giấy","Hộp Nhựa","Băng & Nhãn","Túi Giấy"] },
              { title: "Công ty", links: ["Về chúng tôi","Chính sách","Điều khoản dịch vụ"] },
            ].map(col => (
              <div key={col.title} className="space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider" style={{ color: PRIMARY }}>{col.title}</h4>
                <ul className="space-y-2 text-sm text-slate-600">
                  {col.links.map(l => <li key={l}><a href="#" className="hover:text-slate-900 transition-colors">{l}</a></li>)}
                </ul>
              </div>
            ))}
            <div className="space-y-4">
              <h4 className="text-sm font-bold uppercase tracking-wider" style={{ color: PRIMARY }}>Liên hệ</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li className="flex items-start gap-2"><span className="material-symbols-outlined text-sm mt-0.5">location_on</span><a href="https://www.google.com/maps/search/111%2F28+L%C3%BD+Th%C3%A1nh+T%C3%B4ng%2C+Ph%C3%BA+Th%E1%BA%A1nh%2C+H%E1%BB%93+Ch%C3%AD+Minh" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 hover:underline transition-colors">📍 111/28 Lý Thánh Tông, Phú Thạnh, TP.HCM</a></li>
                <li className="flex items-center gap-2"><span className="material-symbols-outlined text-sm">person</span> Vinh Tran</li>
                <li className="flex items-center gap-2"><span className="material-symbols-outlined text-sm">phone</span> 0903 128 139</li>
                <li className="flex items-center gap-2"><span className="material-symbols-outlined text-sm">mail</span> vinh@vshop.vn</li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 text-center text-xs text-slate-500" style={{ borderTop: `1px solid ${PRIMARY}0d` }}>
            © 2024 VShop · <Link href="/admin" className="hover:underline">Quản trị</Link>
          </div>
        </div>
      </footer>

      {/* Floating cart */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 md:hidden">
          <Link href="/cart" className="flex items-center justify-between px-5 py-3.5 rounded-xl shadow-xl font-medium text-white"
            style={{ backgroundColor: BG_DARK }}>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined">shopping_bag</span>
              <span>{cartCount} sản phẩm</span>
            </div>
            <span className="font-bold" style={{ color: PRIMARY }}>{formatVND(cartValue)} →</span>
          </Link>
        </div>
      )}
    </div>
  );
}
