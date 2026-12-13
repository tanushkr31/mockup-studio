---
name: Mockup Studio
description: A local poster mockup workspace for precise visual placement.
colors:
  masthead-light: "#22262a"
  masthead-dark: "#171a1e"
  masthead-text-light: "#f6f7f8"
  masthead-text-dark: "#f0f3f7"
  masthead-line-light: "#526071"
  masthead-line-dark: "#505967"
  panel-light: "#ffffff"
  panel-dark: "#21252b"
  workspace-light: "#f6f7f8"
  workspace-dark: "#191d22"
  mat-light: "#e9edf2"
  mat-dark: "#15191e"
  mat-grid-light: "#dbe1e9"
  mat-grid-dark: "#242c36"
  text-main-light: "#22262a"
  text-main-dark: "#f0f3f7"
  text-muted-light: "#515b68"
  text-muted-dark: "#adb8c6"
  line-light: "#d5dbe3"
  line-dark: "#353e4a"
  control-line-light: "#a1adbb"
  control-line-dark: "#616e80"
  action-light: "#205bc0"
  action-dark: "#88b5ff"
  on-action-light: "#ffffff"
  on-action-dark: "#121d30"
  selection-light: "#e8f0ff"
  selection-dark: "#283f65"
  error-light: "#a12837"
  error-dark: "#ff9aa5"
  warning-light: "#835417"
  warning-dark: "#f5c678"
  success-light: "#1b6850"
  success-dark: "#8ee4b9"
typography:
  empty-heading:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-.03em"
  page-heading:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-.025em"
  masthead-title:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1.45
  section-heading:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 650
    lineHeight: 1.45
  body:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  section-label:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 650
    lineHeight: 1.45
  status-label:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  detail: "4px"
  selection: "5px"
  control: "6px"
  surface: "8px"
spacing:
  compact: "4px"
  control-gap: "8px"
  section-gap: "12px"
  panel-inset: "16px"
components:
  button-primary:
    backgroundColor: "{colors.action-light}"
    textColor: "{colors.on-action-light}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  button-secondary:
    backgroundColor: "{colors.panel-light}"
    textColor: "{colors.text-main-light}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  button-secondary-hover:
    backgroundColor: "{colors.selection-light}"
  select-field:
    backgroundColor: "{colors.panel-light}"
    textColor: "{colors.text-main-light}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  navigation-current:
    backgroundColor: "{colors.selection-light}"
    textColor: "{colors.action-light}"
    rounded: "{rounded.selection}"
    padding: "9px 10px"
  corner-field:
    backgroundColor: "{colors.panel-light}"
    textColor: "{colors.text-main-light}"
    rounded: "{rounded.control}"
    padding: "4px"
  corner-selected:
    backgroundColor: "{colors.selection-light}"
    rounded: "{rounded.selection}"
    padding: "4px"
  number-selected:
    backgroundColor: "{colors.action-light}"
    textColor: "{colors.on-action-light}"
    rounded: "{rounded.detail}"
    height: "19px"
  status-strip:
    backgroundColor: "{colors.masthead-light}"
    textColor: "{colors.masthead-text-light}"
    padding: "0 14px"
---

# Design System: Mockup Studio

<!-- impeccable:design-map -->
Name: Mockup Studio
Colors: primary: action-light #205bc0; neutral: masthead-light #22262a; semantic: error-light #a12837; primary: action-dark #88b5ff; primary: selection-light #e8f0ff; primary: selection-dark #283f65 (+28 more in the sidecar)
Fonts: Segoe UI (empty-heading, page-heading, masthead-title, section-heading, body, section-label, status-label)
Type sizes: empty-heading 28px, page-heading 21px, masthead-title 16px, section-heading 15px, body 14px, section-label 13px, status-label 12px
Spacing: compact 4px, control-gap 8px, section-gap 12px, panel-inset 16px
Radius: detail 4px, selection 5px, control 6px, surface 8px
North Star: Workshop Desk
Rules:
- The Blue Selection Rule. Pair the selected surface with blue control text or borders.
- The Placement Outline Rule. Draw a 3 px dark stroke below a 1 px light stroke and center a hollow square on each corner.
Don't:
- Don't use blue as decoration on neutral work surfaces.
- Don't require dragging to set an exact corner.
- Don't show a numeric progress value without a measurement.
Do:
- Do preserve the artwork and room colors when switching appearance.
- Do provide a labelled keyboard control for placement and resize interactions.
- Do pair connection and operation colors with visible state text.
- Do keep layout guides on the preview interface.
Components (12): Buttons and fields., Theme toggle., Navigation., Corner controls., Wall layout., Workspace feedback., Primary Button, Secondary Button, Select Field, Current Navigation, Corner Position Row, Connection Status Strip
Full: .impeccable/design-full.md (read a section when you need its detail)
