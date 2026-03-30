"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { toast } from "sonner";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const form = new URLSearchParams();
      form.append("username", username);
      form.append("password", password);
      const res = await api.post("/auth/login", form, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      localStorage.setItem("token", res.data.access_token);
      router.push("/admin/dashboard");
    } catch {
      toast.error("Sai tên đăng nhập hoặc mật khẩu");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-light flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="size-14 bg-brand rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-brand/20">
            <span className="material-symbols-outlined text-[28px] text-brand-dark font-bold">nest_eco_leaf</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Phụ Kiện Yến Sào</h1>
          <p className="text-sm text-slate-500 mt-1">Đăng nhập vào trang quản trị</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl shadow-xl border border-brand/10 p-8">
          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700">Tên đăng nhập</label>
              <input
                className="border border-slate-200 rounded-lg px-3 py-2.5 focus:outline-none focus:border-brand transition-colors text-sm bg-brand-light"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700">Mật khẩu</label>
              <input
                type="password"
                className="border border-slate-200 rounded-lg px-3 py-2.5 focus:outline-none focus:border-brand transition-colors text-sm bg-brand-light"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand hover:bg-brand/90 text-brand-dark font-black py-3 rounded-xl shadow-lg shadow-brand/20 transition-all disabled:opacity-60 flex items-center justify-center gap-2 mt-1"
            >
              {loading ? "Đang đăng nhập..." : (
                <>
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  Đăng nhập
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
