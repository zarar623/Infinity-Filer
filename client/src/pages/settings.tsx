import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Save, Building2, CreditCard } from "lucide-react";
import type { CompanySettings } from "@shared/schema";

export default function GeneralSettings() {
  const { toast } = useToast();
  const { data: settings, isLoading } = useQuery<CompanySettings>({ queryKey: ["/api/settings"] });

  const [form, setForm] = useState({
    company_name: "Infinity Filer",
    address: "",
    phone: "",
    whatsapp: "",
    support_email: "",
    bank_name: "Meezan Bank",
    account_holder: "Infinity Filer",
    account_number: "",
    iban: "PK45MEZN0000300108188443",
    logo_url: "",
  });

  useEffect(() => {
    if (settings) {
      setForm({
        company_name: settings.company_name || "Infinity Filer",
        address: settings.address || "",
        phone: settings.phone || "",
        whatsapp: settings.whatsapp || "",
        support_email: settings.support_email || "",
        bank_name: settings.bank_name || "Meezan Bank",
        account_holder: settings.account_holder || "Infinity Filer",
        account_number: settings.account_number || "",
        iban: settings.iban || "PK45MEZN0000300108188443",
        logo_url: settings.logo_url || "",
      });
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", "/api/settings", form);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({ title: "Settings saved successfully" });
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="p-6 space-y-6"><h1 className="text-2xl font-bold">Settings</h1><Skeleton className="h-64" /></div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold" data-testid="text-settings-title">General Settings</h1>
        <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} data-testid="button-save-settings">
          <Save className="h-4 w-4 mr-2" />
          {updateMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2"><Building2 className="h-5 w-5" />Company Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Company Name</Label><Input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} data-testid="input-company-name" /></div>
            <div><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} data-testid="input-company-address" /></div>
            <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} data-testid="input-company-phone" /></div>
            <div><Label>WhatsApp</Label><Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} data-testid="input-company-whatsapp" /></div>
            <div><Label>Support Email</Label><Input type="email" value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} data-testid="input-company-email" /></div>
            <div><Label>Logo URL</Label><Input value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." data-testid="input-company-logo" /></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2"><CreditCard className="h-5 w-5" />Payment / Bank Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Bank Name</Label><Input value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} data-testid="input-bank-name" /></div>
            <div><Label>Account Holder</Label><Input value={form.account_holder} onChange={(e) => setForm({ ...form, account_holder: e.target.value })} data-testid="input-account-holder" /></div>
            <div><Label>Account Number</Label><Input value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value })} data-testid="input-account-number" /></div>
            <div><Label>IBAN</Label><Input value={form.iban} onChange={(e) => setForm({ ...form, iban: e.target.value })} data-testid="input-iban" /></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">Preview</CardTitle></CardHeader>
        <CardContent>
          <div className="p-4 rounded-md bg-accent/30 space-y-2">
            <h3 className="font-bold text-lg">{form.company_name}</h3>
            <p className="text-sm text-muted-foreground">{form.address}</p>
            <p className="text-sm text-muted-foreground">Phone: {form.phone} | WhatsApp: {form.whatsapp}</p>
            <p className="text-sm text-muted-foreground">Email: {form.support_email}</p>
            <div className="border-t pt-2 mt-2">
              <p className="text-sm font-medium">Bank Details</p>
              <p className="text-xs text-muted-foreground">Bank: {form.bank_name}</p>
              <p className="text-xs text-muted-foreground">Account Holder: {form.account_holder}</p>
              <p className="text-xs text-muted-foreground">Account #: {form.account_number}</p>
              <p className="text-xs text-muted-foreground">IBAN: {form.iban}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
