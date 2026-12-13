---
name: Mockup Studio
description: A local poster mockup workspace built on the Console Calibration Bench system.
colors:
  paper-light: "oklch(98% 0.006 85)"
  paper-panel-light: "oklch(95.5% 0.007 85)"
  paper-mat-light: "oklch(91.5% 0.009 85)"
  ink-light: "oklch(19% 0.010 60)"
  muted-light: "oklch(45% 0.012 65)"
  rule-light: "oklch(84% 0.009 75)"
  control-rule-light: "oklch(54% 0.012 70)"
  accent-light: "oklch(54% 0.145 65)"
  accent-ink-light: "oklch(98.5% 0.004 85)"
  accent-soft-light: "oklch(93% 0.035 75)"
  cool-light: "oklch(49% 0.14 250)"
  cool-soft-light: "oklch(92% 0.028 250)"
  paper-dark: "oklch(17% 0.008 250)"
  paper-panel-dark: "oklch(21% 0.009 250)"
  paper-mat-dark: "oklch(13.5% 0.007 250)"
  ink-dark: "oklch(95% 0.005 250)"
  muted-dark: "oklch(71% 0.010 250)"
  rule-dark: "oklch(31% 0.010 250)"
  control-rule-dark: "oklch(53% 0.012 250)"
  accent-dark: "oklch(82% 0.15 80)"
  accent-ink-dark: "oklch(18% 0.04 75)"
  accent-soft-dark: "oklch(29% 0.05 80)"
  cool-dark: "oklch(77% 0.12 245)"
  cool-soft-dark: "oklch(29% 0.05 245)"
  error-light: "oklch(48% 0.18 25)"
  error-dark: "oklch(72% 0.15 25)"
  warn-light: "oklch(50% 0.13 72)"
  warn-dark: "oklch(80% 0.14 80)"
  ok-light: "oklch(46% 0.13 152)"
  ok-dark: "oklch(76% 0.15 150)"
typography:
  display:
    fontFamily: "Host Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  section-heading:
    fontFamily: "Host Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.15
  title:
    fontFamily: "Host Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Host Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Host Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
  measured:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  chip: "4px"
  pill: "6px"
  card: "8px"
spacing:
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.accent-light}"
    textColor: "{colors.accent-ink-light}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  button-secondary:
    backgroundColor: "{colors.paper-panel-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  input-field:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  navigation-current:
    backgroundColor: "{colors.accent-soft-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.pill}"
    padding: "8px 12px"
  corner-selected:
    backgroundColor: "{colors.accent-soft-light}"
    rounded: "{rounded.pill}"
    padding: "4px"
  status-strip:
    backgroundColor: "{colors.paper-panel-light}"
    textColor: "{colors.ink-light}"
    padding: "0 16px"
---

# Design System: Mockup Studio

<!-- impeccable:design-map -->
Name: Mockup Studio
North Star: Console Calibration Bench (Hallmark Console paper+graphite + Impeccable Operate seed:a9ae795324e07618)
Colors: paper-light oklch(98% 0.006 85); paper-dark oklch(17% 0.008 250); accent-light oklch(54% 0.145 65); accent-dark oklch(82% 0.15 80); cool-light oklch(49% 0.14 250); cool-dark oklch(77% 0.12 245)
Fonts: Host Grotesk (display, body, UI controls) + Atkinson Hyperlegible Mono (measured coordinates, dimensions, zoom, telemetry)
Spacing: strict 4px scale (4, 8, 12, 16, 24, 40px)
Radius: chip 4px, pill/control 6px, surface 8px
Rules:
- Dual-Register Rule. Host Grotesk carries headings, prose, and buttons; Atkinson Hyperlegible Mono with tabular slashed-zero numerals carries coordinates, pixel/mm dimensions, zoom percentages, and telemetry.
- Operator vs Instrument Rule. Warm amber (`--color-accent`) marks operator intent (primary export/build actions, active nav, selected corner/slot); cool steel-blue (`--color-cool`) marks measured instrument output (calibration state, queue/service readiness, counts).
- Placement Outline Rule. Keep the 3px dark stroke (`#152840`) under a 1px light stroke (`#e8f3ff`, or amber `#f5c678` when selected) with 8px hollow square corner handles over full-color room imagery.
Don't:
- Don't tint, invert, or filter user room photographs or poster artwork across Light/Dark themes.
- Don't stack generic bordered card-in-card boxes; divide regions with 1px hairline seams or recessed `--color-paper-3` media wells.
- Don't use monospace on UI labels, headings, or action buttons, and never use off-4px spacing outside optical 2px tweaks.
Do:
- Do preserve three disabled channels (fill, ink, `not-allowed` + native `disabled`), instant `:focus-visible` rings, and `prefers-reduced-motion` fallbacks.
- Do collapse rails and switch multi-column benches cleanly down to 390px without horizontal overflow (`overflow-x: clip`).
Full: .impeccable/design-full.md
