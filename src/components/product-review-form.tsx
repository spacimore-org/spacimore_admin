"use client";

import { X } from "lucide-react";
import { useActionState, useRef } from "react";
import { reviewProductAction, type ProductReviewState } from "@/app/dashboard/(marketplace)/products/actions";

const initialState: ProductReviewState = {};
const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

type ProductForReview = {
  id: string;
  name: string;
  description: string | null;
  priceKobo: number;
  stockQuantity: number;
  category: string | null;
  vendor: string | null;
  colorOptions: string[];
  sizeOptions: string[];
  weightKg: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  images: { url: string; position: number }[];
};

function formatProductOptions(options: string[]) {
  return options.length ? options.join(", ") : "None provided";
}

export function ProductReviewForm({ product }: { product: ProductForReview }) {
  const [state, action, pending] = useActionState(reviewProductAction, initialState);
  const dialogRef = useRef<HTMLDialogElement>(null);

  if (state.done) return <p className="vendor-review-notice" role="status">{state.done}</p>;

  return (
    <div className="product-review-form">
      <button
        className="btn"
        onClick={() => {
          const dialog = dialogRef.current;
          if (dialog && !dialog.open) dialog.showModal();
        }}
        type="button"
      >
        Review
      </button>
      <dialog
        aria-labelledby={`product-review-title-${product.id}`}
        className="product-review-dialog"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        ref={dialogRef}
      >
        <section className="product-review-panel">
          <header className="product-review-heading">
            <div>
              <p className="eyebrow">Vendor submission</p>
              <h2 id={`product-review-title-${product.id}`}>Review {product.name}</h2>
            </div>
            <button aria-label="Close product review" className="product-review-close" onClick={() => dialogRef.current?.close()} type="button">
              <X aria-hidden="true" size={20} />
            </button>
          </header>

          <div className="product-review-content">
            <section aria-label="Product images" className="product-review-images">
              {product.images.length ? product.images.map((image, index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt={`${product.name}, image ${index + 1}`} key={`${image.position}-${image.url}`} src={image.url} />
              )) : <p>No product images provided.</p>}
            </section>

            <dl className="product-review-details">
              <div><dt>Vendor</dt><dd>{product.vendor ?? "Unknown"}</dd></div>
              <div><dt>Category</dt><dd>{product.category ?? "Uncategorised"}</dd></div>
              <div><dt>Price</dt><dd>{naira.format(product.priceKobo / 100)}</dd></div>
              <div><dt>Stock</dt><dd>{product.stockQuantity}</dd></div>
              <div><dt>Colors</dt><dd>{formatProductOptions(product.colorOptions)}</dd></div>
              <div><dt>Sizes</dt><dd>{formatProductOptions(product.sizeOptions)}</dd></div>
              <div><dt>Unit weight</dt><dd>{product.weightKg === null ? "Not provided" : `${product.weightKg} kg`}</dd></div>
              <div>
                <dt>Package dimensions</dt>
                <dd>
                  {product.lengthCm === null || product.widthCm === null || product.heightCm === null
                    ? "Not provided"
                    : `${product.lengthCm} × ${product.widthCm} × ${product.heightCm} cm`}
                </dd>
              </div>
            </dl>

            <section className="product-review-description">
              <h3>Description</h3>
              <p>{product.description?.trim() || "No description provided."}</p>
            </section>

            <form action={action} className="product-review-decision-form">
              <input name="productId" type="hidden" value={product.id} />
              <label className="vendor-note-label" htmlFor={`product-review-note-${product.id}`}>
                Rejection reason <span>(required to reject; visible to the vendor)</span>
              </label>
              <textarea
                className="vendor-note"
                id={`product-review-note-${product.id}`}
                maxLength={1000}
                name="note"
                placeholder="Explain what needs to change before this product can be approved."
                rows={4}
              />
              {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
              <p className="admin-product-help">The vendor can see this feedback on the rejected product and its edit page.</p>
              <div className="vendor-review-actions">
                <button className="btn" disabled={pending} name="decision" type="submit" value="live">
                  {pending ? "Saving..." : "Approve"}
                </button>
                <button className="btn btn-danger" disabled={pending} name="decision" type="submit" value="rejected">
                  {pending ? "Saving..." : "Reject"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </dialog>
    </div>
  );
}
