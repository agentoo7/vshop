import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const manrope = Manrope({ subsets: ["latin"], weight: ["200","300","400","500","600","700","800"] });

export const metadata: Metadata = {
  title: "VShop – Phụ kiện Yến Sào cao cấp",
  description: "Bộ sưu tập phụ kiện đóng gói cao cấp cho sản phẩm Yến Sào",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" />
      </head>
      <body className={manrope.className}>
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
