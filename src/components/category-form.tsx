"use client";

import { useActionState } from "react";
import { saveCategoryAction, type CategoryState } from "@/app/dashboard/(marketplace)/categories/actions";

const initialState: CategoryState = {};

type Category = { id: string; name: string; slug: string; is_active: boolean };

export function CategoryForm({ category }: { category?: Category }) {
  const [state, action, pending] = useActionState(saveCategoryAction, initialState);

  return (
    <form action={action} className="category-form">
      {category ? <input name="id" type="hidden" value={category.id} /> : null}
      <input aria-label="Category name" className="vendor-note" defaultValue={category?.name} maxLength={80} name="name" placeholder="Name" required />
      <input aria-label="Category slug" className="vendor-note" defaultValue={category?.slug} maxLength={80} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="slug-like-this" required />
      <label className="category-active"><input defaultChecked={category?.is_active ?? true} name="isActive" type="checkbox" /> Active</label>
      <button className="btn" disabled={pending} type="submit">{category ? "Save" : "Add category"}</button>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.done ? <p className="vendor-review-notice" role="status">{state.done}</p> : null}
    </form>
  );
}
