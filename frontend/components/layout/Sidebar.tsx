"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Package, ShoppingCart, Warehouse, BarChart3, LogOut, Menu, X, Store, PackagePlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Sản phẩm", icon: Package },
  { href: "/admin/orders", label: "Đơn hàng", icon: ShoppingCart },
  { href: "/admin/inventory", label: "Kho hàng", icon: Warehouse },
  { href: "/admin/imports", label: "Nhập hàng", icon: PackagePlus },
  { href: "/admin/reports", label: "Báo cáo", icon: BarChart3 },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const logout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-brand/10">
        <div className="flex items-center gap-3">
          <div className="size-9 bg-brand rounded-lg flex items-center justify-center text-brand-dark">
            <span className="material-symbols-outlined text-[20px] font-bold">nest_eco_leaf</span>
          </div>
          <div>
            <div className="font-extrabold text-slate-900">Phụ Kiện</div>
            <div className="text-xs text-brand font-semibold tracking-wide">Yến Sào Admin</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href} onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all",
                active
                  ? "bg-brand text-brand-dark shadow-sm shadow-brand/20"
                  : "text-slate-600 hover:bg-brand/10 hover:text-brand-dark"
              )}>
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-brand/10 space-y-1">
        <Link href="/" onClick={() => setOpen(false)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:bg-brand/10 hover:text-brand-dark transition-all">
          <Store className="w-4 h-4" /> Xem cửa hàng
        </Link>
        <button
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-500 hover:bg-red-50 transition-all"
          onClick={logout}>
          <LogOut className="w-4 h-4" /> Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-brand/10 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-7 bg-brand rounded-lg flex items-center justify-center text-brand-dark">
            <span className="material-symbols-outlined text-[16px]">nest_eco_leaf</span>
          </div>
          <span className="font-extrabold text-slate-900">Phụ Kiện Yến Sào</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setOpen(!open)}>
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </Button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/30" onClick={() => setOpen(false)}>
          <div className="w-64 h-full bg-white" onClick={(e) => e.stopPropagation()}>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex flex-col w-56 border-r border-brand/10 bg-white min-h-screen fixed">
        <SidebarContent />
      </div>
    </>
  );
}
