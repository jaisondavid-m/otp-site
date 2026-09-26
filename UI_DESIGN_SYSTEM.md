# Modern UI Design System & Component Architecture
> **Aesthetic:** Soft Pastel / Modern Minimal  
> **Philosophy:** Light, non-overdark palette, high readability, soft glassmorphism, pixel-perfect alignment, and smooth micro-interactions.

---

## 📋 Table of Contents
1. [Design Tokens & Theme Variables](#1-design-tokens--theme-variables)
2. [Typography & Hierarchy](#2-typography--hierarchy)
3. [Spatial Grid & Layout Blueprints](#3-spatial-grid--layout-blueprints)
4. [Component Design System](#4-component-design-system)
   - [Sticky Glassmorphic Navbar](#sticky-glassmorphic-navbar)
   - [Auth Shell & Card Layout](#auth-shell--card-layout)
   - [Responsive Split Dashboard Layout](#responsive-split-dashboard-layout)
   - [Cards & Data Display Items](#cards--data-display-items)
   - [Modals & Slide-up Overlays](#modals--slide-up-overlays)
   - [Form Inputs & Buttons](#form-inputs--buttons)
   - [Status Pills & Badges](#status-pills--badges)
5. [UX Guidelines & Motion Principles](#5-ux-guidelines--motion-principles)

---

## 1. Design Tokens & Theme Variables

The color system uses a modern, balanced pastel scheme. It replaces harsh pure blacks with rich deep navy-violet (`#1e1a30`) and dark background fills with soft lavender-tinted neutrals (`#f5f4fa`).

```css
/* ============================================================
   DESIGN SYSTEM TOKENS (CSS Variables)
   ============================================================ */
:root {
  /* Surface & Background Colors (Light, Soft Pastel) */
  --bg:        #f5f4fa;  /* Base background */
  --bg-raised: #faf9ff;  /* Slightly elevated sections */
  --bg-card:   #ffffff;  /* Primary card container */
  --bg-input:  #f0eef8;  /* Form field fills */
  --bg-hover:  #ebe8f5;  /* Subtle hover states */

  /* Borders & Dividers */
  --border:        rgba(110, 86, 207, 0.10); /* Soft divider */
  --border-strong: rgba(110, 86, 207, 0.20); /* Card / Input boundary */
  --border-accent: rgba(110, 86, 207, 0.40); /* Focused highlight */

  /* Typography Colors */
  --text-primary:   #1e1a30; /* High contrast navy-charcoal */
  --text-secondary: #6b6589; /* Subtitle / label text */
  --text-muted:     #a89fc4; /* Captions / placeholders */
  --text-accent:    #6e56cf; /* Accent highlight text */

  /* Primary Accent & Brand (Purple Violet) */
  --accent:       #6e56cf;
  --accent-dim:   rgba(110, 86, 207, 0.10);
  --accent-glow:  rgba(110, 86, 207, 0.20);

  /* Semantic Feedback Colors */
  --red:       #d14d72;
  --red-bg:    rgba(209, 77, 114, 0.08);
  --amber:     #c47d1e;
  --amber-bg:  rgba(196, 125, 30, 0.08);
  --green:     #2ea043;
  --green-bg:  rgba(46, 160, 67, 0.08);

  /* Font Families */
  --font-ui:   'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  /* Border Radii */
  --radius-sm: 6px;   /* Small elements (buttons, inputs) */
  --radius-md: 10px;  /* Medium components (row items, dropdowns) */
  --radius-lg: 14px;  /* Modals / Large cards */
  --radius-xl: 20px;  /* Auth containers / Hero elements */

  /* Motion & Transitions */
  --transition: 150ms cubic-bezier(0.4, 0, 0.2, 1);

  /* Multi-layered Soft Shadows (Violet-tinted) */
  --shadow-sm: 0 1px 4px rgba(110, 86, 207, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-md: 0 4px 16px rgba(110, 86, 207, 0.10), 0 2px 4px rgba(0, 0, 0, 0.04);
  --shadow-lg: 0 12px 40px rgba(110, 86, 207, 0.14), 0 4px 8px rgba(0, 0, 0, 0.04);
}
```

---

## 2. Typography & Hierarchy

### Fonts
1. **`Plus Jakarta Sans`**: Used for all UI body text, headers, navigation items, and action triggers. Provides modern legibility and warm humanist aesthetics.
2. **`JetBrains Mono`**: Used for data codes, timestamps, tracking IDs, status indicators, monetary values, and input fields where character alignment matters.

### Type Scale

| Role | Font Family | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Page Title (H1)** | UI Font | `26px` (`1.625rem`) | `800` (Bold) | `1.2` | `-0.02em` |
| **Section Title (H2)** | UI Font | `20px` (`1.25rem`) | `700` (SemiBold) | `1.3` | `-0.01em` |
| **Card Header (H3)** | UI Font | `16px` (`1rem`) | `600` (SemiBold) | `1.4` | `0` |
| **Body Regular** | UI Font | `14px` (`0.875rem`) | `400` / `500` | `1.5` | `0` |
| **Input & Code** | Mono Font | `13px` (`0.8125rem`) | `400` / `500` | `1.4` | `0` |
| **Badge / Kicker** | Mono Font | `11px` (`0.6875rem`) | `600` | `1.2` | `0.08em` (UPPERCASE) |

---

## 3. Spatial Grid & Alignment Rules

To guarantee layout consistency and optical alignment across pages:

1. **Max-Width Container**: All standard pages are constrained inside a max width of `1280px` centered with auto margins:
   ```css
   .container {
     max-width: 1280px;
     margin: 0 auto;
     padding: 0 24px;
   }
   ```
2. **Spacing Scale**: Spacing relies strictly on increments of 4px/8px:
   - Micro gaps: `4px`, `8px`
   - Component internal padding: `12px`, `16px`, `20px`
   - Section gaps: `24px`, `32px`, `40px`
3. **Flexbox & Grid Alignment**:
   - Always specify `align-items: center` for vertical alignment of inline elements (nav items, badges, icons with text).
   - Use `gap` explicitly on flex containers instead of individual margins to prevent collapsing margin bugs.

---

## 4. Component Design System

### Sticky Glassmorphic Navbar

A clean header bar fixed to the top with a subtle backdrop filter blur and light border separation.

```html
<nav class="navbar">
  <div class="navbar-container">
    <!-- Brand Logo -->
    <a href="#" class="navbar-brand">
      <span class="brand-dot"></span>
      APP_NAME
    </a>

    <!-- Desktop Navigation -->
    <ul class="navbar-menu desktop">
      <li><button class="navbar-link active">Dashboard</button></li>
      <li><button class="navbar-link">Activity</button></li>
      <li><button class="navbar-link">Settings</button></li>
      <li><button class="navbar-logout">Sign Out</button></li>
    </ul>

    <!-- Mobile Hamburger -->
    <button class="hamburger" aria-label="Toggle navigation">
      <span class="hamburger-line"></span>
      <span class="hamburger-line"></span>
      <span class="hamburger-line"></span>
    </button>
  </div>
</nav>
```

```css
.navbar {
  background: var(--bg-card);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
  backdrop-filter: blur(12px);
  box-shadow: var(--shadow-sm);
}

.navbar-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.navbar-brand {
  font-family: var(--font-mono);
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.06em;
  color: var(--accent);
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 8px;
}

.navbar-brand::before {
  content: '';
  width: 8px;
  height: 8px;
  background: var(--accent);
  border-radius: 50%;
}

.navbar-link {
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  padding: 6px 14px;
  border-radius: var(--radius-sm);
  transition: all var(--transition);
  cursor: pointer;
}

.navbar-link:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
}

.navbar-link.active {
  color: var(--accent);
  background: var(--accent-dim);
}
```

---

### Auth Shell & Card Layout

Centered, card-focused authentication shell with soft background ambient glows.

```html
<div class="auth-shell">
  <div class="auth-card">
    <div class="auth-panel">
      
      <!-- Copy Section -->
      <div class="auth-copy">
        <span class="auth-badge">Security Portal</span>
        <h1>Welcome back</h1>
        <p>Sign in to access your dashboard and active sessions.</p>
      </div>

      <!-- Segmented Tab Switcher -->
      <div class="auth-tabs">
        <button class="active">Sign In</button>
        <button>Register</button>
      </div>

      <!-- Form -->
      <form class="auth-form">
        <label>
          <span>Email Address</span>
          <input type="email" placeholder="user@domain.com" />
        </label>
        <label>
          <span>Password</span>
          <input type="password" placeholder="••••••••" />
        </label>
        <button type="submit" class="auth-submit">Continue →</button>
      </form>

    </div>
  </div>
</div>
```

```css
.auth-shell {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: var(--bg);
  padding: 24px;
  position: relative;
  overflow: hidden;
}

/* Ambient Radial Glows (Non-intrusive soft pastels) */
.auth-shell::before {
  content: '';
  position: absolute;
  top: -200px;
  left: -200px;
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, rgba(110, 86, 207, 0.08) 0%, transparent 65%);
  pointer-events: none;
}

.auth-card {
  width: 100%;
  max-width: 440px;
  background: var(--bg-card);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  padding: 40px 36px;
  box-shadow: var(--shadow-lg);
  animation: slideUp 300ms cubic-bezier(0.34, 1.1, 0.64, 1);
}

.auth-badge {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--accent);
  text-transform: uppercase;
  display: flex;
  align-items: center;
  gap: 6px;
}
.auth-badge::before {
  content: '';
  width: 6px;
  height: 6px;
  background: var(--accent);
  border-radius: 50%;
}

.auth-tabs {
  display: flex;
  background: var(--bg-input);
  border-radius: var(--radius-sm);
  padding: 3px;
  gap: 2px;
}
.auth-tabs button {
  flex: 1;
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 600;
  padding: 8px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  background: transparent;
  color: var(--text-muted);
  transition: all var(--transition);
}
.auth-tabs button.active {
  background: var(--bg-card);
  color: var(--accent);
  box-shadow: var(--shadow-sm);
}
```

---

### Responsive Split Dashboard Layout

Two-column layout featuring an action panel sidebar and an expandable main content area.

```html
<main class="dashboard-container">
  <div class="dashboard-grid">
    
    <!-- Sidebar Control Panel -->
    <aside class="panel-card">
      <h2 class="panel-title">Quick Action</h2>
      <p class="panel-desc">Create or manage pending requests.</p>
      <!-- Form Controls -->
    </aside>

    <!-- Main Content Grid / Table Area -->
    <section class="main-content">
      <div class="section-header">
        <h2>Active Records</h2>
        <span class="count-badge">12 Items</span>
      </div>
      <div class="items-list">
        <!-- Content Cards -->
      </div>
    </section>

  </div>
</main>
```

```css
.dashboard-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px 24px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
```

---

### Cards & Data Display Items

Cards utilize white background fills, soft violet shadows, and clear interactive hover elevation.

```html
<div class="data-card">
  <div class="card-avatar">AB</div>
  <div class="card-body">
    <div class="card-header-row">
      <h3 class="card-title">Activity Module Title</h3>
      <span class="status-pill status-active">Active</span>
    </div>
    <p class="card-description">Detailed descriptive text goes here, explaining the action item cleanly.</p>
    <div class="card-footer-meta">
      <span>ID: #8492</span>
      <span>Updated 5m ago</span>
    </div>
  </div>
</div>
```

```css
.data-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 16px 20px;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition), box-shadow var(--transition), border-color var(--transition);
}

.data-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--border-strong);
}

.card-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--accent-dim);
  border: 1px solid var(--border-accent);
  color: var(--accent);
  font-family: var(--font-mono);
  font-weight: 600;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.card-description {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
  line-height: 1.5;
}

.card-footer-meta {
  display: flex;
  gap: 16px;
  margin-top: 12px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
}
```

---

### Modals & Slide-up Overlays

Soft backdrop blurs with spring pop animation.

```html
<div class="modal-overlay">
  <div class="modal-box" role="dialog" aria-modal="true">
    <button class="modal-close" aria-label="Close">✕</button>
    <div class="modal-header">
      <h2>Confirm Action</h2>
    </div>
    <div class="modal-body">
      <p>Are you sure you want to proceed with this update?</p>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary">Cancel</button>
      <button class="btn btn-primary">Confirm</button>
    </div>
  </div>
</div>
```

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(30, 26, 48, 0.45);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 150ms ease;
}

.modal-box {
  background: var(--bg-card);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  padding: 28px 32px;
  width: 100%;
  max-width: 460px;
  box-shadow: var(--shadow-lg);
  animation: slideUp 200ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes fadeIn { from { opacity: 0; } }
@keyframes slideUp { from { transform: translateY(12px); opacity: 0; } }
```

---

### Form Inputs & Buttons

Inputs feature full contrast focus rings, and primary action buttons incorporate subtle elevation feedback.

```css
/* Inputs */
.auth-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.auth-form label span {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  text-transform: uppercase;
}
.auth-form input {
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 14px;
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--text-primary);
  outline: none;
  transition: border-color var(--transition), box-shadow var(--transition);
  width: 100%;
}
.auth-form input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-dim);
  background: var(--bg-card);
}
.auth-form input::placeholder { color: var(--text-muted); }

/* Buttons */
.btn {
  font-family: var(--font-ui);
  font-size: 14px;
  font-weight: 600;
  padding: 10px 18px;
  border-radius: var(--radius-sm);
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all var(--transition);
}

.btn-primary {
  background: var(--accent);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(110, 86, 207, 0.30);
}
.btn-primary:hover {
  opacity: 0.94;
  box-shadow: 0 6px 20px rgba(110, 86, 207, 0.38);
}
.btn-primary:active {
  transform: scale(0.98);
}

.btn-secondary {
  background: var(--bg-input);
  color: var(--text-secondary);
  border: 1px solid var(--border);
}
.btn-secondary:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}
```

---

### Status Pills & Badges

Low-opacity tinted background containers pairing matching text colors for accessible status representation without visual clutter.

```css
.status-pill {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-active {
  background: rgba(46, 160, 67, 0.10);
  color: #2ea043;
}

.status-pending {
  background: rgba(196, 125, 30, 0.10);
  color: #c47d1e;
}

.status-error {
  background: var(--red-bg);
  color: var(--red);
}
```

---

## 5. UX Guidelines & Motion Principles

1. **Light Pastel Contrast**:
   - Avoid stark pitch-black background colors or high-contrast pure black text (`#000000`).
   - Use soft slate `#1e1a30` on light background `#f5f4fa` to minimize eye strain while preserving crisp legibility.
2. **Subtle Elevation**:
   - Distinguish surface layers through soft violet-tinted box shadows (`--shadow-sm`, `--shadow-md`, `--shadow-lg`) rather than heavy dark borders.
3. **Micro-Interactions**:
   - Hover transitions must run within `150ms` using `cubic-bezier(0.4, 0, 0.2, 1)` for snappy feel.
   - Button press state should feature an active scale down (`transform: scale(0.98)` or `scale(0.99)`).
4. **Accessible Touch Targets**:
   - Mobile interactive links and menu triggers must have a minimum touch height of `44px`.
5. **Keyboard Accessibility & Focus Handling**:
   - Modals must intercept the `Escape` key to close.
   - Body scroll must lock (`overflow: hidden`) while a modal overlay is active.
   - Interactive inputs must provide clear focus ring feedback (`box-shadow: 0 0 0 3px var(--accent-dim)`).
