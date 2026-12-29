// Build a screen's working report (md + html + csv + annotations.json) from one
// authoritative findings file. This is the single source of truth: edit the findings
// JSON, run this, and all four outputs stay consistent. No AI.
//
// Usage: npm run build-report -- <screen>
// Reads:  reports/<screen>/findings.json   (see format below)
// Writes: reports/<screen>/<screen>-audit.md
//         reports/<screen>/<screen>-audit.html
//         reports/<screen>/<screen>-audit.csv
//         reports/<screen>/annotations.json
//
// Then (manual, unchanged): npm run annotate -- <screen>  (draws boxes)
//                           npm run shareable -- <screen>  (reader version)
//
// findings.json format:
// {
//   "screen": "dashboard",
//   "images": { "old": "screenshots/old/..png", "new": "screenshots/new/..png" },
//   "intro": ["extra blockquote lines for the md header", ...],   // optional
//   "mappingNote": "text above the ID mapping table",            // optional
//   "idMapping": [["DASHBOARD-001","DASHBOARD-001"], ...],               // optional, original->current
//   "findings": [            // IN FINAL DISPLAY ORDER (severity, then suspected/confirmed/rec)
//     {
//       "title": "...", "category": "ux", "severity": "medium",
//       "verification_status": "confirmed-visual",
//       "old": "... or null", "new": "...", "note": "... or null",
//       "confidence": "high", "suggested_fix": "...",
//       "evidence": ["screenshots/old/..png", ...],   // paths; may include recordings/*.webm
//       "figures": [["OLD","screenshots/old/..png",false],["NEW","screenshots/new/..png",true]],
//       "video": ["Recording (…)", "recordings/…/x.webm"],   // optional
//       "box": { "target":"new", "image":"screenshots/new/..png", "rect":{...}, "label":"…" } // optional
//     }
//   ]
// }
//
// - IDs are assigned by array order: <SCREEN>-001, -002, ... Keep findings pre-sorted by
//   severity (critical→info) and, within a severity, suspected → confirmed → recommendation
//   (and improvements last among info, by convention).
// - Cross-references: put {{anchor}} in any text and give the target finding an "anchor"
//   field; it is replaced with that finding's assigned ID.
// - figures[i][2] === true means "use the per-finding annotated image" (a sibling named
//   <screen>-<id>.<box.target>.annotated.png); the finding must then have a box.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const screen = process.argv[2];
if (!screen) { console.error("Usage: npm run build-report -- <screen>"); process.exit(1); }
const dir = join(root, "reports", screen);
const srcPath = join(dir, "findings.json");
if (!existsSync(srcPath)) { console.error(`Missing ${srcPath}`); process.exit(1); }

const spec = JSON.parse(readFileSync(srcPath, "utf8"));
const F = spec.findings;
const NOW = new Date().toISOString();
const SEV = ["critical", "high", "medium", "low", "info"];
const BUCKET = ["confirmed-visual", "needs-manual-verification", "recommendation"];
const SU = screen.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");

// ---- validate ----
const CAT = ["element-missing", "element-added", "content", "layout", "visual-defect", "suspected-functionality", "ux", "accessibility"];
if (!Array.isArray(F) || !F.length) throw new Error("findings must be a non-empty array");
F.forEach((f, i) => {
  for (const [k, vals] of [["category", CAT], ["severity", SEV], ["verification_status", BUCKET], ["confidence", ["high", "medium", "low"]]]) {
    if (!vals.includes(f[k])) throw new Error(`finding ${i}: bad ${k}=${f[k]}`);
  }
  if (!f.title || !f.new || !f.suggested_fix || !Array.isArray(f.evidence)) throw new Error(`finding ${i}: missing required field`);
  if (f.category === "suspected-functionality" && f.verification_status !== "needs-manual-verification") {
    throw new Error(`finding ${i}: suspected-functionality must be needs-manual-verification`);
  }
  for (const fig of f.figures ?? []) if (fig[2] && !f.box) throw new Error(`finding ${i}: annotated figure needs a box`);
});
// severity non-decreasing (findings are pre-sorted by the author)
let prev = -1;
F.forEach((f, i) => { const s = SEV.indexOf(f.severity); if (s < prev) throw new Error(`finding ${i} (${f.title}): severity out of order`); prev = s; });

// ---- assign IDs, resolve {{anchor}} refs ----
F.forEach((f, i) => { f.id = `${SU}-${String(i + 1).padStart(3, "0")}`; });
const anchors = {};
for (const f of F) if (f.anchor) anchors[f.anchor] = f.id;
const resolveRefs = (s) => s == null ? s : s.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in anchors)) throw new Error(`unknown cross-reference {{${k}}}`);
  return anchors[k];
});
for (const f of F) { f.old = resolveRefs(f.old); f.new = resolveRefs(f.new); f.note = resolveRefs(f.note); f.suggested_fix = resolveRefs(f.suggested_fix); }

const counts = {
  confirmed: F.filter((f) => f.verification_status === "confirmed-visual").length,
  suspected: F.filter((f) => f.verification_status === "needs-manual-verification").length,
  rec: F.filter((f) => f.verification_status === "recommendation").length,
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---- Markdown ----
const titles = { critical: "Critical", high: "High", medium: "Medium", low: "Low", info: "Info" };
const mdBlock = (f) => [
  `### ${f.id} — ${f.title}`, "",
  `- **Category / severity:** ${f.category} (${f.severity})`,
  `- **Description:**`,
  ...(f.old ? [`  - **OLD:** ${f.old}`] : []),
  `  - **NEW:** ${f.new}`,
  ...(f.note ? [`  - **Note:** ${f.note}`] : []),
  `- **Evidence:**`,
  ...f.evidence.map((e) => `  - \`${e}\``),
  `- **Confidence:** ${f.confidence}`,
  `- **Verification:** ${f.verification_status}`,
  `- **Suggested fix:** ${f.suggested_fix}`, "",
].join("\n");
const sections = SEV.map((s) => {
  const items = F.filter((f) => f.severity === s);
  return items.length ? `## ${titles[s]} severity\n\n${items.map(mdBlock).join("\n")}` : null;
}).filter(Boolean).join("\n");
const introLines = (spec.intro ?? []).map((l) => `> ${l}`).join("\n");
const mapping = spec.idMapping?.length
  ? `## ID mapping

${spec.mappingNote ?? "IDs follow severity order, so they change when findings are added, removed or change severity. If you have an earlier copy, use this table to map its IDs to the current ones."}

| Original ID (first edition) | Current ID |
|---|---|
${spec.idMapping.map(([a, b]) => `| ${a} | ${b} |`).join("\n")}
`
  : "";
const md = `# UI Regression Audit — ${screen}

- **Generated:** ${NOW}
- **OLD (baseline):** \`${spec.images.old}\`
- **NEW:** \`${spec.images.new}\`
- **Findings:** ${F.length} total — ${counts.confirmed} confirmed, ${counts.suspected} suspected, ${counts.rec} recommendations

> OLD is the baseline for existing behavior, not the standard of correctness.
> Nothing here confirms that functionality works or fails — suspected items require
> manual verification.
>
> Findings are listed and numbered by severity (high first). Within a severity,
> confirmed observations come first, then suspected regressions, then recommendations.
> Each finding's Verification line shows which of the three it is.${introLines ? "\n>\n" + introLines : ""}

${sections}${mapping ? "\n" + mapping : ""}`;
writeFileSync(join(dir, `${screen}-audit.md`), md);

// ---- CSV ----
const header = "id,screen,title,category,severity,description,evidence,confidence,verification_status,suggested_fix";
const cell = (v) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const desc = (f) => [f.old && `• OLD: ${f.old}`, `• NEW: ${f.new}`, f.note && `• Note: ${f.note}`].filter(Boolean).join("\n");
const csv = "\uFEFF" + [header, ...F.map((f) => [f.id, screen, f.title, f.category, f.severity, desc(f), f.evidence.join("\n"), f.confidence, f.verification_status, f.suggested_fix].map(cell).join(","))].join("\r\n") + "\r\n";
writeFileSync(join(dir, `${screen}-audit.csv`), csv);

// ---- HTML (from the skill template) ----
const tpl = readFileSync(join(root, ".kiro/skills/ui-regression-auditor/assets/report-template.html"), "utf8");
const htmlRow = (f) => {
  const figs = (f.figures ?? []).map((fig, n) => {
    const side = /old/i.test(fig[0]) ? "old" : "new";
    const dupe = (f.figures ?? []).filter((g, m) => m < n && (/old/i.test(g[0]) ? "old" : "new") === side).length;
    const src = fig[2] ? `${screen}-${f.id}.${f.box.target}.annotated.png` : `../../${fig[1]}`;
    return { cap: fig[0], src, lb: `lb-${f.id}-${side}${dupe ? "-" + n : ""}` };
  });
  const li = [
    f.old ? `<li><strong>OLD:</strong> ${esc(f.old)}</li>` : null,
    `<li><strong>NEW:</strong> ${esc(f.new)}</li>`,
    f.note ? `<li><strong>Note:</strong> ${esc(f.note)}</li>` : null,
  ].filter(Boolean).map((l) => `              ${l}`).join("\n");
  const row = `#row-${f.id}`;
  const figHtml = figs.map((g) => `              <figure>
                <figcaption>${esc(g.cap)}</figcaption>
                <a href="#${g.lb}"><img class="thumb" src="${esc(g.src)}" alt="${esc(f.id)} ${esc(g.cap)}" /></a>
              </figure>`);
  if (f.video) {
    const vsrc = `../../${f.video[1]}`;
    figHtml.push(`              <figure class="video">
                <figcaption>${esc(f.video[0])}</figcaption>
                <video controls preload="metadata" src="${esc(vsrc)}" aria-label="${esc(f.id)} ${esc(f.video[0])}">
                  Your viewer cannot play this recording. File: ${esc(vsrc)}
                </video>
              </figure>`);
  }
  const lbs = figs.map((g) => `            <div class="lightbox" id="${g.lb}">
              <a class="lb-close" href="${row}" title="Close">&times;</a>
              <span class="lb-caption">${esc(f.id)} — ${esc(g.cap)}</span>
              <a href="${row}"><img src="${esc(g.src)}" alt="${esc(f.id)} ${esc(g.cap)} full size" /></a>
            </div>`).join("\n");
  // Render the evidence container whenever there are image figures OR a video figure.
  // A recording-only finding (no image figures) still has its <video> pushed into
  // figHtml above, so it must not fall through to the plain-text path or the recording
  // would be lost from the report (and from the inlined shareable copy).
  const evCell = figHtml.length
    ? `            <div class="evidence">\n${figHtml.join("\n")}\n            </div>${lbs ? "\n" + lbs : ""}`
    : `            <p class="empty">${esc(f.evidence.join("; "))}</p>`;
  return `        <tr id="row-${f.id}">
          <td>${f.id}</td>
          <td>${esc(f.title)}</td>
          <td>${f.category}</td>
          <td class="sev-${f.severity}">${f.severity}</td>
          <td>
            <ul class="desc">
${li}
            </ul>
          </td>
          <td>
${evCell}
          </td>
          <td>${f.confidence}</td>
          <td>${f.verification_status}</td>
          <td>${esc(f.suggested_fix)}</td>
        </tr>`;
};
let html = tpl
  .replace(/<!-- FINDING_ROW_START -->[\s\S]*<!-- FINDING_ROW_END -->/, F.map(htmlRow).join("\n").trimStart())
  .replaceAll("{{SCREEN}}", esc(screen))
  .replaceAll("{{GENERATED_AT}}", esc(NOW))
  .replaceAll("{{OLD_IMAGE}}", esc(spec.images.old))
  .replaceAll("{{NEW_IMAGE}}", esc(spec.images.new))
  .replaceAll("{{COUNT_TOTAL}}", F.length)
  .replaceAll("{{COUNT_CONFIRMED}}", counts.confirmed)
  .replaceAll("{{COUNT_SUSPECTED}}", counts.suspected)
  .replaceAll("{{COUNT_RECOMMENDATION}}", counts.rec);
if (/\{\{/.test(html)) throw new Error("unresolved placeholder in HTML template");
writeFileSync(join(dir, `${screen}-audit.html`), html);

// ---- annotations.json ----
const boxes = F.filter((f) => f.box).map((f) => {
  const b = { id: f.id, severity: f.severity, target: f.box.target };
  if (f.box.image && f.box.image !== (f.box.target === "old" ? spec.images.old : spec.images.new)) b.image = f.box.image;
  b.rect = f.box.rect;
  b.label = f.box.label ? `${f.id} ${f.box.label}` : f.id;
  return b;
});
writeFileSync(join(dir, "annotations.json"), JSON.stringify({ screen, generatedAt: NOW, images: spec.images, boxes }, null, 2) + "\n");

// ---- sanity ----
const idsAsc = F.every((f, i) => f.id === `${SU}-${String(i + 1).padStart(3, "0")}`);
if (!idsAsc) throw new Error("IDs not ascending (internal error)");
console.log(`Built ${screen}: ${F.length} findings (${counts.confirmed} confirmed, ${counts.suspected} suspected, ${counts.rec} recommendations).`);
console.log("Next: npm run annotate -- " + screen + "  then  npm run shareable -- " + screen);
