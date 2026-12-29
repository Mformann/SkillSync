# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** SkillSync
**Updated:** 2026-12-13
**Category:** Editorial Evidence Workbench
**Design Dials:** Variance 4/10 (Calm / Minimal) | Motion 2/10 (Restrained) | Density 4/10 (Balanced)

---

## Global Rules

### Brand Mark
- Wordmark: lowercase **`skillsync.`** (`BrandLogo` component) in `Manrope` Bold (`-0.035em` tracking) with `--foreground` ink text and a `--brand-dot` (`#FF0000`) pure red period.
- App Icon / Favicon: `/brand/skillsync-mark.svg` (`s.` on `#111111` rounded square).

### Color Palette

| Role | Light Hex | Dark Hex | CSS Variable |
|------|-----------|----------|--------------|
| Background | `#FFFFFF` | `#0A0A0B` | `--background` |
| Foreground | `#111111` | `#FAFAFA` | `--foreground` |
| Primary CTA | `#111111` | `#FAFAFA` | `--primary` |
| On Primary | `#FFFFFF` | `#111111` | `--primary-foreground` |
| Card | `#FFFFFF` | `#111113` | `--card` |
| Muted Surface | `#F5F5F5` | `#18181B` | `--muted` |
| Muted Foreground | `#52525B` | `#A1A1AA` | `--muted-foreground` |
| Border | `#E5E5E5` | `#27272A` | `--border` |
| Input Border | `#71717A` | `#71717A` | `--input` |
| Destructive | `#B91C1C` | `#FCA5A5` | `--destructive` |
| Brand Dot Accent | `#FF0000` | `#FF0000` | `--brand-dot` |

### Surface Grammar
- **White Card + `1px` Border (`bg-card border border-border rounded-2xl`)**: Active workspace, editable forms, primary evidence views.
- **Soft Gray Borderless Card (`bg-muted rounded-2xl`)**: Passive review, preview, summary metrics, and provenance/legal panels.

### Typography
- **Font Family:** `Inter`, system sans-serif (`ui-sans-serif, system-ui, sans-serif`)
- **Scale:** Page H1 `30px` (`text-3xl font-semibold tracking-[-0.03em]`), Card H2 `16px` (`text-base font-semibold`), Body `14px–16px`, Meta `12px`.
