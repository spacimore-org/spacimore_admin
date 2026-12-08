"use client";

import { useActionState } from "react";
import {
  configurePlatformStoreAction,
  type AdminProductState,
} from "@/app/dashboard/(marketplace)/products/actions";

type StoreCandidate = {
  user_id: string;
  store_name: string;
  business_name: string | null;
  legal_full_name: string | null;
};

const initialState: AdminProductState = {};

export function PlatformStoreSetup({ candidates }: { candidates: StoreCandidate[] }) {
  const [state, formAction, pending] = useActionState(configurePlatformStoreAction, initialState);

  if (!candidates.length) {
    return (
      <div>
        <p className="collection-message">
          No eligible account is available. Register and approve a dedicated seller account with the store name
          {" "}<strong>SpaciMore Official Store</strong>; it must not have any product listings.
        </p>
        {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      </div>
    );
  }

  return (
    <form action={formAction} className="admin-product-form">
      <p className="page-description">
        Assign a verified, empty SpaciMore account as the official seller. Existing vendor accounts are never selected automatically.
      </p>
      <label>
        Official store account
        <select defaultValue="" name="vendorId" required>
          <option disabled value="">Select the dedicated SpaciMore account</option>
          {candidates.map((candidate) => (
            <option key={candidate.user_id} value={candidate.user_id}>
              {candidate.store_name} — {candidate.business_name || candidate.legal_full_name || candidate.user_id}
            </option>
          ))}
        </select>
      </label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.done ? <p className="vendor-review-notice" role="status">{state.done}</p> : null}
      <div className="admin-product-form-actions">
        <button className="btn" disabled={pending} type="submit">
          {pending ? "Configuring..." : "Configure official store"}
        </button>
      </div>
    </form>
  );
}
