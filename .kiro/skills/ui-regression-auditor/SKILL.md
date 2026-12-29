---
name: ui-regression-auditor
description: Compare OLD (baseline) and NEW screenshots of the same screen in a manual-first QA workflow and report UI differences, suspected regressions, and UX/accessibility improvements. Use when the user asks to audit, compare, or review UI screenshots for a screen, or to generate a UI regression report (Markdown/HTML/CSV).
metadata:
  author: ai-ui-regression-auditor
  version: 1.1.0
---

# UI Regression Auditor

Compare OLD and NEW screenshots for one screen and produce a structured, evidence-based audit.

This is a manual-first, vision-only workflow. Analyze only the screenshots supplied or explicitly identified by the user. Do not claim to have tested browser behavior.

The user may also attach screen recordings (`.webm`/`.mp4`) or report findings from
their own manual testing. Recordings can be embedded in the HTML report as
reviewer-facing evidence, but you cannot watch them: never describe a recording's
contents as something you inspected. See "Tester-reported findings" in
`references/finding-schema.md` and the video rules in `references/report-fields.md`.

## Inputs

The user provides:

- A screen name, such as `login`.
- The exact OLD screenshot path.
- The exact NEW screenshot path.

Typical paths:

- `screenshots/old/<screen>_*.png`
- `screenshots/new/<screen>_*.png`

If multiple screenshots exist, use the exact files specified by the user. If the paths are missing or ambiguous, ask the user to confirm them. Do not silently select the newest files.

## Hard rules

1. OLD is the baseline for existing behavior, not the standard of correctness. A difference is not automatically a defect.
2. Never claim that functionality works or fails based only on screenshots.
3. Separate confirmed visual observations, suspected regressions, and UX/accessibility recommendations.
4. Cite the actual screenshot paths supporting every finding.
5. Do not invent evidence, screenshot paths, test results, or report files.
6. Do not crawl the application, perform browser interactions, make network calls, or mutate application data during a screenshot audit.
7. Do not expose credentials, OTPs, session tokens, or confidential application data in reports.
8. Write finding titles, descriptions and box labels in end-user language that testers and product owners can read without developer knowledge (for example "when no orders are found", not "empty state"). Keep technical terms to `suggested_fix`. See "Plain language for titles and descriptions" in `references/finding-schema.md`.

## Image inspection requirements

Before comparing screenshots:

1. Confirm that both specified image files exist, if file access is available.
2. Use the image-viewing capability available in Kiro to inspect the actual image contents.
3. Do not assume that a local file path is sufficient for visual inspection.
4. If you cannot access or view either image, stop and explain what is missing. Do not produce findings based only on filenames or descriptions.
5. Confirm that both images show the same screen and equivalent stages of the workflow.
6. Consider differences in viewport size, zoom, scroll position, loading state, and visible application state when interpreting differences.

If the screenshots show different stages, such as OLD sign-in form and NEW order details, ask for comparable screenshots before conducting the comparison.

If the screenshots have different dimensions, report this limitation when it could affect layout conclusions. Do not treat every size-related difference as a defect.

## What to inspect

Compare both screenshots for:

- Missing or additional fields, buttons, icons, menus, tabs, and navigation.
- Changes to labels, text, placeholders, headings, numbers, and visible icons.
- Changes in text size, weight, and font family on comparable elements (e.g. a button
  label that renders smaller or lighter in NEW than in OLD).
- Changes in alignment, spacing, sizing, ordering, grouping, and visual hierarchy.
- Overlapping content, clipping, truncation, overflow, and broken images.
- Visible enabled, disabled, selected, loading, empty, validation, or error states.
- Potentially missing capabilities that require manual verification.
- Usability and accessibility opportunities, including visible contrast, target size, labeling, and focus indicators.

Only assess states that are actually visible in the supplied screenshots.

### Typography differences (notice, but don't over-flag)

You cannot read exact CSS values (px sizes, font family) from a screenshot. Only report
a measured value if the user explicitly provides it; otherwise describe the change
relatively ("the Verify label renders noticeably smaller in NEW than in OLD").

A text-size or weight difference is not automatically a defect:

- Judge readability ABSOLUTELY, on the NEW screenshot by itself: "would this be hard to
  read if I had never seen OLD?" If yes (tiny, thin, cramped, or low-contrast text),
  that is a genuine `accessibility` finding.
- If the NEW text is simply smaller than OLD but still comfortably readable, treat it as
  a `content` consistency observation at `low` or `info` severity, or omit it if it
  looks like an intentional restyle. Do not escalate severity merely because text is
  smaller than OLD — relative shrinkage is a comparison artifact, not proof of harm.

A missing visible control does not prove that its functionality has been removed. It may have moved, become conditional, or been placed inside a menu.

## Finding categories

Use exactly one category per finding:

- `element-missing`
- `element-added`
- `content`
- `layout`
- `visual-defect`
- `suspected-functionality`
- `ux`
- `accessibility`

Follow `references/finding-schema.md` for category definitions and allowed values.

## Finding classification

### Confirmed observations

Use `verification_status: confirmed-visual` only for facts that can be directly verified from the screenshots.

Example: "The OLD screenshot shows a Search field above the template list; the NEW screenshot does not show that field."

### Suspected regressions

Use `verification_status: needs-manual-verification` when a visual difference suggests a possible loss or change in behavior.

Example: "The Export control is not visible in the NEW screenshot. Check whether the action has moved to another menu or is unavailable."

Use `category: suspected-functionality` for findings about potentially lost or changed capabilities.

### UX and accessibility recommendations

Use `verification_status: recommendation` for improvement opportunities. Do not present a preference or design difference as a confirmed defect without supporting evidence.

## Severity and confidence

Follow `references/finding-schema.md`.

Severity describes potential user impact. Confidence describes certainty about the visual observation.

Do not increase severity solely because a component looks different.

For suspected high-impact regressions, explicitly state that the issue requires manual verification.

## Finding IDs and duplicates

Each finding must contain all ten fields defined in `references/finding-schema.md`:

- `id`
- `screen`
- `title`
- `category`
- `severity`
- `description`
- `evidence`
- `confidence`
- `verification_status`
- `suggested_fix`

Before assigning IDs, check existing findings for the same screen when the previous report or issue tracker is available.

- Do not create a duplicate finding for the same underlying issue.
- Order findings by severity (highest first) and assign IDs in that order, so `001` is the
  most severe finding. Adding a finding or changing a severity can renumber others; when
  it does, record previous → current IDs in an "ID mapping" section of the Markdown
  report and update all cross-references (see `references/finding-schema.md`).
- If prior findings are unavailable, explain that the ID mapping to previous audits
  cannot be guaranteed.

## Report generation

Read these reference files before generating reports:

- `references/finding-schema.md`
- `references/report-fields.md`
- `references/annotations-schema.md`
- `references/shareable-report.md` (when producing a copy to share outside the project)

### Findings are a single source of truth (`findings.json`)

The md, html, csv and annotations.json for a screen must stay perfectly in step. The
reliable way to guarantee that — especially when findings are later added, removed,
re-triaged or renumbered — is to keep the findings in ONE file and generate the four
outputs from it, never by hand-editing them separately.

- Write `reports/<screen>/findings.json` (format documented at the top of
  `scripts/build-report.mjs`), with findings already in final display order: by
  severity (critical→info), then within a severity suspected → confirmed →
  recommendation, with any "improvement"-style info items conventionally last.
- Run `npm run build-report -- <screen>`. It assigns IDs by position
  (`<SCREEN>-001`, `-002`, …), resolves `{{anchor}}` cross-references, validates the
  schema and severity order, and writes all four files from one definition.
- Then run `npm run annotate -- <screen>` and, for a shareable copy,
  `npm run shareable -- <screen>`.

Do NOT patch md/html/csv/annotations individually to add, remove or renumber findings.
That path drifts (headings, IDs, box sides and labels fall out of sync). Edit
`findings.json` and rebuild. The templates in `assets/` are what `build-report.mjs`
fills, so keep them and the generator consistent if either changes.

The generated files are:

- `reports/<screen>/<screen>-audit.md`
- `reports/<screen>/<screen>-audit.html`
- `reports/<screen>/<screen>-audit.csv`
- `reports/<screen>/annotations.json`

Follow the placeholder substitution, ordering, escaping, and empty-report rules in `references/report-fields.md`.

All three reports must contain the same findings in the same order.

For the HTML report:

- Escape finding text before inserting it into HTML.
- Only link to evidence files that actually exist.
- Resolve screenshot paths correctly relative to the report location.
- Show an OLD + NEW evidence pair per finding. OLD is the original screenshot
  (reference). NEW is this finding's per-finding annotated image when it has a box
  (`reports/<screen>/<screen>-<id>.new.annotated.png`, a sibling → filename only);
  otherwise the original NEW. For `element-missing`, box OLD instead. Each thumbnail
  links to a unique CSS-only lightbox overlay for full-size zoom. See the evidence-cell
  and lightbox rules in `references/report-fields.md`.

### Annotations output

Write `reports/<screen>/annotations.json` following `references/annotations-schema.md`.
It records each finding's optional bounding box(es) so the deterministic
`scripts/annotate.mjs` tool can draw locator rectangles without re-running the audit.

- Include a box only when you are reasonably confident of the location; omit otherwise.
  Never fabricate coordinates.
- Default box `target` to `new`; add an `old` box for `element-missing` findings.
- If you produced no confident boxes, still write the file with `"boxes": []`.

Do not draw on images yourself and do not inline base64 into the HTML. Those are
handled by the separate, non-AI tools below.

### Post-processing tools (run by the user, not by this skill)

These exist so the audit stays fast and the derived artifacts are reproducible. Mention
them in the summary when relevant; do not run them as part of the audit:

- `npm run annotate -- <screen>` — draws severity-colored boxes from `annotations.json`
  onto screenshot copies, writing one image per finding,
  `reports/<screen>/<screen>-<id>.<old|new>.annotated.png`. It does not modify the
  reports.
- `npm run shareable -- <screen>` — builds the self-contained reader report for people
  outside the project, `reports/<screen>/<screen>-audit.shareable.html`. It drops
  internal wording, shows plain-language types (Issue / Recommendation / Improvement /
  For discussion), adds a header with environment URLs and a top-issues box, and inlines
  every local image and `.webm`/`.mp4` recording as a base64 data URI so the single file
  carries its evidence (it warns above 20 MB of recordings). It is driven by
  `reports/<screen>/share-info.json` (title, subtitle, reportDate, environments, and
  optional `unverified` and `improvements` ID lists). See
  `references/shareable-report.md`. It does not modify the working report.
- `npm run archive -- <screen>` — run BEFORE re-auditing a screen that already has a
  shared report. It archives the existing shareable HTML (plus md/csv) into
  `reports/<screen>/history/` as `<screen>-audit_<timestamp>.{shareable.html,md,csv}`,
  cleans regenerable leftovers, and removes that screen's timestamped source screenshots
  (now preserved inside the embedded report). It keeps `findings.json`, `share-info.json`
  and any recordings. If no shareable report exists, it warns and changes nothing.

Each tool only consumes prior output and adds new files beside it; neither regenerates
the audit nor overwrites the primary reports. Running them is safe to repeat.

If the user asks to re-audit a screen that already has a shared report, remind them they
can run `npm run archive -- <screen>` first to preserve the prior run. Do not run it
yourself; the user controls archiving and screenshot cleanup.

For CSV:

- Preserve the header exactly.
- Escape all fields correctly.
- Guard against spreadsheet formula injection.

Do not claim that a report was created unless the file was actually written successfully.

## Output summary

After generating the reports, summarize:

- Total findings.
- Counts of confirmed observations, suspected regressions, and recommendations.
- Highest-severity findings.
- Any image inspection or evidence limitations.
- An explicit reminder that suspected regressions require manual verification.

If report generation is unavailable, provide the findings in the conversation and clearly state which report files could not be created.

## Scope

This skill performs screenshot-based analysis only.

Functional testing, browser automation, and workflow validation must be requested separately and executed using the appropriate testing tools.
