# Reader-facing shareable report

`reports/<screen>/<screen>-audit.html` is the working report: it carries internal
detail (confidence, verification-status jargon, local screenshot paths, ID-renumbering
notes). When a report goes to people outside the project — a developer or a manager —
build the reader version instead:

```
npm run shareable -- <screen>
```

It reads the working HTML plus `reports/<screen>/share-info.json` and writes
`reports/<screen>/<screen>-audit.shareable.html` with every local image and recording
inlined as a base64 data URI, so the single file is self-contained. It does not change
the working report or `findings.json`.

## What the reader version changes

- A friendly header: title, subtitle, report date, and the OLD/NEW environment URLs
  (local screenshot paths are removed).
- A severity summary, a severity key, a type key, and a "Top issues" box listing the
  critical/high findings.
- The internal "Verification" column becomes a plain-language **Type** column:
  - **Issue** — a confirmed difference or defect.
  - **Recommendation** — a suggested improvement the team can accept or decline (maps
    from `verification_status: recommendation`).
  - **Improvement** — NEW is clearly better than OLD; no action needed. Opt-in per
    finding via `share-info.json` → `improvements`.
  - **For discussion** — a neutral or intentional-looking change (the info-severity
    findings that are not improvements).
- Category values are shown in plain language; the Confidence column is dropped.
- Internal wording is rewritten ("the tester …" → neutral phrasing) and cross-references
  to other screens' IDs are removed.
- Findings not yet checked by hand are tagged "Not yet verified" via
  `share-info.json` → `unverified`.

## share-info.json

```json
{
  "title": "Dashboard: OLD vs NEW UI comparison",
  "subtitle": "Acme Analytics dashboard",
  "reportDate": "4 Nov 2026",
  "environments": [
    { "label": "OLD UI", "url": "https://old.example.com/dashboard" },
    { "label": "NEW UI", "url": "https://new.example.com/dashboard" }
  ],
  "unverified": [],
  "improvements": ["DASHBOARD-007", "DASHBOARD-008"]
}
```

- `title`, `subtitle`, `reportDate`, `environments` are required.
- `unverified` and `improvements` are optional arrays of current finding IDs. Both are
  reader-only labels: they do not change the working report or `findings.json`.
- Because they list IDs and IDs follow severity order, update these lists after any
  rebuild that renumbers findings.

## Human-in-the-loop

Deciding whether a difference is an Issue, Improvement, or For discussion is a judgment
call that often needs the tester's confirmation (a difference may turn out to be the
same in both UIs, or an improvement rather than a defect). The workflow is deliberate:
the audit finds differences and keeps the reports consistent; the human triages types
and severities before the reader version is generated. Do not auto-promote a finding to
"Improvement" or silently drop one — surface it and let the user decide.
