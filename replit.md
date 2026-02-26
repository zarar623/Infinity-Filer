# Infinity Filer Admin Portal

## Overview
Admin portal for Infinity Filer business (US LLC/C-Corp formation services). Built with React/TypeScript frontend and Express backend, using Supabase PostgreSQL for data storage.

## Architecture
- **Frontend**: React + TypeScript + Vite, Shadcn UI components, Wouter routing, TanStack React Query
- **Backend**: Express.js server, Supabase JS client (no Drizzle ORM)
- **Database**: Supabase PostgreSQL - tables auto-created via direct PG connection in `server/migrate.ts`
- **Document Storage**: Dropbox API v2 integration with OAuth 2.0 (refresh token flow)
- **Email**: Nodemailer with multi-SMTP support

## Key Files
- `shared/schema.ts` - TypeScript interfaces and Zod schemas for all data models
- `server/supabase.ts` - Supabase client initialization
- `server/migrate.ts` - Database migration (creates all tables via direct PG connection)
- `server/storage.ts` - SupabaseStorage class implementing IStorage interface
- `server/routes.ts` - All API endpoints
- `server/dropbox.ts` - Dropbox OAuth, upload, download, delete operations
- `client/src/App.tsx` - Root component with routing
- `client/src/components/app-sidebar.tsx` - Navigation sidebar
- `client/src/pages/` - All page components

## Database Tables (Supabase)
- customers, services, bundle_packages, bundle_items
- invoices, invoice_items (with includes JSONB), orders (with includes JSONB, referral_name), order_notes, order_documents (with document_name)
- reminders, smtp_accounts, email_logs, company_settings (with dropbox_refresh_token)

## Features
- Dashboard with stats cards and recent activity
- Customer management (CRUD, search, referral tracking)
- Order management with notes, document uploads to Dropbox, "What's Included" display, and referral tracking
- Invoice creation with line items, discounts, "What's Included", professional PDF export
- Service catalog with conditional forms: LLC/C-Corp shows state-specific fields (fees, taxes, deadlines); general services (ITIN, Taxation, etc.) show simplified form (charges, timeframe, requirements, notes)
- Services have `notes` and `timeframe` fields for general services
- Bulk service upload via Excel (with "What's Included" column, pipe-separated)
- Add/Edit Service dialog with tag-style "What's Included" builder, multi-select with bulk delete
- Bundle packages with 3 discount modes: percentage on total, fixed amount, or per-service discounts
- Bundle items store full service metadata (name, category, state, price, item_discount)
- Invoice creation has "Add Services & Bundles" sidebar with search and tabs; bundles add all services as line items with bundle badge and auto-apply discounts
- Compliance reminders (annual reports, franchise tax, BOI)
- Reports with Excel export
- Multi-SMTP email system with bulk send
- Company settings (bank details, company info, Dropbox connection, currency conversion tax rate)
- PKR currency conversion on invoices: live USD→PKR rate from ExchangeRate-API (open.er-api.com), 1-hour server-side cache, configurable bank conversion tax (default 10%)
  - PKR conversion is optional per invoice (toggle on create-invoice page)
  - Exchange rate, tax rate, and all PKR amounts are frozen at invoice creation time (stored in invoices table: pkr_enabled, pkr_rate, pkr_tax_rate, pkr_amount, pkr_tax_amount, pkr_total)
  - Changing the tax rate in settings only affects new invoices, not existing ones
  - PKR section appears after Total Due USD and before Payment Information on both detail page and PDF

## Dropbox Integration
- OAuth 2.0 flow: Settings page > "Connect Dropbox" button > Dropbox authorization > callback stores refresh token
- Files stored at: `/InfinityFiler/Orders/[Company Name - Order#]/[Document Name]`
- Upload requires Dropbox to be connected (enforced on both frontend and backend)
- Documents can be downloaded and deleted from order detail page
- Refresh token stored in company_settings table, access tokens auto-refreshed
- State parameter used for CSRF protection in OAuth flow

## Environment Variables
- SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_DB_PASSWORD
- SUPABASE_DB_HOST, SUPABASE_DB_PORT, SUPABASE_DB_NAME, SUPABASE_DB_USER
- DROPBOX_APP_KEY, DROPBOX_APP_SECRET
- SESSION_SECRET

## Configuration
- SUPABASE_URL: https://xjwjkavutkadjxhxndkt.supabase.co
- Dropbox App Key: vv6gypecbdftjhh
- Logo: attached_assets/logo_1772131777440.png

## Notes
- Invoice numbers auto-generated: INV-YYMM-XXXX
- Order numbers auto-generated: ORD-YYMM-XXXX
- Creating an invoice automatically creates an associated order with "includes" and referral_name (from customer.referred_by) carried over
- Query keys use full URL strings for the default fetcher (queryKey[0] = fetch URL)
- Default company: Infinity Filer, Meezan Bank, IBAN: PK45MEZN0000300108188443
- Bulk upload template: "What's Included" column uses pipe (|) separator for multiple items
- Package: `pg` installed for direct PostgreSQL connection during migration
- Dropbox callback URL must be registered in Dropbox developer console (redirect URI)
