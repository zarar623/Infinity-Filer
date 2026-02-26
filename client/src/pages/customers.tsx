import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, Eye, Trash2 } from "lucide-react";
import type { Customer } from "@shared/schema";

export default function Customers() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ company_name: "", individual_name: "", email: "", phone: "", country: "", state: "", address: "", referred_by: "", notes: "" });

  const { data: customers = [], isLoading } = useQuery<Customer[]>({ queryKey: ["/api/customers"] });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await apiRequest("POST", "/api/customers", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setOpen(false);
      setForm({ company_name: "", individual_name: "", email: "", phone: "", country: "", state: "", address: "", referred_by: "", notes: "" });
      toast({ title: "Customer created successfully" });
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/customers/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      toast({ title: "Customer deleted" });
    },
  });

  const filtered = customers.filter(c =>
    c.company_name.toLowerCase().includes(search.toLowerCase()) ||
    c.individual_name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.referred_by.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold" data-testid="text-customers-title">Customers</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-customer"><Plus className="h-4 w-4 mr-2" />Add Customer</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Add New Customer</DialogTitle></DialogHeader>
            <div className="space-y-4">
              {[
                { key: "company_name", label: "Company Name *" },
                { key: "individual_name", label: "Individual Name *" },
                { key: "email", label: "Email *" },
                { key: "phone", label: "Phone *" },
                { key: "country", label: "Country" },
                { key: "state", label: "State" },
                { key: "address", label: "Address" },
                { key: "referred_by", label: "Referred By" },
              ].map(({ key, label }) => (
                <div key={key}>
                  <Label>{label}</Label>
                  <Input
                    value={(form as any)[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    data-testid={`input-customer-${key}`}
                  />
                </div>
              ))}
              <div>
                <Label>Notes</Label>
                <textarea
                  className="w-full rounded-md border p-2 text-sm bg-background"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  data-testid="input-customer-notes"
                />
              </div>
              <Button
                onClick={() => createMutation.mutate(form)}
                disabled={createMutation.isPending || !form.company_name || !form.individual_name || !form.email || !form.phone}
                className="w-full"
                data-testid="button-save-customer"
              >
                {createMutation.isPending ? "Saving..." : "Save Customer"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-10"
          placeholder="Search customers by name, email, phone, or referral..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search-customers"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No customers found</CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((customer) => (
            <Card key={customer.id} className="hover-elevate">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm" data-testid={`text-customer-company-${customer.id}`}>{customer.company_name}</h3>
                      {customer.referred_by && <Badge variant="secondary" className="text-xs">Ref: {customer.referred_by}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">{customer.individual_name}</p>
                    <p className="text-xs text-muted-foreground">{customer.email} | {customer.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={`/customers/${customer.id}`}>
                      <Button size="icon" variant="ghost" data-testid={`button-view-customer-${customer.id}`}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => { if (confirm("Delete this customer?")) deleteMutation.mutate(customer.id); }}
                      data-testid={`button-delete-customer-${customer.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
