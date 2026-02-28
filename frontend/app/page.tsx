"use client";
import { useEffect, useState, useCallback } from "react";
import { api, formatVND } from "@/lib/api";
import { addToCart, getCart, cartTotal, CartItem } from "@/lib/cart";
import Link from "next/link";
import { ShoppingCart, Search, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface Product {
  id: number; name: string; sale_price: number; cost_price: number;
  stock_quantity: number; unit: string; category_name: string; description: string;
  image_url?: string;
}
interface Category { id: number; name: string; }

const CAT_ICONS: Record<string, string> = {
  "Hộp Giấy": "📦",
  "Hộp Nhựa": "🧴",
  "Băng & Nhãn": "🎀",
  "Túi & Bao Bì": "🛍️",
};

// Fallback images khi sản phẩm chưa có ảnh
const FALLBACK_IMAGES: Record<string, string> = {
  "Hộp Giấy": "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=400&q=80",
  "Hộp Nhựa": "https://images.unsplash.com/photo-1585664811087-47f65abbad64?w=400&q=80",
  "Băng & Nhãn": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&q=80",
  "Túi & Bao Bì": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400&q=80",
};

const getProductImage = (p: Product) => {
  if (p.image_url) return p.image_url;
  return FALLBACK_IMAGES[p.category_name] || "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=400&q=80";
};

export default function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [justAdded, setJustAdded] = useState<number | null>(null);

  const refreshCart = useCallback(() => setCart(getCart()), []);

  useEffect(() => {
    api.get("/public/categories").then((r) => setCategories(r.data));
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
    addToCart({ id: p.id, name: p.name, sale_price: p.sale_price, cost_price: p.cost_price, unit: p.unit }, 1);
    refreshCart();
    setJustAdded(p.id);
    setTimeout(() => setJustAdded(null), 1500);
    toast.success(`Đã thêm "${p.name}" vào giỏ`, { duration: 1500 });
  };

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const cartValue = cartTotal(cart);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-20 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-2xl">🪺</span>
            <div>
              <div className="font-bold text-amber-800 leading-tight">Yến Sào Shop</div>
              <div className="text-xs text-muted-foreground hidden sm:block">Phụ kiện cao cấp</div>
            </div>
          </div>
          {/* Search */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <input
              className="w-full pl-9 pr-4 py-2 text-sm border rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-amber-400"
              placeholder="Tìm sản phẩm..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {/* Cart button */}
          <Link href="/cart" className="relative inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shrink-0">
            <ShoppingCart className="w-4 h-4" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartCount > 0 && (
              <>
                <span className="hidden sm:inline font-bold">· {formatVND(cartValue)}</span>
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{cartCount}</span>
              </>
            )}
          </Link>
        </div>
        {/* Mobile search */}
        <div className="sm:hidden px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <input
              className="w-full pl-9 pr-4 py-2 text-sm border rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-amber-400"
              placeholder="Tìm sản phẩm..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
        {/* Hero */}
        <section className="bg-gradient-to-r from-amber-600 to-orange-500 text-white rounded-2xl p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative">
          <div className="absolute inset-0 opacity-10" style={{backgroundImage: "radial-gradient(circle at 70% 50%, white 1px, transparent 1px)", backgroundSize: "30px 30px"}} />
          <div className="relative z-10">
            <p className="text-amber-200 text-xs font-semibold mb-2 uppercase tracking-widest">Chất lượng cao cấp</p>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-3">
              Phụ kiện đóng gói<br />Yến Sào cao cấp
            </h1>
            <p className="text-amber-100 mb-6 max-w-md text-sm">
              Hộp giấy, hộp nhựa, băng kéo, túi giấy — đầy đủ phụ kiện sang trọng cho sản phẩm Yến Sào của bạn.
            </p>
            <a href="#products"
              className="inline-block bg-white text-amber-700 font-bold px-6 py-2.5 rounded-lg hover:bg-amber-50 transition-colors text-sm">
              Xem sản phẩm →
            </a>
          </div>
          <div className="hidden md:grid grid-cols-2 gap-3 flex-shrink-0 relative z-10">
            {[
              "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=200&q=80",
              "https://images.unsplash.com/photo-1585664811087-47f65abbad64?w=200&q=80",
              "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=200&q=80",
              "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=200&q=80",
            ].map((src, i) => (
              <img key={i} src={src} alt="" className="w-24 h-24 object-cover rounded-xl opacity-90 shadow-lg" />
            ))}
          </div>
        </section>

        {/* Category pills */}
        <section className="flex gap-2 flex-wrap">
          <button
            onClick={() => setCatFilter(null)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors border ${catFilter === null ? "bg-amber-600 text-white border-amber-600" : "bg-white text-gray-600 border-gray-200 hover:border-amber-400 hover:text-amber-600"}`}>
            ✨ Tất cả
          </button>
          {categories.map((c) => (
            <button key={c.id}
              onClick={() => setCatFilter(catFilter === c.id ? null : c.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors border ${catFilter === c.id ? "bg-amber-600 text-white border-amber-600" : "bg-white text-gray-600 border-gray-200 hover:border-amber-400 hover:text-amber-600"}`}>
              {CAT_ICONS[c.name] || "📁"} {c.name}
            </button>
          ))}
        </section>

        {/* Products */}
        <section id="products">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-gray-800">Sản phẩm</h2>
            {!loading && <span className="text-sm text-gray-400">{products.length} sản phẩm</span>}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl overflow-hidden animate-pulse">
                  <div className="h-48 bg-gray-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                    <div className="h-8 bg-gray-200 rounded mt-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-5xl mb-3">🔍</div>
              <p className="text-gray-500">Không tìm thấy sản phẩm phù hợp</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((p) => (
                <div key={p.id} className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden group">
                  {/* Image */}
                  <div className="relative overflow-hidden bg-amber-50">
                    <img
                      src={getProductImage(p)}
                      alt={p.name}
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {p.stock_quantity <= 5 && p.stock_quantity > 0 && (
                      <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                        Còn {p.stock_quantity}
                      </span>
                    )}
                    {p.stock_quantity === 0 && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-white text-gray-700 text-xs font-bold px-3 py-1 rounded-full">Hết hàng</span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-4 flex flex-col flex-1 gap-2">
                    <div>
                      <p className="font-semibold text-gray-800 text-sm leading-snug line-clamp-2">{p.name}</p>
                      {p.category_name && <p className="text-xs text-gray-400 mt-0.5">{p.category_name}</p>}
                    </div>
                    <p className="text-amber-700 font-bold text-lg mt-auto">{formatVND(p.sale_price)}</p>

                    <button
                      onClick={() => handleAdd(p)}
                      disabled={p.stock_quantity === 0}
                      className={`w-full py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1.5
                        ${justAdded === p.id
                          ? "bg-green-500 text-white"
                          : p.stock_quantity === 0
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white"
                        }`}>
                      {justAdded === p.id
                        ? <><CheckCircle2 className="w-4 h-4" /> Đã thêm</>
                        : "+ Thêm vào giỏ"
                      }
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Perks */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          {[
            { icon: "🚚", title: "Giao hàng nhanh", desc: "Xử lý đơn trong ngày làm việc" },
            { icon: "💎", title: "Chất lượng cao cấp", desc: "Vật liệu bền đẹp, sang trọng" },
            { icon: "📦", title: "Đóng gói cẩn thận", desc: "Hàng được đóng gói kỹ lưỡng" },
          ].map((item) => (
            <div key={item.title} className="bg-white rounded-xl shadow-sm p-5 flex items-start gap-4">
              <span className="text-3xl">{item.icon}</span>
              <div>
                <h4 className="font-semibold text-gray-800">{item.title}</h4>
                <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Contact */}
        <section className="bg-amber-50 border border-amber-100 rounded-2xl p-6">
          <h3 className="font-bold text-amber-800 text-base mb-4 flex items-center gap-2">📞 Liên hệ đặt hàng</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-3">
              <span className="text-xl">👩‍💼</span>
              <div>
                <p className="text-gray-500 text-xs">Người liên hệ</p>
                <p className="font-semibold text-gray-800">Hạnh</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xl">📱</span>
              <div>
                <p className="text-gray-500 text-xs">Điện thoại / Zalo</p>
                <div className="flex items-center gap-2">
                <a href="tel:0908449861" className="font-semibold text-amber-700 hover:underline">0908 449 861</a>
                <a href="https://zalo.me/0908449861" target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full transition-colors">
                  <svg width="12" height="12" viewBox="0 0 32 32" fill="currentColor"><path d="M16 2C8.268 2 2 8.268 2 16c0 2.77.75 5.37 2.06 7.6L2 30l6.6-2.02A13.94 13.94 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2z"/></svg>
                  Zalo
                </a>
              </div>
              </div>
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <span className="text-xl">📍</span>
              <div>
                <p className="text-gray-500 text-xs">Địa chỉ</p>
                <p className="font-semibold text-gray-800">28/8/30 Lương Thế Vinh, Tân Thới Hoà, Tân Phú, TP.HCM</p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center text-sm text-gray-400 pb-4">
          © 2026 Yến Sào Shop · <Link href="/admin" className="hover:text-amber-600">Quản trị</Link>
        </footer>
      </div>

      {/* Floating cart bar on mobile when cart has items */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 md:hidden">
          <Link href="/cart"
            className="flex items-center justify-between bg-amber-600 text-white px-5 py-3.5 rounded-xl shadow-xl font-medium">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              <span>{cartCount} sản phẩm</span>
            </div>
            <span className="font-bold">{formatVND(cartValue)} →</span>
          </Link>
        </div>
      )}
    </div>
  );
}
