# Infinity Filer Admin Portal

A full-stack business management application for Infinity Filer, built with React (frontend) and Express (backend), running together on port 5000.

## Architecture

- **Frontend**: React + TypeScript + Vite, served via Express in dev (middleware mode) and as static files in production
- **Backend**: Express.js (Node.js), TypeScript via `tsx`
- **Database**: Supabase (PostgreSQL) — accessed via `@supabase/supabase-js` client and direct PostgreSQL for migrations
- **Storage**: Dropbox integration for order document storage
- **Styling**: Tailwind CSS + Radix UI components (shadcn/ui)
- **State**: TanStack React Query

## Project Structure

```
client/         React frontend source
  src/
    pages/      Page components (Dashboard, Orders, Customers, Invoices, etc.)
    components/ Shared UI components
    hooks/      Custom React hooks
    lib/        Utilities and API client
server/         Express backend
  index.ts      Entry point, sets up Express + Vite middleware
  routes.ts     All API route handlers
  storage.ts    Supabase data access layer
  supabase.ts   Supabase client initialization
  migrate.ts    Database migration runner (direct PostgreSQL)
  dropbox.ts    Dropbox OAuth + file operations
  vite.ts       Vite dev server middleware setup
shared/
  schema.ts     Shared TypeScript types and Zod schemas
```

## Customer Schema Notes

- Customer `state` column renamed to `state_province` (label: "State/Province")
- Customer `address` column renamed to `residential_address` (label: "Residential Address")
- `company_name` is optional for customers
- Phone numbers stored as `{dialCode} {localNumber}` (e.g., "+92 3203682461")
- Shared `CustomerFormFields` component (`client/src/components/customer-form-fields.tsx`) used across Customers page, Create Invoice, and Edit Invoice dialogs
- Country data with dial codes and phone formats in `client/src/lib/countries.ts`

## Key Features

- Dashboard with stats (customers, orders, invoices, revenue)
- Customer management (CRM) with inline editing from customer detail page
- Orders show all services from the invoice (not just the first one)
- Customer can be edited directly from order detail page
- Service catalog with state-specific pricing
- Bundle packages with discounts
- Invoice creation and management with mandatory due dates
- Partial payment tracking with payment history
- Per-service payment allocation and dual-currency (USD/PKR) payment entry
- `invoice_payments` table tracks individual payments with USD/PKR amounts, exchange rate, service allocation, and notes
- Invoice `amount_paid` column auto-updated; status auto-transitions: pending → partial-paid → paid
- Server-side validation: payments must be positive and cannot exceed remaining balance
- `markOverdueInvoices()` handles both `pending` and `partial-paid` invoices
- Customer verification documents — upload/preview/download/delete identity documents (Passport, CNIC, SSN, etc.) stored in Dropbox under `/InfinityFiler/Customers/{name}/Verification/`
- `customer_documents` table with customer_id, file_name, document_name, dropbox_path
- Per-service formation dates — each service in an order has its own formation date; LLC/C-Corp services include mandatory state selection; stored in `formation_dates` JSONB on orders table with `FormationDateEntry` interface (date, state, service_name, label); server-side deep merge prevents overwrites
- Order activity log system — auto-tracks status changes, document uploads/deletions, note additions, include item status changes, and formation date updates
- `order_activity_logs` table with action type, description, optional file attachment (Dropbox), and PKT timestamps
- Manual activity logging with file attachment support via `/api/orders/:id/activity-logs`
- Order tracking with notes, documents, and "What's Included" checklist
- "What's Included" items tracked with pending/delivered status (red/green), notes, and file attachments per item
- `includes_meta` JSONB column on orders table stores per-item status and notes
- `linked_include` column on order_documents links files to specific include items
- Multi-file upload via `/api/orders/:id/documents/multi` for include-linked documents
- Dropbox integration for document storage
- SMTP email sending with templates
- Reminders system
- Reports
- Company settings
- Multi-payment methods: supports multiple bank accounts and payment links (e.g., Wise)
  - `payment_methods` table: type (bank_account/payment_link), label, bank details, currency, link_url, custom details (JSONB), is_enabled, sort_order
  - Enable/disable individual methods; only enabled methods appear on new invoices
  - `payment_methods_snapshot` JSONB column on invoices: freezes enabled methods at invoice creation time
  - Invoices display snapshot methods (frozen) or fall back to legacy company_settings bank details
  - Settings page: add/edit/delete/enable/disable payment methods with live preview

## Environment Variables

Set in `.replit` `[userenv.shared]`:
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_DB_HOST`, `SUPABASE_DB_PORT`, `SUPABASE_DB_NAME`, `SUPABASE_DB_USER` — Direct DB connection
- `DROPBOX_APP_KEY` — Dropbox OAuth app key

Required secrets (set in Replit Secrets):
- `SUPABASE_ANON_KEY` — Supabase anonymous API key
- `SUPABASE_DB_PASSWORD` — Supabase database password
- `DROPBOX_APP_SECRET` — Dropbox OAuth app secret (optional, needed for Dropbox features)

## Development

```bash
npm run dev       # Start dev server (port 5000)
npm run build     # Build for production
npm run start     # Run production build
npm run db:push   # Push schema changes to Supabase
```

## Filtering
- **Orders page**: Filters by order status, invoice status, referral, service, category, and state
- **Invoices page**: Filters by status and category
- Categories are derived from invoice_items → services (the `category` field on each service)
- Both APIs (`/api/orders`, `/api/invoices`) return `all_categories: string[]` per record

## LLC Type & Compliance Tracking

- **LLC Type**: `invoice_items.llc_type` field tracks 'single-member' or 'multi-member' for LLC Formation services
- **Federal Tax Reminder**: `services.federal_tax_reminder` field (defaults to "April 15" for LLC/C-Corp categories)
- **Compliance Records**: `compliance_records` table tracks annual report and federal tax obligations per order/service
  - Auto-created when formation dates are set on orders via `autoCreateComplianceRecords()`
  - Also auto-created when viewing order detail page (if formation dates exist but no compliance records yet)
  - `annual_report_due` calculated from `services.annual_report_deadline` + formation date; supports all state-specific formats:
    - "Anniversary month" → 1st of formation month (Wyoming, California, etc.)
    - "Anniversary date" → exact formation date (Arizona C-Corp, Connecticut C-Corp, etc.)
    - "End of anniversary month" / "Last day of anniversary month" → last day of formation month (Nevada, Virginia)
    - "Anniversary quarter" / "End of anniversary quarter" → last day of formation quarter (Hawaii, Wisconsin)
    - "Within 2.5 months of anniversary" → 2.5 months after formation month (Vermont)
    - "Within 4 months of fiscal year end" → April 15 (Tennessee)
    - "15th day of 4th month" → 15th of (formation_month + 3) (Kansas, NC C-Corp, TN C-Corp)
    - "May 15 (franchise tax)" → fixed May 15 (Texas)
    - "Apr 1 (biennial)" → April 1 every 2 years (Iowa, Nebraska)
    - "By Jan 2" → fixed Jan 2 (Alaska)
    - "Between Jan 1 - Apr 1" → Jan 1 (Georgia)
    - Fixed dates: "1-Jun", "30-Jun", "15-Apr", "15-Feb", "1-May", "1-Mar", etc.
    - "N/A" → no annual report due (Alabama, Idaho, Mississippi, etc.)
  - `federal_tax_due`: Single-member LLC and C-Corp → April 15; Multi-member LLC (Partnership) → March 15
  - If formed in current year, both annual report and federal tax dates are set to next year
  - Statuses: 'pending' | 'submitted'
  - When annual report OR federal tax marked 'submitted', auto-advances to next year's correct deadline and resets to 'pending'
  - Mark Submitted dialog available on both Order page and Compliance page with optional doc upload
  - **Order Detail Compliance**: Self-contained `OrderComplianceDetail` component — no "View All" link; shows only that order's compliance records with expandable details including due date badges, document upload/download/delete, compliance history, reminders, and WhatsApp quick-send — all scoped to the specific order
- **Auto Reminders**: `generateComplianceReminders()` runs on dashboard load AND after compliance record creation
  - Creates 3 reminders per compliance item: 60 days, 30 days, and 14 days before due date
  - Uniqueness keyed by type + order_id + due_date + title (prevents duplicates)
- **Compliance Page** (`/compliance`): Dedicated page with full compliance records, expandable details, document storage, reminder sending
  - Compliance ID (CR-{id}) displayed with LLC type, state, formation date
  - Red urgent tags for items due within 30 days, overdue badges
  - Expandable cards showing: linked order, compliance details, due dates with actions
  - Per-record document upload (stored in Dropbox at `/InfinityFiler/Compliance/{CompanyName}/CR-{id}/`)
  - Send Reminder buttons: Email (SMTP) + WhatsApp (wa.me deep link from +923203682461) + Both
  - "Advance to Next Year" with confirmation dialog, optional doc upload, and 5-second undo
  - "Mark Submitted" for individual Annual Report or Federal Tax with optional doc upload
  - "Send Both Reminders" button for sending annual report + federal tax reminders together
  - Individual reminder sending per Annual Report or Federal Tax (Email, WhatsApp, or Both)
- **Compliance Documents**: `compliance_documents` table with compliance_id, file_name, document_name, dropbox_path, document_type
- **Compliance History**: `compliance_history` table tracks completed filings (year, type, due_date, completed_at); records logged when marking submitted or advancing year; shown in green cards on compliance detail view
- **Date Calculation Rules**:
  - If formation year > current year (future formation): due dates start in formationYear+1
  - If formation year === current year: due dates start in currentYear+1
  - If formation in past: use nearest upcoming deadline
- **Dashboard Refresh Sync**: "Refresh Database" button now also syncs all compliance records (recalculates dates from formation data) and generates compliance reminders
- **Send Reminder API**: `POST /api/compliance-records/:id/send-reminder` — sends email via SMTP, returns WhatsApp deep link, logs reminder
- **Advance Year API**: `POST /api/compliance-records/:id/advance-year` — advances annual_report_due and federal_tax_due to next year
- **Reminder Detail Dialog**: Click any reminder to see full details, linked compliance record, send via Email/WhatsApp/Both
- **API Routes**:
  - `GET /api/compliance-records` — list all
  - `GET /api/orders/:id/compliance` — per order (only records for that specific order)
  - `POST /api/orders/:id/compliance` — create/update (with `{auto: true}` triggers auto-creation from formation dates)
  - `PATCH /api/compliance-records/:id` — update status (auto-logs history + advances to next year on submit)
  - `DELETE /api/compliance-records/:id` — delete a record
  - `GET /api/compliance-records/:id/documents` — list compliance documents
  - `POST /api/compliance-records/:id/documents` — upload compliance document
  - `DELETE /api/compliance-documents/:id` — delete compliance document
  - `GET /api/compliance-documents/:id/download` — download compliance document
  - `POST /api/compliance-records/:id/send-reminder` — send reminder via email/whatsapp
  - `POST /api/compliance-records/:id/advance-year` — advance due dates to next year (returns previousState for undo, logs history)
  - `POST /api/compliance-records/:id/undo-advance` — undo advance (restore previous dates)
  - `GET /api/compliance-records/:id/history` — get completion history for a compliance record

## Deployment

- Target: Autoscale
- Build: `npm run build`
- Run: `node ./dist/index.cjs`
