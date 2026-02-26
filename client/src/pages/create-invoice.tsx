import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import type { Customer, Service } from "@shared/schema";
import { Link } from "wouter";

interface LineItem {
  description: string;
  state: string;
  quantity: number;
  unit_price: number;
  service_id: number | null;
  includes: string[];
}

export default function CreateInvoice() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { data: customers = [] } = useQuery<Customer[]>({ queryKey: ["/api/customers"] });
  const { data: services = [] } = useQuery<Service[]>({ queryKey: ["/api/services"] });

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [items, setItems] = useState<LineItem[]>([{ description: "", state: "", quantity: 1, unit_price: 0, service_id: null, includes: [] }]);
  const [discountPercentage, setDiscountPercentage] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountNote, setDiscountNote] = useState("");
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState("");

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const discCalc = discountPercentage > 0 ? subtotal * (discountPercentage / 100) : discountAmount;
  const total = subtotal - discCalc;

  const addItem = () => setItems([...items, { description: "", state: "", quantity: 1, unit_price: 0, service_id: null, includes: [] }]);
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));

  const updateItem = (index: number, field: string, value: any) => {
    const updated = [...items];
    (updated[index] as any)[field] = value;
    setItems(updated);
  };

  const selectService = (index: number, serviceId: string) => {
    const service = services.find(s => s.id === Number(serviceId));
    if (service) {
      const totalPrice = Number(service.state_fee) + Number(service.agent_fee) + Number(service.unique_address) + Number(service.vyke_number) + Number(service.service_charges);
      const updated = [...items];
      updated[index] = {
        description: `${service.name} - ${service.category}${service.state ? ` (${service.state})` : ""}`,
        state: service.state,
        quantity: 1,
        unit_price: totalPrice,
        service_id: service.id,
        includes: service.includes || [],
      };
      setItems(updated);
    }
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCustomer) throw new Error("Select a customer");
      const invoiceItems = items.filter(i => i.description).map(item => ({
        description: item.description,
        state: item.state,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: item.quantity * item.unit_price,
        service_id: item.service_id,
        includes: item.includes || [],
      }));
      const res = await apiRequest("POST", "/api/invoices", {
        customer_id: selectedCustomer.id,
        customer_name: selectedCustomer.individual_name,
        company_name: selectedCustomer.company_name,
        customer_email: selectedCustomer.email,
        customer_phone: selectedCustomer.phone,
        subtotal,
        discount_amount: discCalc,
        discount_percentage: discountPercentage,
        discount_note: discountNote,
        total,
        notes,
        due_date: dueDate,
        items: invoiceItems,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Invoice created successfully" });
      navigate(`/invoices/${data.id}`);
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/invoices"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <h1 className="text-2xl font-bold" data-testid="text-create-invoice">Create Invoice</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle>Customer Details</CardTitle></CardHeader>
            <CardContent>
              <Select onValueChange={(val) => setSelectedCustomer(customers.find(c => c.id === Number(val)) || null)}>
                <SelectTrigger data-testid="select-customer">
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map(c => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.company_name} - {c.individual_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedCustomer && (
                <div className="mt-4 p-3 rounded-md bg-accent/50 space-y-1">
                  <p className="text-sm font-medium">{selectedCustomer.company_name}</p>
                  <p className="text-sm">{selectedCustomer.individual_name}</p>
                  <p className="text-xs text-muted-foreground">{selectedCustomer.email} | {selectedCustomer.phone}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Line Items</CardTitle>
                <Button size="sm" onClick={addItem} data-testid="button-add-item"><Plus className="h-4 w-4 mr-1" />Add Item</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="p-4 border rounded-md space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-medium text-muted-foreground">Item #{index + 1}</Label>
                    {items.length > 1 && (
                      <Button size="icon" variant="ghost" onClick={() => removeItem(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs">Select Service (optional)</Label>
                    <Select onValueChange={(val) => selectService(index, val)}>
                      <SelectTrigger><SelectValue placeholder="Choose a service..." /></SelectTrigger>
                      <SelectContent>
                        {services.map(s => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name} - {s.category} {s.state ? `(${s.state})` : ""} - ${(Number(s.state_fee) + Number(s.agent_fee) + Number(s.unique_address) + Number(s.vyke_number) + Number(s.service_charges)).toFixed(2)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Input value={item.description} onChange={(e) => updateItem(index, "description", e.target.value)} data-testid={`input-item-desc-${index}`} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs">State</Label>
                      <Input value={item.state} onChange={(e) => updateItem(index, "state", e.target.value)} />
                    </div>
                    <div>
                      <Label className="text-xs">Qty</Label>
                      <Input type="number" min={1} value={item.quantity} onChange={(e) => updateItem(index, "quantity", Number(e.target.value))} />
                    </div>
                    <div>
                      <Label className="text-xs">Unit Price ($)</Label>
                      <Input type="number" min={0} step="0.01" value={item.unit_price} onChange={(e) => updateItem(index, "unit_price", Number(e.target.value))} data-testid={`input-item-price-${index}`} />
                    </div>
                  </div>
                  {item.includes && item.includes.length > 0 && (
                    <div className="p-2 rounded bg-accent/50">
                      <Label className="text-xs text-muted-foreground">What's Included</Label>
                      <ul className="list-disc list-inside mt-1">
                        {item.includes.map((inc, i) => (
                          <li key={i} className="text-xs text-muted-foreground">{inc}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="text-sm font-medium text-right">Line Total: ${(item.quantity * item.unit_price).toFixed(2)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Discount</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Discount %</Label>
                <Input type="number" min={0} max={100} value={discountPercentage} onChange={(e) => { setDiscountPercentage(Number(e.target.value)); setDiscountAmount(0); }} data-testid="input-discount-pct" />
              </div>
              <div>
                <Label className="text-xs">Or Fixed Discount ($)</Label>
                <Input type="number" min={0} value={discountAmount} onChange={(e) => { setDiscountAmount(Number(e.target.value)); setDiscountPercentage(0); }} data-testid="input-discount-amount" />
              </div>
              <div>
                <Label className="text-xs">Discount Note</Label>
                <Input value={discountNote} onChange={(e) => setDiscountNote(e.target.value)} placeholder="e.g. Loyal customer discount" data-testid="input-discount-note" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              {discCalc > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount</span><span>-${discCalc.toFixed(2)}</span></div>}
              <div className="flex justify-between text-lg font-bold border-t pt-2"><span>Total</span><span data-testid="text-invoice-total">${total.toFixed(2)}</span></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Additional</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Due Date</Label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} data-testid="input-due-date" />
              </div>
              <div>
                <Label className="text-xs">Notes</Label>
                <textarea className="w-full rounded-md border p-2 text-sm bg-background" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} data-testid="input-invoice-notes" />
              </div>
              <Button
                className="w-full"
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending || !selectedCustomer || items.every(i => !i.description)}
                data-testid="button-generate-invoice"
              >
                {createMutation.isPending ? "Creating..." : "Generate Invoice"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
