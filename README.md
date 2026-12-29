# ai-ui-regression-auditor

Compare **OLD** and **NEW** screenshots of the same screen and get a structured UI
regression report: Markdown, HTML, CSV, and a single shareable HTML file with annotated
screenshots. An AI vision model does the comparison. Plain Node scripts turn its
findings into reports.

Built with AI assistance in [Kiro](https://kiro.dev). The comparison logic lives in a
Kiro skill (`.kiro/skills/ui-regression-auditor`) and the report pipeline is a set of
small scripts in `scripts/`.

**[View the live demo report](https://dineshb-qa.github.io/ai-ui-regression-auditor/)** (hosted on GitHub Pages).

The same file is in the repo at [docs/index.html](docs/index.html) if you prefer to download it.

![Annotated finding: faint Print button](docs/preview-annotated.png)

## What it does

1. You give it two full-page screenshots of one screen (OLD and NEW).
2. The skill reports what looks different: missing or added elements, layout, wording,
   and readability. Each finding has a severity, a confidence level, a plain-language
   description and a suggested fix.
3. `build-report` writes the Markdown, HTML and CSV from one `findings.json`.
4. `annotate` draws a labelled, severity-coloured box on each screenshot.
5. `shareable` produces one self-contained HTML file you can send to anyone.

It only judges what it can see. Behaviour it cannot confirm from a screenshot is marked
`needs-manual-verification`.

## Try the demo (2 minutes)

The repo ships two small static pages in `demo/old` and `demo/new`: a fake "Acme
Analytics" dashboard with deliberate differences (a missing card, a faint button, a
renamed column and more).

```powershell
npm install
npx playwright install chromium
npm run demo:capture                 # screenshots both pages into screenshots/
npm run build-report -- demo-dashboard
npm run annotate -- demo-dashboard
npm run shareable -- demo-dashboard
```

Output lands in `reports/demo-dashboard/`. The committed sample is already there, so
you can open `reports/demo-dashboard/demo-dashboard-audit.shareable.html` right away.

To produce the findings for your own screens, open the project in Kiro and ask:

```
/ui-regression-auditor Audit the "dashboard" screen. OLD: screenshots/old/<file>.png  NEW: screenshots/new/<file>.png
```

## Use it in Kiro

**Full workflow (recommended):** clone this repo and open the folder in Kiro. The skill in
`.kiro/skills` loads automatically, and the scripts it calls are already there.

**Comparison skill only:** in Kiro, open Agent Steering & Skills, click **+**, choose
**Import a skill**, then **Import skill from a repository URL**, and paste:

```
https://github.com/dineshb-qa/ai-ui-regression-auditor/tree/main/.kiro/skills/ui-regression-auditor
```

This copies the skill without the scripts, so the report steps (`npm run build-report`,
`annotate`, `shareable`) will not work unless you also have this repo's `scripts/` folder.
## Requirements

- Node.js 20.9 or later (required by `sharp` and Playwright)
- Kiro (or another agent that can load the skill in `.kiro/skills`) for the AI comparison step

## One-time install

```powershell
npm install
npx playwright install chromium
```

`sharp` draws the boxes and Playwright (Chromium) renders the box labels, so labels work
on any OS without system fonts.

## Configure URLs (only for automated capture, mode B)

Edit `config.json`:

```json
{
  "environments": {
    "old": { "baseUrl": "https://old.example.com" },
    "new": { "baseUrl": "https://new.example.com" }
  },
  "viewport": { "width": 1440, "height": 900 },
  "fullPage": true
}
```

## Two ways to get screenshots into the project

Everything downstream only needs two PNGs in `screenshots/old/` and `screenshots/new/`
named `<screen>_<timestamp>.png`.

- **A. Manual capture + import (works with any app).** Capture the full page in your own
  logged-in browser, then run `npm run import`. No saved session needed.
- **B. Automated capture with a saved session.** `npm run login` saves a session and
  `npm run capture` reuses it headlessly. Playwright's `storageState` saves cookies and
  `localStorage` but not `sessionStorage`. If your app keeps its token in
  `sessionStorage`, a restored session is logged out and captures land on the login page.
  Use mode A for those apps.

## Capture consistency (read this before comparing)

A vision comparison is only fair if both screenshots are captured the same way.
Differences caused by *how* you captured — not by the UI — read as false regressions.

- **Match the browser width and zoom** for OLD and NEW (zoom at 100%). If the NEW UI
  reflows to fit the window, a wider capture makes everything render larger. If OLD
  and NEW are captured at different widths, a widget can look bigger or smaller purely
  as a capture artifact.
- **Use the same full-page method** for both environments.
- **Same logged-in account / data** where possible.

When OLD and NEW come out at very different pixel dimensions, the audit will call out
size/scale as a likely **capture artifact**, not a confirmed regression.

## Workflow (mode A — manual capture + import)

### 1. Capture the full page by hand

Log in to each environment in your own browser, navigate to the screen, and take a
**full-page** screenshot (browser full-page capture or a scrolling-capture tool). Save
each file anywhere — Desktop, Downloads, etc. Follow the capture-consistency rules
above so OLD and NEW are comparable.

### 2. Import each screenshot into the project

Give the environment, a screen label, and the path to the file you just captured. The
script copies it into `screenshots/<env>/` with the correct timestamped name (your
original file is left untouched).

```powershell
npm run import -- old dashboard "C:\Users\you\Downloads\old-dashboard.png"
npm run import -- new dashboard "C:\Users\you\Downloads\new-dashboard.png"
```

### Optional: import a screen recording

For behavioral findings a still can't show (a redirect, typing behavior), you can add a
short recording. WebM or MP4, 10–30 seconds, 720p, no audio keeps the file small. Use
`both` for a clip that shows OLD and NEW side by side.

```powershell
npm run import -- both dashboard-search "C:\Users\you\Videos\search-space.webm"
```

Recordings go to `recordings/<old|new|both>/` (gitignored). The HTML report shows them
with native video controls, and `npm run shareable` embeds them in the self-contained
file (it warns above 20 MB total). The AI audit cannot watch video: a recording is
evidence for reviewers, not something the skill inspects. `npm run archive` does not
delete recordings.

### (Mode B — automated capture with a saved session, only if the app supports it)

Skip this if your app keeps its login token in `sessionStorage`. Use it only for apps where `storageState` persists auth:

```powershell
npm run login   -- old           # saves auth/old.json
npm run login   -- new           # saves auth/new.json
npm run capture -- old dashboard /dashboard
npm run capture -- new dashboard /dashboard
```

If captures start landing on a login page, the session expired (re-run `login`) — or
the app doesn't support this mode, in which case switch to manual capture + import.

### 3. Compare with the ui-regression-auditor skill

In Kiro chat, invoke the skill with the screen name and the exact OLD/NEW paths. The
skill views both images, separates confirmed observations / suspected regressions /
UX recommendations, and writes reports to `reports/<screen>/`.

Slash command:

```
/ui-regression-auditor Audit the "dashboard" screen. OLD: screenshots/old/dashboard_<timestamp>.png  NEW: screenshots/new/dashboard_<timestamp>.png
```

Or describe it naturally (the skill auto-matches):

```
Compare the old and new dashboard screenshots and generate the UI regression report.
```

Output per screen:

```
reports/dashboard/findings.json        # single source of truth (see step 3b)
reports/dashboard/dashboard-audit.md
reports/dashboard/dashboard-audit.html
reports/dashboard/dashboard-audit.csv
reports/dashboard/annotations.json     # finding bounding boxes (input for step 4)
```

Because captures are timestamped, name the exact files when a folder has more than one.

> The audit is vision-only. It never claims functionality works or fails — suspected
> regressions are flagged for manual verification.

### 3b. Regenerate the report from its findings (`build-report`)

The four report files must stay consistent. They are generated from one source,
`reports/<screen>/findings.json`, so you never hand-edit them separately. To add,
remove, re-triage or renumber findings, edit `findings.json` and run:

```powershell
npm run build-report -- dashboard
```

It assigns IDs by order (`DASHBOARD-001`, `-002`, …), validates the schema and severity
order, resolves cross-references, and rewrites the md, html, csv and annotations.json
together. The format is documented at the top of `scripts/build-report.mjs`. After a
rebuild, re-run `annotate` (step 4) and, if used, `shareable` (step 5).

> **ID prefix for multi-word screens.** The ID prefix is the screen name uppercased with
> every run of non-alphanumeric characters turned into `_`. So `user-settings` produces
> `USER_SETTINGS-001` (underscore), not `USER-SETTINGS-001`, and `order-list` produces
> `ORDER_LIST-001`. Use that exact form when you reference an ID — in `share-info.json`'s
> `unverified` / `improvements` lists and in `{{anchor}}` cross-references — or the build
> fails with an "unknown finding" error.

### 4. Annotate screenshots (optional)

Draw labeled, severity-colored boxes onto the screenshots using the boxes the audit
recorded in `annotations.json`. This is a plain image step — no AI, no re-analysis —
and it does not touch the reports.

```powershell
npm run annotate -- dashboard
```

Writes one image per finding, `reports/dashboard/dashboard-<ID>.<old|new>.annotated.png`.
The HTML report already points its
evidence images at these annotated copies, so they light up once generated. Boxes are
approximate locators ("look here"), not pixel-perfect measurements.

### 5. Build the self-contained report to share (optional)

The base HTML report links images by path, so emailing just the `.html` loses them.
This step builds one self-contained file for people outside the project (a developer or
manager): it drops internal jargon, shows plain-language types (Issue / Recommendation /
Improvement / For discussion), adds the environment URLs and a top-issues box, and
inlines every local image and recording as a base64 data URI. No AI, no dependency, and
the working report is left untouched.

```powershell
npm run shareable -- dashboard
```

Reads `reports/dashboard/share-info.json` (title, subtitle, reportDate, environments,
and optional `unverified` / `improvements` ID lists) and writes
`reports/dashboard/dashboard-audit.shareable.html` — send that single file. See
`.kiro/skills/ui-regression-auditor/references/shareable-report.md`.

Steps 4–5 are additive and safe to re-run: each consumes prior output and writes a
new artifact beside it. Nothing regenerates the audit or overwrites the primary reports.

### Re-auditing a screen: archive the previous run first

When you re-audit a screen that already has a shared report (e.g. after a developer
fixes the issues), archive the old run before regenerating so you keep the record:

```powershell
npm run archive -- dashboard
```

This moves the existing shareable report into `reports/dashboard/history/` as
`dashboard-audit_<timestamp>.shareable.html`, backs up that run's `.md` and `.csv`
with the same name, then clears the regenerable files from `reports/dashboard/` and
removes that screen's timestamped screenshots (they're preserved inside the embedded
report). Archived names carry the screen and run timestamp, so each file is
self-describing even when shared on its own. The embedded shareable HTML is the
durable record, so the originals aren't needed again.

- If the current run was never shared (no shareable HTML), archive warns and changes
  nothing, so you never lose an un-archived report.
- `history/` is never deleted automatically. Prune it by hand if it grows too large.

Typical re-audit loop: `archive` → capture + `import` (old + new) → audit via the skill
→ `build-report` → `annotate` → `shareable`. (On apps that support mode B,
substitute `capture` for the manual capture + `import`.) `archive` keeps `findings.json`,
`share-info.json` and recordings, so a re-audit can start from the previous findings.

## Layout

```
config.json                 old/new base URLs + viewport
demo/                       two static demo pages + capture script (npm run demo:capture)
docs/                       demo report (GitHub Pages site) + preview image used by this README
scripts/import.mjs          mode A: copy a manual screenshot in with correct naming
scripts/login.mjs           mode B: manual login -> saves auth/<env>.json (session apps only)
scripts/capture.mjs         mode B: screenshot using the saved session (session apps only)
scripts/build-report.mjs    generates md/html/csv/annotations from findings.json
scripts/annotate.mjs        draws finding boxes from annotations.json (uses sharp)
scripts/shareable.mjs       builds the self-contained reader report (images + recordings inlined)
scripts/archive.mjs         archives the shared report + cleans up before a re-audit
auth/                       saved sessions (gitignored; unused in mode A)
screenshots/old , /new      captured PNGs (gitignored, except the bundled demo pair)
recordings/old , /new , /both  optional WEBM/MP4 screen recordings (gitignored)
reports/<screen>/findings.json    single source of truth for the report (build-report input)
reports/<screen>/share-info.json  reader-report header + type overrides (shareable input)
reports/<screen>/           current md/html/csv + annotations.json + annotated + shareable
reports/<screen>/history/   past runs: <screen>-audit_<timestamp>.{shareable.html,md,csv}
.kiro/steering/             audit conventions the AI follows (edit to match your team)
.kiro/skills/
  ui-regression-auditor/    the comparison skill (SKILL.md, assets/, references/)
```

## Notes

- Authentication stays manual; no credentials are stored in code.
- `auth/`, `screenshots/` and `recordings/` are gitignored so credentials and large
  binaries stay local.
- `reports/` is gitignored except `reports/demo-dashboard/`, so your own audits stay
  local. To commit them, remove the `reports/*` rule at the bottom of `.gitignore`.
- Inside `reports/<screen>/`, the regenerable files are gitignored: the annotated PNGs,
  the working `<screen>-audit.html` (its images link by path, so it breaks without the
  screenshots) and `annotations.json` (rebuilt from `findings.json`). The demo report
  tracks `findings.json`, `share-info.json`, `<screen>-audit.md`, `<screen>-audit.csv`
  and `<screen>-audit.shareable.html`. Run `build-report`, `annotate` and `shareable`
  locally to regenerate the rest.
