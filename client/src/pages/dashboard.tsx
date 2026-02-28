import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Users, ShoppingCart, FileText, DollarSign, Bell, Clock, ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";
import { useState } from "react";

function StatusBadge({ status, type }: { status: string; type: "order" | "invoice" }) {
  if (type === "order") {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      completed: "default",
      "in-progress": "outline",
      pending: "secondary",
      cancelled: "destructive",
    };
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
  }
  const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    paid: "default",
    pending: "secondary",
    overdue: "destructive",
    cancelled: "outline",
  };
  return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<any>({ queryKey: ["/api/dashboard"] });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard/refresh", { method: "POST" });
      if (!res.ok) throw new Error("Refresh failed");
      const data = await res.json();
      queryClient.setQueryData(["/api/dashboard"], data.stats);
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({
        title: "Database Refreshed",
        description: data.overdueCount > 0
          ? `${data.overdueCount} invoice(s) marked as overdue`
          : "All data is up to date",
      });
    } catch {
      toast({ title: "Refresh Failed", description: "Could not refresh data", variant: "destructive" });
    } finally {
      setRefreshing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-20" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    { title: "Total Customers", value: stats?.totalCustomers || 0, icon: Users, color: "text-blue-500", href: "/customers" },
    { title: "Total Orders", value: stats?.totalOrders || 0, icon: ShoppingCart, color: "text-green-500", href: "/orders" },
    { title: "Pending Orders", value: stats?.pendingOrders || 0, icon: Clock, color: "text-orange-500", href: "/orders" },
    { title: "Completed Orders", value: stats?.completedOrders || 0, icon: CheckCircle2, color: "text-emerald-500", href: "/orders" },
    { title: "Pending Invoices", value: stats?.pendingInvoices || 0, icon: FileText, color: "text-purple-500", href: "/invoices" },
    { title: "Total Revenue", value: `$${(stats?.totalRevenue || 0).toLocaleString()}`, icon: DollarSign, color: "text-emerald-600", href: "/invoices" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing..." : "Refresh Database"}
          </Button>
          <Badge variant="secondary" data-testid="badge-welcome">Welcome to Infinity Filer</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <Link key={card.title} href={card.href}>
            <Card className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 group" data-testid={`card-${card.title.toLowerCase().replace(/\s/g, '-')}`}>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </CardHeader>
              <CardContent>
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-bold" data-testid={`stat-${card.title.toLowerCase().replace(/\s/g, '-')}`}>
                    {card.value}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recent Orders</CardTitle>
            <Link href="/orders">
              <span className="text-xs text-primary cursor-pointer hover:underline flex items-center gap-1" data-testid="link-view-all-orders">
                View All <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          </CardHeader>
          <CardContent>
            {stats?.recentOrders?.length > 0 ? (
              <div className="space-y-2">
                {stats.recentOrders.map((order: any) => (
                  <Link key={order.id} href={`/orders/${order.id}`}>
                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 cursor-pointer transition-colors" data-testid={`order-row-${order.id}`}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground">{order.order_number}</span>
                          <span className="text-xs text-muted-foreground">{order.service_type}{order.state ? ` - ${order.state}` : ""}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-sm text-foreground">{order.company_name}</span>
                          {order.customer_name && order.customer_name !== order.company_name && (
                            <span className="text-xs text-muted-foreground">({order.customer_name})</span>
                          )}
                          {order.referral_name && (
                            <Badge variant="outline" className="text-[10px] h-4">Ref: {order.referral_name}</Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                      </div>
                      <StatusBadge status={order.status} type="order" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No recent orders</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recent Invoices</CardTitle>
            <Link href="/invoices">
              <span className="text-xs text-primary cursor-pointer hover:underline flex items-center gap-1" data-testid="link-view-all-invoices">
                View All <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          </CardHeader>
          <CardContent>
            {stats?.recentInvoices?.length > 0 ? (
              <div className="space-y-2">
                {stats.recentInvoices.map((inv: any) => (
                  <Link key={inv.id} href={`/invoices/${inv.id}`}>
                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 cursor-pointer transition-colors" data-testid={`invoice-row-${inv.id}`}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground">{inv.invoice_number}</span>
                          <span className="text-sm font-bold text-foreground">${Number(inv.total).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-sm text-foreground">{inv.company_name}</span>
                          {inv.customer_name && inv.customer_name !== inv.company_name && (
                            <span className="text-xs text-muted-foreground">({inv.customer_name})</span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(inv.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                      </div>
                      <StatusBadge status={inv.status} type="invoice" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No recent invoices</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
