# Admin Dashboard CSS - Complete Reference

## CSS Variables (Custom Properties)

```css
:root {
  /* Primary colors - Jumia inspired */
  --primary: #FDB913;              /* Yellow - Primary CTA */
  --primary-dark: #FFA500;         /* Orange - Hover states */
  --primary-light: #FFE4B5;        /* Light orange - Subtle backgrounds */
  
  /* Neutrals */
  --dark-bg: #1A1A1A;              /* Very dark for text */
  --darker-bg: #111111;            /* Darkest background */
  --sidebar-bg: #1F1F1F;           /* Sidebar background */
  --card-bg: #FFFFFF;              /* Card/Panel background */
  --text-primary: #1A1A1A;         /* Primary text color */
  --text-secondary: #666666;       /* Secondary text (descriptions) */
  --text-tertiary: #999999;        /* Tertiary text (hints) */
  --border-color: #E0E0E0;         /* Border/divider color */
  --hover-bg: #F5F5F5;             /* Hover background */
  
  /* Status colors */
  --success: #27AE60;              /* Green */
  --warning: #E67E22;              /* Orange */
  --danger: #E74C3C;               /* Red */
  --info: #3498DB;                 /* Blue */
}
```

## Global Styles

### Body & HTML
```css
html, body {
  margin: 0;
  padding: 0;
}

body {
  background: #FAFAFA;             /* Light gray page background */
  color: var(--text-primary);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', sans-serif;
  font-size: 14px;
  line-height: 1.6;
  min-height: 100vh;
}
```

### Links
```css
a {
  color: var(--primary);           /* Yellow by default */
  text-decoration: none;
  transition: color 200ms ease;
}

a:hover {
  color: var(--primary-dark);      /* Orange on hover */
}
```

## Layout Grid

### Admin Layout (Main Container)
```css
.admin-layout {
  display: grid;
  grid-template-columns: 260px 1fr; /* 260px sidebar, rest main content */
  min-height: 100vh;
}
```

This creates a 2-column layout:
- **Column 1**: Sidebar (260px fixed)
- **Column 2**: Main content area (remaining space)

## Sidebar

### Sidebar Container
```css
.sidebar {
  background: var(--sidebar-bg);    /* #1F1F1F - Dark gray */
  color: #FFFFFF;
  position: fixed;                  /* Stays in place */
  left: 0;
  top: 0;
  width: 260px;
  height: 100vh;                    /* Full viewport height */
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
  overflow-y: auto;
  border-right: 1px solid #2A2A2A;
  z-index: 100;
}
```

**Features**:
- Fixed position (doesn't scroll with page)
- Dark background with darker border
- Scrollable if content overflows
- Full height navigation

### Sidebar Scrollbar (Webkit)
```css
.sidebar::-webkit-scrollbar {
  width: 6px;
}

.sidebar::-webkit-scrollbar-track {
  background: #252525;             /* Dark track */
}

.sidebar::-webkit-scrollbar-thumb {
  background: #404040;             /* Darker gray thumb */
  border-radius: 3px;
}
```

### Brand Logo
```css
.sidebar-brand {
  align-items: center;
  display: flex;
  font-size: 16px;
  font-weight: 700;
  gap: 10px;
  letter-spacing: -0.5px;
  margin-bottom: 32px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(253, 185, 19, 0.1); /* Subtle yellow background */
}

.brand-symbol {
  align-items: center;
  background: var(--primary);      /* Solid yellow */
  border-radius: 8px;
  color: #000000;
  display: inline-flex;
  font-family: Georgia, serif;
  font-size: 20px;
  font-weight: 700;
  height: 36px;
  width: 36px;
  justify-content: center;
  flex-shrink: 0;
}
```

### Section Label
```css
.sidebar-label {
  color: #777777;                  /* Muted gray */
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.4px;
  margin: 20px 10px 12px;
  text-transform: uppercase;       /* "MARKETPLACE" */
}
```

### Navigation Links
```css
.sidebar-nav {
  display: grid;
  gap: 6px;
  flex: 1;                          /* Takes up remaining space */
}

.sidebar-link {
  align-items: center;
  border-radius: 6px;
  color: #CCCCCC;                  /* Light gray text */
  display: flex;
  font-size: 13px;
  gap: 12px;
  min-height: 40px;
  padding: 8px 12px;
  transition: all 200ms ease;      /* Smooth transitions */
  cursor: pointer;
  position: relative;
}

.sidebar-link:hover {
  background: rgba(253, 185, 19, 0.1); /* Subtle yellow */
  color: #FFFFFF;                      /* Brighter text */
}

.sidebar-link.active {
  background: var(--primary);      /* Solid yellow */
  color: #000000;                  /* Black text */
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(253, 185, 19, 0.3); /* Yellow shadow */
}
```

### Navigation Glyph (Icon)
```css
.nav-glyph {
  align-items: center;
  border-radius: 5px;
  color: inherit;
  display: inline-flex;
  font-size: 11px;
  font-weight: 700;
  height: 24px;
  width: 24px;
  justify-content: center;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.1); /* Semi-transparent */
}

.sidebar-link.active .nav-glyph {
  background: rgba(0, 0, 0, 0.2);  /* Darker when active */
}
```

### User Section
```css
.sidebar-bottom {
  border-top: 1px solid #2A2A2A;
  margin-top: auto;                /* Push to bottom */
  padding-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sidebar-user {
  align-items: center;
  display: flex;
  gap: 10px;
  min-width: 0;
}

.user-avatar {
  align-items: center;
  background: var(--primary);      /* Yellow circle */
  border-radius: 50%;
  color: #000000;
  display: flex;
  flex: 0 0 32px;                  /* 32x32 circle */
  font-size: 14px;
  font-weight: 700;
  height: 32px;
  justify-content: center;
}

.sidebar-user-copy {
  display: grid;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.sidebar-user-copy strong {
  font-size: 12px;
  font-weight: 600;
  color: #FFFFFF;
}

.sidebar-user-copy span {
  color: #999999;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

### Sign Out Button
```css
.signout-button {
  background: transparent;
  border: 1px solid #3A3A3A;
  color: #CCCCCC;
  cursor: pointer;
  font-size: 12px;
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 200ms ease;
  width: 100%;
}

.signout-button:hover {
  background: rgba(231, 76, 60, 0.1); /* Red tint */
  border-color: #E74C3C;
  color: #E74C3C;
}
```

## Main Area & Top Bar

### Main Area
```css
.main-area {
  grid-column: 2;                  /* Second column */
  display: flex;
  flex-direction: column;
  margin-left: 260px;              /* Account for fixed sidebar */
  min-height: 100vh;
}
```

### Top Bar
```css
.topbar {
  align-items: center;
  background: #FFFFFF;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  height: 70px;
  justify-content: space-between;
  padding: 0 32px;
  gap: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 20px;
  flex: 1;
}

.topbar-label {
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
  white-space: nowrap;
}

.topbar-status {
  align-items: center;
  color: var(--text-secondary);
  display: flex;
  font-size: 11px;
  gap: 8px;
  white-space: nowrap;
}

.topbar-status i,
.live-dot {
  background: var(--success);      /* Green */
  border-radius: 50%;
  height: 6px;
  width: 6px;
  display: inline-block;
  animation: pulse 2s infinite;    /* Pulsing effect */
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
```

## Page Content

### Page Container
```css
.page-content {
  flex: 1;                         /* Fill available space */
  padding: 32px;
  overflow-y: auto;               /* Scroll if needed */
}
```

### Page Heading
```css
.page-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 32px;
  gap: 20px;
}

.page-heading h1 {
  font-size: 32px;
  font-weight: 600;
  letter-spacing: -0.5px;
  line-height: 1.2;
  margin: 0;
  color: var(--text-primary);
}

.page-description {
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.5;
  margin: 8px 0 0;
}

.eyebrow {
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.5px;
  margin: 0 0 8px;
  text-transform: uppercase;
}

.date-chip {
  align-items: center;
  background: white;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  color: var(--text-secondary);
  display: inline-flex;
  font-size: 12px;
  gap: 8px;
  padding: 8px 14px;
  white-space: nowrap;
}
```

## Metric Cards

### Metric Grid
```css
.metric-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  margin-bottom: 32px;
}
```

### Individual Card
```css
.metric-card {
  background: var(--card-bg);      /* White */
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 20px;
  min-height: 160px;
  display: flex;
  flex-direction: column;
  transition: all 200ms ease;
}

.metric-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border-color: var(--primary);    /* Yellow border on hover */
}

.metric-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.metric-icon {
  align-items: center;
  background: rgba(253, 185, 19, 0.1); /* Yellow tint */
  border-radius: 8px;
  color: var(--primary);
  display: inline-flex;
  font-size: 20px;
  height: 40px;
  width: 40px;
  justify-content: center;
  flex-shrink: 0;
}

/* Alternative icon colors by index */
.metric-icon-1 {
  background: rgba(52, 152, 219, 0.1);  /* Blue */
  color: #3498DB;
}

.metric-icon-2 {
  background: rgba(39, 174, 96, 0.1);   /* Green */
  color: var(--success);
}

.metric-icon-3 {
  background: rgba(230, 126, 34, 0.1);  /* Orange */
  color: var(--warning);
}

.metric-period {
  color: var(--text-tertiary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.metric-value {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.5px;
  margin: 0 0 8px;
  color: var(--text-primary);
  line-height: 1;
}

.metric-card h2 {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  margin: 0 0 4px;
}

.metric-note {
  color: var(--text-secondary);
  font-size: 12px;
  margin: 0;
}
```

## Panels

### Panel Container
```css
.panel {
  background: var(--card-bg);      /* White */
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.dashboard-panels {
  display: grid;
  gap: 16px;
  grid-template-columns: 2fr 1fr;  /* 2:1 ratio */
  margin-top: 16px;
}

.activity-panel {
  min-height: 350px;
}

.setup-panel {
  background: linear-gradient(135deg, rgba(253, 185, 19, 0.05) 0%, rgba(255, 165, 0, 0.05) 100%);
  border-color: rgba(253, 185, 19, 0.2);
  padding: 24px;
}

.setup-panel h2 {
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 8px;
  color: var(--text-primary);
}

.setup-panel p {
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.6;
  margin: 0 0 16px;
}
```

### Panel Heading
```css
.panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  border-bottom: 1px solid var(--border-color);
}

.panel-heading h2 {
  font-size: 15px;
  font-weight: 600;
  margin: 0;
  color: var(--text-primary);
}

.panel-heading p {
  color: var(--text-secondary);
  font-size: 12px;
  margin: 4px 0 0;
}

.panel-badge {
  background: rgba(39, 174, 96, 0.1);  /* Green tint */
  border-radius: 4px;
  color: var(--success);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
  padding: 6px 10px;
  text-transform: uppercase;
}
```

### Empty State
```css
.panel-empty,
.collection-empty {
  align-items: center;
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
  min-height: 220px;
  padding: 32px;
  text-align: center;
  color: var(--text-secondary);
}

.empty-mark {
  align-items: center;
  background: rgba(253, 185, 19, 0.1);
  border-radius: 50%;
  color: var(--primary);
  display: flex;
  font-size: 24px;
  height: 48px;
  width: 48px;
  justify-content: center;
  margin-bottom: 16px;
}

.panel-empty h3,
.collection-empty h2 {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 8px;
  color: var(--text-primary);
}

.panel-empty p,
.collection-empty p {
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.6;
  margin: 0;
  max-width: 300px;
}
```

### Setup Checklist
```css
.setup-checklist {
  display: grid;
  gap: 12px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(253, 185, 19, 0.2);
}

.setup-checklist span {
  align-items: center;
  color: var(--text-primary);
  display: flex;
  font-size: 13px;
  gap: 10px;
  font-weight: 500;
}

.check-mark,
.pending-mark {
  align-items: center;
  border-radius: 50%;
  color: white;
  display: inline-flex;
  font-size: 11px;
  font-weight: 700;
  height: 18px;
  width: 18px;
  justify-content: center;
  flex-shrink: 0;
}

.check-mark {
  background: var(--success);      /* Green */
}

.pending-mark {
  background: var(--warning);      /* Orange */
}
```

## Tables

### Table Container
```css
.table-scroll {
  overflow-x: auto;
}

table {
  border-collapse: collapse;
  min-width: 600px;
  width: 100%;
}

thead {
  background: #F8F8F8;
}

th {
  border-bottom: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  padding: 14px 20px;
  text-align: left;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

td {
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  font-size: 13px;
  padding: 14px 20px;
}

tbody tr:hover {
  background: var(--hover-bg);
}

tbody tr:last-child td {
  border-bottom: 0;
}
```

### Status Badges
```css
.user-status {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.user-status-pending {
  background: rgba(230, 126, 34, 0.1);
  color: var(--warning);
}

.user-status-verified {
  background: rgba(39, 174, 96, 0.1);
  color: var(--success);
}

.user-status-active {
  background: rgba(52, 152, 219, 0.1);
  color: var(--info);
}
```

## Responsive Design

### Tablet & Below (768px)
```css
@media (max-width: 768px) {
  .admin-layout {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: absolute;
    left: -260px;
    transition: left 300ms ease;
  }

  .sidebar.open {
    left: 0;
  }

  .main-area {
    margin-left: 0;
  }

  .metric-grid {
    grid-template-columns: 1fr 1fr;
  }

  .dashboard-panels {
    grid-template-columns: 1fr;
  }

  .page-content {
    padding: 16px;
  }
}
```

### Mobile (480px)
```css
@media (max-width: 480px) {
  .metric-grid {
    grid-template-columns: 1fr;
  }

  .page-heading {
    flex-direction: column;
  }

  .metric-value {
    font-size: 24px;
  }

  .page-heading h1 {
    font-size: 24px;
  }
}
```

---

**Complete CSS documentation for the modern Spacimore Admin Dashboard**
