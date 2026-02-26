import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { insertCustomerSchema, insertServiceSchema, insertInvoiceSchema, insertSmtpSchema } from "@shared/schema";
import { initializeDatabase } from "./supabase";
import multer from "multer";
import nodemailer from "nodemailer";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  try {
    await initializeDatabase();
    console.log("Database initialized");
  } catch (e) {
    console.log("Database init note:", (e as Error).message);
  }

  app.get("/api/dashboard", async (_req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/customers", async (_req, res) => {
    try {
      const data = await storage.getCustomers();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/customers/:id", async (req, res) => {
    try {
      const data = await storage.getCustomer(Number(req.params.id));
      if (!data) return res.status(404).json({ message: "Not found" });
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/customers", async (req, res) => {
    try {
      const parsed = insertCustomerSchema.parse(req.body);
      const data = await storage.createCustomer(parsed);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.patch("/api/customers/:id", async (req, res) => {
    try {
      const data = await storage.updateCustomer(Number(req.params.id), req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.delete("/api/customers/:id", async (req, res) => {
    try {
      await storage.deleteCustomer(Number(req.params.id));
      res.json({ success: true });
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/services", async (req, res) => {
    try {
      const { category, state } = req.query;
      const data = await storage.getServices(category as string, state as string);
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/services/:id", async (req, res) => {
    try {
      const data = await storage.getService(Number(req.params.id));
      if (!data) return res.status(404).json({ message: "Not found" });
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/services", async (req, res) => {
    try {
      const parsed = insertServiceSchema.parse(req.body);
      const data = await storage.createService(parsed);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.patch("/api/services/:id", async (req, res) => {
    try {
      const data = await storage.updateService(Number(req.params.id), req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.delete("/api/services/:id", async (req, res) => {
    try {
      await storage.deleteService(Number(req.params.id));
      res.json({ success: true });
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/services/bulk", async (req, res) => {
    try {
      const { services } = req.body;
      const data = await storage.bulkCreateServices(services);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.get("/api/bundles", async (_req, res) => {
    try {
      const data = await storage.getBundles();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/bundles/:id/items", async (req, res) => {
    try {
      const data = await storage.getBundleItems(Number(req.params.id));
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/bundles", async (req, res) => {
    try {
      const { name, description, discount_percentage, discount_amount, service_ids } = req.body;
      const data = await storage.createBundle({ name, description, discount_percentage, discount_amount }, service_ids || []);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.delete("/api/bundles/:id", async (req, res) => {
    try {
      await storage.deleteBundle(Number(req.params.id));
      res.json({ success: true });
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/invoices", async (_req, res) => {
    try {
      const data = await storage.getInvoices();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/invoices/:id", async (req, res) => {
    try {
      const data = await storage.getInvoice(Number(req.params.id));
      if (!data) return res.status(404).json({ message: "Not found" });
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/invoices/:id/items", async (req, res) => {
    try {
      const data = await storage.getInvoiceItems(Number(req.params.id));
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/invoices", async (req, res) => {
    try {
      const { items, ...invoiceData } = req.body;
      const parsed = insertInvoiceSchema.parse(invoiceData);
      const data = await storage.createInvoice(parsed, items || []);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.patch("/api/invoices/:id", async (req, res) => {
    try {
      const data = await storage.updateInvoice(Number(req.params.id), req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.get("/api/orders", async (_req, res) => {
    try {
      const data = await storage.getOrders();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const data = await storage.getOrder(Number(req.params.id));
      if (!data) return res.status(404).json({ message: "Not found" });
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.patch("/api/orders/:id", async (req, res) => {
    try {
      const data = await storage.updateOrder(Number(req.params.id), req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.get("/api/orders/:id/notes", async (req, res) => {
    try {
      const data = await storage.getOrderNotes(Number(req.params.id));
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/orders/:id/notes", async (req, res) => {
    try {
      const data = await storage.createOrderNote({ ...req.body, order_id: Number(req.params.id) });
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.get("/api/orders/:id/documents", async (req, res) => {
    try {
      const data = await storage.getOrderDocuments(Number(req.params.id));
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/orders/:id/documents", upload.single("file"), async (req, res) => {
    try {
      const doc = await storage.createOrderDocument({
        order_id: Number(req.params.id),
        file_name: req.file?.originalname || "document",
        file_path: "",
        dropbox_path: "",
      });
      res.json(doc);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.get("/api/reminders", async (_req, res) => {
    try {
      const data = await storage.getReminders();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/reminders", async (req, res) => {
    try {
      const data = await storage.createReminder(req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.patch("/api/reminders/:id", async (req, res) => {
    try {
      const data = await storage.updateReminder(Number(req.params.id), req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.get("/api/smtp-accounts", async (_req, res) => {
    try {
      const data = await storage.getSmtpAccounts();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/smtp-accounts", async (req, res) => {
    try {
      const parsed = insertSmtpSchema.parse(req.body);
      const data = await storage.createSmtpAccount(parsed);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.patch("/api/smtp-accounts/:id", async (req, res) => {
    try {
      const data = await storage.updateSmtpAccount(Number(req.params.id), req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.delete("/api/smtp-accounts/:id", async (req, res) => {
    try {
      await storage.deleteSmtpAccount(Number(req.params.id));
      res.json({ success: true });
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.post("/api/send-email", async (req, res) => {
    try {
      const { smtp_account_id, to_emails, subject, body, html } = req.body;
      const accounts = await storage.getSmtpAccounts();
      const account = accounts.find(a => a.id === smtp_account_id);
      if (!account) return res.status(404).json({ message: "SMTP account not found" });

      const transporter = nodemailer.createTransport({
        host: account.host,
        port: account.port,
        secure: account.port === 465,
        auth: { user: account.username, pass: account.password },
      });

      await transporter.sendMail({
        from: `"Infinity Filer" <${account.email}>`,
        to: to_emails.join(", "),
        subject,
        text: body || "",
        html: html || body || "",
      });

      await storage.createEmailLog({
        smtp_account_id,
        from_email: account.email,
        to_emails,
        subject,
        body: html || body || "",
        status: "sent",
      });

      res.json({ success: true });
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/email-logs", async (_req, res) => {
    try {
      const data = await storage.getEmailLogs();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.get("/api/settings", async (_req, res) => {
    try {
      const data = await storage.getCompanySettings();
      res.json(data);
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  app.patch("/api/settings", async (req, res) => {
    try {
      const data = await storage.updateCompanySettings(req.body);
      res.json(data);
    } catch (e) { res.status(400).json({ message: (e as Error).message }); }
  });

  app.get("/api/reports", async (_req, res) => {
    try {
      const [customers, orders, invoices, services] = await Promise.all([
        storage.getCustomers(),
        storage.getOrders(),
        storage.getInvoices(),
        storage.getServices(),
      ]);
      res.json({ customers, orders, invoices, services });
    } catch (e) { res.status(500).json({ message: (e as Error).message }); }
  });

  return httpServer;
}
