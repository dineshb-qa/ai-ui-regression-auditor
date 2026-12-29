// Captures the bundled demo pages (demo/old and demo/new) as full-page screenshots
// into screenshots/<env>/ using the same naming as the rest of the tooling.
//
// Usage: npm run demo:capture
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";

const screen = "demo-dashboard";
const viewport = { width: 1440, height: 900 };
const stamp = new Date().toISOString().replace(/[:.]/g, "-");

const browser = await chromium.launch({ headless: true });
for (const env of ["old", "new"]) {
  const page = await (await browser.newContext({ viewport })).newPage();
  const html = fileURLToPath(new URL(`./${env}/index.html`, import.meta.url));
  await page.goto(pathToFileURL(html).href);
  const outDir = fileURLToPath(new URL(`../screenshots/${env}/`, import.meta.url));
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, `${screen}_${stamp}.png`);
  await page.screenshot({ path: out, fullPage: true });
  console.log(`Captured ${env} -> screenshots/${env}/${screen}_${stamp}.png`);
}
await browser.close();
