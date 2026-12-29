// Screenshot capture using the saved manual-login session.
//
// Usage: npm run capture -- <old|new> <screenName> [path]
//   screenName  label used in the output filename (e.g. "dashboard")
//   path        optional path/URL to visit; defaults to baseUrl.
//               If it starts with http(s) it is used as-is, otherwise
//               it is appended to the environment baseUrl.
import { chromium } from "playwright";
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const [, , env, screenName, pathArg] = process.argv;
if (!env || !["old", "new"].includes(env) || !screenName) {
  console.error("Usage: npm run capture -- <old|new> <screenName> [path]");
  process.exit(1);
}

const config = JSON.parse(readFileSync(new URL("../config.json", import.meta.url)));
const envConfig = config.environments[env];
if (!envConfig?.baseUrl) {
  console.error(`No baseUrl configured for env "${env}" in config.json`);
  process.exit(1);
}

const statePath = fileURLToPath(new URL(`../auth/${env}.json`, import.meta.url));
if (!existsSync(statePath)) {
  console.error(`No saved session for "${env}". Run: npm run login -- ${env}`);
  process.exit(1);
}

let target;
if (!pathArg) target = envConfig.baseUrl;
else if (/^https?:\/\//i.test(pathArg)) target = pathArg;
else target = new URL(pathArg, envConfig.baseUrl).href;

const outDir = fileURLToPath(new URL(`../screenshots/${env}/`, import.meta.url));
mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outFile = join(outDir, `${screenName}_${stamp}.png`);

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: config.viewport,
  storageState: statePath,
});
const page = await context.newPage();
await page.goto(target, { waitUntil: "networkidle" });
await page.screenshot({ path: outFile, fullPage: config.fullPage });
await browser.close();

console.log(`Captured ${env}/${screenName} -> ${outFile}`);
