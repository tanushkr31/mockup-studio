---
version: 1
slug: "apps-web-src-studio-tsx"
primary_target: "apps/web/src/Studio.tsx"
related_targets: []
---

# Mockup Studio design

## Direction

Workshop Desk layout with the neutral grays and blue action color from The usual, selected by the owner. Operate mode. A designer can use the same workspace on a bright desk in the daytime and with low room light at night. Keep the room image full color and the interface neutral.

| Role | Light | Dark |
| --- | --- | --- |
| Header and navigation | `#22262a` | `#171a1e` |
| Panel | `#ffffff` | `#21252b` |
| Workspace | `#f6f7f8` | `#191d22` |
| Canvas mat | `#e9edf2` | `#15191e` |
| Main text | `#22262a` | `#f0f3f7` |
| Secondary text | `#515b68` | `#adb8c6` |
| Action and focus | `#205bc0` | `#88b5ff` |
| Selected surface | `#e8f0ff` | `#283f65` |
| Warning and error | `#835417`, `#a12837` | `#f5c678`, `#ff9aa5` |

Use Segoe UI at 14 px for controls and tabular figures for coordinates. Use a single axis for labels and input values, 4/8 px spacing increments, compact buttons, and quiet rules between panel sections. Selection uses a paired outline and corner number visible on both a light and dark photograph. These guides are interface overlays.

## Workspace

- **Startup and System** show actual core health first. Missing optional AI leaves editor access available. Loading, disconnected, and degraded reports have their own visible text and retry action.
- **Editor** opens empty, with Import room and Try a sample in the central preview. The left rail contains navigation and room/artwork sources. A slim toolbar carries undo, redo, zoom and pan. The right inspector holds fit, frame, calibration and editable corner coordinates. Export stays at the upper right. Activity and connection status sit in the bottom strip.
- **Assets and Templates** use a plain row or thumbnail library with a visible empty state. R0 imports assets and gives Templates an explicit availability message.
- **Batch** reserves a job list, preflight and activity details for R1. R0 offers the single-poster export path from its empty state. The activity drawer reports real operations and uses an indeterminate state when a render has no measured progress.

At 1200 px and up, use resizable source and inspector panels around the preview. At 900–1199 px, narrow the rails first. At smaller widths, put placement below the preview and keep import actions reachable. Provide visible keyboard focus, labelled resize handles, numeric corner fields, and controls for positioning without dragging. Follow Windows appearance until the first manual choice. A 40 px header icon shows the current sun/moon and toggles Light/Dark, preserving manual choices across launches. Use a 240 ms rotation/crossfade and an 80 ms opacity-only reduced-motion alternative.

## Direction contract

**THESIS** — Keep source assets and exact placement controls in reach while the image owns the center.

**OWN-WORLD** — Blue control states and neutral surfaces frame a paired outline and numbered corners over the room.

**STORY** — Import a room, choose artwork, align a poster and export a mockup. The sample follows the same workflow.

**FIRST VIEWPORT** — Dark top bar with Export at right, navigation and sources on the left, unobstructed central preview, stacked placement controls on the right, and a bottom status strip.

**FORM** — Workshop Desk, selected alternate with The usual palette. seed:3ad04bc8596e7b62.

**FINISH** — "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
