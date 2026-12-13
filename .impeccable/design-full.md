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

## Overview

**Creative North Star: Workshop Desk**

Workshop Desk keeps source assets and exact placement controls in reach while the room image owns the center. The usual palette, selected by the owner, pairs neutral gray surfaces with blue controls for a workspace that works in daylight and low room light.

The room and artwork stay in full color across appearances. A paired outline and small hollow handles show the placement on the image. Corner names and numbers appear in the inspector.

**Key Characteristics**

- Dark masthead and status strip in both appearances.
- Full-color preview on a quiet grid mat.
- Compact, aligned fields with a shared selection between the canvas and inspector.

## Colors

The masthead and status strip stay charcoal in either appearance. The source rail and inspector take the panel color, and the central workspace and preview mat step down in tone. Use the grid on the mat and thin rules where panels or rows meet.

### Primary

Action blue marks the primary button, focus, current navigation, pressed tools, and the selected corner. The blue button pairs with its theme's text-on-action color. Selection surfaces soften the blue behind text and compact controls.

### Neutral and status

Use main text for controls and secondary text for source filenames, hints, and canvas metadata. Control borders are stronger than panel rules. Warning, error, and success colors support visible state text. Before a manual choice, appearance follows the OS-provided color scheme. The header icon toggles Light and Dark and preserves the choice on relaunch.

**The Blue Selection Rule.** Pair the selected surface with blue control text or borders. Use the same blue for the keyboard focus outline.

## Typography

Use Segoe UI with system-ui and sans-serif fallbacks. The 14 px base uses a 1.45 line height. Controls inherit the family and size. Buttons use weight 600.

- **28 px** for the centered empty-state heading and **21 px** for the workspace title.
- **16 px** at weight 650 for the masthead title, **15 px** at 650 for panel headings, and **13 px** at 650 for subheads.
- **12 px** for status, zoom, preview metadata, and coordinate fields. Zoom and coordinate values use tabular numerals.

## Layout

The source rail, preview, and placement inspector give the room image most of the available width. Keep undo, redo, zoom, and pan in the toolbar above the canvas. Align inspector labels and values and keep X and Y in matching columns. The controls and panel spacing commonly use 4, 8, 12, and 16 px steps.

| Viewport | Editor layout |
| --- | --- |
| 1200 px and wider | Resizable source and placement panels start at 220 px and 318 px. The preview fills the remaining width. |
| 900–1199 px | Source and placement panels are fixed at 186 px and 264 px. X and Y use 49 px columns. |
| 651–899 px | The 172 px source rail stays beside the preview. Placement moves below the preview. |
| 650 px and narrower | Navigation wraps above the two-column sources area, with preview and placement stacked below. The status strip follows the content in document flow. The appearance label remains available to assistive technology. |
| 370 px and narrower | The masthead tightens spacing. The Export button keeps its visible label and format-specific accessible name. The format suffix is hidden visually. |

## Elevation & Depth

### Batch Studio density

Keep Artwork → Review outputs → Export as three focused steps. Use the available page width with 16 px workbench insets and 12–16 px group spacing. Above 1000 px, template and optional source tools sit beside the folder import action; below that, preserve DOM order in one column. At 1440 px and wider, reserve 300 px for batch history alongside preparation; otherwise history follows it. Review rows use 8 px vertical padding, retain artwork thumbnails on desktop and keep labelled removal controls. Export gives more width to the room preview than settings. Native controls retain their minimum heights, focus states and theme tokens.

The interface uses tonal layering and 1 px rules. The Activity drawer is the floating surface with a soft upward shadow (`-4px -8px 20px #0002`). The room preview sits on a 24 px grid mat.

**The Placement Outline Rule.** Draw a 3 px dark stroke below a 1 px light stroke and center a hollow square on each corner. Match the selected marker to its coordinate row. The dark and light strokes are `#152840` and `#e8f3ff` across appearances.

## Shapes

Use 6 px corners for controls and notices, 5 px for navigation selection and corner rows, 4 px for small markers and thumbnails, and 8 px for the canvas panel and bordered content containers. Use square outlines for canvas corner handles and a circle for the connection dot.

## Components

- **Buttons and fields.** Standard controls have a 34 px minimum height, a 1 px control border, and 6 px by 10 px padding. Secondary buttons hover to the selected surface. The blue primary button darkens on hover. Disabled buttons dim. Keyboard focus uses a 2 px blue outline with 3 px offset. The canvas draws focus inside its boundary, and the divider takes a blue fill on hover and focus.
- **Theme toggle.** A 40 px icon button replaces the Appearance label and menu. Show the current theme as a sun or moon; the tooltip and accessible name describe the opposite theme action. Crossfade the icons over 160 ms and rotate over 240 ms on activation, with an 80 ms opacity-only reduced-motion alternative. Keep the header surface dark, with a light blue hover border and keyboard focus ring. Theme changes leave preview pixels untouched.
- **Navigation.** Each row pairs an icon and text. Hover uses the workspace tone. The current page uses blue text, a selected surface, and `aria-current`.
- **Corner controls.** Canvas handles have an 8 px hollow square and a 32 px drag target. Inspector rows identify each corner by name and number. The selected row uses a blue border and a filled number. The compact X and Y inputs show percent values and give keyboard users exact control over placement.
- **Wall layout.** The same corner controls set the wall plane. Slot badges sit above the artwork and highlight the selected slot. Dashed guides mark obstacles. The Placement inspector scrolls independently on desktop so the room stays in view while editing measurements. Keep clear, reset and remove actions next to the slot picker. After removal, focus the picker or Add slots if the wall is empty.
- **Workspace feedback.** The preview's empty state centers Import room and Try a sample. The status strip pairs a dot with connection text. Activity displays the operation and shows indeterminate progress during an unmeasured render. Reduced-motion settings suppress smooth scrolling and transitions.

## Do's and Don'ts

### Do

- **Do** preserve the artwork and room colors when switching appearance.
- **Do** provide a labelled keyboard control for placement and resize interactions.
- **Do** pair connection and operation colors with visible state text.
- **Do** keep layout guides on the preview interface.

### Don't

- **Don't** use blue as decoration on neutral work surfaces.
- **Don't** require dragging to set an exact corner.
- **Don't** show a numeric progress value without a measurement.

## Direction contract

**THESIS** — Keep source assets and exact placement controls in reach while the image owns the center.

**OWN-WORLD** — Blue control states and neutral surfaces frame a paired outline and hollow corner handles over the room.

**STORY** — Import a room, choose artwork, align a poster and export a mockup. The sample follows the same workflow.

**FIRST VIEWPORT** — Dark top bar with Export at right, navigation and sources on the left, unobstructed central preview, stacked placement controls on the right, and a bottom status strip.

**FORM** — Workshop Desk, selected alternate with The usual palette. seed:3ad04bc8596e7b62.

**FINISH** — "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
