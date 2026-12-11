import { Search } from "lucide-react";

export function AdminListSearch({
  action,
  query,
  placeholder,
  preservedParams = {},
}: {
  action: string;
  query: string;
  placeholder: string;
  preservedParams?: Record<string, string>;
}) {
  return (
    <form action={action} className="admin-list-search" method="get" role="search">
      <label>
        <span className="sr-only">{placeholder}</span>
        <input defaultValue={query} maxLength={100} name="q" placeholder={placeholder} type="search" />
      </label>
      {Object.entries(preservedParams).map(([name, value]) => (
        <input key={name} name={name} type="hidden" value={value} />
      ))}
      <button className="btn-secondary" type="submit">
        <Search aria-hidden="true" size={16} />
        <span>Search</span>
      </button>
    </form>
  );
}
