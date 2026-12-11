# SpaciMore Admin

A separate Next.js admin app using the same Supabase project and authentication as Spacemore.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set the same Supabase project URL and publishable key used by the Spacemore storefront.
3. Add `http://localhost:3001/auth/callback` to the Supabase project's allowed authentication redirect URLs. Set `NEXT_PUBLIC_SITE_URL` to the admin app origin in `.env.local` when it differs from `http://localhost:3001`.
4. Start the dashboard with `npm run dev`.

Admin access is restricted to authenticated users whose server-managed Supabase `app_metadata.role` is `admin`. Do not grant this role through user-editable metadata. The app uses the publishable key and the signed-in user's session; it does not expose a service-role key.

The admin app has its own responsive `/login` page with email/password and phone-code sign-in. Phone sign-in requires an appropriately configured Supabase SMS provider and an admin account with a phone number.

Admins can request a password reset from `/forgot-password`. The recovery email returns to `/auth/callback`, where the session is established before the admin chooses a new password.

The Users screen reads from a protected `admin_user_directory` table. Apply the SQL migration in `supabase/migrations` to the shared Supabase project (for example, in the Supabase SQL Editor) to create the table, enable admin-only reads, sync new Auth accounts, and backfill existing accounts. The admin app uses the signed-in session and publishable key; no service-role key is needed.

Run the migrations in filename order. `20261130085000_admin_foundation.sql` adds admin role helpers and the audit log; `20261130090000_admin_vendor_approvals.sql` (needs the marketplace `vendor_profiles` table) adds vendor review through the audited `review_vendor()` function.

The `/dashboard/notifications` center requires the canonical marketplace migration `supabase/migrations/20261210000000_in_app_notifications.sql`. Apply it after the order, vendor, catalog, and shipment migrations; new shared-project migrations belong in the marketplace repository.

The Operations Orders queue requires the marketplace repository's `20261201000000_orders_paystack_foundation.sql` to be applied first, followed by this repository's `20261201000000_admin_order_access.sql`. It gives support, super admins, and operations staff read-only access to orders and order items. Operations staff can see customer contact details only for customers with orders; finance staff do not have order access until a finance-specific, data-minimized view is implemented. The queue includes a follow-up filter and order detail view, but does not change payment or delivery statuses.

The Shipments detail page requires the marketplace migrations `20261203030000_shipment_management.sql`, `20261208110000_checkout_delivery_and_customer_tracking.sql`, and `20261208120000_operations_fulfillment_workflow.sql` in that order. The operations migration provides the audited status, ETA, and carrier-tracking RPCs used by this page; shipment tracking is entered manually from carrier-provided details.

Order cancellation/return review requires the marketplace migration `20261209100000_customer_order_requests_and_notifications.sql` after the shipment operations migration and this repository's `20261208123700_spacimore_official_store_products.sql` migration. The order detail screen lets authorized order staff approve or reject requests, mark approved returned items received, and record the confirmed Paystack refund reference. Refunds are not initiated by the app; process them manually in Paystack first. The migration also updates finance RPCs so completed return refunds reduce marketplace sales, commission, and external-vendor earnings. Customer email delivery uses the storefront's protected `/api/customer-notifications/dispatch` endpoint. Configure `SPACIMORE_WEB_URL` and the same server-only `CUSTOMER_NOTIFICATION_DISPATCH_TOKEN` in this app and the storefront, then configure the Resend credentials and sender on the storefront.

The catalog needs the marketplace repo's `20261130100000_catalog_foundation.sql` (categories, products, product images; prices in kobo) first, then this repo's `20261130110000_admin_catalog.sql`, which adds admin read access, `review_product()` and `save_category()`. Vendors can only save drafts or submit for review; only an admin can make a product live. Vendors list products at `/vendor/products` in the marketplace app, which needs the marketplace `20261130120000_product_images_storage.sql` migration (public `product-images` bucket, up to 3 JPG/PNG/WebP images of 1.3 MB each). The Products queue stays empty until a vendor submits one. Admins without an `admin_role` in `app_metadata` are treated as `super_admin`; set `admin_role` to `moderator`, `support` or `finance` to limit a future team member.

The dashboard's registered accounts metric also reads this directory, which includes non-admin buyers, vendors, and other accounts. The directory is read-only. Product and revenue figures and the Products screen show unconnected states until their corresponding marketplace backends are available.
