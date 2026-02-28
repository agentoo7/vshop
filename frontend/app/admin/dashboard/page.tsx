"use client";
import { useEffect, useState } from "react";
import { api, formatVND, STATUS_MAP } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, ShoppingCart, Package, AlertTriangle } from "lucide-react";

const MONTH_NAMES = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];

export default function DashboardPage() {
  const [dash, setDash] = useState<any>(null);
  const [monthly, setMonthly] = useState<any[]>([]);

  useEffect(() => {
    api.get("/reports/dashboard").then((r) => setDash(r.data));
    api.get(`/reports/monthly?year=${new Date().getFullYear()}`).then((r) =>
      setMonthly(r.data.map((m: any) => ({ ...m, name: MONTH_NAMES[m.month - 1] })))
    );
  }, []);

  if (!dash) return <div className="flex items-center justify-center h-64 text-muted-foreground">Đang tải...</div>;

  const stats = [
    { title: "Doanh thu hôm nay", value: formatVND(dash.today_revenue), sub: `${dash.today_orders} đơn`, icon: TrendingUp, color: "text-green-600" },
    { title: "Doanh thu tháng này", value: formatVND(dash.month_revenue), sub: `Lợi nhuận: ${formatVND(dash.month_profit)}`, icon: TrendingUp, color: "text-blue-600" },
    { title: "Tổng sản phẩm", value: dash.total_products, sub: "Đang kinh doanh", icon: Package, color: "text-amber-600" },
    { title: "Tồn kho thấp", value: dash.low_stock_count, sub: "Cần nhập thêm", icon: AlertTriangle, color: "text-red-500" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.title}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{s.title}</p>
                  <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
                </div>
                <s.icon className={`w-8 h-8 ${s.color} opacity-20`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Doanh thu & Lợi nhuận theo tháng</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${(v/1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: any) => formatVND(v)} />
                <Legend />
                <Bar dataKey="revenue" name="Doanh thu" fill="#f59e0b" radius={[4,4,0,0]} />
                <Bar dataKey="profit" name="Lợi nhuận" fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Đơn hàng gần đây</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {dash.recent_orders.length === 0 && <p className="text-sm text-muted-foreground">Chưa có đơn hàng</p>}
            {dash.recent_orders.map((o: any) => (
              <div key={o.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{o.customer_name}</p>
                  <p className="text-xs text-muted-foreground">{o.order_number}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{formatVND(o.total_amount)}</p>
                  <Badge className={`text-xs ${STATUS_MAP[o.status]?.color}`}>{STATUS_MAP[o.status]?.label}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {dash.low_stock_products.length > 0 && (
        <Card className="border-red-200">
          <CardHeader><CardTitle className="text-base text-red-600 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Cảnh báo tồn kho thấp</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {dash.low_stock_products.map((p: any) => (
                <div key={p.id} className="bg-red-50 rounded-lg p-3">
                  <p className="text-sm font-medium">{p.name}</p>
                  <p className="text-2xl font-bold text-red-600">{p.stock}</p>
                  <p className="text-xs text-muted-foreground">còn lại</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
