// Draw a labeled, severity-colored box onto a screenshot — one annotated image PER
// FINDING (per box) — from a report's annotations.json. No AI, no re-analysis: it only
// consumes what the audit emitted.
//
// Usage: npm run annotate -- <screen>
// Reads:  reports/<screen>/annotations.json
// Writes: reports/<screen>/<screen>-<id>.<target>.annotated.png  (one per box)
//
// Default: issues are boxed on NEW. A box may target OLD (e.g. element-missing).
import sharp from "sharp";
import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";
import { resolve, basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const screen = process.argv[2];
if (!screen) {
  console.error("Usage: npm run annotate -- <screen>");
  process.exit(1);
}

const reportDir = join(root, "reports", screen);
const annPath = join(reportDir, "annotations.json");
if (!existsSync(annPath)) {
  console.error(`No annotations found: ${annPath}`);
  console.error("Run the ui-regression-auditor audit for this screen first.");
  process.exit(1);
}

const ann = JSON.parse(readFileSync(annPath, "utf8"));
const boxes = Array.isArray(ann.boxes) ? ann.boxes : [];
if (boxes.length === 0) {
  console.log(`No boxes in ${annPath}. Nothing to annotate.`);
  process.exit(0);
}

const SEVERITY_COLOR = {
  critical: "#b00020",
  high: "#d84315",
  medium: "#ef6c00",
  low: "#546e7a",
  info: "#546e7a",
};

const escapeXml = (s) =>
  String(s).replace(/[<>&"']/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c])
  );

function clampRect(rect, w, h) {
  let { x, y, width, height } = rect;
  x = Math.max(0, Math.min(Math.round(x), w - 1));
  y = Math.max(0, Math.min(Math.round(y), h - 1));
  width = Math.max(1, Math.min(Math.round(width), w - x));
  height = Math.max(1, Math.min(Math.round(height), h - y));
  return { x, y, width, height, clamped: x !== rect.x || y !== rect.y };
}

// sharp renders SVG with resvg, which cannot load system fonts, so SVG <text> comes out
// blank. The box outline is drawn as SVG; the label is rendered by Chromium (Playwright,
// already a dependency) as a small PNG and composited on top.
function buildOutlineSvg(w, h, rect, severity) {
  const color = SEVERITY_COLOR[severity] || SEVERITY_COLOR.info;
  const { x, y, width, height } = rect;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="${color}" stroke-width="3"/>` +
      `</svg>`
  );
}

let browser;
let labelPage;
async function renderLabel(text, severity, imgWidth) {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
    labelPage = await browser.newPage();
  }
  const color = SEVERITY_COLOR[severity] || SEVERITY_COLOR.info;
  const fontSize = Math.max(12, Math.round(imgWidth / 110));
  const pad = Math.round(fontSize * 0.4);
  await labelPage.setContent(
    `<body style="margin:0;background:transparent"><span id="l" style="display:inline-block;` +
      `background:${color};color:#fff;font:700 ${fontSize}px 'Segoe UI',Arial,Helvetica,sans-serif;` +
      `padding:${pad}px;white-space:nowrap">${escapeXml(text)}</span></body>`
  );
  const png = await labelPage.locator("#l").screenshot({ omitBackground: true });
  const m = await sharp(png).metadata();
  return { input: png, width: m.width, height: m.height };
}
// Cache source image metadata so repeated boxes on the same image don't re-read it.
const metaCache = new Map();
async function getMeta(absPath) {
  if (!metaCache.has(absPath)) {
    const m = await sharp(absPath).metadata();
    metaCache.set(absPath, m);
  }
  return metaCache.get(absPath);
}

let written = 0;
const skipped = [];
for (const box of boxes) {
  const target = box.target === "old" ? "old" : "new";
  // Optional per-box override, for audits that span several screenshot pairs
  // (e.g. a modal state captured separately from the main page).
  const src = box.image ?? ann.images?.[target];
  if (!src) {
    skipped.push(`${box.id}: no "${target}" image in annotations.images`);
    continue;
  }
  const srcAbs = resolve(root, src);
  if (!existsSync(srcAbs)) {
    skipped.push(`${box.id}: source image missing (${src})`);
    continue;
  }
  const meta = await getMeta(srcAbs);
  const r = clampRect(box.rect, meta.width, meta.height);
  if (r.clamped) console.warn(`Box ${box.id} (${target}) clamped to image bounds.`);

  const svg = buildOutlineSvg(meta.width, meta.height, r, box.severity);
  const lbl = await renderLabel(String(box.label ?? box.id), box.severity, meta.width);
  // Prefer above the box, then below it, so the label does not cover the element.
  const labelTop =
    r.y - lbl.height >= 0 ? r.y - lbl.height
    : r.y + r.height + lbl.height <= meta.height ? r.y + r.height
    : r.y;
  const labelLeft = Math.max(0, Math.min(r.x, meta.width - lbl.width));
  const outName = `${screen}-${box.id}.${target}.annotated.png`;
  const outPath = join(reportDir, outName);
  await sharp(srcAbs)
    .composite([
      { input: svg, top: 0, left: 0 },
      { input: lbl.input, top: labelTop, left: labelLeft },
    ])
    .png()
    .toFile(outPath);  console.log(`Annotated ${box.id} (${target}) -> ${join("reports", screen, outName)}`);
  written++;
}

if (skipped.length) {
  console.warn("Skipped:");
  for (const s of skipped) console.warn(`  - ${s}`);
}
if (written === 0) {
  console.error("No images were annotated. Check annotations.json image paths.");
  process.exit(1);
}
console.log(`Done. ${written} per-finding annotated image(s) written to reports/${screen}/.`);
if (browser) await browser.close();



