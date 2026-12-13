# Design System: Mockup Studio (Full Reference)

## Overview

**Creative North Star: Console Calibration Bench**

Mockup Studio uses Hallmark's **Console** dual-colorway system (`paper` warm daylight neutral for Light mode and `graphite` three-step charcoal for Dark mode) paired with Impeccable's **Operate** discipline (`seed:a9ae795324e07618`). The workspace behaves like a physical print-mounting bench: flush 1px hairline seams separate navigation, asset ledgers, calibration panels, and recessed media mats while leaving every room background and original poster artwork in unaltered full color.

## Colors & Modes

- **Light (`paper`)**: `--color-paper` `oklch(98% 0.006 85)` workspace ground, `--color-paper-2` `oklch(95.5% 0.007 85)` masthead/rail/inspector panels, `--color-paper-3` `oklch(91.5% 0.009 85)` recessed canvas mat and thumbnail wells.
- **Dark (`graphite`)**: `--color-paper` `oklch(17% 0.008 250)` workspace ground, `--color-paper-2` `oklch(21% 0.009 250)` elevated panels, `--color-paper-3` `oklch(13.5% 0.007 250)` recessed canvas mat and thumbnail wells. Shadows turn off on dark (`--shadow-popover: none`); elevation comes strictly from lightness steps and 1px hairline rules.
- **Two-Signal Semantics**:
  - **Operator Amber (`--color-accent`)**: primary action (`Export`, `Queue batch`, `Generate background`, `Open in editor`), active navigation rail indicator, active batch step, and selected corner/slot badge.
  - **Instrument Blue (`--color-cool`)**: connected service readiness, queue connectivity, calibration status (`Calibrated wall`), asset counts, template version badges, and preflight metrics.

## Typography

Self-hosted variable WOFF2 faces in `apps/web/src/fonts/` ensure identical offline rendering on Windows:
- **UI & Display**: `Host Grotesk` (weights 400–600, `font-synthesis: none`, `text-wrap: balance` on headings).
- **Measured Data**: `Atkinson Hyperlegible Mono` (weights 400–500, `font-variant-numeric: tabular-nums slashed-zero`) for zoom percentages, corner X/Y coordinates, physical mm wall fields, asset pixel dimensions, filenames in rename tables, SHA-256 digests, and job progress telemetry.

## Layout & Surface Architecture

- **Shell (`Studio.tsx`)**: 56px hairline-separated masthead, resizable left navigation rail + sources (`220px` default), central `<main>` workspace, optional resizable Placement inspector (`332px` default), and sticky 36px telemetry strip with expandable Activity drawer.
- **Hairline-Cut Benches**: Multi-panel workflows (`SystemCentre`, `ScenePresets`, `BatchSteps`) use `1px` `--color-rule` seam grids (`gap: 1px; background: var(--color-rule)`), while list workflows (`Assets`, `Templates`, `BatchHistory`, `Utilities`) use open flush horizontal rules rather than nested rounded cards.
- **Responsive Collapse**: Fixed rails at `<= 1199px`, inspector stacked below canvas at `<= 899px`, single-column workspace and stacked navigation at `<= 650px`, compact masthead at `<= 370px`, zero horizontal overflow (`overflow-x: clip`).

## States & Accessibility

- Interactive controls ship all eight states with explicit `type="button"` on non-submit buttons, `min-height: 36px`, constant `1px` border width, instant `2px` `:focus-visible` outline (`-3px` inset on inputs), and three-channel disabled state (`opacity: 0.55`, `cursor: not-allowed`, muted fill/ink + native `disabled`).
- Theme toggle scopes hidden icon states under `.js` for no-script resilience and preserves `240ms`/`160ms` motion with an `80ms` opacity-only `prefers-reduced-motion` fallback.
