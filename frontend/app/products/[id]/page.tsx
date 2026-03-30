"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import StoreHeader from "@/components/layout/StoreHeader";
import { toast } from "sonner";
import { api, formatVND } from "@/lib/api";
import { addToCart, getCart, CartItem } from "@/lib/cart";

interface Product {
  id: number; name: string; sale_price: number; cost_price: number;
  stock_quantity: number; unit: string; category_name: string; description: string;
  image_url?: string; sku?: string;
}

const FALLBACK_IMAGES: Record<string, string> = {
  "Hộp Giấy": "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&q=80",
  "Hộp Nhựa": "https://images.unsplash.com/photo-1585664811087-47f65abbad64?w=800&q=80",
  "Băng & Nhãn": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&q=80",
  "Túi & Bao Bì": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80",
};
const getProductImage = (p: Product) =>
  p.image_url || FALLBACK_IMAGES[p.category_name] || FALLBACK_IMAGES["Hộp Giấy"];

const PRIMARY = "#eebd2b";
const BG_DARK = "#221d10";

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  const refreshCart = useCallback(() => setCart(getCart()), []);

  useEffect(() => {
    refreshCart();
    api.get(`/public/products?limit=100`)
      .then((r) => {
        const found = r.data.find((p: Product) => p.id === Number(id));
        if (found) setProduct(found);
        else router.push("/");
      })
      .catch(() => router.push("/"))
      .finally(() => setLoading(false));
  }, [id, router, refreshCart]);

  const handleAdd = () => {
    if (!product || product.stock_quantity === 0) return;
    addToCart({
      id: product.id, name: product.name, sale_price: product.sale_price,
      cost_price: product.cost_price, unit: product.unit, image_url: getProductImage(product),
    }, quantity);
    refreshCart();
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
    toast.success(`Đã thêm ${quantity} "${product.name}" vào giỏ`, { duration: 2000 });
  };

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#f8f7f6" }}>
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200" style={{ borderTopColor: PRIMARY }} />
    </div>
  );

  if (!product) return null;

  const imgSrc = getProductImage(product);
  const inStock = product.stock_quantity > 0;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#f8f7f6", color: "#0f172a" }}>
      {/* Header */}
      <StoreHeader />

      <main className="flex-1 mx-auto w-full max-w-[1280px] px-6 py-10 lg:px-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-slate-500 mb-8">
          <Link href="/" className="hover:text-slate-800 transition-colors">Trang chủ</Link>
          <span className="material-symbols-outlined text-sm">chevron_right</span>
          <span className="font-semibold text-slate-800">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          {/* Image */}
          <div className="relative aspect-square overflow-hidden rounded-2xl shadow-lg bg-white">
            <img src={imgSrc} alt={product.name} className="h-full w-full object-cover" />
            {!inStock && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-2xl">
                <span className="bg-white text-slate-800 font-bold px-6 py-2 rounded-full text-lg">Hết hàng</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col gap-6">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider w-fit"
              style={{ backgroundColor: `${PRIMARY}1a`, color: "#92741a" }}>
              {product.category_name}
            </span>

            <div>
              <h1 className="text-3xl font-black text-slate-900 leading-tight">{product.name}</h1>
              {product.sku && <p className="text-sm text-slate-400 mt-1">SKU: {product.sku}</p>}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-black" style={{ color: PRIMARY }}>{formatVND(product.sale_price)}</span>
              <span className="text-slate-400 text-sm">/ {product.unit}</span>
            </div>

            {product.description && <p className="text-slate-600 leading-relaxed">{product.description}</p>}

            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${inStock ? "bg-green-500" : "bg-red-500"}`} />
              <span className="text-sm font-semibold">
                {inStock
                  ? product.stock_quantity <= 10
                    ? <span className="text-orange-600">Còn {product.stock_quantity} {product.unit} — Sắp hết!</span>
                    : <span className="text-green-700">Còn hàng ({product.stock_quantity} {product.unit})</span>
                  : <span className="text-red-600">Hết hàng</span>}
              </span>
            </div>

            {inStock && (
              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-xl overflow-hidden border" style={{ borderColor: `${PRIMARY}33` }}>
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-12 h-12 flex items-center justify-center text-xl font-bold hover:bg-slate-100">−</button>
                  <span className="w-12 h-12 flex items-center justify-center font-bold text-lg">{quantity}</span>
                  <button onClick={() => setQuantity(q => Math.min(product.stock_quantity, q + 1))} className="w-12 h-12 flex items-center justify-center text-xl font-bold hover:bg-slate-100">+</button>
                </div>
                <button onClick={handleAdd}
                  className="flex-1 flex items-center justify-center gap-2 h-12 rounded-xl font-bold text-base transition-all hover:opacity-90 hover:scale-[1.02]"
                  style={{ backgroundColor: justAdded ? "#22c55e" : PRIMARY, color: justAdded ? "white" : BG_DARK }}>
                  <span className="material-symbols-outlined">{justAdded ? "check_circle" : "add_shopping_cart"}</span>
                  {justAdded ? "Đã thêm vào giỏ!" : "Thêm vào giỏ hàng"}
                </button>
              </div>
            )}

            <button onClick={() => router.back()} className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors w-fit">
              <span className="material-symbols-outlined text-sm">arrow_back</span>Quay lại
            </button>

            <div className="pt-4 border-t" style={{ borderColor: `${PRIMARY}1a` }}>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {[
                  { icon: "verified", label: "Chất lượng", value: "Đảm bảo chính hãng" },
                  { icon: "local_shipping", label: "Giao hàng", value: "Toàn quốc" },
                  { icon: "autorenew", label: "Đổi trả", value: "Trong 7 ngày" },
                  { icon: "support_agent", label: "Hỗ trợ", value: "0903 128 139" },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-sm mt-0.5" style={{ color: PRIMARY }}>{item.icon}</span>
                    <div>
                      <p className="text-slate-400 text-xs">{item.label}</p>
                      <p className="font-semibold text-slate-700">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-slate-400 mt-10" style={{ borderTop: `1px solid ${PRIMARY}1a` }}>
        © 2024 VShop · <Link href="/admin" className="hover:underline">Quản trị</Link>
      </footer>
    </div>
  );
}
