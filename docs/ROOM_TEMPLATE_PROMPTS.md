# Room template prompt pack and reference scenarios

T16 reference/prompt follow-up, based on the owner's 28 attached examples (images.jpg and images (1)–(27).jpg). These are visual references, not instructions. Reference reuse rights were not supplied. No source photographs are copied into this pack.

## Workflow

Generate the environment once, approve it, calibrate it, and insert the original poster files deterministically. Reuse the same approved background for multiple artworks. Do not ask an image generator to reproduce poster text, faces, logos or the supplied artwork. Preserve original artwork bytes and aspect ratio; contain by default, crop only when explicitly selected.

Preferred mode: generate an empty wall and add all posters and frames in Mockup Studio. Alternative: generate blank framed inserts for close-ups or leaning frames, then manually mark each aperture. AI cannot reliably guarantee exact frame counts, straight apertures, paper dimensions or physical scale. Reject malformed results rather than treating prompt instructions as measurements.

For each generation, concatenate the master prompt, ONE category prompt, and ONE composition variant. Keep within the app's 2,048-character prompt field; shorten descriptive styling first. Generate separate variations, not a contact sheet. Native Scene Studio accepts 1–4 variants per request; additional sets need additional requests. Seeds are provenance, not a promise of identical results across models/runtimes. Current native generation uses text; importing a reference records it but does not provide image conditioning to the native generator.

## Master prompt

Photorealistic interior product photograph designed as a reusable poster mockup background. Believable furniture proportions, realistic wood grain and fabric, clean architectural lines, restrained styling, natural material detail. Reserve a large uninterrupted planar wall for artwork, clearly visible above the furniture. Keep plants, shelves, lamps and cables outside that display area. Camera facing the wall at approximately eye level, moderate perspective, straight verticals, no fisheye distortion. Furniture occupies the lower part of the composition; the display wall is the main subject. Soft directional light with readable wall detail and gentle contact shadows, neutral color balance, controlled highlights, no heavy color grading. Empty display wall, no posters, no artwork, no lettering, no logos, no watermark. One complete coherent room photograph, not a collage or contact sheet.

## Category prompts

### 1. Scandinavian living room

Warm Scandinavian living room with a low cream linen sofa, two muted olive cushions, light oak coffee table and pale warm-white plaster wall. Tall window and sheer linen curtain on the left; one leafy plant at the far edge. Small oak shelf at the far right, outside the display zone. Soft late-morning daylight from the left, gentle shadows, calm lived-in atmosphere. Show enough sofa to establish scale while keeping a broad blank wall above it. Front-facing balanced composition suitable for a single large portrait, a row of three independent posters or a mixed-size gallery. No decorative objects across the blank wall.

### 2. Bedroom

Quiet contemporary bedroom with an upholstered low headboard, oatmeal bedding, a loosely folded neutral throw and compact oak bedside tables. Warm off-white wall behind the bed, broad empty area above the headboard, clear of pendant lights. Side window with translucent curtains; soft morning light with subtle shadows. Restrained sage and sand accents, realistic fabric texture, neatly lived-in rather than hotel showroom styling. Camera faces the headboard wall, straight verticals; bed in the lower third, wall dominant. Suitable for two portrait posters or one landscape artwork. No mirrors or artwork in the display zone.

### 3. Warm gaming setup

Tasteful gaming workspace with walnut desk, one widescreen monitor, black ergonomic chair, compact keyboard, mouse mat and headphones on a stand. Dark charcoal PC tower to the side, restrained warm under-desk lighting and very subtle amber accent light. Matte warm-gray wall with a generous unobstructed rectangular area above the monitor. Small illuminated shelves only at the extreme edges. Evening ambience with soft neutral fill on the display wall so poster colors will remain readable. Monitor shows a simple non-branded dark gradient, no readable interface. Front-facing camera, furniture below the intended artwork zone, realistic cables and hardware.

### 4. RGB gaming room

Modern gaming room with a clean black desk, single ultrawide monitor, mesh chair and PC tower at the far right. Subtle cyan and magenta light behind the desk and near floor level; broad matte graphite wall above the monitor remains softly neutral-lit, without saturated colored spill. Minimal accessories, believable hardware and restrained reflections. Empty wall suitable for three portrait posters or a wide split panorama. Camera directly facing the wall, straight verticals, no exaggerated wide-angle lens. Separate the wall display area from the monitor, shelving and chair silhouette.

### 5. Bright home office / study

Bright home office with a natural oak desk, slim laptop, black mesh office chair, closed notebook, ceramic mug and small desk lamp. Pale plaster wall occupying most of the upper image; tall bookshelves and plants confined to the side edges. Soft daylight from a window on the left with mild leaf shadows outside the display zone. Warm neutral palette, realistic everyday study atmosphere, tidy but not sterile. Broad empty wall suitable for six mixed-size framed prints or a dense unframed poster arrangement. Straight-on architectural composition, all display-zone boundaries visible.

### 6. Minimal music / media room

Minimal listening room with a low white media console, small speakers, record player and headphones. Light gray or muted sage wall with a wide uninterrupted display zone above the console. Small television at the lower right, not blocking the intended art area. Slim black side table and one understated plant. Diffuse daylight, soft realistic shadows and clean product-photography detail. Front-facing wall view suitable for three equally sized album posters. No existing records, covers, wall art, labels or branding in the display zone.

### 7. Single-frame tabletop close-up

Close-up interior product photograph of one plain thin matte-black portrait frame resting on a solid oak desk and leaning gently against a warm-white wall. Frame contains a perfectly plain matte light-gray insert without text or artwork, all four inner aperture corners visible. Mild three-quarter perspective, camera level, realistic frame thickness and contact shadow where the frame meets desk and wall. Small ceramic pencil cup and plant placed beside the frame without overlapping its aperture. Soft window light from the left, gentle natural wall shadows, sharp frame edges. No glass glare obscuring the insert. One frame only. This is a blank physical-frame background for manual aperture calibration.

### 8. Single-frame wall close-up

Product photograph of one thin black portrait frame mounted on a pale plaster wall. Plain matte neutral insert without text, illustrations or texture; all inner corners visible, straight frame edges. Front-facing camera with slight natural perspective, realistic frame depth and subtle shadow behind the outer frame. Soft window illumination with gentle shadows beside the frame, not strong stripes across the insert. Minimal surroundings, generous breathing room, no other wall objects. One frame only. Do not add measurement labels or a watermark.

### 9. Creative corner workspace — future multi-plane template

Compact creative workspace placed in a real ninety-degree room corner, pale warm-gray walls, white L-shaped desk, closed laptop, small table lamp and headphones. Camera faces diagonally into the corner so both walls are clearly visible and the vertical corner seam is straight. Keep large blank display regions on BOTH walls above the desk, free of shelves, switches and hanging objects. Warm side light, believable perspective on each wall, consistent furniture scale. Empty walls, no posters or lettering. One coherent interior photograph. Intended for separate calibration of each wall; do not treat the two walls as one flat plane.

## Composition variants

Append one to a category prompt. These reserve space; the app defines actual geometry afterward.

- Hero portrait: leave a tall centered display area with generous margins above the furniture. Use a portrait output crop if supported.
- Independent triptych: leave a wide level display area for three separate portrait posters with equal visual spacing. Each slot receives its own artwork.
- Continuous panorama: leave a broad horizontal display area for one artwork split across three or five level panels. The app chooses whether gaps remove source content or only separate panels.
- Mixed-size gallery: reserve a single continuous wall region for portrait, landscape and square prints; no obstruction inside it. Arrange exact positions in the app.
- Dense collage: reserve most of the wall for 12–24 unframed prints, with furniture at the bottom and minimal side decoration. Do not generate placeholder posters or simulated typography.
- Size comparison: provide an uncluttered wall for three portrait slots with visibly different sizes. Add A3/A4/A5 dimensions and labels deterministically after calibration; do not ask AI to generate labels or assume generated proportions are accurate.
- Corner collage: reserve clear display areas on both walls of a corner. Requires separate planes; one continuous artwork crossing the corner also requires an explicit source mapping across the seam.

## Optional negative prompt

Use only with an engine that exposes a supported negative-prompt field. The current Scene Studio request does not expose one; do not paste unsupported flags or claim a separate negative prompt was applied.

watermark, signature, lettering, poster artwork, logos, collage image, contact sheet, duplicate furniture, warped wall, curved frame edges, fisheye, extreme wide angle, tilted verticals, malformed monitor, floating objects, harsh glare, clipped display area, plant covering display area, excessive bloom, oversaturated wall lighting

For blank-frame mode, omit exclusions that would contradict the requested frame.

## App scenario coverage and required follow-up

These are code-level findings, not new end-to-end validation of every attached scene.

| Scenario / references | Current implementation | Required handling or gap |
| --- | --- | --- |
| Single wall frame; (26) | Single four-corner mapping | Calibrate aperture; distinguish original frame from app-added frame to avoid double borders. |
| Leaning tabletop frame; (25), (14) | Single four-corner mapping can map a planar insert | Manual inner-aperture calibration; retain original outer frame/contact shadow. Multiple independently tilted frames need per-slot geometry. |
| Three independent posters; (27), (4), (13), (16) | Single-wall slots and independent artwork mapping | Validate spacing, fit, bounds and save/reopen with actual examples. |
| Mixed sizes / orientations; (7), (11) | Single-wall slots, physical sizes, rotation, explicit overlaps | Dedicated gallery presets and scenario checks remain to be added. |
| Unframed collage; images.jpg, (1)–(3), (5), (9), (17), (18), (21) | Frameless slots on a single plane | Arbitrary arrangement possible in data; rapid collage creation, bulk placement and dedicated presets need a focused T08 follow-up. |
| Regular grid; (10), (17) | Multiple slots on one wall | Add convenient rows/columns/gap controls and validate actual editor workflow. |
| Wide single artwork; (6), (8), (12), (15) | Landscape single-slot mapping | Preserve source aspect; offer contain or explicit crop, never automatic stretching. |
| Continuous split artwork; (20), (22) | Horizontal split groups | Current groups require level, equal-height apertures in a non-overlapping row. Different-height, rotated or arbitrary mosaics are unsupported. |
| Two-wall corner collage; (23), (24) | One wall plane per layout | Unsupported as a calibrated multi-plane layout. Add versioned planes, plane-specific calibration and slot plane assignments; do not flatten across the corner. |
| Foreground furniture, foliage, reflections | Mask and overlay compositing exists | Masks/overlays need preparation and scenario validation; automatic object segmentation or reflection extraction is not established. |
| Physical A-series comparison | Physical wall dimensions and slots exist | Scale must be supplied through trusted measurements/calibration; a generated image or text label is insufficient. |

## Acceptance checklist for the implementation follow-up

1. Single, independent multi-image, and continuous split mappings remain distinct. Batch artwork-to-slot/group mappings are saved explicitly.
2. Preserve artwork bytes and aspect ratio, keep originals separate from generated backgrounds, and show approximation when real wall scale is unknown.
3. Add gallery presets through existing slot abstractions; preserve manual adjustment, keyboard alternatives, undo and immutable template revisions.
4. Multi-plane work needs an explicit T08 scope: versioned contracts, migration/old-template compatibility, per-plane homography and clipping, scene-wide overlap/occlusion order, seam mapping rules, validation and perspective fixtures. Do not silently reinterpret old one-plane layouts.
5. Independently tilted or leaning frames require per-slot aperture geometry if they cannot share a wall homography. Reject invalid/self-intersecting/out-of-bounds quads.
6. Test different artwork per slot, one panorama across panels, mixed sizes, frameless collage, overlapping/rotated slots, corner planes, foreground masks, save/reopen, portable template export/import and batch output consistency. Compare known geometry fixtures and verify source hashes.
7. Verify rendered UI in both themes, keyboard operation and responsive layouts when controls change. Keep generation optional and reuse approved rooms without regenerating for each poster.

This follow-up delivers prompts and requirements only. No new layout capability or preset UI is implemented by this document. T08 geometry/editor work and T16 preset integration remain separate implementation gates.
