// Archive the current shareable report for a screen, then clean regenerable leftovers
// so the next audit starts fresh. No AI. Run this BEFORE re-auditing a screen.
//
// Usage: npm run archive -- <screen>
//
// Behavior:
//  - If reports/<screen>/<screen>-audit.shareable.html exists:
//      * MOVE it to reports/<screen>/history/<screen>-audit_<timestamp>.shareable.html
//      * COPY the md and csv to history/<screen>-audit_<timestamp>.<ext> as a backup
//      * then clean regenerable leftovers from reports/<screen>/:
//          <screen>-audit.md, <screen>-audit.csv, <screen>-audit.html,
//          annotations.json, *.annotated.png
//      * remove that screen's timestamped originals in screenshots/old|new/
//        (<screen>_*.png) — only because the shareable report now preserves them
//  - KEEPS findings.json, share-info.json and recordings/ so the screen can be rebuilt
//    with `npm run build-report` after re-capturing screenshots.
//  - If there is NO shareable HTML: warn and skip all cleanup (nothing is lost).
//  - history/ is never auto-deleted.
import {
  readFileSync, existsSync, mkdirSync, renameSync, copyFileSync, rmSync,
  statSync, readdirSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const screen = process.argv[2];
if (!screen) {
  console.error("Usage: npm run archive -- <screen>");
  process.exit(1);
}

const reportDir = join(root, "reports", screen);
if (!existsSync(reportDir)) {
  console.error(`No report folder for "${screen}": ${reportDir}`);
  process.exit(1);
}

const shareable = join(reportDir, `${screen}-audit.shareable.html`);
if (!existsSync(shareable)) {
  console.warn(
    `No shareable report found: ${screen}-audit.shareable.html`
  );
  console.warn(
    "This run was never shared (run `npm run shareable -- " + screen + "` first)."
  );
  console.warn("Skipping cleanup so nothing un-archived is lost. No changes made.");
  process.exit(0);
}

// Timestamp the archive from the shareable file's own modified time.
const stamp = new Date(statSync(shareable).mtime)
  .toISOString()
  .replace(/[:.]/g, "-");
const historyDir = join(reportDir, "history");
mkdirSync(historyDir, { recursive: true });

const archived = [];

// Archived names carry both the screen and the run timestamp, so each file is
// self-describing even when copied out of the history folder on its own.
const archivedName = (ext) => `${screen}-audit_${stamp}.${ext}`;

// Move the self-contained shareable HTML into history.
renameSync(shareable, join(historyDir, archivedName("shareable.html")));
archived.push(`${archivedName("shareable.html")} (moved)`);

// Back up md and csv into history (copy, then clean originals later).
for (const ext of ["md", "csv"]) {
  const src = join(reportDir, `${screen}-audit.${ext}`);
  if (existsSync(src)) {
    copyFileSync(src, join(historyDir, archivedName(ext)));
    archived.push(`${archivedName(ext)} (backed up)`);
  }
}

console.log(`Archived run -> reports/${screen}/history/`);
for (const a of archived) console.log(`  - ${a}`);

// Clean regenerable leftovers from the live report folder.
const cleaned = [];
const toRemove = [
  `${screen}-audit.md`,
  `${screen}-audit.csv`,
  `${screen}-audit.html`,
  "annotations.json",
];
for (const name of toRemove) {
  const p = join(reportDir, name);
  if (existsSync(p)) {
    rmSync(p);
    cleaned.push(`reports/${screen}/${name}`);
  }
}
// Annotated PNGs (variable names) live directly in the report dir.
for (const f of readdirSync(reportDir)) {
  if (f.endsWith(".annotated.png")) {
    rmSync(join(reportDir, f));
    cleaned.push(`reports/${screen}/${f}`);
  }
}

// Remove this screen's timestamped source screenshots — now preserved in the
// embedded (shareable) report we just archived.
const screenRe = new RegExp(`^${screen.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}_.*\\.png$`, "i");
for (const env of ["old", "new"]) {
  const dir = join(root, "screenshots", env);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    if (screenRe.test(f)) {
      rmSync(join(dir, f));
      cleaned.push(`screenshots/${env}/${f}`);
    }
  }
}

if (cleaned.length) {
  console.log("Cleaned (regenerable / now archived):");
  for (const c of cleaned) console.log(`  - ${c}`);
} else {
  console.log("Nothing to clean.");
}
console.log(`\nDone. reports/${screen}/ is ready for a fresh audit; history preserved.`);
