"use client";

import { useActionState } from "react";
import { reviewVendorAction, type VendorReviewState } from "@/app/dashboard/(marketplace)/vendors/actions";

const initialState: VendorReviewState = {};

export function VendorReviewForm({ vendorId, status }: { vendorId: string; status: string }) {
  const [state, action, pending] = useActionState(reviewVendorAction, initialState);

  return (
    <form action={action} className="vendor-review-form">
      <input name="vendorId" type="hidden" value={vendorId} />
      <label className="vendor-note-label" htmlFor="vendor-note">Review note (required to reject)</label>
      <textarea className="vendor-note" id="vendor-note" maxLength={1000} name="note" rows={3} />
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <div className="vendor-review-actions">
        {status !== "approved" && (
          <button className="btn" disabled={pending} name="decision" type="submit" value="approved">Approve vendor</button>
        )}
        {status !== "rejected" && (
          <button className="btn btn-danger" disabled={pending} name="decision" type="submit" value="rejected">Reject vendor</button>
        )}
      </div>
    </form>
  );
}
