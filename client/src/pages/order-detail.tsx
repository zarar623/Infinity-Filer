import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Plus, FileText, StickyNote, Calendar, Download, Trash2, Upload, CloudOff, Cloud, Eye, Pencil, CheckCircle2, Clock, MessageSquare } from "lucide-react";
import type { Order, OrderNote, OrderDocument, Invoice, InvoiceItem, Customer, IncludeMeta } from "@shared/schema";
import CustomerFormFields from "@/components/customer-form-fields";

export default function OrderDetail() {
  const [, params] = useRoute("/orders/:id");
  const id = Number(params?.id);
  const { toast } = useToast();

  const [noteHeader, setNoteHeader] = useState("");
  const [noteDesc, setNoteDesc] = useState("");
  const [docName, setDocName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editCustomerOpen, setEditCustomerOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    company_name: "", individual_name: "", email: "", phone: "",
    country: "", state_province: "", residential_address: "",
    referred_by: "", notes: ""
  });

  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; item: string; newStatus: "pending" | "delivered" }>({ open: false, item: "", newStatus: "delivered" });
  const [noteDialog, setNoteDialog] = useState<{ open: boolean; item: string }>({ open: false, item: "" });
  const [includeNote, setIncludeNote] = useState("");

  const { data: order, isLoading } = useQuery<Order>({ queryKey: [`/api/orders/${id}`], enabled: !!id });
  const { data: notes = [] } = useQuery<OrderNote[]>({ queryKey: [`/api/orders/${id}/notes`], enabled: !!id });
  const { data: documents = [] } = useQuery<OrderDocument[]>({ queryKey: [`/api/orders/${id}/documents`], enabled: !!id });
  const { data: dropboxStatus } = useQuery<{ connected: boolean; account: { name: string; email: string } | null }>({
    queryKey: ["/api/dropbox/status"],
  });
  const { data: invoice } = useQuery<Invoice>({
    queryKey: [`/api/invoices/${order?.invoice_id}`],
    enabled: !!order?.invoice_id,
  });
  const { data: invoiceItems = [] } = useQuery<InvoiceItem[]>({
    queryKey: [`/api/invoices/${order?.invoice_id}/items`],
    enabled: !!order?.invoice_id,
  });
  const { data: customer } = useQuery<Customer>({
    queryKey: [`/api/customers/${order?.customer_id}`],
    enabled: !!order?.customer_id,
  });

  const includesMeta: Record<string, IncludeMeta> = order?.includes_meta || {};

  const getIncludeStatus = (item: string): "pending" | "delivered" => {
    return includesMeta[item]?.status || "pending";
  };

  const getIncludeNote = (item: string): string => {
    return includesMeta[item]?.note || "";
  };

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<Order>) => {
      await apiRequest("PATCH", `/api/orders/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Order updated" });
    },
  });

  const updateCustomerMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      if (!order?.customer_id) throw new Error("No customer linked");
      const res = await apiRequest("PATCH", `/api/customers/${order.customer_id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/customers/${order?.customer_id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setEditCustomerOpen(false);
      toast({ title: "Customer updated successfully" });
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const noteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/orders/${id}/notes`, { header: noteHeader, description: noteDesc });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${id}/notes`] });
      setNoteHeader("");
      setNoteDesc("");
      toast({ title: "Note added" });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error("No file selected");
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("document_name", docName || selectedFile.name);
      const res = await fetch(`/api/orders/${id}/documents`, { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Upload failed" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${id}/documents`] });
      setSelectedFile(null);
      setDocName("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast({ title: "Document uploaded successfully" });
    },
    onError: (e) => toast({ title: "Upload failed", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (docId: number) => {
      await apiRequest("DELETE", `/api/orders/${id}/documents/${docId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${id}/documents`] });
      toast({ title: "Document deleted" });
    },
    onError: (e) => toast({ title: "Delete failed", description: (e as Error).message, variant: "destructive" }),
  });

  const openEditCustomer = () => {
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
      setEditCustomerOpen(true);
    }
  };

  const handleToggleStatus = (item: string) => {
    const currentStatus = getIncludeStatus(item);
    const newStatus = currentStatus === "pending" ? "delivered" : "pending";
    setConfirmDialog({ open: true, item, newStatus });
  };

  const confirmStatusChange = () => {
    const { item, newStatus } = confirmDialog;
    const updated = { ...includesMeta };
    updated[item] = {
      status: newStatus,
      note: updated[item]?.note || "",
    };
    updateMutation.mutate({ includes_meta: updated } as any);
    setConfirmDialog({ open: false, item: "", newStatus: "delivered" });
  };

  const openNoteDialog = (item: string) => {
    setIncludeNote(getIncludeNote(item));
    setNoteDialog({ open: true, item });
  };

  const saveIncludeNote = () => {
    const { item } = noteDialog;
    const updated = { ...includesMeta };
    updated[item] = {
      status: updated[item]?.status || "pending",
      note: includeNote,
    };
    updateMutation.mutate({ includes_meta: updated } as any);
    setNoteDialog({ open: false, item: "" });
    setIncludeNote("");
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-64" /></div>;
  if (!order) return <div className="p-6">Order not found</div>;

  const allServices = invoiceItems.length > 0
    ? invoiceItems.map(item => item.description).filter(Boolean)
    : order.service_type ? order.service_type.split(" | ") : [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/orders"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
          <h1 className="text-2xl font-bold" data-testid="text-order-detail-number">{order.order_number}</h1>
          <Badge variant={order.status === "completed" ? "default" : "secondary"}>{order.status}</Badge>
        </div>
        <Select value={order.status} onValueChange={(val) => updateMutation.mutate({ status: val })}>
          <SelectTrigger className="w-[160px]" data-testid="select-order-status-update"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-lg">Order Info</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Company</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs px-2"
                  onClick={openEditCustomer}
                  disabled={!customer}
                >
                  <Pencil className="h-3 w-3 mr-1" />
                  Edit Customer
                </Button>
              </div>
              <p className="text-sm font-medium">{order.company_name}</p>
            </div>
            <div><p className="text-xs text-muted-foreground">Customer</p><p className="text-sm">{order.customer_name}</p></div>
            <div className="overflow-hidden">
              <p className="text-xs text-muted-foreground">Services ({allServices.length})</p>
              {allServices.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1 max-w-full">
                  {allServices.map((svc, i) => (
                    <Badge key={i} variant="outline" className="text-xs font-normal max-w-full truncate">{svc}</Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm">No services</p>
              )}
            </div>
            {order.state && <div><p className="text-xs text-muted-foreground">State</p><p className="text-sm">{order.state}</p></div>}
            {order.referral_name && (
              <div>
                <p className="text-xs text-muted-foreground">Referred By</p>
                <Badge variant="secondary" data-testid="badge-order-referral">{order.referral_name}</Badge>
              </div>
            )}
            <div><p className="text-xs text-muted-foreground">Invoice</p>
              <Link href={`/invoices/${order.invoice_id}`}>
                <span className="text-sm text-primary cursor-pointer">{order.invoice_number}</span>
              </Link>
            </div>
            <div><p className="text-xs text-muted-foreground">Created</p><p className="text-sm">{new Date(order.created_at).toLocaleDateString()}</p></div>
            <div>
              <Label className="text-xs">Formation Date</Label>
              <Input
                type="date"
                value={order.formation_date || ""}
                onChange={(e) => updateMutation.mutate({ formation_date: e.target.value })}
                data-testid="input-formation-date"
              />
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          {order.includes && order.includes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  What's Included
                  <span className="text-xs font-normal text-muted-foreground ml-auto">
                    {order.includes.filter(inc => getIncludeStatus(inc) === "delivered").length}/{order.includes.length} delivered
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {order.includes.map((inc, i) => {
                    const status = getIncludeStatus(inc);
                    const note = getIncludeNote(inc);
                    const isDelivered = status === "delivered";
                    return (
                      <div
                        key={i}
                        className={`flex items-start gap-3 p-3 rounded-lg border-l-4 ${
                          isDelivered
                            ? "border-l-green-500 bg-green-50 dark:bg-green-950/20"
                            : "border-l-red-500 bg-red-50 dark:bg-red-950/20"
                        }`}
                      >
                        <button
                          onClick={() => handleToggleStatus(inc)}
                          className={`mt-0.5 shrink-0 rounded-full p-0.5 transition-colors ${
                            isDelivered
                              ? "text-green-600 hover:text-green-700"
                              : "text-red-500 hover:text-red-600"
                          }`}
                          title={isDelivered ? "Mark as pending" : "Mark as delivered"}
                        >
                          {isDelivered ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            <Clock className="h-5 w-5" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-sm font-medium ${isDelivered ? "text-green-800 dark:text-green-300" : "text-red-800 dark:text-red-300"}`}>
                              {inc}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1.5 py-0 ${
                                isDelivered
                                  ? "border-green-300 text-green-700 dark:border-green-700 dark:text-green-400"
                                  : "border-red-300 text-red-700 dark:border-red-700 dark:text-red-400"
                              }`}
                            >
                              {isDelivered ? "Delivered" : "Pending"}
                            </Badge>
                          </div>
                          {note && (
                            <p className="text-xs text-muted-foreground mt-1 italic">
                              {note}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={() => openNoteDialog(inc)}
                          title={note ? "Edit note" : "Add note"}
                        >
                          <MessageSquare className={`h-3.5 w-3.5 ${note ? "text-primary" : "text-muted-foreground"}`} />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {invoice && (
            <Card>
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><FileText className="h-4 w-4" />Invoice Details</CardTitle></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b"><th className="text-left p-2">Description</th><th className="text-left p-2">State</th><th className="text-right p-2">Qty</th><th className="text-right p-2">Price</th><th className="text-right p-2">Total</th></tr>
                    </thead>
                    <tbody>
                      {invoiceItems.map(item => (
                        <tr key={item.id} className="border-b">
                          <td className="p-2">{item.description}</td><td className="p-2">{item.state}</td><td className="p-2 text-right">{item.quantity}</td><td className="p-2 text-right">${Number(item.unit_price).toFixed(2)}</td><td className="p-2 text-right">${Number(item.total).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end mt-3">
                  <div className="space-y-1">
                    <p className="text-sm">Subtotal: ${Number(invoice.subtotal).toFixed(2)}</p>
                    {Number(invoice.discount_amount) > 0 && <p className="text-sm text-green-600">Discount: -${Number(invoice.discount_amount).toFixed(2)}</p>}
                    <p className="text-lg font-bold">Total: ${Number(invoice.total).toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2"><StickyNote className="h-4 w-4" />Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Input placeholder="Note Header" value={noteHeader} onChange={(e) => setNoteHeader(e.target.value)} data-testid="input-note-header" />
                <textarea className="w-full rounded-md border p-2 text-sm bg-background" rows={3} placeholder="Note description..." value={noteDesc} onChange={(e) => setNoteDesc(e.target.value)} data-testid="input-note-desc" />
                <Button size="sm" onClick={() => noteMutation.mutate()} disabled={!noteHeader || noteMutation.isPending} data-testid="button-add-note">
                  <Plus className="h-4 w-4 mr-1" />Add Note
                </Button>
              </div>
              {notes.length > 0 ? (
                <div className="space-y-3">
                  {notes.map(note => (
                    <div key={note.id} className="p-3 rounded-md bg-accent/50">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold">{note.header}</h4>
                        <span className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(note.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{note.description}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-muted-foreground">No notes yet</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-4 w-4" />Documents
                </CardTitle>
                {dropboxStatus?.connected ? (
                  <Badge variant="default" className="gap-1"><Cloud className="h-3 w-3" />Dropbox Connected</Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1"><CloudOff className="h-3 w-3" />Dropbox Not Connected</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {!dropboxStatus?.connected && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-300">
                  Dropbox is not connected. Please connect Dropbox in <a href="/settings" className="underline font-medium">Settings</a> to upload documents.
                </div>
              )}
              <div className={`space-y-3 p-4 rounded-lg border border-dashed ${!dropboxStatus?.connected ? "opacity-50 pointer-events-none" : ""}`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs mb-1 block">Document Name</Label>
                    <Input
                      placeholder="e.g. Articles of Organization"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      data-testid="input-doc-name"
                    />
                  </div>
                  <div>
                    <Label className="text-xs mb-1 block">Select File</Label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={(e) => { if (e.target.files?.[0]) setSelectedFile(e.target.files[0]); }}
                      className="text-sm w-full file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-input file:bg-background file:text-sm file:font-medium hover:file:bg-accent"
                      data-testid="input-upload-doc"
                    />
                  </div>
                </div>
                {selectedFile && (
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-muted-foreground flex-1">
                      Ready: <span className="font-medium text-foreground">{docName || selectedFile.name}</span> ({(selectedFile.size / 1024).toFixed(1)} KB)
                    </p>
                    <Button
                      size="sm"
                      onClick={() => uploadMutation.mutate()}
                      disabled={uploadMutation.isPending}
                      data-testid="button-upload-doc"
                    >
                      <Upload className="h-4 w-4 mr-1" />
                      {uploadMutation.isPending ? "Uploading..." : "Upload"}
                    </Button>
                  </div>
                )}
              </div>

              {documents.length > 0 ? (
                <div className="space-y-2">
                  {documents.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-3 rounded-lg border bg-accent/20" data-testid={`doc-row-${doc.id}`}>
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{doc.document_name || doc.file_name}</p>
                          {doc.document_name && doc.document_name !== doc.file_name && (
                            <p className="text-xs text-muted-foreground truncate">Original: {doc.file_name}</p>
                          )}
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">{new Date(doc.uploaded_at).toLocaleDateString()}</span>
                            {doc.dropbox_path ? (
                              <Badge variant="outline" className="text-[10px] h-4 gap-0.5"><Cloud className="h-2.5 w-2.5" />Dropbox</Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] h-4 gap-0.5 text-muted-foreground"><CloudOff className="h-2.5 w-2.5" />Local Only</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {doc.dropbox_path && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Preview"
                              onClick={() => window.open(`/api/orders/${id}/documents/${doc.id}/preview`, "_blank")}
                              data-testid={`button-preview-doc-${doc.id}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Download"
                              onClick={() => window.open(`/api/orders/${id}/documents/${doc.id}/download`, "_blank")}
                              data-testid={`button-download-doc-${doc.id}`}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          title="Delete"
                          onClick={() => { if (confirm("Delete this document?")) deleteMutation.mutate(doc.id); }}
                          data-testid={`button-delete-doc-${doc.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-muted-foreground">No documents yet</p>}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={editCustomerOpen} onOpenChange={setEditCustomerOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Customer</DialogTitle></DialogHeader>
          <CustomerFormFields form={editForm} onChange={setEditForm} testIdPrefix="edit-order-customer" />
          <Button
            onClick={() => updateCustomerMutation.mutate(editForm)}
            disabled={updateCustomerMutation.isPending || !editForm.individual_name || !editForm.email || !editForm.phone}
            className="w-full"
          >
            {updateCustomerMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDialog.open} onOpenChange={(open) => setConfirmDialog(prev => ({ ...prev, open }))}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Confirm Status Change</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to mark <span className="font-semibold text-foreground">"{confirmDialog.item}"</span> as{" "}
            <span className={`font-semibold ${confirmDialog.newStatus === "delivered" ? "text-green-600" : "text-red-600"}`}>
              {confirmDialog.newStatus}
            </span>?
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmDialog(prev => ({ ...prev, open: false }))}>
              Cancel
            </Button>
            <Button
              onClick={confirmStatusChange}
              className={confirmDialog.newStatus === "delivered" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {confirmDialog.newStatus === "delivered" ? "Mark Delivered" : "Mark Pending"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={noteDialog.open} onOpenChange={(open) => { setNoteDialog(prev => ({ ...prev, open })); if (!open) setIncludeNote(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Note for "{noteDialog.item}"</DialogTitle>
          </DialogHeader>
          <textarea
            className="w-full rounded-md border p-2 text-sm bg-background"
            rows={3}
            placeholder="Add a note for this service item..."
            value={includeNote}
            onChange={(e) => setIncludeNote(e.target.value)}
          />
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setNoteDialog(prev => ({ ...prev, open: false })); setIncludeNote(""); }}>
              Cancel
            </Button>
            <Button onClick={saveIncludeNote}>
              Save Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
