# Admin Dashboard Components - Usage Guide

## Component Architecture

The admin dashboard uses a modular, reusable component structure for the marketplace admin interface.

## Core Components

### 1. AdminShell (Layout Wrapper)
**File**: `src/components/admin-shell.tsx`

The main layout component that wraps all dashboard pages.

**Props**:
```typescript
{
  children: React.ReactNode;
  email: string;
}
```

**Includes**:
- Sidebar navigation
- Top bar with status
- Main content area

**Usage**:
```tsx
<AdminShell email={user.email}>
  {children}
</AdminShell>
```

**Features**:
- Fixed sidebar (260px)
- Responsive top bar (70px)
- Brand logo with emoji
- User profile section
- Sign out functionality

---

### 2. SidebarNav (Navigation)
**File**: `src/components/sidebar-nav.tsx`

Client-side component for navigation links.

**Features**:
- Uses Next.js `usePathname` for active state detection
- Emoji-based icons (📊 📦 🛍️ 👥)
- Smooth hover effects
- Active link highlighting with yellow background

**Navigation Items**:
```javascript
[
  { href: "/dashboard", label: "Overview", glyph: "📊" },
  { href: "/dashboard/orders", label: "Orders", glyph: "📦" },
  { href: "/dashboard/products", label: "Products", glyph: "🛍️" },
  { href: "/dashboard/users", label: "Customers", glyph: "👥" },
]
```

**Styling**:
- `.sidebar-link` - Navigation item
- `.nav-glyph` - Icon container
- `.active` - Applied when current page

---

### 3. AdminCollectionPage (Reusable Table Page)
**File**: `src/components/admin-collection-page.tsx`

Reusable component for displaying data collections (Orders, Products, etc.)

**Props**:
```typescript
{
  title: string;              // Page title
  description: string;        // Page subtitle
  columns: string[];          // Table column headers
  entity: string;             // Entity type (for empty state)
}
```

**Usage**:
```tsx
<AdminCollectionPage
  title="Products"
  description="Manage the products available in your marketplace."
  columns={["Product", "Category", "Price", "Status"]}
  entity="products"
/>
```

**Features**:
- Automatic page heading with eyebrow label
- Record count display
- Table with column headers
- Empty state messaging
- Responsive table scroll

**Output Structure**:
```
Page Heading (title + count)
  ↓
Panel with Table
  ├─ Table Header (columns)
  ├─ Table Body (empty in base component)
  └─ Empty State (message + icon)
```

---

## Page Templates

### Dashboard / Overview
**File**: `src/app/dashboard/page.tsx`

Main dashboard with KPI metrics and activity panels.

**Structure**:
```
Page Heading
  ↓
Metric Grid (4 cards)
  ├─ Total Customers
  ├─ Active Products
  ├─ Pending Orders
  └─ Total Revenue
  ↓
Two-Column Panel Section
  ├─ Activity Panel (2/3 width)
  │  └─ Recent activity feed
  └─ Setup Panel (1/3 width)
     └─ Getting started checklist
```

**Data Sources**:
- Uses `createClient` from Supabase
- Fetches admin user count from `admin_user_directory` table
- Displays error state if data unavailable

**Metric Cards Data**:
```javascript
[
  { label: "Total Customers", value: "—", note: "Registered accounts" },
  { label: "Active Products", value: "—", note: "Listed & visible" },
  { label: "Pending Orders", value: "—", note: "Awaiting processing" },
  { label: "Total Revenue", value: "—", note: "All time sales" },
]
```

---

### Orders Page
**File**: `src/app/dashboard/orders/page.tsx`

Displays orders collection.

**Usage**:
```tsx
<AdminCollectionPage
  title="Orders"
  description="Track customer orders and their fulfillment status."
  columns={["Order", "Customer", "Date", "Total", "Status"]}
  entity="orders"
/>
```

**Future Implementation**:
- Fetch orders from Supabase `orders` table
- Display order status (Pending, Processing, Shipped, Delivered)
- Filter and sort functionality
- Bulk actions (mark as shipped, etc.)

---

### Products Page
**File**: `src/app/dashboard/products/page.tsx`

Displays products collection.

**Usage**:
```tsx
<AdminCollectionPage
  title="Products"
  description="Manage the products available in your marketplace."
  columns={["Product", "Category", "Price", "Status"]}
  entity="products"
/>
```

**Future Implementation**:
- Fetch products from Supabase `products` table
- Display product status (Active, Draft, Out of Stock)
- Quick edit inline
- Bulk status updates

---

### Customers Page
**File**: `src/app/dashboard/users/page.tsx`

Displays customers with verification status.

**Features**:
- Server-side rendering for user data
- Fetches from `admin_user_directory` table
- Displays formatted joined date
- Status badge (Verified/Pending)

**Table Columns**:
1. Name (first_name + last_name)
2. Email
3. Joined Date (formatted)
4. Status (badge)

**Status Colors**:
- **Verified**: Green badge (email_confirmed_at exists)
- **Pending**: Orange badge (not confirmed)

**Error Handling**:
- Shows migration required message if table missing
- Generic error message for other failures

---

## CSS Class Reference

### Page Structure
```css
.page-content          /* Main content wrapper */
.page-heading          /* Page title + info section */
.page-description      /* Subtitle text */
.eyebrow               /* Section label (uppercase) */
```

### Metric Cards
```css
.metric-grid           /* Grid container */
.metric-card           /* Individual KPI card */
.metric-card:hover     /* Hover state */
.metric-card-top       /* Icon + period label */
.metric-icon           /* Icon container */
.metric-icon-1/2/3     /* Color variants */
.metric-period         /* "ALL TIME" label */
.metric-value          /* Large number */
.metric-note           /* Description */
```

### Panels
```css
.panel                 /* Panel container */
.panel-heading         /* Panel title + badge */
.panel-badge           /* Status badge (LIVE) */
.activity-panel        /* Activity panel variant */
.setup-panel           /* Setup panel variant */
.panel-empty           /* Empty state container */
.empty-mark            /* Empty state icon */
```

### Tables
```css
.table-scroll          /* Scrollable table container */
.user-status           /* Status badge */
.user-status-verified  /* Verified state */
.user-status-pending   /* Pending state */
.user-status-active    /* Active state */
```

### Sidebar
```css
.sidebar               /* Sidebar container */
.sidebar-brand         /* Logo/brand section */
.sidebar-nav           /* Navigation list */
.sidebar-link          /* Navigation item */
.sidebar-link.active   /* Active nav item */
.nav-glyph             /* Navigation icon */
.sidebar-bottom        /* User + signout section */
.sidebar-user          /* User profile */
.user-avatar           /* Avatar circle */
.signout-button        /* Sign out button */
```

---

## Adding New Pages

### Step 1: Create Page File
Create `src/app/dashboard/[section]/page.tsx`

### Step 2: Use AdminCollectionPage or Custom Layout
```tsx
import { AdminCollectionPage } from "@/components/admin-collection-page";

export default function NewSectionPage() {
  return (
    <AdminCollectionPage
      title="New Section"
      description="Description of this section."
      columns={["Column 1", "Column 2", "Column 3"]}
      entity="entities"
    />
  );
}
```

### Step 3: Update Sidebar Navigation
Edit `src/components/sidebar-nav.tsx`:
```javascript
const items = [
  // ... existing items
  { href: "/dashboard/new-section", label: "New Section", glyph: "📋" },
];
```

### Step 4: Add Navigation Link to Layout
The AdminShell component automatically wraps all pages via `src/app/dashboard/layout.tsx`

---

## Data Integration

### Connecting to Supabase
All pages have access to Supabase client via:
```typescript
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("table_name")
    .select("*")
    .order("created_at", { ascending: false });
  
  // Use data to populate tables
}
```

### Error Handling Pattern
```tsx
{error ? (
  <tr>
    <td className="collection-message" colSpan={4} role="alert">
      {error.message}
    </td>
  </tr>
) : data?.length ? (
  // Render data rows
  data.map(item => (...))
) : (
  <tr>
    <td className="collection-message" colSpan={4}>
      No data yet
    </td>
  </tr>
)}
```

---

## Styling Best Practices

### Using CSS Variables
Always reference CSS variables instead of hardcoding colors:
```css
/* Good */
color: var(--primary);
background: var(--text-secondary);

/* Avoid */
color: #FDB913;
background: #666666;
```

### Common Variable Usage
```
--primary          → CTAs, active states, highlights
--success          → Verified, completed statuses
--warning          → Pending, in-progress statuses
--danger           → Failed, error statuses
--text-primary     → Main text
--text-secondary   → Descriptions, labels
--border-color     → Dividers, borders
--hover-bg         → Hover backgrounds
```

### Responsive Classes
Classes automatically respond to these breakpoints:
- **768px**: Tablet changes
- **480px**: Mobile changes

No need to add media query classes manually.

---

## Accessibility Guidelines

### Semantic HTML
- Use `<table>` for tabular data
- Use `<th>` for headers with `scope` attribute
- Use `<button>` for clickable actions
- Use `<a>` for navigation

### ARIA Labels
```tsx
<nav className="sidebar-nav" aria-label="Admin navigation">
<section aria-label="Marketplace metrics">
<table role="presentation">  {/* if not data table */}
<td role="alert">             {/* for error messages */}
```

### Color Contrast
All color combinations meet WCAG AA standards:
- Text on background: 7:1 (AAA)
- Status badges: 4.5:1 (AA)
- Border colors: 3:1 (AA)

### Focus Indicators
All interactive elements have clear focus states:
- Links: Underline
- Buttons: Border highlight
- Inputs: Border + glow

---

## Component Checklist

When creating a new component:

- [ ] Uses semantic HTML
- [ ] Includes ARIA labels where needed
- [ ] Has clear focus states
- [ ] Uses CSS variables for colors
- [ ] Responsive on all breakpoints
- [ ] Handles empty states
- [ ] Handles error states
- [ ] Has loading states if async
- [ ] Proper TypeScript types
- [ ] Follows naming conventions
- [ ] Documented in this guide

---

## Common Patterns

### Empty State Pattern
```tsx
<div className="collection-empty">
  <span className="empty-mark">📊</span>
  <h2>No data yet</h2>
  <p>Description of what would appear here when available.</p>
</div>
```

### Error State Pattern
```tsx
{error ? (
  <div role="alert" className="collection-empty">
    <span className="empty-mark">⚠️</span>
    <h2>Error loading data</h2>
    <p>{error.message}</p>
  </div>
) : ...}
```

### Loading State Pattern
```tsx
{loading ? (
  <div className="panel-empty">
    <span className="empty-mark">⏳</span>
    <h3>Loading...</h3>
  </div>
) : ...}
```

---

**Last Updated**: 2026-11-26
**Version**: 1.0.0
