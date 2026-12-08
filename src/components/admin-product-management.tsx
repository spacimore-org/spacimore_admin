"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, type FormEvent } from "react";
import {
  changeAdminProductStatusAction,
  createAdminProductAction,
  updateAdminProductAction,
  type AdminProductState,
} from "@/app/dashboard/(marketplace)/products/actions";

type CategoryOption = { id: string; name: string };
type EditableProduct = {
  id: string;
  name: string;
  description: string | null;
  priceKobo: number;
  stockQuantity: number;
  categoryId: string | null;
  status: string;
  images: { id: string; url: string }[];
};

const initialState: AdminProductState = {};

export function AdminProductForm({
  categories,
  product,
}: {
  categories: CategoryOption[];
  product?: EditableProduct;
}) {
  const actionFunction = product ? updateAdminProductAction : createAdminProductAction;
  const [state, formAction, pending] = useActionState(actionFunction, initialState);

  return (
    <form action={formAction} className="admin-product-form" key={state.nonce ?? 0}>
      {product ? <input name="productId" type="hidden" value={product.id} /> : null}
      <label>
        Product name
        <input autoComplete="off" maxLength={160} name="name" required defaultValue={product?.name ?? ""} />
      </label>
      <label>
        Description
        <textarea maxLength={5000} name="description" rows={5} defaultValue={product?.description ?? ""} />
      </label>
      <div className="admin-product-form-row">
        <label>
          Price (NGN)
          <input
            max="999999999.99"
            min="0.01"
            name="price"
            required
            step="0.01"
            type="number"
            defaultValue={product ? (product.priceKobo / 100).toFixed(2) : ""}
          />
        </label>
        <label>
          Stock quantity
          <input
            max="999999"
            min="0"
            name="stock"
            required
            step="1"
            type="number"
            defaultValue={product?.stockQuantity ?? 0}
          />
        </label>
      </div>
      <label>
        Category
        <select defaultValue={product?.categoryId ?? ""} name="categoryId">
          <option value="">Uncategorised</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>

      {product?.images.length ? (
        <fieldset className="admin-product-images">
          <legend>Current images</legend>
          {product.images.map((image, index) => (
            <label className="admin-product-image-option" key={image.id}>
              <Image alt={`Product image ${index + 1}`} height={72} src={image.url} unoptimized width={72} />
              <input name="removeImageIds" type="checkbox" value={image.id} />
              Remove image
            </label>
          ))}
        </fieldset>
      ) : null}
      <label>
        {product ? "Add images" : "Product images"}
        <input accept="image/jpeg,image/png,image/webp" multiple name="images" type="file" />
        <span className="admin-product-help">Up to 3 images total. JPG, PNG or WebP; maximum 1.3 MB per image.</span>
      </label>
      <p className="admin-product-help">SpaciMore Official Store products publish immediately and do not enter vendor review.</p>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.done ? <p className="vendor-review-notice" role="status">{state.done}</p> : null}
      <div className="admin-product-form-actions">
        <button className="btn" disabled={pending} name="intent" type="submit" value="publish">
          {pending ? "Publishing..." : product ? "Save and publish" : "Create and publish"}
        </button>
      </div>
    </form>
  );
}

export function AdminProductActions({ productId, status }: { productId: string; status: string }) {
  const [state, formAction, pending] = useActionState(changeAdminProductStatusAction, initialState);
  const archived = status === "archived";
  const canEdit = !archived;

  function confirmRemoval(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter instanceof HTMLButtonElement && submitter.value === "remove") {
      const message = status === "draft" || status === "rejected"
        ? "Remove this unpublished product? Products with order history will be archived instead."
        : "Archive this product so it is no longer listed?";
      if (!window.confirm(message)) event.preventDefault();
    }
  }

  return (
    <div className="admin-product-row-actions">
      {canEdit ? <Link className="overview-link" href={`/dashboard/products/${productId}/edit`}>Edit</Link> : null}
      <form action={formAction} onSubmit={confirmRemoval}>
        <input name="productId" type="hidden" value={productId} />
        <button className={archived ? "btn" : "btn btn-danger"} disabled={pending} name="intent" type="submit" value={archived ? "restore" : "remove"}>
          {pending ? "Saving..." : archived ? "Restore" : status === "draft" || status === "rejected" ? "Remove" : "Archive"}
        </button>
      </form>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.done ? <p className="vendor-review-notice" role="status">{state.done}</p> : null}
    </div>
  );
}
