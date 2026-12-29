// Build a reader-facing version of a report for people outside the project (developers,
// managers). The working HTML/Markdown/CSV stay as they are; this derives a cleaner
// copy from the working HTML and embeds the images and recordings so it is one file.
//
// Usage: npm run shareable -- <screen>
// Reads:  reports/<screen>/<screen>-audit.html   (+ referenced local images/recordings)
//         reports/<screen>/share-info.json   (title, subtitle, reportDate, environments)
// Writes: reports/<screen>/<screen>-audit.shareable.html  (self-contained, images inlined)
//
// What it changes versus the working report:
//  - friendly title, report date and the OLD/NEW environment URLs (no local file paths)
//  - drops the internal notes (how the audit was made, ID renumbering, evidence list)
//  - adds a severity summary, a short key, and a "Top issues" list
//  - plain-language Category labels; the Verification column becomes "Type"
//    (Issue / Recommendation / Improvement / For discussion); drops the Confidence column
//  - share-info.json may list "unverified" (tagged) and "improvements" (typed) finding IDs
//  - rewords "the tester ..." to "Manual testing ..." and removes cross-report ID refs
//
// This is the only self-contained output: every local image (and any .webm/.mp4 screen
// recording) is inlined as a base64 data URI, so the single file carries its evidence.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const screen = process.argv[2];
if (!screen) {
  console.error("Usage: npm run shareable -- <screen>");
  process.exit(1);
}
const dir = join(root, "reports", screen);
const srcPath = join(dir, `${screen}-audit.html`);
const infoPath = join(dir, "share-info.json");
for (const p of [srcPath, infoPath]) {
  if (!existsSync(p)) {
    console.error(`Missing ${p}`);
    process.exit(1);
  }
}
const info = JSON.parse(readFileSync(infoPath, "utf8"));
for (const k of ["title", "subtitle", "reportDate", "environments"]) {
  if (!info[k]) {
    console.error(`share-info.json is missing "${k}"`);
    process.exit(1);
  }
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CATEGORY = {
  "element-missing": "Missing element",
  "element-added": "Added element",
  content: "Content",
  layout: "Layout",
  "visual-defect": "Visual defect",
  // Readers only see findings the team has already checked, so don't hedge.
  "suspected-functionality": "Functionality",
  ux: "UX",
  accessibility: "Accessibility",
};
// Reader-facing "Type" replaces the internal verification status. The team verifies
// every difference by hand before it goes in the report, so readers need to know what
// to DO with a finding, not how certain the audit was:
//   Recommendation   - the audit marked it as a suggestion
//   Improvement      - NEW is clearly better than OLD; no action needed (listed in
//                      share-info.json "improvements")
//   For discussion   - info-level: a neutral or intentional-looking change
//   Issue            - everything else (a confirmed difference or defect)
const TYPES = ["Issue", "Recommendation", "Improvement", "For discussion"];
const improvements = new Set(info.improvements ?? []);
function typeOf(rawStatus, severity, id) {
  if (improvements.has(id)) return "Improvement";
  if (rawStatus === "recommendation") return "Recommendation";
  if (severity === "info") return "For discussion";
  return "Issue";
}
const TYPE_KEY = {
  Issue: "A confirmed difference or defect.",
  Recommendation: "A suggested improvement the team can accept or decline.",
  Improvement: "NEW is better than OLD here. No action needed.",
  "For discussion": "A neutral or intentional-looking change; the team decides whether it needs action.",
};
// Findings not yet checked by hand (listed in share-info.json "unverified").
const unverified = new Set(info.unverified ?? []);
const SEVERITY_KEY = {
  critical: "A key action is unusable or key content is unreadable.",
  high: "Significant user impact, or a serious regression.",
  medium: "A noticeable issue with moderate user impact.",
  low: "A minor issue or small improvement.",
  info: "A neutral observation or an intentional-looking design change.",
};
const SEV_ORDER = ["critical", "high", "medium", "low", "info"];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Wording that only makes sense inside the project.
const TEXT = [
  [/Reported by the tester(?:, who attached a recording| and shown in the recording)\.\s*/g, ""],
  [/The tester reports that/g, "Manual testing shows that"],
  [/The tester confirmed manually that/g, "Manual testing confirmed that"],
  [/The tester confirmed/g, "Manual testing confirmed"],
  // Video fallback text lists the local file path; readers don't have that file.
  [/Your viewer cannot play this recording\. File: [^\n<]*/g, "Your viewer cannot play this recording."],
];
const clean = (s) => TEXT.reduce((acc, [re, rep]) => acc.replace(re, rep), s);

let html = readFileSync(srcPath, "utf8");

// ---- rows: relabel, reword, drop the Confidence column, collect a summary ----
const findings = [];
html = html.replace(/<tr id="row-([^"]+)">([\s\S]*?)<\/tr>/g, (whole, id, inner) => {
  let i = 0;
  const f = { id };
  const out = inner.replace(/<td((?:\s[^>]*)?)>([\s\S]*?)<\/td>/g, (m, attrs, body) => {
    const idx = i++;
    switch (idx) {
      case 1: f.title = body; return m;
      case 2: return `<td${attrs}>${CATEGORY[body.trim()] ?? body}</td>`;
      case 3: f.severity = body.trim(); return `<td${attrs}>${cap(body.trim())}</td>`;
      case 4: return `<td${attrs}>${clean(body)}</td>`;
      case 5: return `<td${attrs}>${clean(body)}</td>`; // Evidence (video fallback text)
      case 6: return ""; // Confidence
      case 7: {
        f.type = typeOf(body.trim(), f.severity, id);
        f.unverified = unverified.has(id);
        const tag = f.unverified ? `<br /><span class="muted">Not yet verified</span>` : "";
        return `<td${attrs}>${f.type}${tag}</td>`;
      }
      case 8: return `<td${attrs}>${clean(body)}</td>`;
      default: return m;
    }
  });
  if (i !== 9) throw new Error(`${id}: expected 9 cells, found ${i}`);
  findings.push(f);
  return `<tr id="row-${id}">${out}</tr>`;
});
if (!findings.length) throw new Error("No finding rows found in the report.");
if (!html.includes("<th>Confidence</th>") || !html.includes("<th>Verification</th>")) {
  throw new Error("Confidence/Verification headers not found.");
}
html = html.replace(/\s*<th>Confidence<\/th>/, "").replace("<th>Verification</th>", "<th>Type</th>");
for (const id of [...unverified, ...improvements]) {
  if (!findings.some((f) => f.id === id)) throw new Error(`share-info.json lists unknown finding ${id}`);
}

// ---- counts ----
const bySev = Object.fromEntries(SEV_ORDER.map((s) => [s, findings.filter((f) => f.severity === s).length]));
const byType = Object.fromEntries(TYPES.map((t) => [t, findings.filter((f) => f.type === t).length]));
const notVerified = findings.filter((f) => f.unverified).length;
const topIssues = findings.filter((f) => f.severity === "critical" || f.severity === "high");

// ---- header block (replaces h1 + meta + counts + note) ----
const envs = info.environments
  .map((e) => `      <div><dt>${esc(e.label)}</dt><dd><code>${esc(e.url)}</code></dd></div>`)
  .join("\n");
const sevChips = SEV_ORDER.filter((s) => bySev[s])
  .map((s) => `<span class="chip sev-${s}">${cap(s)}: ${bySev[s]}</span>`).join("\n    ");
const sevKey = SEV_ORDER.filter((s) => bySev[s])
  .map((s) => `<li><strong class="sev-${s}">${cap(s)}</strong> — ${esc(SEVERITY_KEY[s])}</li>`).join("\n      ");
const top = topIssues.length
  ? `  <section class="top" aria-labelledby="top-heading">
    <h2 id="top-heading">Top issues</h2>
    <ul>
${topIssues.map((f) => `      <li><a href="#row-${esc(f.id)}">${esc(f.id)}</a> — ${f.title}${f.unverified ? ` <span class="muted">(not yet verified)</span>` : ""}</li>`).join("\n")}
    </ul>
  </section>
`
  : "";
const header = `<h1>${esc(info.title)}</h1>
  <p class="subtitle">${esc(info.subtitle)} · Report date: ${esc(info.reportDate)}</p>

  <dl class="envs">
${envs}
  </dl>

  <div class="summary">
    <span class="chip">Total: ${findings.length}</span>
    ${sevChips}
  </div>
  <p class="status-line">${byType.Issue} issues · ${byType.Recommendation} recommendations · ${byType.Improvement} improvements · ${byType["For discussion"]} for discussion${notVerified ? ` · ${notVerified} not yet verified` : ""}</p>

  <div class="note">
    OLD UI is the reference for how the page behaved before; it is not necessarily the
    correct behavior.
  </div>

  <ul class="key">
      ${sevKey}
  </ul>
  <ul class="key">
      ${TYPES.map((t) => `<li><strong>${t}</strong> — ${esc(TYPE_KEY[t])}</li>`).join("\n      ")}
  </ul>

${top}`;
const headerRe = /<h1>[\s\S]*?<\/h1>\s*<div class="meta">[\s\S]*?<\/div>\s*<div class="counts">[\s\S]*?<\/div>\s*<div class="note">[\s\S]*?<\/div>\s*/;
if (!headerRe.test(html)) throw new Error("Could not find the report header block to replace.");
html = html.replace(headerRe, header);
html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(info.title)}</title>`);

// ---- extra styles ----
const css = `
    .subtitle { margin: 0 0 1rem; color: #555; }
    .envs { margin: 0 0 1rem; display: grid; gap: .25rem; }
    .envs div { display: flex; flex-wrap: wrap; gap: .25rem .75rem; align-items: baseline; }
    .envs dt { font-weight: 600; min-width: 5rem; }
    .envs dd { margin: 0; overflow-wrap: anywhere; }
    .envs code { background: #f2f2f2; padding: .1rem .3rem; border-radius: 3px; font-size: .85rem; }
    .summary { display: flex; flex-wrap: wrap; gap: .5rem; margin: 1rem 0 .25rem; }
    .chip { border: 1px solid #ddd; border-radius: 999px; padding: .15rem .7rem; font-weight: 600; font-size: .9rem; background: #fff; }
    .status-line { margin: .25rem 0 1rem; color: #555; font-size: .9rem; }
    .key { margin: 0 0 1rem; padding-left: 1.1rem; font-size: .88rem; color: #333; }
    .top { border: 1px solid #f0c9bf; background: #fff5f2; border-radius: 6px; padding: .75rem 1rem; margin: 1rem 0; }
    .top h2 { margin: 0 0 .5rem; font-size: 1.05rem; }
    .top ul { margin: 0; padding-left: 1.1rem; }
    .top a { color: #175cd3; font-weight: 600; }
    .muted { color: #666; font-size: .85rem; }
    tbody td:first-child { white-space: nowrap; }
`;
html = html.replace("</style>", `${css}  </style>`);

// ---- embed every local image and recording as a base64 data URI ----
// This makes the shareable file self-contained: the base report links images by path,
// so sending only the HTML would otherwise lose them. No AI, no dependency: plain Node.
const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  // Screen recordings referenced by <video src>. Inlined the same way as images.
  ".webm": "video/webm",
  ".mp4": "video/mp4",
};
const VIDEO_EXT = new Set([".webm", ".mp4"]);
// Above this combined size the shareable file gets awkward to email or post.
const VIDEO_WARN_BYTES = 20 * 1024 * 1024;
let videoBytes = 0;
const cache = new Map(); // resolved path -> data URI (dedupe shared images)
let inlined = 0;
let annotatedUsed = 0;
const missing = new Set();

// Prefer a per-finding annotated image when one exists on disk.
//
// annotate.mjs writes boxed copies named `<screen>-<id>.<target>.annotated.png` into
// the report folder, but it does NOT edit the HTML — the base report keeps pointing at
// the original screenshots so it stays valid before annotate ever runs. Rather than
// require a manual HTML edit, figure out which finding + side each evidence image
// belongs to (from the <img alt="...">, e.g. "DASHBOARD-002 NEW") and, if the matching
// annotated sibling exists, inline that instead. If it does not exist, the original is
// used. This makes `annotate` then `shareable` "just work", and is a no-op when the
// HTML already points at the annotated file.
function annotatedOverride(alt) {
  if (!alt) return null;
  const m = /\b([A-Z0-9_-]+-\d{3})\s+(OLD|NEW)\b/i.exec(alt);
  if (!m) return null;
  const id = m[1].toUpperCase();
  const target = m[2].toLowerCase(); // "old" | "new"
  const name = `${screen}-${id}.${target}.annotated.png`;
  const abs = join(dir, name);
  return existsSync(abs) ? name : null;
}

function refToAbs(ref) {
  const cleanRef = ref.split(/[?#]/)[0];
  const ext = extname(cleanRef).toLowerCase();
  const mime = MIME[ext];
  if (!mime) return null; // not an image we inline
  // Resolve relative to the report file, then fall back to project root.
  const candidates = [resolve(dir, cleanRef), resolve(root, cleanRef)];
  const abs = candidates.find(existsSync);
  return abs ? { abs, mime } : null;
}

function toDataUri(ref) {
  // Ignore already-inlined, remote, or anchor refs.
  if (/^(data:|https?:|#|mailto:)/i.test(ref)) return null;
  const resolved = refToAbs(ref);
  if (!resolved) {
    missing.add(ref);
    return null;
  }
  if (cache.has(resolved.abs)) return cache.get(resolved.abs);
  const buf = readFileSync(resolved.abs);
  if (VIDEO_EXT.has(extname(resolved.abs).toLowerCase())) videoBytes += buf.length;
  const b64 = buf.toString("base64");
  const uri = `data:${resolved.mime};base64,${b64}`;
  cache.set(resolved.abs, uri);
  return uri;
}

// A finding can show several different screenshots for the same side (for example four
// NEW screenshots). Swapping every one of them for the single annotated image would show
// the same picture four times, so the override is skipped for such findings. The boxed
// figure already points at its annotated file in the working report.
const distinctSrcs = new Map(); // "<ID> <side>" -> Set of non-annotated src refs
for (const tag of html.match(/<img\b[^>]*>/gi) ?? []) {
  const alt = /\balt=("|')(.*?)\1/i.exec(tag)?.[2];
  const src = /\bsrc=("|')(.*?)\1/i.exec(tag)?.[2];
  const m = alt && /\b([A-Z0-9_-]+-\d{3})\s+(OLD|NEW)\b/i.exec(alt);
  if (!m || !src || /\.annotated\.png$/i.test(src)) continue;
  const key = `${m[1].toUpperCase()} ${m[2].toLowerCase()}`;
  if (!distinctSrcs.has(key)) distinctSrcs.set(key, new Set());
  distinctSrcs.get(key).add(src);
}
const hasSeveralSrcs = (alt) => {
  const m = alt && /\b([A-Z0-9_-]+-\d{3})\s+(OLD|NEW)\b/i.exec(alt);
  return !!m && (distinctSrcs.get(`${m[1].toUpperCase()} ${m[2].toLowerCase()}`)?.size ?? 0) > 1;
};

// Rewrite whole <img> tags first so we can read the alt and, when a per-finding
// annotated sibling exists, swap the src to it before inlining.
html = html.replace(/<img\b[^>]*>/gi, (tag) => {
  const altMatch = /\balt=("|')(.*?)\1/i.exec(tag);
  const override = hasSeveralSrcs(altMatch?.[2]) ? null : annotatedOverride(altMatch ? altMatch[2] : null);
  return tag.replace(/\bsrc=("|')(.*?)\1/i, (whole, q, ref) => {
    // If the original src already points at the annotated file, keep it; otherwise
    // substitute the annotated sibling when it exists on disk.
    const effectiveRef = override && !ref.endsWith(override) ? override : ref;
    const uri = toDataUri(effectiveRef);
    if (!uri) return whole;
    inlined++;
    if (override && effectiveRef === override) annotatedUsed++;
    return `src=${q}${uri}${q}`;
  });
});

// Rewrite remaining src="..."/href="..." (e.g. lightbox full-size links and <video src>)
// that point at local images or recordings. Anchor hrefs (#lb-...) are ignored by
// toDataUri because they start with "#".
html = html.replace(/\b(src|href)=("|')(.*?)\2/gi, (whole, attr, q, ref) => {
  if (ref.startsWith("data:")) return whole; // already inlined by the <img> pass
  const uri = toDataUri(ref);
  if (!uri) return whole;
  inlined++;
  return `${attr}=${q}${uri}${q}`;
});

// ---- write the self-contained reader report ----
const outName = `${screen}-audit.shareable.html`;
const outPath = join(dir, outName);
writeFileSync(outPath, html, "utf8");

console.log(
  `Inlined ${inlined} image reference(s) (${cache.size} unique file(s))` +
    (annotatedUsed ? `, ${annotatedUsed} upgraded to annotated image(s).` : ".")
);
if (videoBytes > 0) {
  const mb = (videoBytes / 1024 / 1024).toFixed(1);
  console.log(`Embedded ${mb} MB of screen recording(s).`);
  if (videoBytes > VIDEO_WARN_BYTES) {
    console.warn(
      `Warning: recordings exceed ${VIDEO_WARN_BYTES / 1024 / 1024} MB. Consider shorter or lower-resolution clips.`
    );
  }
}
if (missing.size > 0) {
  console.warn("Could not find these referenced files (left as-is):");
  for (const m of missing) console.warn(`  - ${m}`);
}
console.log(`Reader version -> ${join("reports", screen, outName)} (${findings.length} findings)`);
