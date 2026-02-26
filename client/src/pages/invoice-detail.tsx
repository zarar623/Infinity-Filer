import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Download } from "lucide-react";
import type { Invoice, InvoiceItem, CompanySettings } from "@shared/schema";
import logoPath from "@assets/logo_1772131777440.png";

export default function InvoiceDetail() {
  const [, params] = useRoute("/invoices/:id");
  const id = Number(params?.id);
  const { toast } = useToast();

  const { data: invoice, isLoading } = useQuery<Invoice>({ queryKey: [`/api/invoices/${id}`], enabled: !!id });
  const { data: items = [] } = useQuery<InvoiceItem[]>({ queryKey: [`/api/invoices/${id}/items`], enabled: !!id });
  const { data: settings } = useQuery<CompanySettings>({ queryKey: ["/api/settings"] });

  const updateMutation = useMutation({
    mutationFn: async (status: string) => {
      await apiRequest("PATCH", `/api/invoices/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/invoices/${id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Invoice updated" });
    },
  });

  const exportPDF = () => {
    const printContent = document.getElementById("invoice-print");
    if (!printContent) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><title>Invoice ${invoice?.invoice_number}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; }
        .logo { height: 60px; }
        .invoice-title { font-size: 28px; font-weight: bold; color: #1a1a1a; }
        .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
        .section { margin-bottom: 10px; }
        .section-title { font-size: 11px; color: #888; text-transform: uppercase; margin-bottom: 4px; }
        .section-value { font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th { background: #f5f5f5; padding: 10px; text-align: left; font-size: 12px; border-bottom: 2px solid #ddd; }
        td { padding: 10px; border-bottom: 1px solid #eee; font-size: 13px; }
        .totals { text-align: right; margin-top: 20px; }
        .total-row { display: flex; justify-content: flex-end; gap: 40px; padding: 5px 0; }
        .grand-total { font-size: 18px; font-weight: bold; border-top: 2px solid #333; padding-top: 10px; margin-top: 10px; }
        .discount { color: #16a34a; }
        .payment-note { margin-top: 30px; padding: 15px; background: #f8f8f8; border-radius: 6px; }
        .payment-note h4 { margin: 0 0 8px 0; font-size: 13px; }
        .payment-note p { margin: 2px 0; font-size: 12px; color: #555; }
        .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #999; }
        .status { display: inline-block; padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; }
        .status-paid { background: #dcfce7; color: #166534; }
        .status-pending { background: #fef3c7; color: #92400e; }
        @media print { body { padding: 20px; } }
      </style></head><body>${printContent.innerHTML}</body></html>`);
    w.document.close();
    w.print();
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-64" /></div>;
  if (!invoice) return <div className="p-6">Invoice not found</div>;

  const statusClass = invoice.status === "paid" ? "status-paid" : "status-pending";

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/invoices"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
          <h1 className="text-2xl font-bold" data-testid="text-invoice-detail-number">{invoice.invoice_number}</h1>
          <Badge variant={invoice.status === "paid" ? "default" : "secondary"}>{invoice.status}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Select value={invoice.status} onValueChange={(val) => updateMutation.mutate(val)}>
            <SelectTrigger className="w-[140px]" data-testid="select-update-status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="secondary" onClick={exportPDF} data-testid="button-export-pdf"><Download className="h-4 w-4 mr-2" />Export PDF</Button>
        </div>
      </div>

      <div id="invoice-print">
        <Card>
          <CardContent className="p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <img src={logoPath} alt="Infinity Filer" className="h-12 w-12 rounded-full" />
                <div>
                  <h2 className="text-xl font-bold">{settings?.company_name || "Infinity Filer"}</h2>
                  <p className="text-xs text-muted-foreground">{settings?.address}</p>
                  <p className="text-xs text-muted-foreground">{settings?.phone} | {settings?.support_email}</p>
                </div>
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-bold">INVOICE</h2>
                <p className="text-sm text-muted-foreground">{invoice.invoice_number}</p>
                <p className="text-xs text-muted-foreground">Order: {invoice.order_number}</p>
                <span className={`status ${statusClass}`}>{invoice.status.toUpperCase()}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-muted-foreground uppercase mb-1">Bill To</p>
                <p className="font-semibold">{invoice.company_name}</p>
                <p className="text-sm">{invoice.customer_name}</p>
                <p className="text-sm text-muted-foreground">{invoice.customer_email}</p>
                <p className="text-sm text-muted-foreground">{invoice.customer_phone}</p>
              </div>
              <div className="text-right">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Date: {new Date(invoice.created_at).toLocaleDateString()}</p>
                  {invoice.due_date && <p className="text-xs text-muted-foreground">Due: {invoice.due_date}</p>}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2">
                    <th className="text-left p-2 text-xs text-muted-foreground">Description</th>
                    <th className="text-left p-2 text-xs text-muted-foreground">State</th>
                    <th className="text-right p-2 text-xs text-muted-foreground">Qty</th>
                    <th className="text-right p-2 text-xs text-muted-foreground">Unit Price</th>
                    <th className="text-right p-2 text-xs text-muted-foreground">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <>
                      <tr key={item.id} className="border-b">
                        <td className="p-2">{item.description}</td>
                        <td className="p-2">{item.state}</td>
                        <td className="p-2 text-right">{item.quantity}</td>
                        <td className="p-2 text-right">${Number(item.unit_price).toFixed(2)}</td>
                        <td className="p-2 text-right">${Number(item.total).toFixed(2)}</td>
                      </tr>
                      {item.includes && item.includes.length > 0 && (
                        <tr key={`${item.id}-inc`}>
                          <td colSpan={5} className="px-2 pb-2">
                            <div className="p-2 rounded bg-accent/30 text-xs">
                              <span className="font-medium text-muted-foreground">What's Included: </span>
                              {item.includes.join(" | ")}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <div className="w-64 space-y-2">
                <div className="flex justify-between text-sm"><span>Subtotal</span><span>${Number(invoice.subtotal).toFixed(2)}</span></div>
                {Number(invoice.discount_amount) > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount {Number(invoice.discount_percentage) > 0 ? `(${invoice.discount_percentage}%)` : ""}</span>
                    <span>-${Number(invoice.discount_amount).toFixed(2)}</span>
                  </div>
                )}
                {invoice.discount_note && <p className="text-xs text-green-600 italic">{invoice.discount_note}</p>}
                <div className="flex justify-between text-lg font-bold border-t pt-2"><span>Total</span><span>${Number(invoice.total).toFixed(2)}</span></div>
              </div>
            </div>

            {settings && (
              <div className="p-4 rounded-md bg-accent/30 space-y-1">
                <h4 className="text-sm font-semibold">Payment Method</h4>
                <p className="text-xs text-muted-foreground">Bank: {settings.bank_name}</p>
                <p className="text-xs text-muted-foreground">Account Holder: {settings.account_holder}</p>
                <p className="text-xs text-muted-foreground">Account Number: {settings.account_number}</p>
                <p className="text-xs text-muted-foreground">IBAN: {settings.iban}</p>
              </div>
            )}

            {invoice.notes && (
              <div className="p-3 rounded-md bg-accent/20">
                <p className="text-xs text-muted-foreground">Notes: {invoice.notes}</p>
              </div>
            )}

            <div className="text-center text-xs text-muted-foreground border-t pt-4">
              <p>Thank you for your business!</p>
              <p>{settings?.company_name || "Infinity Filer"} | {settings?.support_email} | {settings?.phone}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
