"use client";

import { useActionState } from "react";
import { reviewProductAction, type ProductReviewState } from "@/app/dashboard/(marketplace)/products/actions";

const initialState: ProductReviewState = {};

export function ProductReviewForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(reviewProductAction, initialState);

  if (state.done) return <p className="vendor-review-notice" role="status">{state.done}</p>;

  return (
    <form action={action} className="product-review-form">
      <input name="productId" type="hidden" value={productId} />
      <input aria-label="Review note (required to reject)" className="vendor-note" maxLength={1000} name="note" placeholder="Reason (required to reject)" />
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <div className="vendor-review-actions">
        <button className="btn" disabled={pending} name="decision" type="submit" value="live">Approve</button>
        <button className="btn btn-danger" disabled={pending} name="decision" type="submit" value="rejected">Reject</button>
      </div>
    </form>
  );
}
