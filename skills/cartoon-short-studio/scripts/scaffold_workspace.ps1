param(
    [Parameter(Mandatory = $true)]
    [string]$TargetDir
)

$ErrorActionPreference = "Stop"

$skillsDir = Join-Path $TargetDir "skills"
$kitDir = Join-Path $TargetDir "cartoon-short-kit"

New-Item -ItemType Directory -Force -Path $skillsDir | Out-Null

function Clone-IfMissing($url, $dest) {
    if (-not (Test-Path $dest)) {
        git clone --depth 1 $url $dest
    } else {
        Write-Host "Skipping existing: $dest"
    }
}

Clone-IfMissing "https://github.com/mromidev/claude-animated-shorts" (Join-Path $skillsDir "claude-animated-shorts")
Clone-IfMissing "https://github.com/CloudAI-X/threejs-skills" (Join-Path $skillsDir "threejs-skills")
Clone-IfMissing "https://github.com/JuneYaooo/rea-video" (Join-Path $skillsDir "rea-video")
Clone-IfMissing "https://github.com/AustinZ21/cinematic-skills" (Join-Path $skillsDir "cinematic-skills")

if (-not (Test-Path (Join-Path $skillsDir "watch"))) {
    $tmp = Join-Path $skillsDir "_tmp_claude-video"
    git clone --depth 1 "https://github.com/bradautomates/claude-video" $tmp
    Move-Item (Join-Path $tmp "skills\watch") (Join-Path $skillsDir "watch")
    Remove-Item -Recurse -Force $tmp
}

if (-not (Test-Path (Join-Path $skillsDir "webapp-testing"))) {
    $tmp = Join-Path $skillsDir "_tmp_anthropics-skills"
    git clone --depth 1 "https://github.com/anthropics/skills" $tmp
    Move-Item (Join-Path $tmp "skills\webapp-testing") (Join-Path $skillsDir "webapp-testing")
    Remove-Item -Recurse -Force $tmp
}

$tpl = Join-Path $skillsDir "claude-animated-shorts\templates"
New-Item -ItemType Directory -Force -Path `
    (Join-Path $kitDir "src\videos\bridge"), `
    (Join-Path $kitDir "scripts"), `
    (Join-Path $kitDir "audio"), `
    (Join-Path $kitDir "public\bridge\kenney"), `
    (Join-Path $kitDir "out\bridge") | Out-Null

Copy-Item -Path (Join-Path $tpl "bridge\*") -Destination (Join-Path $kitDir "src\videos\bridge\") -Force
Copy-Item -Path (Join-Path $tpl "scripts\*") -Destination (Join-Path $kitDir "scripts\") -Force
Copy-Item -Path (Join-Path $tpl "audio\*") -Destination (Join-Path $kitDir "audio\") -Force
New-Item -ItemType File -Force -Path (Join-Path $kitDir "public\bridge\kenney\.gitkeep") | Out-Null

@'
{
  "name": "cartoon-short-kit",
  "version": "1.0.0",
  "private": true,
  "description": "Remotion + Three.js + React Three Fiber 2D-on-3D cartoon story shorts studio scaffolded from claude-animated-shorts",
  "scripts": {
    "studio": "remotion studio src/index.ts",
    "typecheck": "tsc --noEmit",
    "stills": "node scripts/bridge-stills.mjs out/bridge/still_ 100,400,1200 0.5",
    "shots": "python scripts/bridge_shots.py",
    "render:bridge": "remotion render src/index.ts BridgeShort out/bridge/video.mp4 --codec h264 --crf 16 --scale 1.3333"
  },
  "dependencies": {
    "@react-three/fiber": "8.17.10",
    "@react-three/postprocessing": "2.16.3",
    "@remotion/bundler": "4.0.290",
    "@remotion/cli": "4.0.290",
    "@remotion/renderer": "4.0.290",
    "@remotion/three": "4.0.290",
    "postprocessing": "6.37.3",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "remotion": "4.0.290",
    "three": "0.170.0"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "@types/react": "^18.3.18",
    "@types/react-dom": "^18.3.5",
    "@types/three": "0.170.0",
    "typescript": "^5.7.3"
  }
}
'@ | Set-Content -Encoding UTF8 (Join-Path $kitDir "package.json")

@'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["node"]
  },
  "include": ["src", "remotion.config.ts"],
  "exclude": ["node_modules", "out", "backup"]
}
'@ | Set-Content -Encoding UTF8 (Join-Path $kitDir "tsconfig.json")

@'
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
'@ | Set-Content -Encoding UTF8 (Join-Path $kitDir "remotion.config.ts")

@'
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";

registerRoot(RemotionRoot);
'@ | Set-Content -Encoding UTF8 (Join-Path $kitDir "src\index.ts")

@'
import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        durationInFrames={BRIDGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
'@ | Set-Content -Encoding UTF8 (Join-Path $kitDir "src\Root.tsx")

@'
numpy
scipy
Pillow
opencv-python
playwright
yt-dlp
'@ | Set-Content -Encoding UTF8 (Join-Path $kitDir "requirements.txt")

# Apply verified strict-TS EffectComposer fix in Bridge.tsx
$bridgePath = Join-Path $kitDir "src\videos\bridge\Bridge.tsx"
$bridgeContent = Get-Content -Raw $bridgePath
$oldPost = @'
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
'@
$newPost = @'
  const post = useMemo(() => {
    const passes: React.ReactElement[] = [];
    if (on.ink) passes.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    if (on.lens && on.pre) passes.push(<primitive key="pre" object={fx.lens.pre} dispose={null} />);
    if (on.lens) passes.push(<primitive key="main" object={fx.lens.main} dispose={null} />);
    if (on.bloom) passes.push(<primitive key="bloom" object={fx.bloom} dispose={null} />);
    passes.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (on.grade) passes.push(<primitive key="grade" object={fx.grade} dispose={null} />);
    if (on.grain) passes.push(<primitive key="grain" object={fx.grain} dispose={null} />);
    return <EffectComposer multisampling={4}>{passes}</EffectComposer>;
  }, [fx, on]);
'@
$bridgeContent = $bridgeContent.Replace($oldPost.Replace("`r`n", "`n"), $newPost.Replace("`r`n", "`n")).Replace($oldPost, $newPost)
Set-Content -Encoding UTF8 -NoNewline $bridgePath $bridgeContent

# Fix bridge_merge.py ROOT path
$mergePath = Join-Path $kitDir "scripts\bridge_merge.py"
(Get-Content -Raw $mergePath).Replace('ROOT = os.path.expanduser("your Remotion project")', 'ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))') | Set-Content -Encoding UTF8 -NoNewline $mergePath

# Ensure bridge_shots.py creates out/bridge
$shotsPath = Join-Path $kitDir "scripts\bridge_shots.py"
$shotsContent = (Get-Content -Raw $shotsPath).Replace('import json, re, sys', 'import json, os, re, sys').Replace('json.dump(', 'os.makedirs("out/bridge", exist_ok=True)' + "`n" + 'json.dump(')
Set-Content -Encoding UTF8 -NoNewline $shotsPath $shotsContent

# Harden bridge-stills.mjs (dir creation + Chrome fallback + BRIDGE_COMP env)
$stillsPath = Join-Path $kitDir "scripts\bridge-stills.mjs"
$stillsContent = Get-Content -Raw $stillsPath
$stillsContent = $stillsContent.Replace(
    'const browserExecutable = "C:/Program Files/Google/Chrome/Application/chrome.exe";',
    'const defaultChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";' + "`n" + 'const browserExecutable = process.env.CHROME_PATH || (fs.existsSync(defaultChrome) ? defaultChrome : undefined);'
).Replace(
    'const serveUrl = await bundle(',
    'fs.mkdirSync(path.dirname(path.resolve(`${prefix}0.jpg`)), { recursive: true });' + "`n" + 'const serveUrl = await bundle('
).Replace(
    'id: "BridgeShort"',
    'id: process.env.BRIDGE_COMP || "BridgeShort"'
)
Set-Content -Encoding UTF8 -NoNewline $stillsPath $stillsContent

Write-Host "Scaffold complete at $TargetDir"
Write-Host "Next:"
Write-Host "  npm --prefix `"$kitDir`" install"
Write-Host "  python -m pip install -r `"$kitDir\requirements.txt`""
