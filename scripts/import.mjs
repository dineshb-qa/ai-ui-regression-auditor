// Import a manually-captured screenshot or screen recording into the project with the
// naming the rest of the tooling expects. No browser, no auth, no AI — just a file copy
// with a correct, timestamped name so annotate/share/archive keep working.
//
// Use this when the app keeps its auth token somewhere Playwright's storageState
// does not persist (e.g. sessionStorage), so the saved-session capture flow
// (login.mjs + capture.mjs) lands back on the login page. In that case you
// capture the full page by hand in your own logged-in browser, then import it.
//
// Usage: npm run import -- <old|new|both> <name> <pathToFile>
//   old|new|both  which environment the file belongs to. "both" is for recordings
//                 that show OLD and NEW side by side (not allowed for images).
//   name          label used downstream (e.g. "dashboard" or "dashboard-search")
//   pathToFile    PNG/JPG/GIF/WEBP screenshot, or WEBM/MP4 recording
//
// Images  -> screenshots/<env>/<name>_<timestamp>.<ext>
// Videos  -> recordings/<env>/<name>_<timestamp>.<ext>
// (the original is left untouched).
import { mkdirSync, existsSync, copyFileSync, statSync } from "node:fs";
import { resolve, join, extname, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const [, , env, screenName, pathArg] = process.argv;

const usage = "Usage: npm run import -- <old|new|both> <name> <pathToFile>";
if (!env || !["old", "new", "both"].includes(env) || !screenName || !pathArg) {
  console.error(usage);
  process.exit(1);
}

// Resolve the source path against the current working directory if relative.
const srcAbs = isAbsolute(pathArg) ? pathArg : resolve(process.cwd(), pathArg);
if (!existsSync(srcAbs) || !statSync(srcAbs).isFile()) {
  console.error(`File not found: ${srcAbs}`);
  process.exit(1);
}

const imageExt = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp"]);
const videoExt = new Set([".webm", ".mp4"]);
const ext = extname(srcAbs).toLowerCase();
const isVideo = videoExt.has(ext);
if (!imageExt.has(ext) && !isVideo) {
  console.error(
    `Unsupported file type "${ext}". Use one of: ${[...imageExt, ...videoExt].join(", ")}`
  );
  process.exit(1);
}
if (env === "both" && !isVideo) {
  console.error('"both" is only for side-by-side recordings. Import screenshots as old or new.');
  process.exit(1);
}

const baseDir = isVideo ? "recordings" : "screenshots";
const outDir = join(root, baseDir, env);
mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outName = `${screenName}_${stamp}${ext}`;

copyFileSync(srcAbs, join(outDir, outName));

const sizeMb = (statSync(srcAbs).size / 1024 / 1024).toFixed(1);
console.log(`Imported -> ${join(baseDir, env, outName)}${isVideo ? ` (${sizeMb} MB)` : ""}`);
console.log(`(original left in place: ${srcAbs})`);
