import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Eye } from "lucide-react";
import type { Order } from "@shared/schema";

export default function Orders() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: orders = [], isLoading } = useQuery<Order[]>({ queryKey: ["/api/orders"] });

  const filtered = orders.filter(o => {
    const s = search.toLowerCase();
    const matchesSearch = o.order_number.toLowerCase().includes(s) ||
      o.customer_name.toLowerCase().includes(s) ||
      o.company_name.toLowerCase().includes(s) ||
      o.service_type.toLowerCase().includes(s) ||
      o.state.toLowerCase().includes(s) ||
      (o.referral_name && o.referral_name.toLowerCase().includes(s));
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusBadge = (status: string) => {
    const map: Record<string, "default" | "secondary" | "destructive"> = {
      completed: "default", pending: "secondary", "in-progress": "secondary", cancelled: "destructive"
    };
    return map[status] || "secondary";
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold" data-testid="text-orders-title">Orders</h1>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-10" placeholder="Search orders by name, company, service, state, referral..." value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search-orders" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]" data-testid="select-order-status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No orders found</CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <Card className="hover-elevate cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm" data-testid={`text-order-number-${order.id}`}>{order.order_number}</h3>
                        <Badge variant={statusBadge(order.status)}>{order.status}</Badge>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm text-muted-foreground">{order.company_name} - {order.customer_name}</p>
                        {order.referral_name && <Badge variant="outline" className="text-xs gap-1" data-testid={`badge-referral-${order.id}`}>Ref: {order.referral_name}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{order.service_type} {order.state ? `| ${order.state}` : ""} | {new Date(order.created_at).toLocaleDateString()}</p>
                    </div>
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
