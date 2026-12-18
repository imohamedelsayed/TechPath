# TechPath Design System — Modern Premium SaaS + Soft Glassmorphism

Generated and synthesized using the **UI UX Pro Max** design intelligence system (`--design-system` + `style` + `typography` + `color` domains).

## 1. Visual Direction
- **Aesthetic:** Modern Premium SaaS + Soft Glassmorphism + Refined Minimalism (inspired by Linear, Vercel, and Framer).
- **Language:** Strictly **English-only** (`lang="en"`, `dir="ltr"`).

## 2. Color Tokens (`src/styles/index.css`)
- **Surfaces:** `--bg-canvas` (`#F8FAFC` light / `#090D16` dark), `--bg-surface` (`#FFFFFF` / `#111827`), `--bg-subtle` (`#F1F5F9` / `#1E293B`), `--bg-glass` (`rgba(255, 255, 255, 0.74)` / `rgba(17, 24, 39, 0.74)`). The dark palette also defines a theme-aware modal backdrop and restrained page glow.
- **Ink & Borders:** `--ink-primary` (`#0F172A` light / `#F8FAFC` dark), `--ink-muted` (`#475569` / `#94A3B8`), `--ink-subtle` (`#64748B` / `#8492A6`), `--border-subtle` (`rgba(15, 23, 42, 0.08)` / `rgba(148, 163, 184, 0.14)`), `--border-strong` (`#CBD5E1` / `#334155`).
- **Brand & Accent:** `--brand-primary` (`#2563EB` light / `#60A5FA` dark), `--brand-hover` (`#1D4ED8` / `#93C5FD`), `--brand-ink` (`#FFFFFF` / `#07111F`), `--brand-soft` (`#EFF6FF` / translucent blue), `--brand-border` (`#BFDBFE` / translucent blue), `--accent-teal` (`#0F766E` / `#14B8A6`).
- **Semantic:** `--status-ok` (`#047857`), `--status-warn` (`#B45309`), `--status-error` (`#DC2626`), `--status-info` (`#0369A1`).

## 3. Typography
- **UI & Headings:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`, `800`) with tight `-0.025em` display tracking.
- **Technical Metadata:** `JetBrains Mono` (`font-mono`, `tabular-nums`) for percentages, hours, and pagination.

## 4. Radii, Shadows, Grid & Motion
- **Radii:** `--radius-sm` (`8px`), `--radius-md` (`12px`), `--radius-lg` (`16px`), `--radius-xl` (`20px`).
- **Shadows:** `--shadow-card`, `--shadow-card-hover`, `--shadow-glass`, `--shadow-elevated`.
- **Geometric Grids:** `--grid-dot-color` (`.bg-dot-grid`) and `--grid-line-color` (`.bg-fine-grid`) paired with `.grid-fade-mask` for hero sections, page headers, and empty states.
- **Brand Asset:** `/techpath-logo.png` wrapped by `BrandLogo` (`object-contain`, transparent background preserved, theme-aware contrast in dark mode).
- **Motion:** Smooth `150ms`–`220ms` cubic-bezier transitions and subtle entrance animations (`.animate-fade-up`, `.animate-modal-in`); `@media (prefers-reduced-motion: reduce)` disables all animations and transforms.

