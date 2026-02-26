# Infinity Filer Admin Portal

## Overview
Admin portal for Infinity Filer business (US LLC/C-Corp formation services). Built with React/TypeScript frontend and Express backend, using Supabase PostgreSQL for data storage.

## Architecture
- **Frontend**: React + TypeScript + Vite, Shadcn UI components, Wouter routing, TanStack React Query
- **Backend**: Express.js server, Supabase JS client (no Drizzle ORM)
- **Database**: Supabase PostgreSQL (tables must be created manually via Supabase dashboard)
- **Document Storage**: Dropbox integration (planned)
- **Email**: Nodemailer with multi-SMTP support

## Key Files
- `shared/schema.ts` - TypeScript interfaces and Zod schemas for all data models
- `server/supabase.ts` - Supabase client initialization and DB setup
- `server/storage.ts` - SupabaseStorage class implementing IStorage interface
- `server/routes.ts` - All API endpoints
- `client/src/App.tsx` - Root component with routing
- `client/src/components/app-sidebar.tsx` - Navigation sidebar
- `client/src/pages/` - All page components (dashboard, orders, customers, invoices, services, reminders, reports, emails, settings)

## Database Tables (Supabase)
- customers, services, bundle_packages, bundle_items
- invoices, invoice_items, orders, order_notes, order_documents
- reminders, smtp_accounts, email_logs, company_settings

## Features
- Dashboard with stats cards and recent activity
- Customer management (CRUD, search, referral tracking)
- Order management with notes and document uploads
- Invoice creation with line items, discounts, PDF export
- Service catalog (LLC/C-Corp formations for all 50 US states)
- Bulk service upload via Excel
- Bundle packages
- Compliance reminders (annual reports, franchise tax, BOI)
- Reports with Excel export
- Multi-SMTP email system with bulk send
- Company settings (bank details, company info)

## Environment Secrets
- SUPABASE_ANON_KEY, SUPABASE_DB_PASSWORD
- DROPBOX_APP_SECRET
- SESSION_SECRET

## Configuration
- SUPABASE_URL: https://xjwjkavutkadjxhxndkt.supabase.co
- Dropbox App Key: vv6gypecbdftjhh
- Logo: attached_assets/logo_1772131777440.png

## Notes
- Invoice numbers auto-generated: INV-YYMM-XXXX
- Order numbers auto-generated: ORD-YYMM-XXXX
- Creating an invoice automatically creates an associated order
- Query keys use full URL strings for the default fetcher (queryKey[0] = fetch URL)
- Default company: Infinity Filer, Meezan Bank, IBAN: PK45MEZN0000300108188443
