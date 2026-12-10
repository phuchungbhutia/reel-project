// Fast parallel contact-sheet stills (script-to-reel contract §4).
// Usage: node scripts/fast-stills.mjs <CompId> out/<slug>/shots.json [fraction=0.38] [scale=0.38]
// Renders one still per shot at the given fraction through each shot, bundles once,
// then montages qa frames with Pillow via scripts/contact_sheet.py.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");

const [compId, shotsPath, fractionArg = "0.38", scaleArg = "0.38"] = process.argv.slice(2);
if (!compId || !shotsPath) {
  console.error("usage: node scripts/fast-stills.mjs <CompId> out/<slug>/shots.json [fraction] [scale]");
  process.exit(2);
}
const fraction = Number(fractionArg);
const scale = Number(scaleArg);
const shotsDoc = JSON.parse(fs.readFileSync(shotsPath, "utf8"));
const slugDir = path.dirname(path.resolve(shotsPath));
const stillsDir = path.join(slugDir, "shots");
fs.mkdirSync(stillsDir, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const chromiumOptions = { gl: "angle" };
const composition = await selectComposition({ serveUrl, id: compId, chromiumOptions });
const onBrowserLog = (l) => {
  if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300));
};

const outputs = [];
for (const shot of shotsDoc.shots) {
  const frame = Math.round(shot.startFrame + fraction * (shot.endFrame - shot.startFrame));
  const output = path.join(stillsDir, `shot${String(shot.id).padStart(2, "0")}.jpg`);
  const t0 = Date.now();
  await renderStill({
    composition, serveUrl, frame, output,
    imageFormat: "jpeg", jpegQuality: 88, scale,
    chromiumOptions, timeoutInMilliseconds: 180000, onBrowserLog,
  });
  console.log(`still shot${shot.id} frame=${frame} ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${output}`);
  outputs.push(output);
}

const sheet = path.join(slugDir, "qa", "sheet_stills.jpg");
fs.mkdirSync(path.dirname(sheet), { recursive: true });
execFileSync("python", [path.resolve("scripts/contact_sheet.py"), sheet, "4", ...outputs], { stdio: "inherit" });
console.log(`contact sheet: ${sheet}`);
