# Finding Schema

Every finding must populate all ten fields. Allowed values are defined below.

## id

Format: `<SCREEN>-<NNN>`.

- `SCREEN` is the screen name converted to uppercase, with non-alphanumeric characters replaced by nothing or `_`.
- `NNN` is a zero-padded, three-digit number, assigned in severity order: the list is
  sorted as described under "Finding ordering" in `references/report-fields.md`
  (severity first, then confirmed / suspected / recommendation, then discovery order),
  and numbered `001`, `002`, ... down that list. `001` is the highest-severity finding,
  so the ID also reflects priority.

Examples: `LOGIN-001`, `DASHBOARD-001`, `USER_SETTINGS-014`.

Before assigning IDs, check existing findings for that screen and avoid creating
duplicates for the same underlying issue.

Because IDs follow severity, they can change when findings are added or a severity is
revised. When that happens:

- Renumber so the list stays in severity order with ascending IDs.
- Add an "ID mapping" section at the end of the Markdown report: a table of previous ID
  to current ID, so earlier copies of the report can still be traced.
- Update every cross-reference to a renumbered ID: in other findings' text, in
  `annotations.json`, and in other screens' reports that cite this screen's IDs
  (search `reports/` for the old ID).
- Regenerate the per-finding annotated images, since their filenames and box labels
  carry the ID (delete the old `*.annotated.png` first so no stale labels remain).
- Do not reuse an ID number for a different finding without recording it in the mapping.

If no previous findings exist, start at `001`.

## screen

The screen name as provided by the user, preferably in lowercase.

Example: `login`, `dashboard`, `user-settings`.

## title

A short, human-readable summary of the finding — roughly 4 to 8 words. It is the
scannable headline for the issue; the full detail lives in `description`.

- Name the specific issue, not a generic phrase. Prefer "Open Tickets card missing" over "Dashboard issue".
- Keep it concise and free of trailing punctuation.
- Do not duplicate the ID, category, or severity in the title.

Examples: `Open Tickets card missing`, `Help link missing from top menu`, `Print button text hard to read`.

Titles follow the plain-language rules in "Plain language for titles and descriptions"
below.

## category

Exactly one of:

- `element-missing` — an element is present in OLD but absent in NEW.
- `element-added` — an element is present in NEW but absent in OLD.
- `content` — text, label, wording, number, or icon changes on an element that exists in both. Also covers typography differences (text size, weight, font family) where the NEW text is still readable; keep these at `low`/`info` and do not escalate just because the text is smaller than OLD.
- `layout` — alignment, spacing, ordering, grouping, or responsive sizing differences.
- `visual-defect` — visible overlap, clipping, truncation, overflow, broken image, or apparent color defect.
- `suspected-functionality` — a visual difference suggests that a capability may have been lost or changed. Always pair with `verification_status: needs-manual-verification`.
- `ux` — usability, clarity, or consistency improvement opportunity.
- `accessibility` — visible contrast, target size, focus visibility, or labeling concern. Use for text that is genuinely hard to read on the NEW screenshot judged on its own (tiny, thin, cramped, or low-contrast), not merely smaller than OLD.

## severity

- `critical` — a confirmed visual issue makes a key action unusable or key content unreadable; or a suspected capability loss could have critical impact and is explicitly marked `needs-manual-verification`.
- `high` — a significant user-impacting issue or a potentially serious regression requiring verification.
- `medium` — a noticeable issue with moderate user impact.
- `low` — a minor issue or improvement.
- `info` — a neutral observation or an intentional-looking design change.

Severity describes the potential impact, not the certainty that an issue is a defect. Verification status and confidence must communicate uncertainty separately.

Do not assign high severity merely because an element looks different. Consider its likely user impact and the evidence available.

## description

Describe the observation factually and specifically. State what is visible in OLD versus NEW.

Write the description as a short list of labeled points, in this order:

- `OLD:` what the baseline screenshot shows.
- `NEW:` what the new screenshot shows.
- `Note:` (optional) why it matters, a caveat, or a cross-reference to a related finding.

Rules:

- Keep each point to one short sentence, two at most (roughly 25 words). If a point
  needs its own sub-bullets, it is too long; trim it or move detail to `suggested_fix`.
- Omit `OLD:` only when the finding is about the NEW screenshot alone (for example an
  accessibility observation on NEW). `NEW:` is always present.
- Omit `Note:` when there is nothing to add.
- Do not repeat the title, category, or severity in the points.

Example:

- `OLD:` The summary row shows 4 cards, including Open Tickets.
- `NEW:` The summary row shows 3 cards. Open Tickets is not visible.
- `Note:` It may have been removed or moved (for example into Reports).

Avoid claims that something is broken, works, or fails unless the issue is directly verifiable from the screenshots.

For suspected functionality changes, describe the visual evidence and the capability that requires verification. Do not present an unverified inference as a confirmed defect.

### Plain language for titles and descriptions

Findings are read by testers, product owners and managers, not only developers. Write
`title`, `old`, `new` and `note` (the description points) in end-user language: what a
person sees and does on the screen.

- Test: could a tester or product owner read the sentence without asking what a word
  means? If not, reword it.
- Describe the situation the user is in, not the component name. Write "When no orders are found" instead of "empty state".
- Prefer the plain word:

  | Avoid | Write |
  |---|---|
  | empty state | when no <items> are found |
  | pagination | page controls, page counter |
  | page size | rows per page |
  | illustration | picture, icon |
  | below the fold | off-screen, you have to scroll to see it |
  | viewport scrollbar | page scrollbar |
  | table frame | table border |
  | table headers | column headings |
  | CTA | the button's own name (for example "Export Data button") |
  | toast, snackbar | success message, error message |
  | affordance, control | arrow, button, link, field (name the thing) |

- Name things the way the screen labels them ("Export Data button", "Rows per page").
- Keep technical terms (`aria-*`, "viewport", "DOM", CSS names) out of titles and
  descriptions. They may appear in `suggested_fix`, after the plain wording.
- Describe tester actions as a person would do them. Write "click Update without
  editing any field", not "empty save"; "empty" can also mean a cleared field.
- The same wording applies to annotation box labels (for example "folder picture added").

Example:

- Avoid: `Chart picture added to empty state`
- Write: `Wrong icon shown when no orders are found`

## evidence

Include one or more exact screenshot paths that support the finding.

For a comparison, include both OLD and NEW screenshot paths whenever both are relevant.

Do not invent paths or refer to screenshots that were not actually supplied or inspected.

Evidence may also include screen recordings in `recordings/<old|new|both>/` supplied by
the user. Recordings support reviewers; they are not inspected by the audit.

### Tester-reported findings

Some findings come from the user's own manual testing (for example a behavior seen
while clicking through a flow). Include them when the user asks, and:

- Say so in the `Note:` point (e.g. "Reported by the tester during manual testing.").
- Cite any screenshot or recording the user supplied. If none was supplied, write
  `Tester-reported (no screenshot supplied)` as the evidence entry rather than citing an
  unrelated screenshot.
- Behavioral findings still use `suspected-functionality` +
  `needs-manual-verification`; state in `suggested_fix` what remains to confirm (for
  example the root cause or a fix check).

## confidence

Indicate visual certainty only:

- `high` — the difference is clear and unambiguous.
- `medium` — the difference is reasonably clear but has some uncertainty.
- `low` — the relevant region is small, blurry, cropped, or ambiguous.

Confidence does not indicate whether the underlying functionality works.

## verification_status

Exactly one of:

- `confirmed-visual` — a visually verifiable observation.
- `needs-manual-verification` — an issue or capability change requiring a human to verify behavior or intent.
- `recommendation` — an improvement opportunity.

Findings are grouped by severity, not by this status (see "Finding ordering" in
`references/report-fields.md`); within a severity, `confirmed-visual` findings come
first, then `needs-manual-verification`, then `recommendation`.

A screenshot-only audit must not classify a behavioral claim as confirmed.

## suggested_fix

Provide a concrete next action.

- For `confirmed-visual`, describe the visual correction or investigation needed.
- For `needs-manual-verification`, state the exact manual check to perform. Example: "Log in as a standard user and check whether Export is available under the overflow menu."
- For `recommendation`, describe the proposed usability or accessibility improvement.

Avoid vague suggestions such as "fix this" or "improve the UI".

## Optional: bbox (for annotation only)

A finding may optionally carry one or two bounding boxes used to draw a locator
rectangle on the screenshot. Boxes are NOT one of the ten required fields and never
appear in the report tables — they are written only to `annotations.json` (see
`references/annotations-schema.md`).

- Provide a box only when you are reasonably confident of the element's location.
  Omit it otherwise. Never fabricate coordinates; an omitted box is always acceptable.
- Coordinates are approximate locators in the ORIGINAL screenshot's pixel space, not
  precise measurements. Lower `confidence` already communicates uncertainty.
- `target` is `new` by default, because issues surface on the new UI. Use `old` ONLY
  for `element-missing` findings, to mark where the element used to be (there is
  nothing to box on NEW in that case). Do not emit both an old and a new box for the
  same finding.
- One box per finding. Each finding produces at most one annotated image, named
  `<screen>-<id>.<target>.annotated.png`.
- Distinct findings must have distinct regions. Do not reuse the same `rect` across two
  findings. If two observations share the exact same region, they are likely one
  finding — merge them or box the specific sub-region each refers to.
- If a finding warrants a box, provide one. Do not leave a clearly-locatable finding
  without a box while boxing others; be consistent so every row that can show a
  highlighted NEW image does.