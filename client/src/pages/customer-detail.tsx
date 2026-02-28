import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Mail, Phone, MapPin, Pencil } from "lucide-react";
import type { Customer, Order, Invoice } from "@shared/schema";
import CustomerFormFields from "@/components/customer-form-fields";

export default function CustomerDetail() {
  const [, params] = useRoute("/customers/:id");
  const id = Number(params?.id);
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    company_name: "", individual_name: "", email: "", phone: "",
    country: "", state_province: "", residential_address: "",
    referred_by: "", notes: ""
  });

  const { data: customer, isLoading } = useQuery<Customer>({ queryKey: [`/api/customers/${id}`], enabled: !!id });
  const { data: orders = [] } = useQuery<Order[]>({ queryKey: ["/api/orders"] });
  const { data: invoices = [] } = useQuery<Invoice[]>({ queryKey: ["/api/invoices"] });

  const customerOrders = orders.filter(o => o.customer_id === id);
  const customerInvoices = invoices.filter(i => i.customer_id === id);

  const updateMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      const res = await apiRequest("PATCH", `/api/customers/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/customers/${id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      setEditOpen(false);
      toast({ title: "Customer updated successfully" });
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const openEditDialog = () => {
    if (customer) {
      setEditForm({
        company_name: customer.company_name || "",
        individual_name: customer.individual_name || "",
        email: customer.email || "",
        phone: customer.phone || "",
        country: customer.country || "",
        state_province: customer.state_province || "",
        residential_address: customer.residential_address || "",
        referred_by: customer.referred_by || "",
        notes: customer.notes || "",
      });
      setEditOpen(true);
    }
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-64" /></div>;
  if (!customer) return <div className="p-6">Customer not found</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/customers"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <h1 className="text-2xl font-bold" data-testid="text-customer-name">{customer.company_name || customer.individual_name}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Customer Info</CardTitle>
              <Button variant="ghost" size="sm" onClick={openEditDialog}>
                <Pencil className="h-4 w-4 mr-1" />Edit
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {customer.company_name && <div><p className="text-xs text-muted-foreground">Company Name</p><p className="text-sm font-medium">{customer.company_name}</p></div>}
            <div><p className="text-xs text-muted-foreground">Individual Name</p><p className="text-sm font-medium">{customer.individual_name}</p></div>
            <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /><p className="text-sm">{customer.email}</p></div>
            <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /><p className="text-sm">{customer.phone}</p></div>
            {customer.residential_address && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /><p className="text-sm">{customer.residential_address}</p></div>}
            {customer.state_province && <div><p className="text-xs text-muted-foreground">State/Province</p><p className="text-sm">{customer.state_province}</p></div>}
            {customer.country && <div><p className="text-xs text-muted-foreground">Country</p><p className="text-sm">{customer.country}</p></div>}
            {customer.referred_by && <div><p className="text-xs text-muted-foreground">Referred By</p><Badge variant="secondary">{customer.referred_by}</Badge></div>}
            {customer.notes && <div><p className="text-xs text-muted-foreground">Notes</p><p className="text-sm">{customer.notes}</p></div>}
            <div><p className="text-xs text-muted-foreground">Customer Since</p><p className="text-sm">{new Date(customer.created_at).toLocaleDateString()}</p></div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-lg">Orders ({customerOrders.length})</CardTitle></CardHeader>
            <CardContent>
              {customerOrders.length > 0 ? (
                <div className="space-y-2">
                  {customerOrders.map(order => (
                    <Link key={order.id} href={`/orders/${order.id}`}>
                      <div className="flex items-center justify-between gap-2 p-3 rounded-md bg-accent/50 hover-elevate cursor-pointer">
                        <div>
                          <p className="text-sm font-medium">{order.order_number}</p>
                          <p className="text-xs text-muted-foreground">{order.service_type} - {order.state}</p>
                        </div>
                        <Badge variant={order.status === "completed" ? "default" : "secondary"}>{order.status}</Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : <p className="text-sm text-muted-foreground">No orders yet</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg">Invoices ({customerInvoices.length})</CardTitle></CardHeader>
            <CardContent>
              {customerInvoices.length > 0 ? (
                <div className="space-y-2">
                  {customerInvoices.map(inv => (
                    <Link key={inv.id} href={`/invoices/${inv.id}`}>
                      <div className="flex items-center justify-between gap-2 p-3 rounded-md bg-accent/50 hover-elevate cursor-pointer">
                        <div>
                          <p className="text-sm font-medium">{inv.invoice_number}</p>
                          <p className="text-xs text-muted-foreground">{new Date(inv.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">${Number(inv.total).toLocaleString()}</p>
                          <Badge variant={inv.status === "paid" ? "default" : "secondary"}>{inv.status}</Badge>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : <p className="text-sm text-muted-foreground">No invoices yet</p>}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Customer</DialogTitle></DialogHeader>
          <CustomerFormFields form={editForm} onChange={setEditForm} testIdPrefix="edit-customer" />
          <Button
            onClick={() => updateMutation.mutate(editForm)}
            disabled={updateMutation.isPending || !editForm.individual_name || !editForm.email || !editForm.phone}
            className="w-full"
          >
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
