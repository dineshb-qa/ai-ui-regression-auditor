# annotations.json schema

Written by the skill alongside the reports at
`reports/<screen>/annotations.json`. Consumed by `scripts/annotate.mjs` (no AI) to draw
boxes on screenshots, and informative for `scripts/shareable.mjs`. This file is the
bridge between the AI audit and the deterministic image tooling.

## Purpose

Carry each finding's optional bounding box(es) so a non-AI script can draw labeled,
severity-colored rectangles onto copies of the screenshots. Boxes are approximate
locators ("look here"), never pixel-perfect measurements. Omit a box when you are not
reasonably confident of the location — do not fabricate coordinates.

## Structure

```json
{
  "screen": "dashboard",
  "generatedAt": "2026-10-27T10:00:00.000Z",
  "images": {
    "old": "screenshots/old/dashboard_2026-...png",
    "new": "screenshots/new/dashboard_2026-...png"
  },
  "boxes": [
    {
      "id": "DASHBOARD-001",
      "severity": "high",
      "target": "new",
      "rect": { "x": 120, "y": 340, "width": 180, "height": 44 },
      "label": "DASHBOARD-001"
    }
  ]
}
```

## Field rules

- `screen` — screen name, matches the report.
- `generatedAt` — ISO 8601 timestamp.
- `images.old` / `images.new` — the exact screenshot paths audited. Paths are relative
  to the project root (same strings used in the report).
- `boxes` — array, one entry per finding location. A finding may contribute:
  - zero boxes (location not confident — finding still appears in the report), or
  - one box, or
  - two boxes when it is relevant on both sides (e.g. an `element-missing` finding that
    marks where it was in OLD and where the gap is in NEW). Use the same `id` for both;
    they differ by `target`.
- `box.id` — the finding `id` it belongs to. Multiple boxes may share an id.
- `box.severity` — the finding severity; controls the draw color.
- `box.target` — `"old"` or `"new"`: which image to draw this box on.
- `box.rect` — integer pixel coordinates in the ORIGINAL screenshot's coordinate space
  (top-left origin). `x`,`y` are the top-left corner; `width`,`height` the size. Keep
  the box inside the image bounds; `annotate.mjs` clamps but will warn.
- `box.label` — short text drawn on the box. Default to the finding `id`.
- `box.image` — optional. A project-relative screenshot path that overrides
  `images[target]` for this box. Use it when the audit covers several screenshot pairs
  (for example a modal or menu state captured separately). It must be one of the
  audited screenshots. The output name is still `<screen>-<id>.<target>.annotated.png`.

## Target convention (agreed)

- Default to `target: "new"` (regressions surface on the new UI).
- Also add an `old` box when the finding is `category: element-missing`, to mark where
  the element used to be.

## When there are no boxes

Still write the file with `"boxes": []`. `annotate.mjs` will report that there is
nothing to draw and exit cleanly. The report remains valid using original screenshots.
