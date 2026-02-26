import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, Bell, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import type { Reminder, Customer } from "@shared/schema";

export default function Reminders() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    customer_id: 0, customer_name: "", company_name: "", type: "annual_report",
    title: "", description: "", due_date: "", state: "", entity_type: "LLC",
  });

  const { data: reminders = [], isLoading } = useQuery<Reminder[]>({ queryKey: ["/api/reminders"] });
  const { data: customers = [] } = useQuery<Customer[]>({ queryKey: ["/api/customers"] });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/reminders", { ...form, status: "pending" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setOpen(false);
      toast({ title: "Reminder created" });
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      await apiRequest("PATCH", `/api/reminders/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Reminder updated" });
    },
  });

  const selectCustomer = (val: string) => {
    const c = customers.find(c => c.id === Number(val));
    if (c) setForm({ ...form, customer_id: c.id, customer_name: c.individual_name, company_name: c.company_name });
  };

  const filtered = reminders.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      r.company_name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const now = new Date();
  const overdue = filtered.filter(r => r.status === "pending" && new Date(r.due_date) < now);
  const upcoming = filtered.filter(r => r.status === "pending" && new Date(r.due_date) >= now);
  const completed = filtered.filter(r => r.status === "completed");
  const dismissed = filtered.filter(r => r.status === "dismissed");

  const renderReminder = (reminder: Reminder) => {
    const dueDate = new Date(reminder.due_date);
    const isOverdue = reminder.status === "pending" && dueDate < now;
    const daysUntil = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    return (
      <Card key={reminder.id} className="hover-elevate">
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-sm">{reminder.title}</h3>
                <Badge variant={reminder.type === "annual_report" ? "default" : "secondary"}>{reminder.type.replace(/_/g, " ")}</Badge>
                {reminder.entity_type && <Badge variant="secondary">{reminder.entity_type}</Badge>}
                {isOverdue && <Badge variant="destructive">Overdue</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">{reminder.company_name} - {reminder.customer_name}</p>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />Due: {dueDate.toLocaleDateString()}
                  {reminder.status === "pending" && !isOverdue && ` (${daysUntil} days)`}
                </span>
                {reminder.state && <span className="text-xs text-muted-foreground">{reminder.state}</span>}
              </div>
              {reminder.description && <p className="text-xs text-muted-foreground mt-1">{reminder.description}</p>}
            </div>
            <div className="flex items-center gap-2">
              {reminder.status === "pending" && (
                <>
                  <Button size="sm" variant="secondary" onClick={() => updateMutation.mutate({ id: reminder.id, status: "completed" })} data-testid={`button-complete-${reminder.id}`}>
                    <CheckCircle className="h-4 w-4 mr-1" />Done
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => updateMutation.mutate({ id: reminder.id, status: "dismissed" })}>
                    Dismiss
                  </Button>
                </>
              )}
              <Badge variant={reminder.status === "completed" ? "default" : reminder.status === "pending" ? "secondary" : "secondary"}>
                {reminder.status}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold" data-testid="text-reminders-title">Compliance Reminders</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-reminder"><Plus className="h-4 w-4 mr-2" />Add Reminder</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Create Reminder</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Customer</Label>
                <Select onValueChange={selectCustomer}>
                  <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>{customers.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.company_name} - {c.individual_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(val) => setForm({ ...form, type: val })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="annual_report">Annual Report</SelectItem>
                    <SelectItem value="franchise_tax">Franchise Tax</SelectItem>
                    <SelectItem value="boi_report">BOI Report</SelectItem>
                    <SelectItem value="renewal">Renewal</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Entity Type</Label>
                <Select value={form.entity_type} onValueChange={(val) => setForm({ ...form, entity_type: val })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LLC">LLC</SelectItem>
                    <SelectItem value="C-Corp">C-Corp</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><Label>Description</Label><textarea className="w-full rounded-md border p-2 text-sm bg-background" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><Label>Due Date</Label><Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
              <div><Label>State</Label><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
              <Button className="w-full" onClick={() => createMutation.mutate()} disabled={!form.title || !form.due_date || !form.customer_id || createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create Reminder"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-10" placeholder="Search reminders..." value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search-reminders" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="dismissed">Dismissed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-4 flex items-center gap-3"><AlertTriangle className="h-5 w-5 text-red-500" /><div><p className="text-sm text-muted-foreground">Overdue</p><p className="text-xl font-bold">{overdue.length}</p></div></CardContent></Card>
        <Card><CardContent className="p-4 flex items-center gap-3"><Bell className="h-5 w-5 text-orange-500" /><div><p className="text-sm text-muted-foreground">Upcoming</p><p className="text-xl font-bold">{upcoming.length}</p></div></CardContent></Card>
        <Card><CardContent className="p-4 flex items-center gap-3"><CheckCircle className="h-5 w-5 text-green-500" /><div><p className="text-sm text-muted-foreground">Completed</p><p className="text-xl font-bold">{completed.length}</p></div></CardContent></Card>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : (
        <div className="space-y-6">
          {overdue.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-red-500 flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Overdue</h2>
              {overdue.map(renderReminder)}
            </div>
          )}
          {upcoming.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-orange-500 flex items-center gap-2"><Bell className="h-4 w-4" />Upcoming</h2>
              {upcoming.map(renderReminder)}
            </div>
          )}
          {completed.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-green-500 flex items-center gap-2"><CheckCircle className="h-4 w-4" />Completed</h2>
              {completed.map(renderReminder)}
            </div>
          )}
          {dismissed.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-muted-foreground">Dismissed</h2>
              {dismissed.map(renderReminder)}
            </div>
          )}
          {filtered.length === 0 && <Card><CardContent className="p-8 text-center text-muted-foreground">No reminders found</CardContent></Card>}
        </div>
      )}
    </div>
  );
}
