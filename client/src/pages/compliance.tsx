import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import {
  Search, Shield, FileText, Download, Trash2, Upload, Mail, MessageSquare, Send,
  ChevronDown, ChevronUp, Calendar, AlertTriangle, Clock, ExternalLink, RefreshCw
} from "lucide-react";
import type { ComplianceRecord, SmtpAccount, ComplianceDocument, Reminder } from "@shared/schema";

const WHATSAPP_NUMBER = "923203682461";

function getDaysRemaining(dateStr: string): number {
  if (!dateStr) return Infinity;
  const due = new Date(dateStr);
  const now = new Date();
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function getDueBadge(dateStr: string, status: string) {
  if (status === "submitted") return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Submitted</Badge>;
  const days = getDaysRemaining(dateStr);
  if (days < 0) return <Badge variant="destructive">Overdue ({Math.abs(days)}d)</Badge>;
  if (days <= 30) return <Badge className="bg-red-100 text-red-800 border-red-300 animate-pulse">Due in {days}d</Badge>;
  if (days <= 60) return <Badge className="bg-amber-100 text-amber-800 border-amber-200">Due in {days}d</Badge>;
  return <Badge variant="outline">{days}d remaining</Badge>;
}

export default function Compliance() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [sendingRecord, setSendingRecord] = useState<ComplianceRecord | null>(null);
  const [sendType, setSendType] = useState<"annual_report" | "federal_tax">("annual_report");
  const [sendChannels, setSendChannels] = useState<string[]>(["email"]);
  const [selectedSmtp, setSelectedSmtp] = useState<number>(0);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFor, setUploadingFor] = useState<number | null>(null);

  const { data: records = [], isLoading } = useQuery<ComplianceRecord[]>({ queryKey: ["/api/compliance-records"] });
  const { data: smtpAccounts = [] } = useQuery<SmtpAccount[]>({ queryKey: ["/api/smtp-accounts"] });
  const { data: reminders = [] } = useQuery<Reminder[]>({ queryKey: ["/api/reminders"] });

  const filtered = records.filter(r => {
    if (!search) return true;
    const q = search.toLowerCase();
    return r.company_name.toLowerCase().includes(q) ||
      r.customer_name.toLowerCase().includes(q) ||
      r.state.toLowerCase().includes(q) ||
      r.service_name.toLowerCase().includes(q) ||
      `CR-${r.id}`.toLowerCase().includes(q);
  });

  const urgentCount = records.filter(r => {
    const arDays = getDaysRemaining(r.annual_report_due);
    const ftDays = getDaysRemaining(r.federal_tax_due);
    return (arDays <= 30 && r.annual_report_status === "pending") || (ftDays <= 30 && r.federal_tax_status === "pending");
  }).length;

  const overdueCount = records.filter(r => {
    const arDays = getDaysRemaining(r.annual_report_due);
    const ftDays = getDaysRemaining(r.federal_tax_due);
    return (arDays < 0 && r.annual_report_status === "pending") || (ftDays < 0 && r.federal_tax_status === "pending");
  }).length;

  const openSendDialog = (record: ComplianceRecord, type: "annual_report" | "federal_tax") => {
    setSendingRecord(record);
    setSendType(type);
    setSendChannels(["email"]);
    const defaultAccount = smtpAccounts.find(a => a.is_default) || smtpAccounts[0];
    setSelectedSmtp(defaultAccount?.id || 0);

    const typeLabel = type === "annual_report" ? "Annual Report" : "Federal Tax";
    const dueDate = type === "annual_report" ? record.annual_report_due : record.federal_tax_due;
    const llcLabel = record.llc_type === "single-member" ? "Single-Member LLC" : record.llc_type === "multi-member" ? "Multi-Member LLC" : "LLC";

    setEmailSubject(`${typeLabel} Compliance Reminder - ${record.company_name}`);
    setEmailMessage(
      `Dear ${record.customer_name},\n\n` +
      `This is a reminder regarding the ${typeLabel} filing for your company "${record.company_name}" (${llcLabel}, ${record.state}).\n\n` +
      `Due Date: ${dueDate}\n` +
      `Formation Date: ${record.formation_date}\n` +
      `Service: ${record.service_name}\n\n` +
      `Please ensure all required documents are filed before the deadline to avoid any penalties.\n\n` +
      `If you have any questions, please don't hesitate to contact us.\n\n` +
      `Best regards,\nInfinity Filer`
    );
    setSendDialogOpen(true);
  };

  const sendReminderMutation = useMutation({
    mutationFn: async () => {
      if (!sendingRecord) throw new Error("No record selected");
      const res = await apiRequest("POST", `/api/compliance-records/${sendingRecord.id}/send-reminder`, {
        channels: sendChannels,
        smtp_account_id: selectedSmtp,
        subject: emailSubject,
        message: emailMessage,
        reminder_type: sendType,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/compliance-records"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });

      if (data.whatsappUrl) {
        window.open(data.whatsappUrl, "_blank");
      }

      const sentVia = sendChannels.join(" & ");
      toast({ title: `Reminder sent via ${sentVia}` });
      setSendDialogOpen(false);
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const advanceYearMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("POST", `/api/compliance-records/${id}/advance-year`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/compliance-records"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
      toast({ title: "Advanced to next year" });
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const uploadDocMutation = useMutation({
    mutationFn: async ({ complianceId, file, documentName, documentType }: { complianceId: number; file: File; documentName: string; documentType: string }) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("document_name", documentName);
      formData.append("document_type", documentType);
      const res = await fetch(`/api/compliance-records/${complianceId}/documents`, { method: "POST", body: formData });
      if (!res.ok) throw new Error((await res.json()).message);
      return res.json();
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: [`/api/compliance-records/${vars.complianceId}/documents`] });
      toast({ title: "Document uploaded" });
    },
    onError: (e) => toast({ title: "Upload failed", description: e.message, variant: "destructive" }),
  });

  const deleteDocMutation = useMutation({
    mutationFn: async ({ docId, complianceId }: { docId: number; complianceId: number }) => {
      await apiRequest("DELETE", `/api/compliance-documents/${docId}`);
      return complianceId;
    },
    onSuccess: (complianceId) => {
      queryClient.invalidateQueries({ queryKey: [`/api/compliance-records/${complianceId}/documents`] });
      toast({ title: "Document deleted" });
    },
  });

  const toggleChannel = (channel: string) => {
    setSendChannels(prev =>
      prev.includes(channel) ? prev.filter(c => c !== channel) : [...prev, channel]
    );
  };

  const handleFileUpload = (complianceId: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = file.name.replace(/\.[^/.]+$/, "");
    uploadDocMutation.mutate({ complianceId, file, documentName: name, documentType: "" });
    e.target.value = "";
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Compliance Records</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Shield className="h-5 w-5 text-blue-500" />
            <div><p className="text-sm text-muted-foreground">Total Records</p><p className="text-xl font-bold">{records.length}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <div><p className="text-sm text-muted-foreground">Urgent (&lt;30d)</p><p className="text-xl font-bold text-red-600">{urgentCount}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="h-5 w-5 text-orange-500" />
            <div><p className="text-sm text-muted-foreground">Overdue</p><p className="text-xl font-bold text-orange-600">{overdueCount}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Calendar className="h-5 w-5 text-green-500" />
            <div><p className="text-sm text-muted-foreground">Up to Date</p><p className="text-xl font-bold text-green-600">{records.length - urgentCount - overdueCount}</p></div>
          </CardContent>
        </Card>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-10" placeholder="Search by company, customer, state, or CR-ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No compliance records found. Records are automatically created when formation dates are set on LLC/C-Corp orders.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(record => (
            <ComplianceCard
              key={record.id}
              record={record}
              expanded={expandedId === record.id}
              onToggle={() => setExpandedId(expandedId === record.id ? null : record.id)}
              onSendReminder={openSendDialog}
              onAdvanceYear={(id) => advanceYearMutation.mutate(id)}
              onUploadDoc={(id) => { setUploadingFor(id); fileInputRef.current?.click(); }}
              onDeleteDoc={(docId, complianceId) => deleteDocMutation.mutate({ docId, complianceId })}
              reminders={reminders.filter(r => r.order_id === record.order_id)}
            />
          ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => { if (uploadingFor) handleFileUpload(uploadingFor, e); }}
      />

      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Send {sendType === "annual_report" ? "Annual Report" : "Federal Tax"} Reminder</DialogTitle>
          </DialogHeader>
          {sendingRecord && (
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-1">
                <p><span className="font-medium">Company:</span> {sendingRecord.company_name}</p>
                <p><span className="font-medium">Customer:</span> {sendingRecord.customer_name}</p>
                <p><span className="font-medium">State:</span> {sendingRecord.state}</p>
                <p><span className="font-medium">Due Date:</span> {sendType === "annual_report" ? sendingRecord.annual_report_due : sendingRecord.federal_tax_due}</p>
              </div>

              <div>
                <Label className="text-sm font-medium mb-2 block">Send Via</Label>
                <div className="flex gap-2">
                  <Button
                    variant={sendChannels.includes("email") ? "default" : "outline"}
                    size="sm"
                    onClick={() => toggleChannel("email")}
                  >
                    <Mail className="h-4 w-4 mr-1" />Email
                  </Button>
                  <Button
                    variant={sendChannels.includes("whatsapp") ? "default" : "outline"}
                    size="sm"
                    className={sendChannels.includes("whatsapp") ? "bg-green-600 hover:bg-green-700" : ""}
                    onClick={() => toggleChannel("whatsapp")}
                  >
                    <MessageSquare className="h-4 w-4 mr-1" />WhatsApp
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSendChannels(["email", "whatsapp"])}
                    className={sendChannels.length === 2 ? "ring-2 ring-primary" : ""}
                  >
                    <Send className="h-4 w-4 mr-1" />Both
                  </Button>
                </div>
              </div>

              {sendChannels.includes("email") && (
                <div className="space-y-3">
                  <div>
                    <Label>SMTP Account</Label>
                    <Select value={String(selectedSmtp)} onValueChange={(v) => setSelectedSmtp(Number(v))}>
                      <SelectTrigger><SelectValue placeholder="Select SMTP account" /></SelectTrigger>
                      <SelectContent>
                        {smtpAccounts.map(a => (
                          <SelectItem key={a.id} value={String(a.id)}>{a.name} ({a.email})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Subject</Label>
                    <Input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
                  </div>
                </div>
              )}

              <div>
                <Label>Message</Label>
                <Textarea rows={8} value={emailMessage} onChange={(e) => setEmailMessage(e.target.value)} />
              </div>

              <Button
                className="w-full"
                onClick={() => sendReminderMutation.mutate()}
                disabled={sendReminderMutation.isPending || (sendChannels.includes("email") && !selectedSmtp) || sendChannels.length === 0}
              >
                {sendReminderMutation.isPending ? "Sending..." : `Send via ${sendChannels.join(" & ")}`}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ComplianceCard({
  record,
  expanded,
  onToggle,
  onSendReminder,
  onAdvanceYear,
  onUploadDoc,
  onDeleteDoc,
  reminders,
}: {
  record: ComplianceRecord;
  expanded: boolean;
  onToggle: () => void;
  onSendReminder: (record: ComplianceRecord, type: "annual_report" | "federal_tax") => void;
  onAdvanceYear: (id: number) => void;
  onUploadDoc: (id: number) => void;
  onDeleteDoc: (docId: number, complianceId: number) => void;
  reminders: Reminder[];
}) {
  const arDays = getDaysRemaining(record.annual_report_due);
  const ftDays = getDaysRemaining(record.federal_tax_due);
  const isUrgent = (arDays <= 30 && record.annual_report_status === "pending") || (ftDays <= 30 && record.federal_tax_status === "pending");
  const isOverdue = (arDays < 0 && record.annual_report_status === "pending") || (ftDays < 0 && record.federal_tax_status === "pending");
  const llcLabel = record.llc_type === "single-member" ? "Single-Member" : record.llc_type === "multi-member" ? "Multi-Member" : "";

  const { data: docs = [] } = useQuery<ComplianceDocument[]>({
    queryKey: [`/api/compliance-records/${record.id}/documents`],
    enabled: expanded,
  });

  return (
    <Card className={`transition-all ${isOverdue ? "border-red-400 bg-red-50/30" : isUrgent ? "border-amber-400 bg-amber-50/30" : ""}`}>
      <CardContent className="p-0">
        <div className="p-4 cursor-pointer" onClick={onToggle}>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <Badge variant="outline" className="text-[10px] font-mono">CR-{record.id}</Badge>
                <h3 className="font-semibold">{record.company_name}</h3>
                {llcLabel && <Badge className="text-[10px] bg-violet-100 text-violet-800 border-violet-200">{llcLabel}</Badge>}
                <Badge variant="secondary" className="text-[10px]">{record.state}</Badge>
                {isOverdue && <Badge variant="destructive" className="text-[10px]">OVERDUE</Badge>}
                {isUrgent && !isOverdue && <Badge className="text-[10px] bg-red-100 text-red-800 border-red-300">URGENT</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">{record.customer_name} | {record.service_name}</p>
              <div className="flex items-center gap-4 mt-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Annual Report:</span>
                  {record.annual_report_due ? getDueBadge(record.annual_report_due, record.annual_report_status) : <span className="text-xs text-muted-foreground">N/A</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Federal Tax:</span>
                  {record.federal_tax_due ? getDueBadge(record.federal_tax_due, record.federal_tax_status) : <span className="text-xs text-muted-foreground">N/A</span>}
                </div>
                <span className="text-xs text-muted-foreground">Formed: {new Date(record.formation_date).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {expanded ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
            </div>
          </div>
        </div>

        {expanded && (
          <div className="border-t px-4 pb-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              <div className="space-y-3">
                <h4 className="font-semibold text-sm flex items-center gap-2"><Shield className="h-4 w-4" />Compliance Details</h4>
                <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-2">
                  <div className="flex justify-between"><span className="text-muted-foreground">Compliance ID</span><span className="font-mono font-medium">CR-{record.id}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Company</span><span className="font-medium">{record.company_name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Customer</span><span>{record.customer_name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">State</span><span>{record.state}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">LLC Type</span><span>{llcLabel || "Not specified"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Formation Date</span><span>{record.formation_date}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Service</span><span className="text-right max-w-[200px] truncate">{record.service_name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Reminders Sent</span><span>{record.reminder_count}</span></div>
                  {record.last_reminder_sent && <div className="flex justify-between"><span className="text-muted-foreground">Last Sent</span><span>{new Date(record.last_reminder_sent).toLocaleDateString()}</span></div>}
                </div>

                <div className="flex gap-2">
                  <Link href={`/orders/${record.order_id}`}>
                    <Button variant="outline" size="sm"><ExternalLink className="h-3 w-3 mr-1" />View Order</Button>
                  </Link>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-sm flex items-center gap-2"><Calendar className="h-4 w-4" />Due Dates & Actions</h4>

                <div className="bg-muted/50 rounded-lg p-3 space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">Annual Report</span>
                      {record.annual_report_due && getDueBadge(record.annual_report_due, record.annual_report_status)}
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">Due: {record.annual_report_due || "N/A"}</p>
                    {record.annual_report_due && record.annual_report_status === "pending" && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => onSendReminder(record, "annual_report")}>
                          <Mail className="h-3 w-3 mr-1" />Email
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-7 text-green-700 border-green-300 hover:bg-green-50"
                          onClick={() => {
                            const msg = encodeURIComponent(`Annual Report Reminder for ${record.company_name} - Due: ${record.annual_report_due}`);
                            window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
                          }}
                        >
                          <MessageSquare className="h-3 w-3 mr-1" />WhatsApp
                        </Button>
                      </div>
                    )}
                  </div>

                  <hr />

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">Federal Tax</span>
                      {record.federal_tax_due && getDueBadge(record.federal_tax_due, record.federal_tax_status)}
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">Due: {record.federal_tax_due || "N/A"} ({record.llc_type === "multi-member" ? "March 15" : "April 15"} deadline)</p>
                    {record.federal_tax_due && record.federal_tax_status === "pending" && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => onSendReminder(record, "federal_tax")}>
                          <Mail className="h-3 w-3 mr-1" />Email
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-7 text-green-700 border-green-300 hover:bg-green-50"
                          onClick={() => {
                            const msg = encodeURIComponent(`Federal Tax Reminder for ${record.company_name} - Due: ${record.federal_tax_due}`);
                            window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
                          }}
                        >
                          <MessageSquare className="h-3 w-3 mr-1" />WhatsApp
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => onAdvanceYear(record.id)}
                >
                  <RefreshCw className="h-4 w-4 mr-1" />Advance to Next Year
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm flex items-center gap-2"><FileText className="h-4 w-4" />Compliance Documents</h4>
                <Button size="sm" variant="outline" onClick={() => onUploadDoc(record.id)}>
                  <Upload className="h-3 w-3 mr-1" />Upload
                </Button>
              </div>
              {docs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-3">No documents uploaded yet</p>
              ) : (
                <div className="space-y-2">
                  {docs.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between bg-muted/50 rounded-lg p-2 text-sm">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span>{doc.document_name || doc.file_name}</span>
                        {doc.document_type && <Badge variant="outline" className="text-[10px]">{doc.document_type}</Badge>}
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => window.open(`/api/compliance-documents/${doc.id}/download`, "_blank")}>
                          <Download className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => onDeleteDoc(doc.id, record.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {reminders.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-sm flex items-center gap-2"><Clock className="h-4 w-4" />Reminder History</h4>
                <div className="space-y-2">
                  {reminders.slice(0, 10).map(r => (
                    <div key={r.id} className="flex items-center justify-between bg-muted/50 rounded-lg p-2 text-sm">
                      <div>
                        <span className="font-medium">{r.title}</span>
                        <span className="text-xs text-muted-foreground ml-2">Due: {r.due_date}</span>
                      </div>
                      <Badge variant={r.status === "completed" ? "default" : r.status === "pending" ? "secondary" : "outline"} className="text-[10px]">
                        {r.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
