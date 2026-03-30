"use client";
import { useEffect, useState } from "react";
import { api, formatVND, STATUS_MAP } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Eye, FileDown } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const load = () => {
    const params = new URLSearchParams({ limit: "100" });
    if (search) params.append("search", search);
    if (statusFilter !== "all") params.append("status", statusFilter);
    api.get(`/orders?${params}`).then((r) => setOrders(r.data));
  };

  useEffect(() => { load(); }, [search, statusFilter]);

  const handleExportPDF = async () => {
    if (orders.length === 0) { toast.error("Không có đơn hàng để xuất"); return; }
    const toastId = toast.loading("Đang tạo PDF...");
    try {
      const token = localStorage.getItem("token");
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (search) params.append("search", search);
      const res = await fetch(`${apiUrl}/orders/export/pdf?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `don-hang-${format(new Date(), "yyyyMMdd-HHmm")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.dismiss(toastId);
      toast.success(`Đã xuất ${orders.length} đơn hàng ra PDF!`);
    } catch (e: any) {
      toast.dismiss(toastId);
      toast.error(`Lỗi xuất PDF: ${e?.message}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Đơn hàng</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPDF} className="border-amber-500 text-amber-700 hover:bg-amber-50">
            <FileDown className="w-4 h-4 mr-1.5" /> Xuất PDF
          </Button>
          <Link href="/admin/orders/new">
            <Button className="bg-amber-600 hover:bg-amber-700"><Plus className="w-4 h-4 mr-1" /> Tạo đơn</Button>
          </Link>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Tìm theo tên, SĐT, mã đơn..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {Object.entries(STATUS_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left p-3">Mã đơn</th>
                <th className="text-left p-3">Khách hàng</th>
                <th className="text-left p-3 hidden md:table-cell">Ngày tạo</th>
                <th className="text-right p-3">Tổng tiền</th>
                <th className="text-center p-3">Trạng thái</th>
                <th className="text-center p-3"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b hover:bg-gray-50">
                  <td className="p-3 font-mono text-xs font-medium">{o.order_number}</td>
                  <td className="p-3">
                    <div className="font-medium">{o.customer_name}</div>
                    {o.customer_phone && <div className="text-xs text-muted-foreground">{o.customer_phone}</div>}
                  </td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground text-xs">
                    {format(new Date(o.created_at), "dd/MM/yyyy HH:mm")}
                  </td>
                  <td className="p-3 text-right font-medium text-amber-700">{formatVND(o.total_amount)}</td>
                  <td className="p-3 text-center">
                    <Badge className={`text-xs ${STATUS_MAP[o.status]?.color}`}>{STATUS_MAP[o.status]?.label}</Badge>
                  </td>
                  <td className="p-3 text-center">
                    <Link href={`/admin/orders/${o.id}`}>
                      <Button variant="ghost" size="icon"><Eye className="w-4 h-4" /></Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && <p className="text-center py-8 text-muted-foreground">Chưa có đơn hàng nào</p>}

        </div>
      </Card>

      {orders.length > 0 && (
        <p className="text-xs text-muted-foreground text-right">
          {orders.length} đơn hàng · Tổng: <span className="font-medium text-amber-700">{formatVND(orders.reduce((s, o) => s + o.total_amount, 0))}</span>
        </p>
      )}
    </div>
  );
}
