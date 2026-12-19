# SpaciMore Admin

A separate Next.js admin app using the same Supabase project and authentication as Spacemore.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set the same Supabase project URL and publishable key used by the Spacemore storefront.
3. Add `http://localhost:3001/auth/callback` to the Supabase project's allowed authentication redirect URLs. Set `NEXT_PUBLIC_SITE_URL` to the admin app origin in `.env.local` when it differs from `http://localhost:3001`.
4. Start the dashboard with `npm run dev`.

Admin access is restricted to authenticated users with a verified email, a supported server-managed staff role, and no suspension flag. Do not grant staff access through user-editable metadata. Normal dashboard data access uses the signed-in user's session and database permissions. Staff invitations require `SUPABASE_SERVICE_ROLE_KEY` as a server-only environment variable; never prefix it with `NEXT_PUBLIC_` or expose it to client code.

The admin app has its own responsive `/login` page with email/password and phone-code sign-in. Phone sign-in requires an appropriately configured Supabase SMS provider and an admin account with a phone number.

Admins can request a password reset from `/forgot-password`. The recovery email returns to `/auth/callback`, where the session is established before the admin chooses a new password.

The Users screen reads from a protected `admin_user_directory` table. Apply the canonical SQL migrations from the marketplace repository to the shared Supabase project (for example, in the Supabase SQL Editor) to create the table, enable role-aware reads, sync new Auth accounts, and backfill existing accounts. The copies in this repository are historical; see `supabase/MIGRATIONS.md`.

The Staff & Access screen requires the marketplace repository's `20261204090000_admin_staff_security.sql` and `20261219020000_admin_staff_workspace_access.sql` migrations. Configure `SUPABASE_SERVICE_ROLE_KEY` on the admin server before sending invitations. The service key is used only by the server-side invite action; role changes, suspensions, and reactivations go through authenticated, permission-checked database functions.

General workspace access follows the database role matrix: operations can open Ecommerce and Storage; catalog managers Ecommerce; vendor managers and moderators Artisan and service workspaces; finance SpaceKoin; customer support and support Rewards, Communications, and service workspaces. Staff, audit, business management, system settings, and agent management are super-admin-only. The general workspaces and service pages are still UI-only previews with no connected business data; these permissions control preview access, not an implementation of those backend workflows.

Run the migrations in filename order. `20261130085000_admin_foundation.sql` adds admin role helpers and the audit log; `20261130090000_admin_vendor_approvals.sql` (needs the marketplace `vendor_profiles` table) adds vendor review through the audited `review_vendor()` function.

The `/dashboard/notifications` center requires the canonical marketplace migration `supabase/migrations/20261210000000_in_app_notifications.sql`. Apply it after the order, vendor, catalog, and shipment migrations; new shared-project migrations belong in the marketplace repository.

The Operations Orders queue requires the marketplace repository's `20261201000000_orders_paystack_foundation.sql` to be applied first, followed by this repository's `20261201000000_admin_order_access.sql`. It gives support, super admins, and operations staff read-only access to orders and order items. Operations staff can see customer contact details only for customers with orders; finance staff do not have order access until a finance-specific, data-minimized view is implemented. The queue includes a follow-up filter and order detail view, but does not change payment or delivery statuses.

The Shipments detail page requires the marketplace migrations `20261203030000_shipment_management.sql`, `20261208110000_checkout_delivery_and_customer_tracking.sql`, and `20261208120000_operations_fulfillment_workflow.sql` in that order. The operations migration provides the audited status, ETA, and carrier-tracking RPCs used by this page; shipment tracking is entered manually from carrier-provided details.

Order cancellation/return review requires the marketplace migration `20261209100000_customer_order_requests_and_notifications.sql` after the shipment operations migration and this repository's `20261208123700_spacimore_official_store_products.sql` migration. The order detail screen lets authorized order staff approve or reject requests, mark approved returned items received, and record the confirmed Paystack refund reference. Refunds are not initiated by the app; process them manually in Paystack first. The migration also updates finance RPCs so completed return refunds reduce marketplace sales, commission, and external-vendor earnings. Customer email delivery uses the storefront's protected `/api/customer-notifications/dispatch` endpoint. Configure `SPACIMORE_WEB_URL` and the same server-only `CUSTOMER_NOTIFICATION_DISPATCH_TOKEN` in this app and the storefront, then configure the Resend credentials and sender on the storefront.

The catalog needs the marketplace repo's `20261130100000_catalog_foundation.sql` (categories, products, product images; prices in kobo) first, then this repo's historical `20261130110000_admin_catalog.sql` copy, which adds admin read access, `review_product()` and `save_category()`. Vendors can only save drafts or submit for review; only authorized staff can make a product live. Vendors list products at `/vendor/products` in the marketplace app, which needs the marketplace `20261130120000_product_images_storage.sql` migration (public `product-images` bucket, up to 3 JPG/PNG/WebP images of 1.3 MB each). The Products queue stays empty until a vendor submits one. The Staff & Access screen provisions invited staff and manages all eight supported roles; verified staff without a valid explicit role are denied access.

The dashboard's registered accounts metric also reads this directory, which includes non-admin buyers, vendors, and other accounts. The directory is read-only. Product and revenue figures and the Products screen show unconnected states until their corresponding marketplace backends are available.
