import { supabase } from "./supabase";
import type {
  Customer, InsertCustomer, Service, InsertService,
  Invoice, InsertInvoice, InvoiceItem, Order, OrderNote,
  OrderDocument, OrderActivityLog, CustomerDocument, Reminder, SmtpAccount, InsertSmtp,
  EmailLog, CompanySettings, BundlePackage, BundleItem,
  InvoicePayment
} from "@shared/schema";

export interface IStorage {
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | null>;
  createCustomer(data: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, data: Partial<InsertCustomer>): Promise<Customer | null>;
  deleteCustomer(id: number): Promise<void>;

  getServices(category?: string, state?: string): Promise<Service[]>;
  getService(id: number): Promise<Service | null>;
  createService(data: InsertService): Promise<Service>;
  updateService(id: number, data: Partial<InsertService>): Promise<Service | null>;
  deleteService(id: number): Promise<void>;
  bulkDeleteServices(ids: number[]): Promise<void>;
  bulkCreateServices(data: InsertService[]): Promise<Service[]>;

  getBundles(): Promise<BundlePackage[]>;
  getBundleItems(bundleId: number): Promise<BundleItem[]>;
  createBundle(data: Partial<BundlePackage>, items: Partial<BundleItem>[]): Promise<BundlePackage>;
  updateBundle(id: number, data: Partial<BundlePackage>, items: Partial<BundleItem>[]): Promise<BundlePackage>;
  deleteBundle(id: number): Promise<void>;

  getInvoices(): Promise<any[]>;
  getInvoice(id: number): Promise<Invoice | null>;
  createInvoice(data: InsertInvoice, items: Partial<InvoiceItem>[]): Promise<Invoice>;
  updateInvoice(id: number, data: Partial<Invoice>): Promise<Invoice | null>;
  getInvoiceItems(invoiceId: number): Promise<InvoiceItem[]>;
  replaceInvoiceItems(invoiceId: number, items: Partial<InvoiceItem>[]): Promise<void>;

  getOrders(): Promise<Order[]>;
  getOrder(id: number): Promise<Order | null>;
  updateOrder(id: number, data: Partial<Order>): Promise<Order | null>;
  getOrderNotes(orderId: number): Promise<OrderNote[]>;
  createOrderNote(data: Partial<OrderNote>): Promise<OrderNote>;
  getOrderDocuments(orderId: number): Promise<OrderDocument[]>;
  createOrderDocument(data: Partial<OrderDocument>): Promise<OrderDocument>;
  deleteOrderDocument(id: number): Promise<void>;

  getCustomerDocuments(customerId: number): Promise<CustomerDocument[]>;
  createCustomerDocument(data: Partial<CustomerDocument>): Promise<CustomerDocument>;
  deleteCustomerDocument(id: number): Promise<void>;

  getOrderActivityLogs(orderId: number): Promise<OrderActivityLog[]>;
  createOrderActivityLog(data: Partial<OrderActivityLog>): Promise<OrderActivityLog>;

  getReminders(): Promise<Reminder[]>;
  createReminder(data: Partial<Reminder>): Promise<Reminder>;
  updateReminder(id: number, data: Partial<Reminder>): Promise<Reminder | null>;

  getSmtpAccounts(): Promise<SmtpAccount[]>;
  createSmtpAccount(data: InsertSmtp): Promise<SmtpAccount>;
  updateSmtpAccount(id: number, data: Partial<InsertSmtp>): Promise<SmtpAccount | null>;
  deleteSmtpAccount(id: number): Promise<void>;

  getEmailLogs(): Promise<EmailLog[]>;
  createEmailLog(data: Partial<EmailLog>): Promise<EmailLog>;

  getCompanySettings(): Promise<CompanySettings | null>;
  updateCompanySettings(data: Partial<CompanySettings>): Promise<CompanySettings | null>;

  getInvoicePayments(invoiceId: number): Promise<InvoicePayment[]>;
  createInvoicePayment(data: Partial<InvoicePayment>): Promise<InvoicePayment>;

  getDashboardStats(): Promise<any>;
  markOverdueInvoices(): Promise<number>;
}

function generateInvoiceNumber(): string {
  const date = new Date();
  const y = date.getFullYear().toString().slice(-2);
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `INV-${y}${m}-${rand}`;
}

function generateOrderNumber(): string {
  const date = new Date();
  const y = date.getFullYear().toString().slice(-2);
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `ORD-${y}${m}-${rand}`;
}

export class SupabaseStorage implements IStorage {
  async getCustomers(): Promise<Customer[]> {
    const { data, error } = await supabase.from("customers").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async getCustomer(id: number): Promise<Customer | null> {
    const { data, error } = await supabase.from("customers").select("*").eq("id", id).single();
    if (error) return null;
    return data;
  }

  async createCustomer(input: InsertCustomer): Promise<Customer> {
    const { data, error } = await supabase.from("customers").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async updateCustomer(id: number, input: Partial<InsertCustomer>): Promise<Customer | null> {
    const { data, error } = await supabase.from("customers").update(input).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async deleteCustomer(id: number): Promise<void> {
    await supabase.from("customers").delete().eq("id", id);
  }

  async getServices(category?: string, state?: string): Promise<Service[]> {
    let query = supabase.from("services").select("*").order("state", { ascending: true });
    if (category) query = query.eq("category", category);
    if (state) query = query.eq("state", state);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async getService(id: number): Promise<Service | null> {
    const { data, error } = await supabase.from("services").select("*").eq("id", id).single();
    if (error) return null;
    return data;
  }

  async createService(input: InsertService): Promise<Service> {
    const { data, error } = await supabase.from("services").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async updateService(id: number, input: Partial<InsertService>): Promise<Service | null> {
    const { data, error } = await supabase.from("services").update(input).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async deleteService(id: number): Promise<void> {
    await supabase.from("services").delete().eq("id", id);
  }

  async bulkDeleteServices(ids: number[]): Promise<void> {
    const { error } = await supabase.from("services").delete().in("id", ids);
    if (error) throw error;
  }

  async bulkCreateServices(inputs: InsertService[]): Promise<Service[]> {
    const { data, error } = await supabase.from("services").insert(inputs).select();
    if (error) throw error;
    return data || [];
  }

  async getBundles(): Promise<BundlePackage[]> {
    const { data, error } = await supabase.from("bundle_packages").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async getBundleItems(bundleId: number): Promise<BundleItem[]> {
    const { data, error } = await supabase.from("bundle_items").select("*").eq("bundle_id", bundleId);
    if (error) throw error;
    return data || [];
  }

  async createBundle(input: Partial<BundlePackage>, bundleItems: Partial<BundleItem>[]): Promise<BundlePackage> {
    const { data: bundle, error } = await supabase.from("bundle_packages").insert(input).select().single();
    if (error) throw error;
    if (bundleItems.length > 0) {
      const items = bundleItems.map(item => ({ ...item, bundle_id: bundle.id }));
      await supabase.from("bundle_items").insert(items);
    }
    return bundle;
  }

  async updateBundle(id: number, input: Partial<BundlePackage>, bundleItems: Partial<BundleItem>[]): Promise<BundlePackage> {
    const { data: bundle, error } = await supabase.from("bundle_packages").update(input).eq("id", id).select().single();
    if (error) throw error;
    await supabase.from("bundle_items").delete().eq("bundle_id", id);
    if (bundleItems.length > 0) {
      const items = bundleItems.map(item => ({ ...item, bundle_id: id }));
      await supabase.from("bundle_items").insert(items);
    }
    return bundle;
  }

  async deleteBundle(id: number): Promise<void> {
    await supabase.from("bundle_packages").delete().eq("id", id);
  }

  async getInvoices(): Promise<any[]> {
    const { data, error } = await supabase.from("invoices").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    if (!data || data.length === 0) return [];

    const invoiceIds = data.map(inv => inv.id);
    let invoiceCategoriesMap: Record<number, string[]> = {};
    const { data: items } = await supabase
      .from("invoice_items")
      .select("invoice_id, service_id")
      .in("invoice_id", invoiceIds);
    if (items) {
      const serviceIds = [...new Set(items.map((i: any) => i.service_id).filter(Boolean))];
      let serviceCategories: Record<number, string> = {};
      if (serviceIds.length > 0) {
        const { data: services } = await supabase
          .from("services")
          .select("id, category")
          .in("id", serviceIds);
        if (services) {
          serviceCategories = Object.fromEntries(services.map((s: any) => [s.id, s.category]));
        }
      }
      for (const item of items) {
        if (item.service_id && serviceCategories[item.service_id]) {
          if (!invoiceCategoriesMap[item.invoice_id]) invoiceCategoriesMap[item.invoice_id] = [];
          const cat = serviceCategories[item.service_id];
          if (!invoiceCategoriesMap[item.invoice_id].includes(cat)) {
            invoiceCategoriesMap[item.invoice_id].push(cat);
          }
        }
      }
    }

    return data.map(inv => ({
      ...inv,
      all_categories: invoiceCategoriesMap[inv.id] || [],
    }));
  }

  async getInvoice(id: number): Promise<Invoice | null> {
    const { data, error } = await supabase.from("invoices").select("*").eq("id", id).single();
    if (error) return null;
    return data;
  }

  async createInvoice(input: InsertInvoice, items: Partial<InvoiceItem>[]): Promise<Invoice> {
    const invoiceNumber = generateInvoiceNumber();
    const orderNumber = generateOrderNumber();
    const { data: invoice, error } = await supabase.from("invoices").insert({
      ...input,
      invoice_number: invoiceNumber,
      order_number: orderNumber,
    }).select().single();
    if (error) throw error;

    if (items.length > 0) {
      const invoiceItems = items.map(item => ({ ...item, invoice_id: invoice.id }));
      await supabase.from("invoice_items").insert(invoiceItems);
    }

    const allIncludes = items.flatMap((item: any) => item.includes || []);
    let referralName = "";
    if (input.customer_id) {
      const customer = await this.getCustomer(input.customer_id);
      if (customer?.referred_by) referralName = customer.referred_by;
    }
    await supabase.from("orders").insert({
      order_number: orderNumber,
      invoice_id: invoice.id,
      invoice_number: invoiceNumber,
      customer_id: input.customer_id,
      customer_name: input.customer_name,
      company_name: input.company_name,
      service_type: items.map(item => item.description).filter(Boolean).join(" | ") || "",
      state: items[0]?.state || "",
      status: "pending",
      includes: allIncludes,
      referral_name: referralName,
    });

    return invoice;
  }

  async updateInvoice(id: number, input: Partial<Invoice>): Promise<Invoice | null> {
    const { data, error } = await supabase.from("invoices").update(input).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async getInvoiceItems(invoiceId: number): Promise<InvoiceItem[]> {
    const { data, error } = await supabase.from("invoice_items").select("*").eq("invoice_id", invoiceId);
    if (error) throw error;
    return data || [];
  }

  async replaceInvoiceItems(invoiceId: number, items: Partial<InvoiceItem>[]): Promise<void> {
    await supabase.from("invoice_items").delete().eq("invoice_id", invoiceId);
    if (items.length > 0) {
      const rows = items.map(item => ({ ...item, invoice_id: invoiceId }));
      const { error } = await supabase.from("invoice_items").insert(rows);
      if (error) throw error;
    }
  }

  async getOrders(): Promise<any[]> {
    const { data: orders, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    if (!orders || orders.length === 0) return [];

    const invoiceIds = [...new Set(orders.map(o => o.invoice_id).filter(Boolean))];
    let invoiceMap: Record<number, string> = {};
    let invoiceItemsMap: Record<number, string[]> = {};
    let invoiceCategoriesMap: Record<number, string[]> = {};
    if (invoiceIds.length > 0) {
      const { data: invoices } = await supabase
        .from("invoices")
        .select("id, status")
        .in("id", invoiceIds);
      if (invoices) {
        invoiceMap = Object.fromEntries(invoices.map((inv: any) => [inv.id, inv.status]));
      }
      const { data: items } = await supabase
        .from("invoice_items")
        .select("invoice_id, description, service_id")
        .in("invoice_id", invoiceIds);
      if (items) {
        const serviceIds = [...new Set(items.map((i: any) => i.service_id).filter(Boolean))];
        let serviceCategories: Record<number, string> = {};
        if (serviceIds.length > 0) {
          const { data: services } = await supabase
            .from("services")
            .select("id, category")
            .in("id", serviceIds);
          if (services) {
            serviceCategories = Object.fromEntries(services.map((s: any) => [s.id, s.category]));
          }
        }
        for (const item of items) {
          if (!invoiceItemsMap[item.invoice_id]) invoiceItemsMap[item.invoice_id] = [];
          if (item.description) invoiceItemsMap[item.invoice_id].push(item.description);
          if (item.service_id && serviceCategories[item.service_id]) {
            if (!invoiceCategoriesMap[item.invoice_id]) invoiceCategoriesMap[item.invoice_id] = [];
            const cat = serviceCategories[item.service_id];
            if (!invoiceCategoriesMap[item.invoice_id].includes(cat)) {
              invoiceCategoriesMap[item.invoice_id].push(cat);
            }
          }
        }
      }
    }

    return orders.map(order => ({
      ...order,
      invoice_status: invoiceMap[order.invoice_id] || "unknown",
      all_services: invoiceItemsMap[order.invoice_id] || (order.service_type ? [order.service_type] : []),
      all_categories: invoiceCategoriesMap[order.invoice_id] || [],
    }));
  }

  async getOrder(id: number): Promise<Order | null> {
    const { data, error } = await supabase.from("orders").select("*").eq("id", id).single();
    if (error) return null;
    return data;
  }

  async updateOrder(id: number, input: Partial<Order>): Promise<Order | null> {
    if (input.formation_dates) {
      const existing = await this.getOrder(id);
      if (existing) {
        const merged: Record<string, any> = { ...(existing.formation_dates || {}) };
        const incoming = input.formation_dates as Record<string, any>;
        for (const key of Object.keys(incoming)) {
          merged[key] = { ...(merged[key] || {}), ...incoming[key] };
        }
        input = { ...input, formation_dates: merged as any };
      }
    }
    const { data, error } = await supabase.from("orders").update(input).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async getOrderNotes(orderId: number): Promise<OrderNote[]> {
    const { data, error } = await supabase.from("order_notes").select("*").eq("order_id", orderId).order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createOrderNote(input: Partial<OrderNote>): Promise<OrderNote> {
    const { data, error } = await supabase.from("order_notes").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async getOrderDocuments(orderId: number): Promise<OrderDocument[]> {
    const { data, error } = await supabase.from("order_documents").select("*").eq("order_id", orderId).order("uploaded_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createOrderDocument(input: Partial<OrderDocument>): Promise<OrderDocument> {
    const { data, error } = await supabase.from("order_documents").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async deleteOrderDocument(id: number): Promise<void> {
    const { error } = await supabase.from("order_documents").delete().eq("id", id);
    if (error) throw error;
  }

  async getCustomerDocuments(customerId: number): Promise<CustomerDocument[]> {
    const { data, error } = await supabase
      .from("customer_documents")
      .select("*")
      .eq("customer_id", customerId)
      .order("uploaded_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createCustomerDocument(input: Partial<CustomerDocument>): Promise<CustomerDocument> {
    const { data, error } = await supabase
      .from("customer_documents")
      .insert(input)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async deleteCustomerDocument(id: number): Promise<void> {
    const { error } = await supabase.from("customer_documents").delete().eq("id", id);
    if (error) throw error;
  }

  async getOrderActivityLogs(orderId: number): Promise<OrderActivityLog[]> {
    const { data, error } = await supabase
      .from("order_activity_logs")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createOrderActivityLog(input: Partial<OrderActivityLog>): Promise<OrderActivityLog> {
    const { data, error } = await supabase
      .from("order_activity_logs")
      .insert(input)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async getReminders(): Promise<Reminder[]> {
    const { data, error } = await supabase.from("reminders").select("*").order("due_date", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async createReminder(input: Partial<Reminder>): Promise<Reminder> {
    const { data, error } = await supabase.from("reminders").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async updateReminder(id: number, input: Partial<Reminder>): Promise<Reminder | null> {
    const { data, error } = await supabase.from("reminders").update(input).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async getSmtpAccounts(): Promise<SmtpAccount[]> {
    const { data, error } = await supabase.from("smtp_accounts").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createSmtpAccount(input: InsertSmtp): Promise<SmtpAccount> {
    const { data, error } = await supabase.from("smtp_accounts").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async updateSmtpAccount(id: number, input: Partial<InsertSmtp>): Promise<SmtpAccount | null> {
    const { data, error } = await supabase.from("smtp_accounts").update(input).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async deleteSmtpAccount(id: number): Promise<void> {
    await supabase.from("smtp_accounts").delete().eq("id", id);
  }

  async getEmailLogs(): Promise<EmailLog[]> {
    const { data, error } = await supabase.from("email_logs").select("*").order("sent_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createEmailLog(input: Partial<EmailLog>): Promise<EmailLog> {
    const { data, error } = await supabase.from("email_logs").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async getCompanySettings(): Promise<CompanySettings | null> {
    const { data, error } = await supabase.from("company_settings").select("*").limit(1).single();
    if (error) return null;
    return data;
  }

  async updateCompanySettings(input: Partial<CompanySettings>): Promise<CompanySettings | null> {
    const { data: existing } = await supabase.from("company_settings").select("id").limit(1).single();
    if (existing) {
      const { data, error } = await supabase.from("company_settings").update({ ...input, updated_at: new Date().toISOString() }).eq("id", existing.id).select().single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase.from("company_settings").insert(input).select().single();
    if (error) throw error;
    return data;
  }

  async getInvoicePayments(invoiceId: number): Promise<InvoicePayment[]> {
    const { data, error } = await supabase
      .from("invoice_payments")
      .select("*")
      .eq("invoice_id", invoiceId)
      .order("payment_date", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createInvoicePayment(input: Partial<InvoicePayment>): Promise<InvoicePayment> {
    const { data, error } = await supabase
      .from("invoice_payments")
      .insert(input)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async getDashboardStats(startDate?: string, endDate?: string): Promise<any> {
    let customersQuery = supabase.from("customers").select("id", { count: "exact" });
    let ordersQuery = supabase.from("orders").select("id, order_number, company_name, customer_name, service_type, state, status, referral_name, created_at").order("created_at", { ascending: false });
    let invoicesQuery = supabase.from("invoices").select("id, invoice_number, company_name, customer_name, total, status, created_at, amount_paid").order("created_at", { ascending: false });
    let remindersQuery = supabase.from("reminders").select("id, status, due_date", { count: "exact" });

    if (startDate) {
      customersQuery = customersQuery.gte("created_at", startDate);
      ordersQuery = ordersQuery.gte("created_at", startDate);
      invoicesQuery = invoicesQuery.gte("created_at", startDate);
    }
    if (endDate) {
      const endDatePlusOne = new Date(endDate);
      endDatePlusOne.setDate(endDatePlusOne.getDate() + 1);
      const endStr = endDatePlusOne.toISOString().split("T")[0];
      customersQuery = customersQuery.lt("created_at", endStr);
      ordersQuery = ordersQuery.lt("created_at", endStr);
      invoicesQuery = invoicesQuery.lt("created_at", endStr);
    }

    const [customers, orders, invoices, reminders] = await Promise.all([
      customersQuery,
      ordersQuery,
      invoicesQuery,
      remindersQuery,
    ]);

    const allOrders = orders.data || [];
    const allInvoices = invoices.data || [];

    const totalRevenue = allInvoices
      .filter((inv: any) => inv.status === "paid")
      .reduce((sum: number, inv: any) => sum + Number(inv.total || 0), 0);

    const pendingOrders = allOrders.filter((o: any) => o.status === "pending").length;
    const completedOrders = allOrders.filter((o: any) => o.status === "completed").length;
    const inProgressOrders = allOrders.filter((o: any) => o.status === "in-progress").length;

    const now = new Date();
    const twoMonthsLater = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const upcomingReminders = (reminders.data || []).filter((r: any) => {
      const due = new Date(r.due_date);
      return r.status === "pending" && due <= twoMonthsLater && due >= now;
    }).length;

    const pendingInvoices = allInvoices.filter((inv: any) => inv.status === "pending" || inv.status === "partial-paid").length;
    const paidInvoices = allInvoices.filter((inv: any) => inv.status === "paid").length;
    const overdueInvoices = allInvoices.filter((inv: any) => inv.status === "overdue").length;
    const totalCollected = allInvoices.reduce((sum: number, inv: any) => sum + Number(inv.amount_paid || 0), 0);

    return {
      totalCustomers: customers.count || 0,
      totalOrders: allOrders.length,
      pendingOrders,
      completedOrders,
      inProgressOrders,
      totalRevenue,
      totalCollected,
      pendingInvoices,
      paidInvoices,
      overdueInvoices,
      upcomingReminders,
      recentOrders: allOrders.slice(0, 5),
      recentInvoices: allInvoices.slice(0, 5),
    };
  }

  async markOverdueInvoices(): Promise<number> {
    const utcNow = Date.now();
    const pkOffsetMs = 5 * 60 * 60 * 1000;
    const pkNow = new Date(utcNow + pkOffsetMs);
    const todayStr = pkNow.getUTCFullYear() + "-" +
      String(pkNow.getUTCMonth() + 1).padStart(2, "0") + "-" +
      String(pkNow.getUTCDate()).padStart(2, "0");

    let totalUpdated = 0;

    const { data: pendingInvoices } = await supabase
      .from("invoices")
      .select("id, due_date")
      .in("status", ["pending", "partial-paid"])
      .neq("due_date", "")
      .not("due_date", "is", null);

    if (pendingInvoices && pendingInvoices.length > 0) {
      const overdueIds = pendingInvoices
        .filter((inv: any) => {
          if (!inv.due_date) return false;
          const dueDateStr = String(inv.due_date).slice(0, 10);
          return dueDateStr < todayStr;
        })
        .map((inv: any) => inv.id);

      if (overdueIds.length > 0) {
        const { error } = await supabase
          .from("invoices")
          .update({ status: "overdue" })
          .in("id", overdueIds);
        if (error) throw error;
        totalUpdated += overdueIds.length;
      }
    }

    const { data: overdueInvoices } = await supabase
      .from("invoices")
      .select("id, due_date, amount_paid, total")
      .eq("status", "overdue");

    if (overdueInvoices && overdueInvoices.length > 0) {
      const noLongerOverdueIds = overdueInvoices
        .filter((inv: any) => {
          if (!inv.due_date || inv.due_date === "") return true;
          const dueDateStr = String(inv.due_date).slice(0, 10);
          return dueDateStr >= todayStr;
        });

      for (const inv of noLongerOverdueIds) {
        const amountPaid = Number(inv.amount_paid || 0);
        const total = Number(inv.total || 0);
        const newStatus = amountPaid > 0 && amountPaid < total ? "partial-paid" : "pending";
        const { error } = await supabase
          .from("invoices")
          .update({ status: newStatus })
          .eq("id", inv.id);
        if (error) throw error;
        totalUpdated++;
      }
    }

    return totalUpdated;
  }
}

export const storage = new SupabaseStorage();
