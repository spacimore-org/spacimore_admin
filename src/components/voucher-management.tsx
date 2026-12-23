"use client";

import { useActionState } from "react";
import {
  createVoucherAction,
  setVoucherActiveAction,
  type VoucherActionState,
} from "@/app/dashboard/ecommerce-management/vouchers-actions";

type Voucher = {
  id: string;
  code: string;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  minimum_subtotal_kobo: number;
  maximum_discount_kobo: number | null;
  total_usage_limit: number | null;
  per_customer_limit: number;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  active_usage_count: number;
  created_at: string;
};

const initialState: VoucherActionState = {};

export function VoucherManagement({
  initialVouchers,
  loadError,
}: {
  initialVouchers: Voucher[];
  loadError: string;
}) {
  const [state, action, pending] = useActionState(createVoucherAction, initialState);
  const vouchers = initialVouchers;

  return (
    <div className="page-content service-dashboard management-dashboard">
      <div className="page-heading service-page-heading">
        <div>
          <p className="eyebrow">SpaciMore / Ecommerce Management</p>
          <h1>Promotions &amp; Discounts</h1>
          <p className="page-description">Create voucher campaigns for marketplace customers.</p>
        </div>
        <span className="service-status"><span aria-hidden="true" /> Voucher system</span>
      </div>

      <section className="panel voucher-create-panel">
        <div className="panel-heading"><div><h2>Create voucher</h2><p>Customers can enter this code in the marketplace cart.</p></div></div>
        <form action={action} className="voucher-create-form">
          <label>Voucher code<input name="code" maxLength={32} pattern="[A-Za-z0-9_-]{3,32}" placeholder="WELCOME10" required /></label>
          <label>Discount type
            <select name="discountType" defaultValue="percentage">
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed amount</option>
            </select>
          </label>
          <label>Discount value<input name="discountValue" type="number" min="0.01" step="0.01" required /></label>
          <label>Minimum spend (₦)<input name="minimumSpend" type="number" min="0" step="0.01" defaultValue="0" /></label>
          <label>Maximum discount (₦, optional)<input name="maximumDiscount" type="number" min="0.01" step="0.01" /></label>
          <label>Total usage limit (optional)<input name="totalLimit" type="number" min="1" step="1" /></label>
          <label>Uses per customer<input name="perCustomerLimit" type="number" min="1" step="1" defaultValue="1" required /></label>
          <label>Starts at<input name="startsAt" type="datetime-local" required /></label>
          <label>Expires at (optional)<input name="expiresAt" type="datetime-local" /></label>
          <div className="voucher-form-actions">
            <button className="btn" disabled={pending} type="submit">{pending ? "Creating…" : "Create voucher"}</button>
            {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
            {state.done ? <p className="vendor-review-notice" role="status">{state.done}</p> : null}
          </div>
        </form>
      </section>

      <section className="panel voucher-list-panel">
        <div className="panel-heading"><div><h2>Voucher campaigns</h2><p>Active and inactive marketplace vouchers.</p></div></div>
        {loadError ? <p className="form-error" role="alert">{loadError}</p> : null}
        {vouchers.length ? (
          <div className="voucher-table">
            {vouchers.map((voucher) => (
              <article className="voucher-row" key={voucher.id}>
                <div><strong>{voucher.code}</strong><small>{voucher.discount_type === "fixed" ? `₦${(voucher.discount_value / 100).toLocaleString("en-NG")} fixed` : `${voucher.discount_value / 100}% off`}</small></div>
                <div><span>Uses</span><strong>{voucher.active_usage_count}{voucher.total_usage_limit ? ` / ${voucher.total_usage_limit}` : ""}</strong></div>
                <div><span>Minimum spend</span><strong>₦{(voucher.minimum_subtotal_kobo / 100).toLocaleString("en-NG")}</strong></div>
                <div><span>Expires</span><strong>{voucher.expires_at ? new Date(voucher.expires_at).toLocaleString() : "No expiry"}</strong></div>
                <form action={setVoucherActiveAction}>
                  <input name="id" type="hidden" value={voucher.id} />
                  <input name="isActive" type="hidden" value={voucher.is_active ? "false" : "true"} />
                  <button className="btn" type="submit">{voucher.is_active ? "Deactivate" : "Activate"}</button>
                </form>
              </article>
            ))}
          </div>
        ) : !loadError ? <p className="page-description">No voucher campaigns yet.</p> : null}
      </section>
    </div>
  );
}
