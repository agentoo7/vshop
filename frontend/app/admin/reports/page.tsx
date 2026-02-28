"use client";
import { useEffect, useState } from "react";
import { api, formatVND } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const MONTHS = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];

export default function ReportsPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear.toString());
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    api.get(`/reports/monthly?year=${year}`).then((r) =>
      setData(r.data.map((m: any) => ({ ...m, name: MONTHS[m.month - 1] })))
    );
  }, [year]);

  const totalRevenue = data.reduce((s, m) => s + m.revenue, 0);
  const totalProfit = data.reduce((s, m) => s + m.profit, 0);
  const totalOrders = data.reduce((s, m) => s + m.order_count, 0);
  const margin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Báo cáo</h1>
        <Select value={year} onValueChange={setYear}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
              <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Tổng doanh thu", value: formatVND(totalRevenue), color: "text-blue-600" },
          { label: "Tổng lợi nhuận", value: formatVND(totalProfit), color: "text-green-600" },
          { label: "Biên lợi nhuận", value: `${margin}%`, color: "text-amber-600" },
          { label: "Tổng đơn hàng", value: totalOrders, color: "text-purple-600" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Doanh thu & Lợi nhuận {year}</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => formatVND(v)} />
              <Legend />
              <Bar dataKey="revenue" name="Doanh thu" fill="#f59e0b" radius={[4,4,0,0]} />
              <Bar dataKey="profit" name="Lợi nhuận" fill="#10b981" radius={[4,4,0,0]} />
              <Bar dataKey="cost" name="Chi phí" fill="#f87171" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Chi tiết theo tháng</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-3">Tháng</th>
                  <th className="text-right p-3">Đơn hàng</th>
                  <th className="text-right p-3">Doanh thu</th>
                  <th className="text-right p-3">Chi phí</th>
                  <th className="text-right p-3">Lợi nhuận</th>
                  <th className="text-right p-3">Biên LN</th>
                </tr>
              </thead>
              <tbody>
                {data.map((m) => (
                  <tr key={m.month} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">Tháng {m.month}</td>
                    <td className="p-3 text-right">{m.order_count}</td>
                    <td className="p-3 text-right">{formatVND(m.revenue)}</td>
                    <td className="p-3 text-right text-red-500">{formatVND(m.cost)}</td>
                    <td className="p-3 text-right font-medium text-green-600">{formatVND(m.profit)}</td>
                    <td className="p-3 text-right text-muted-foreground">
                      {m.revenue > 0 ? `${((m.profit / m.revenue) * 100).toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
