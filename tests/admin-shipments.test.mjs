import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("shipment schema preserves one parent order and enforces unique vendor/item assignments", () => {
  const migration = read("supabase/migrations/20261203030000_shipment_management.sql");

  assert.match(migration, /create table public\.shipments/);
  assert.match(migration, /create table public\.shipment_items/);
  assert.match(migration, /create table public\.shipment_events/);
  assert.match(migration, /unique \(order_id, vendor_id\)/);
  assert.match(migration, /unique \(order_item_id\)/);
  assert.match(migration, /for update/);
  assert.match(migration, /payment_status is distinct from 'paid'/);
  assert.match(migration, /stock_conflict/);
  assert.match(migration, /provide exactly one delivery plan for every vendor/);
});

test("shipment status RPC validates transitions and writes event and audit records transactionally", () => {
  const migration = read("supabase/migrations/20261203030000_shipment_management.sql");
  const statusFunction = migration.slice(
    migration.indexOf("create or replace function public.admin_update_shipment_status"),
    migration.indexOf("create or replace function public.admin_update_shipment_details"),
  );

  assert.match(statusFunction, /invalid shipment status transition/);
  assert.match(statusFunction, /insert into public\.shipment_events/);
  assert.match(statusFunction, /insert into public\.admin_audit_log/);
  assert.doesNotMatch(statusFunction, /update public\.orders/);
});

test("shipment RPCs are role-gated and address columns are excluded from direct table reads", () => {
  const migration = read("supabase/migrations/20261203030000_shipment_management.sql");
  const shipmentGrant = migration.slice(
    migration.indexOf("grant select ("),
    migration.indexOf("on public.shipments to authenticated"),
  );

  assert.match(shipmentGrant, /delivery_fee_kobo/);
  assert.doesNotMatch(shipmentGrant, /pickup_address|delivery_address/);
  assert.match(migration, /admin_has_role\('super_admin', 'support', 'operations'\)/);
  assert.match(migration, /v_can_read_addresses boolean := public\.admin_has_role\('super_admin', 'operations'\)/);
  assert.match(migration, /revoke all on table public\.delivery_partners, public\.shipments/);
  assert.match(migration, /grant execute on function public\.admin_create_shipments_for_order/);
});

test("shipment detail lets operations staff save validated carrier tracking", () => {
  const page = read("src/app/dashboard/(marketplace)/shipments/[id]/page.tsx");
  const actions = read("src/app/dashboard/(marketplace)/shipments/actions.ts");
  const shipmentParser = read("src/lib/shipments.ts");
  const trackingAction = actions.slice(actions.indexOf("export async function updateShipmentTrackingAction"));

  assert.match(page, /action=\{updateShipmentTrackingAction\}/);
  assert.match(page, /name="carrier_tracking_number"/);
  assert.match(page, /name="tracking_url"/);
  assert.match(page, /shipment\.carrier_tracking_number \?\? ""/);
  assert.match(page, /shipment\.tracking_url \?\? ""/);
  assert.match(trackingAction, /requirePermission\("shipments\.manage"\)/);
  assert.match(trackingAction, /supabase\.rpc\("admin_update_shipment_tracking"/);
  assert.match(trackingAction, /trackingUrlPattern\.test\(trackingUrl\)/);
  assert.match(shipmentParser, /carrier_tracking_number: carrierTrackingNumber/);
  assert.match(shipmentParser, /tracking_url: trackingUrl/);
  assert.match(shipmentParser, /value\.carrier_tracking_number \?\? null/);
  assert.match(shipmentParser, /value\.tracking_url \?\? null/);
  assert.match(trackingAction, /tracking-migration-missing/);
});
