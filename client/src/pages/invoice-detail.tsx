import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Download, Pencil } from "lucide-react";
import type { Invoice, InvoiceItem, CompanySettings } from "@shared/schema";
import logoPath from "@assets/logo_1772131777440.png";

function esc(str: string | null | undefined): string {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function getStatusStyle(status: string) {
  switch (status) {
    case "paid": return { bg: "#dcfce7", color: "#166534", label: "PAID" };
    case "pending": return { bg: "#fef3c7", color: "#92400e", label: "PENDING" };
    case "overdue": return { bg: "#fee2e2", color: "#991b1b", label: "OVERDUE" };
    case "cancelled": return { bg: "#f3f4f6", color: "#6b7280", label: "CANCELLED" };
    default: return { bg: "#f3f4f6", color: "#6b7280", label: status.toUpperCase() };
  }
}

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

  const exportPDF = async () => {
    if (!invoice) return;

    const logoImg = document.querySelector("#invoice-logo-src") as HTMLImageElement | null;
    let logoDataUrl = "";
    if (logoImg) {
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          if (logoImg.complete && logoImg.naturalWidth > 0) { resolve(logoImg); return; }
          const fresh = new Image();
          fresh.crossOrigin = "anonymous";
          fresh.onload = () => resolve(fresh);
          fresh.onerror = reject;
          fresh.src = logoImg.src;
        });
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          logoDataUrl = canvas.toDataURL("image/png");
        }
      } catch (_) {}
    }

    const ss = getStatusStyle(invoice.status);
    const companyName = esc(settings?.company_name || "Infinity Filer");
    const companyAddr = esc(settings?.address);
    const companyPhone = esc(settings?.phone);
    const companyEmail = esc(settings?.support_email);

    const itemRows = items.map(item => {
      const includesHtml = item.includes && item.includes.length > 0
        ? `<tr><td colspan="5" style="padding:0 12px 10px 12px;border:none;">
             <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:8px 12px;font-size:11px;color:#166534;">
               <strong>What's Included:</strong> ${item.includes.map(i => esc(i)).join(" &bull; ")}
             </div>
           </td></tr>`
        : "";
      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#1f2937;">${esc(item.description)}${invoice.pkr_enabled && item.currency_tax ? ' <span style="display:inline-block;font-size:9px;padding:1px 5px;border:1px solid #a7f3d0;color:#047857;border-radius:3px;margin-left:6px;vertical-align:middle;">Tax</span>' : ''}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#6b7280;text-align:center;">${esc(item.state) || "-"}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#1f2937;text-align:center;">${item.quantity}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#1f2937;text-align:right;">$${Number(item.unit_price).toFixed(2)}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#1f2937;text-align:right;font-weight:600;">$${Number(item.total).toFixed(2)}</td>
        </tr>
        ${includesHtml}
      `;
    }).join("");

    const hasDiscount = Number(invoice.discount_amount) > 0;
    const discountLabel = Number(invoice.discount_percentage) > 0
      ? `Discount (${invoice.discount_percentage}%)`
      : "Discount";

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Invoice ${esc(invoice.invoice_number)} - ${companyName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1f2937; background: #fff; }
    .page { max-width: 800px; margin: 0 auto; padding: 48px 40px; }

    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; padding-bottom: 24px; border-bottom: 3px solid #1e3a5f; }
    .company-block { display: flex; align-items: center; gap: 14px; }
    .company-logo { width: 56px; height: 56px; border-radius: 50%; object-fit: cover; border: 2px solid #e5e7eb; }
    .company-name { font-size: 22px; font-weight: 700; color: #1e3a5f; margin-bottom: 2px; }
    .company-detail { font-size: 11px; color: #6b7280; line-height: 1.6; }

    .invoice-title-block { text-align: right; }
    .invoice-title { font-size: 32px; font-weight: 800; color: #1e3a5f; letter-spacing: 2px; margin-bottom: 6px; }
    .invoice-num { font-size: 14px; color: #374151; font-weight: 600; }
    .invoice-order { font-size: 11px; color: #9ca3af; margin-top: 2px; }
    .status-badge { display: inline-block; padding: 5px 16px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 1px; margin-top: 10px; }

    .meta-grid { display: flex; justify-content: space-between; margin-bottom: 32px; }
    .meta-col { flex: 1; }
    .meta-col.right { text-align: right; }
    .meta-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: #9ca3af; font-weight: 600; margin-bottom: 6px; }
    .meta-value { font-size: 14px; color: #1f2937; font-weight: 600; }
    .meta-sub { font-size: 12px; color: #6b7280; line-height: 1.5; }

    .date-row { font-size: 12px; color: #6b7280; margin-bottom: 3px; }
    .date-label { color: #9ca3af; font-weight: 600; }

    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    thead tr { background: #1e3a5f; }
    thead th { padding: 12px; font-size: 11px; font-weight: 600; color: #ffffff; text-transform: uppercase; letter-spacing: 0.8px; }
    thead th:first-child { text-align: left; border-radius: 6px 0 0 0; }
    thead th:last-child { border-radius: 0 6px 0 0; }

    .totals-section { display: flex; justify-content: flex-end; margin-bottom: 32px; }
    .totals-box { width: 280px; }
    .total-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 13px; color: #374151; }
    .total-row.discount { color: #16a34a; }
    .total-row.grand { border-top: 2px solid #1e3a5f; margin-top: 8px; padding-top: 12px; font-size: 18px; font-weight: 800; color: #1e3a5f; }
    .discount-note { font-size: 11px; color: #16a34a; font-style: italic; text-align: right; margin-top: -4px; margin-bottom: 4px; }

    .payment-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px; }
    .payment-title { font-size: 13px; font-weight: 700; color: #1e3a5f; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
    .payment-row { font-size: 12px; color: #475569; line-height: 1.8; }
    .payment-label { font-weight: 600; color: #64748b; display: inline-block; width: 130px; }

    .notes-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; margin-bottom: 24px; }
    .notes-title { font-size: 12px; font-weight: 700; color: #92400e; margin-bottom: 6px; }
    .notes-text { font-size: 12px; color: #78716c; line-height: 1.5; }

    .footer { text-align: center; padding-top: 24px; border-top: 1px solid #e5e7eb; }
    .footer-thanks { font-size: 16px; font-weight: 700; color: #1e3a5f; margin-bottom: 6px; }
    .footer-info { font-size: 11px; color: #9ca3af; }

    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .page { padding: 24px 32px; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div class="company-block">
        ${logoDataUrl ? `<img src="${logoDataUrl}" class="company-logo" />` : ""}
        <div>
          <div class="company-name">${companyName}</div>
          <div class="company-detail">${companyAddr}</div>
          <div class="company-detail">${companyPhone}${companyEmail ? ` | ${companyEmail}` : ""}</div>
        </div>
      </div>
      <div class="invoice-title-block">
        <div class="invoice-title">INVOICE</div>
        <div class="invoice-num">${esc(invoice.invoice_number)}</div>
        <div class="invoice-order">Order: ${esc(invoice.order_number)}</div>
        <div class="status-badge" style="background:${ss.bg};color:${ss.color};">${ss.label}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-col">
        <div class="meta-label">Bill To</div>
        <div class="meta-value">${esc(invoice.company_name)}</div>
        <div class="meta-sub">${esc(invoice.customer_name)}</div>
        <div class="meta-sub">${esc(invoice.customer_email)}</div>
        <div class="meta-sub">${esc(invoice.customer_phone)}</div>
      </div>
      <div class="meta-col right">
        <div class="date-row"><span class="date-label">Invoice Date:</span> ${new Date(invoice.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
        ${invoice.due_date ? `<div class="date-row"><span class="date-label">Due Date:</span> ${invoice.due_date}</div>` : ""}
        <div class="date-row" style="margin-top:8px;"><span class="date-label">Status:</span> <span style="background:${ss.bg};color:${ss.color};padding:2px 10px;border-radius:10px;font-size:11px;font-weight:700;">${ss.label}</span></div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="text-align:left;">Description</th>
          <th style="text-align:center;">State</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Unit Price</th>
          <th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <div class="totals-section">
      <div class="totals-box">
        <div class="total-row"><span>Subtotal</span><span>$${Number(invoice.subtotal).toFixed(2)}</span></div>
        ${hasDiscount ? `<div class="total-row discount"><span>${discountLabel}</span><span>-$${Number(invoice.discount_amount).toFixed(2)}</span></div>` : ""}
        ${invoice.discount_note ? `<div class="discount-note">${esc(invoice.discount_note)}</div>` : ""}
        <div class="total-row grand"><span>Total Due</span><span>$${Number(invoice.total).toFixed(2)}</span></div>
      </div>
    </div>

    ${invoice.pkr_enabled && Number(invoice.pkr_rate) > 0 ? (() => {
      const fmtPkr = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const taxedCount = items.filter(i => i.currency_tax && Number(i.unit_price) > 0).length;
      const totalCount = items.filter(i => Number(i.unit_price) > 0).length;
      return `
    <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:20px;margin-bottom:24px;">
      <div style="font-size:13px;font-weight:700;color:#065f46;margin-bottom:12px;text-transform:uppercase;letter-spacing:0.5px;">Payment in PKR</div>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:#475569;line-height:2;">
        <span>USD $${Number(invoice.total).toFixed(2)} x ${Number(invoice.pkr_rate).toFixed(2)}</span>
        <span style="font-weight:600;">PKR ${fmtPkr(Number(invoice.pkr_amount))}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:#475569;line-height:2;">
        <span>Currency Conversion Tax (${Number(invoice.pkr_tax_rate)}%) <span style="font-size:10px;">(${taxedCount}/${totalCount} items)</span></span>
        <span style="font-weight:600;">PKR ${fmtPkr(Number(invoice.pkr_tax_amount))}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:800;color:#065f46;border-top:2px solid #a7f3d0;margin-top:8px;padding-top:10px;">
        <span>Total Payable in PKR</span>
        <span>PKR ${fmtPkr(Number(invoice.pkr_total))}</span>
      </div>
      <div style="font-size:10px;color:#6b7280;margin-top:8px;">Exchange rate: 1 USD = ${Number(invoice.pkr_rate).toFixed(2)} PKR (at time of invoice)</div>
    </div>`;
    })() : ""}

    ${settings ? `
    <div class="payment-box">
      <div class="payment-title">Payment Information</div>
      <div class="payment-row"><span class="payment-label">Bank Name:</span> ${esc(settings.bank_name)}</div>
      <div class="payment-row"><span class="payment-label">Account Holder:</span> ${esc(settings.account_holder)}</div>
      <div class="payment-row"><span class="payment-label">Account Number:</span> ${esc(settings.account_number)}</div>
      <div class="payment-row"><span class="payment-label">IBAN:</span> ${esc(settings.iban)}</div>
    </div>
    ` : ""}

    ${invoice.notes ? `
    <div class="notes-box">
      <div class="notes-title">Notes</div>
      <div class="notes-text">${esc(invoice.notes)}</div>
    </div>
    ` : ""}

    <div class="footer">
      <div class="footer-thanks">Thank you for your business!</div>
      <div class="footer-info">${companyName} | ${companyEmail} | ${companyPhone}</div>
    </div>
  </div>
</body>
</html>`;

    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.onload = () => w.print();
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-64" /></div>;
  if (!invoice) return <div className="p-6">Invoice not found</div>;

  const ss = getStatusStyle(invoice.status);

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
          <Link href={`/invoices/${id}/edit`}><Button variant="outline"><Pencil className="h-4 w-4 mr-2" />Edit Invoice</Button></Link>
          <Button variant="secondary" onClick={exportPDF} data-testid="button-export-pdf"><Download className="h-4 w-4 mr-2" />Export PDF</Button>
        </div>
      </div>

      <img
        id="invoice-logo-src"
        src={logoPath}
        alt=""
        crossOrigin="anonymous"
        className="hidden"
      />

      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <img src={logoPath} alt="Infinity Filer" className="h-14 w-14 rounded-full border-2 border-muted" />
              <div>
                <h2 className="text-xl font-bold text-primary">{settings?.company_name || "Infinity Filer"}</h2>
                <p className="text-xs text-muted-foreground">{settings?.address}</p>
                <p className="text-xs text-muted-foreground">{settings?.phone} | {settings?.support_email}</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-3xl font-extrabold tracking-wider text-primary">INVOICE</h2>
              <p className="text-sm font-semibold text-foreground mt-1">{invoice.invoice_number}</p>
              <p className="text-xs text-muted-foreground">Order: {invoice.order_number}</p>
              <span
                className="inline-block mt-2 px-4 py-1 rounded-full text-xs font-bold"
                style={{ backgroundColor: ss.bg, color: ss.color }}
                data-testid="badge-invoice-status"
              >
                {ss.label}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1">Bill To</p>
              <p className="font-semibold text-foreground">{invoice.company_name}</p>
              <p className="text-sm text-foreground">{invoice.customer_name}</p>
              <p className="text-sm text-muted-foreground">{invoice.customer_email}</p>
              <p className="text-sm text-muted-foreground">{invoice.customer_phone}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Invoice Date:</span> {new Date(invoice.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
              {invoice.due_date && <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Due Date:</span> {invoice.due_date}</p>}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-primary text-primary-foreground">
                  <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider rounded-tl-md">Description</th>
                  <th className="text-center p-3 text-xs font-semibold uppercase tracking-wider">State</th>
                  <th className="text-center p-3 text-xs font-semibold uppercase tracking-wider">Qty</th>
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider">Unit Price</th>
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider rounded-tr-md">Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <span>{item.description}</span>
                        {invoice.pkr_enabled && item.currency_tax && (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-emerald-300 text-emerald-700 dark:text-emerald-400 shrink-0">Tax</Badge>
                        )}
                      </div>
                      {item.includes && item.includes.length > 0 && (
                        <div className="mt-1.5 p-2 rounded-md bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 text-xs text-green-800 dark:text-green-300">
                          <span className="font-semibold">Includes:</span> {item.includes.join(" | ")}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-center text-muted-foreground">{item.state || "-"}</td>
                    <td className="p-3 text-center">{item.quantity}</td>
                    <td className="p-3 text-right">${Number(item.unit_price).toFixed(2)}</td>
                    <td className="p-3 text-right font-semibold">${Number(item.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <div className="w-72 space-y-2">
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>${Number(invoice.subtotal).toFixed(2)}</span></div>
              {Number(invoice.discount_amount) > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount {Number(invoice.discount_percentage) > 0 ? `(${invoice.discount_percentage}%)` : ""}</span>
                  <span>-${Number(invoice.discount_amount).toFixed(2)}</span>
                </div>
              )}
              {invoice.discount_note && <p className="text-xs text-green-600 italic text-right">{invoice.discount_note}</p>}
              <div className="flex justify-between text-xl font-extrabold border-t-2 border-primary pt-3 mt-2"><span>Total Due</span><span>${Number(invoice.total).toFixed(2)}</span></div>
            </div>
          </div>

          {invoice.pkr_enabled && Number(invoice.pkr_rate) > 0 && (() => {
            const fmtPkr = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const taxedCount = items.filter(i => i.currency_tax && Number(i.unit_price) > 0).length;
            const totalCount = items.filter(i => Number(i.unit_price) > 0).length;
            return (
              <div className="p-5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300" data-testid="text-pkr-title">Payment in PKR</h4>
                <div className="space-y-2">
                  <div className="grid grid-cols-[1fr_auto] gap-2 text-sm">
                    <span className="text-muted-foreground">USD ${Number(invoice.total).toFixed(2)} x {Number(invoice.pkr_rate).toFixed(2)}</span>
                    <span className="font-medium text-right" data-testid="text-pkr-converted">PKR {fmtPkr(Number(invoice.pkr_amount))}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] gap-2 text-sm">
                    <span className="text-muted-foreground">
                      Currency Conversion Tax ({Number(invoice.pkr_tax_rate)}%)
                      <span className="text-[10px] ml-1">({taxedCount}/{totalCount} items)</span>
                    </span>
                    <span className="font-medium text-right" data-testid="text-pkr-tax">PKR {fmtPkr(Number(invoice.pkr_tax_amount))}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] gap-2 text-base font-bold border-t border-emerald-300 dark:border-emerald-700 pt-2">
                    <span className="text-emerald-800 dark:text-emerald-300">Total Payable in PKR</span>
                    <span className="text-emerald-800 dark:text-emerald-300 text-right" data-testid="text-pkr-total">PKR {fmtPkr(Number(invoice.pkr_total))}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1" data-testid="text-pkr-rate-info">
                    Exchange rate: 1 USD = {Number(invoice.pkr_rate).toFixed(2)} PKR (at time of invoice)
                  </p>
                </div>
              </div>
            );
          })()}

          {settings && (
            <div className="p-5 rounded-lg bg-accent/40 border space-y-1">
              <h4 className="text-sm font-bold uppercase tracking-wide text-primary">Payment Information</h4>
              <div className="grid grid-cols-[130px_1fr] gap-y-1 text-sm mt-2">
                <span className="text-muted-foreground font-medium">Bank Name:</span><span>{settings.bank_name}</span>
                <span className="text-muted-foreground font-medium">Account Holder:</span><span>{settings.account_holder}</span>
                <span className="text-muted-foreground font-medium">Account Number:</span><span>{settings.account_number}</span>
                <span className="text-muted-foreground font-medium">IBAN:</span><span>{settings.iban}</span>
              </div>
            </div>
          )}

          {invoice.notes && (
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-1">Notes</h4>
              <p className="text-sm text-amber-700 dark:text-amber-400">{invoice.notes}</p>
            </div>
          )}

          <div className="text-center border-t pt-5">
            <p className="text-base font-bold text-primary">Thank you for your business!</p>
            <p className="text-xs text-muted-foreground mt-1">{settings?.company_name || "Infinity Filer"} | {settings?.support_email} | {settings?.phone}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
