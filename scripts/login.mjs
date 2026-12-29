// Manual login helper: opens a visible browser for ONE environment,
// you log in by hand, then press Enter to save the session for reuse.
//
// Usage: npm run login -- <old|new>
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const env = process.argv[2];
if (!env || !["old", "new"].includes(env)) {
  console.error("Usage: npm run login -- <old|new>");
  process.exit(1);
}

const config = JSON.parse(readFileSync(new URL("../config.json", import.meta.url)));
const envConfig = config.environments[env];
if (!envConfig?.baseUrl) {
  console.error(`No baseUrl configured for env "${env}" in config.json`);
  process.exit(1);
}

mkdirSync(fileURLToPath(new URL("../auth/", import.meta.url)), { recursive: true });
const statePath = fileURLToPath(new URL(`../auth/${env}.json`, import.meta.url));

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({ viewport: config.viewport });
const page = await context.newPage();
await page.goto(envConfig.baseUrl, { waitUntil: "domcontentloaded" });

console.log(`\nBrowser open at ${envConfig.baseUrl}`);
console.log("Log in manually, navigate anywhere you like, then come back here.");

await new Promise((resolve) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  rl.question("Press Enter once you are logged in to save the session... ", () => {
    rl.close();
    resolve();
  });
});

await context.storageState({ path: statePath });
await browser.close();
console.log(`Saved session to auth/${env}.json`);
