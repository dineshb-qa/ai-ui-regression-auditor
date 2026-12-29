# Report Placeholders and Row Rules

Fill every applicable placeholder in all three report templates. Values come from the finding records and the run metadata.

## Run-level placeholders

These placeholders contain single values:

- `{{SCREEN}}` — screen name, preferably lowercase.
- `{{GENERATED_AT}}` — ISO 8601 timestamp indicating when the report was generated.
- `{{OLD_IMAGE}}` — exact OLD screenshot path used in the comparison.
- `{{NEW_IMAGE}}` — exact NEW screenshot path used in the comparison.
- `{{SEVERITY_TITLE}}` — (Markdown template only) the capitalized severity name for a
  section heading, e.g. `High`.
- `{{previous_id}}` / `{{current_id}}` — (Markdown template only) one row of the ID
  mapping table, when IDs were renumbered.
- `{{COUNT_CONFIRMED}}` — number of `confirmed-visual` findings.
- `{{COUNT_SUSPECTED}}` — number of `needs-manual-verification` findings.
- `{{COUNT_RECOMMENDATION}}` — number of `recommendation` findings.
- `{{COUNT_TOTAL}}` — total number of findings across the three verification statuses.

Use the actual screenshot paths and report-generation timestamp. Do not invent values.

## Per-finding fields

Each finding supplies all ten fields:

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

Use the definitions and allowed values in `references/finding-schema.md`.

The `description` field is rendered from its labeled points through three placeholders:
`{{description_old}}`, `{{description_new}}`, and `{{description_note}}`. When a finding
has no `OLD:` or `Note:` point, remove that whole bullet or `<li>` line from the output
rather than leaving it empty.

## Finding ordering

Sort findings by severity first, highest impact first:

1. `critical`
2. `high`
3. `medium`
4. `low`
5. `info`

Within each severity, group by verification status in this order:

1. Confirmed observations (`confirmed-visual`).
2. Suspected regressions (`needs-manual-verification`).
3. UX and accessibility recommendations (`recommendation`).

Preserve discovery order when a finding ties on both severity and verification status.

IDs are assigned in this same severity-first order (see `id` in
`references/finding-schema.md`), so `<SCREEN>-001` is the highest-severity finding and
the ID also reflects priority.

Use the same finding order in the Markdown, HTML, and CSV reports.

## Markdown template: `assets/report-template.md`

Structure the report with one section per severity level that has findings (for
example `## High severity`, `## Medium severity`), in the order from "Finding
ordering" above. Omit a severity heading entirely when no finding has that severity —
do not render an empty section for it.

For each finding within a severity section, repeat the block enclosed by
`<!-- FINDING_BLOCK -->` and `<!-- /FINDING_BLOCK -->`. The finding's `verification_status`
line (confirmed-visual / needs-manual-verification / recommendation) is what tells the
reader which of the three it is; it is not a separate heading.

The finding heading combines the ID and the `title` (for example
`### DASHBOARD-001 — Open Tickets card missing`), with category and severity
shown on the line below. The full `description` stays in its own bullet.

Render the description points (see `description` in `references/finding-schema.md`) as
nested bullets under the Description bullet, one per point, with the label in bold:

```
- **Description:**
  - **OLD:** ...
  - **NEW:** ...
  - **Note:** ...
```

Remove the example block markers and template placeholders from the final output.

If there are no findings at all, skip every severity section and show a single line:

`_No findings._`

Render multiple evidence paths as a readable list of exact paths rather than an ambiguous concatenated string.

Do not leave unresolved placeholders in the generated report.

## HTML template: `assets/report-template.html`

The `<tbody>` contains an example `<tr>` enclosed by:

- `<!-- FINDING_ROW_START -->`
- `<!-- FINDING_ROW_END -->`

Repeat the row for every finding, in the severity-first order defined in "Finding
ordering" above. The `verification_status` column tells the reader whether a finding is
confirmed, suspected, or a recommendation — the HTML has no separate section per bucket.

The "Title" column sits immediately after "ID" and holds the finding's `title` — a short
scannable headline. The longer `description` remains in its own column.

Render the description cell as a list, one `<li>` per point, with the label in
`<strong>`:

```
<ul class="desc">
  <li><strong>OLD:</strong> ...</li>
  <li><strong>NEW:</strong> ...</li>
  <li><strong>Note:</strong> ...</li>
</ul>
```

Only this fixed list markup is emitted by the report author. The text of each point is
still escaped like any other finding text.

Remove the row markers and example row from the final output.

If there are no findings, retain the table headers and display a clear empty-state message instead of an example row.

Escape all finding text before inserting it into HTML. Do not interpret descriptions, suggested fixes, IDs, or screenshot paths as HTML markup.

### Evidence cell (per-finding figures + lightbox)

Inside each finding row the evidence `<td>` holds a `.evidence` container with a
repeatable `<figure>` enclosed by:

- `<!-- EVIDENCE_FIGURE_START -->`
- `<!-- EVIDENCE_FIGURE_END -->`

and, after it, a repeatable lightbox overlay enclosed by:

- `<!-- LIGHTBOX_START -->`
- `<!-- LIGHTBOX_END -->`

Emit one figure AND one matching lightbox per relevant image. For a typical finding
that means two of each: OLD and NEW. Per image, fill:

- `{{evidence_caption}}` — `OLD` or `NEW`.
- `{{evidence_src}}` — the image path, resolved relative to the report file. Reports
  live in `reports/<screen>/`, so originals are `../../screenshots/<env>/<file>.png`
  and annotated siblings are just the filename.
- `{{lb_target}}` — a unique overlay id for this image, `lb-<id>-old` / `lb-<id>-new`.
  The thumbnail link is `#{{lb_target}}` and the overlay `<div class="lightbox">` uses
  `id="{{lb_target}}"`. These ids must be unique across the whole report.
- Each finding row has `id="row-<id>"`, and the overlay's close links point to
  `#row-<id>`. Without JavaScript, closing returns to that finding's row instead of
  the top of the page. The template's script keeps the exact scroll position when
  JavaScript is available.

Which image to show per side:

- OLD figure → the ORIGINAL old screenshot (reference; usually not boxed).
- NEW figure → the per-finding annotated image when the finding has a box on NEW,
  i.e. `reports/<screen>/<screen>-<id>.new.annotated.png` (sibling → filename only).
  If the finding has no box, use the original NEW screenshot.
- For `element-missing`, the element is gone from NEW, so box OLD instead:
  OLD figure → `<screen>-<id>.old.annotated.png`; NEW figure → original NEW.

### Optional screen recording (video evidence)

When the user supplies a recording for a finding (stored in `recordings/<old|new|both>/`
by `npm run import`), add ONE video figure after the image figures, enclosed by:

- `<!-- EVIDENCE_VIDEO_START ... -->`
- `<!-- EVIDENCE_VIDEO_END -->`

Fill `{{video_caption}}` (e.g. `Recording (OLD vs NEW)`) and `{{video_src}}`
(`../../recordings/<env>/<file>.webm`). Recordings do not get a lightbox; the native
video controls provide play, seek and fullscreen. Omit the block when there is no
recording. List the recording path under the finding's evidence in Markdown and CSV
as well.

The vision model cannot watch video. A recording is reviewer-facing evidence of what
the tester observed; never describe its contents as something the audit inspected.

`npm run shareable` inlines recordings like images and warns when they exceed 20 MB in
total. Keep clips short (10–30 s, 720p, no audio).

Only reference files that will exist. If `npm run annotate` has not been run yet, use
the original screenshots and note that annotations are pending. If a finding has no
usable image, render a short text note instead of a broken `<img>`.

Remove the figure/lightbox markers and the example blocks from the final output.

### Portability (sharing)

The base report references images by path, so sending only the `.html` loses the
images. To share, run `npm run shareable -- <screen>`, which writes
`reports/<screen>/<screen>-audit.shareable.html` with every local image inlined as a
base64 data URI. Do not paste base64 into the report by hand. Do not claim a shareable
report exists unless `shareable` was actually run.

## CSV template: `assets/report-template.csv`

- Keep row 1, the header, unchanged.
- Append one data row per finding in the defined finding order.
- Keep the column order exactly as defined by the header.
- Apply CSV escaping to every field.
- Write the `description` cell as one line per point, each starting with `• ` (for
  example `• OLD: ...`), separated by line breaks inside the quoted cell. Excel shows
  them as separate lines when Wrap Text is on.
- Save the CSV as UTF-8 with a byte order mark (BOM) so Excel displays the `•`
  character and other non-ASCII text correctly when the file is opened directly.

Follow RFC 4180 conventions:

- Quote any field containing a comma, double quote, or newline.
- Escape an embedded double quote by doubling it.
- Preserve a finding as one logical row even if a field contains a newline.

When preparing CSV files for spreadsheet software, guard against formula injection. Treat untrusted text as data, not as a spreadsheet formula.

If there are no findings, output the header row only.

## General validation

Before completing report generation:

1. Confirm all finding records contain the ten required fields.
2. Confirm categories, severities, confidence values, and verification statuses use allowed values.
3. Confirm finding counts match the records.
4. Confirm finding IDs are unique within the screen's report history.
5. Confirm all screenshot evidence paths refer to files that exist.
6. Confirm all placeholders have been resolved.
7. Confirm the three reports contain the same findings in the same order.
8. Do not invent findings to fill an empty section.
9. Do not claim a report or evidence file was generated unless it was actually created.