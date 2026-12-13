# Product

<!-- impeccable:product-schema 1 -->

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React, TypeScript, Vite and Konva in the browser. FastAPI, SQLite, Pillow and OpenCV on Windows 11 x64.

## Users

The owner and friends use the studio on their own Windows computers to preview poster artwork in rooms and export images they can share.

## Product Purpose

Turn room backgrounds and original poster artwork into repeatable mockups. The first workflow imports a room and a poster, adjusts four corners and exports a single image. A new workspace opens empty and offers a sample room and poster for practice.

## Capabilities and Constraints

- The core editor and deterministic template/batch workflows work locally and can export offline. Scene generation is optional.
- Preserve original artwork and put crop, perspective and frame choices under the user's control.
- Distinguish an approximate visual placement from a physically calibrated wall.
- Support keyboard alternatives to dragging, and a Light/Dark theme toggle that follows System appearance until the first manual choice.
- Preserve draft work across relaunch. Reuse saved templates, portable template packages and multi-slot layouts for batch preparation and export.

## Positioning

A Windows-native, independent poster mockup studio for the owner and friends. Reusable templates and deterministic rendering place original artwork into room backgrounds; no hosted service or AI model is required for layout, template or batch work.

## Operating Context

Runs locally on each user's Windows computer. Users import room backgrounds and poster artwork, adjust placement, save templates, prepare folders of artwork, review outputs and export batches. Portable templates support sharing between independent installations. Services bind to loopback.

## Evidence on Hand

`fixtures/sample-room.png` and `fixtures/sample-poster.png` support the sample workflow. `docs/ROOM_TEMPLATE_PROMPTS.md` records the owner's room and composition references. `docs/STATUS.md` records actual verification and outstanding hardware/release checks; planned capabilities in `IMPLEMENTATION_PLAN.md` are not evidence of shipping support.

## Product Principles

- Preserve original artwork bytes and aspect ratio; make fitting and cropping explicit.
- Reuse confirmed geometry and immutable template versions for deterministic output.
- Keep core workflows local and AI optional.
- Show measured progress or an indeterminate state, with supported cancellation and recovery.
- Keep precise placement and workflow controls accessible from the keyboard.
