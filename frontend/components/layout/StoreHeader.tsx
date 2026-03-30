"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { getCart, cartTotal } from "@/lib/cart";

const PRIMARY = "#eebd2b";
const BG_DARK = "#221d10";

interface Props {
  search?: string;
  onSearch?: (v: string) => void;
}

export default function StoreHeader({ search = "", onSearch }: Props) {
  const [cart, setCart] = useState<any[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCart(getCart());
    const handler = () => setCart(getCart());
    window.addEventListener("storage", handler);
    window.addEventListener("cart-updated", handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener("cart-updated", handler);
    };
  }, []);

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-md" style={{ borderBottom: `1px solid ${PRIMARY}1a`, backgroundColor: "rgba(248,247,246,0.85)" }}>
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-6 py-4 lg:px-10">
        {/* Logo + Nav */}
        <div className="flex items-center gap-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ backgroundColor: PRIMARY, color: BG_DARK }}>
              <span className="material-symbols-outlined font-bold">nest_eco_leaf</span>
            </div>
            <span className="text-xl font-extrabold tracking-tight">Phụ Kiện Yến Sào</span>
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            {[["Trang chủ", "/"], ["Sản phẩm", "/#products"], ["Liên hệ", "/#contact"]].map(([label, href]) => (
              <Link key={label} href={href} className="text-sm font-semibold text-slate-600 transition-colors hover:text-brand">
                {label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Search — only if onSearch provided */}
          {onSearch && (
            <div className="relative hidden lg:block">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
              <input
                className="h-10 w-60 rounded-full pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 border-none"
                style={{ backgroundColor: `${PRIMARY}15` }}
                placeholder="Tìm kiếm sản phẩm..."
                value={search}
                onChange={e => onSearch(e.target.value)}
              />
            </div>
          )}

          {/* Search icon on cart page */}
          {!onSearch && (
            <button className="flex items-center justify-center rounded-full size-10 hover:opacity-80 transition-all" style={{ backgroundColor: `${PRIMARY}15` }}>
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>
          )}

          {/* Cart */}
          <Link href="/cart" className="relative flex items-center justify-center rounded-full size-10 font-bold transition-all hover:shadow-lg"
            style={{ backgroundColor: PRIMARY, color: BG_DARK }}>
            <span className="material-symbols-outlined text-[20px]">shopping_cart</span>
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold border"
                style={{ backgroundColor: BG_DARK, color: PRIMARY, borderColor: PRIMARY }}>
                {cartCount}
              </span>
            )}
          </Link>

          {/* Person */}
          <button className="flex items-center justify-center rounded-full size-10 transition-all hover:opacity-80" style={{ backgroundColor: `${PRIMARY}15` }}>
            <span className="material-symbols-outlined text-[20px]">person</span>
          </button>

          {/* Mobile menu toggle */}
          <button onClick={() => setMobileOpen(o => !o)} className="flex size-10 items-center justify-center rounded-full transition-all md:hidden" style={{ backgroundColor: `${PRIMARY}15` }}>
            <span className="material-symbols-outlined">{mobileOpen ? "close" : "menu"}</span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t px-6 py-4 space-y-3" style={{ borderColor: `${PRIMARY}20`, backgroundColor: "rgba(248,247,246,0.98)" }}>
          {[["Trang chủ", "/"], ["Sản phẩm", "/#products"], ["Liên hệ", "/#contact"]].map(([label, href]) => (
            <Link key={label} href={href} onClick={() => setMobileOpen(false)} className="block text-sm font-semibold text-slate-700 py-1">
              {label}
            </Link>
          ))}
          {onSearch && (
            <input
              className="w-full h-10 rounded-full px-4 text-sm focus:outline-none border"
              style={{ backgroundColor: `${PRIMARY}10`, borderColor: `${PRIMARY}30` }}
              placeholder="Tìm kiếm..."
              value={search}
              onChange={e => onSearch(e.target.value)}
            />
          )}
        </div>
      )}
    </header>
  );
}
