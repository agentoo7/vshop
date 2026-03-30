"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    if (!localStorage.getItem("token")) router.push("/login");
  }, [router]);

  return (
    <div className="min-h-screen bg-brand-light">
      <Sidebar />
      <main className="lg:pl-56 pt-14 lg:pt-0">
        <div className="p-4 md:p-6">{children}</div>
      </main>
    </div>
  );
}
