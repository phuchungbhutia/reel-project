<#
.SYNOPSIS
  Reel finishing: loudness-normalize (-14 LUFS / -1.5 dBTP), verify 1080x1920 H.264,
  extract QA contact sheet, hash output. Idempotent, single re-encode.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/finish.ps1
  powershell -ExecutionPolicy Bypass -File scripts/finish.ps1 -InFile out/reel-raw.mp4 -OutFile out/reel-final.mp4
.NOTES
  Resolves ffmpeg/ffprobe from PATH first, else the binaries bundled with Remotion:
  node_modules/@remotion/compositor-win32-x64-msvc/{ffmpeg,ffprobe}.exe
  (this machine has no system ffmpeg on PATH - verified 2026-12-10).
#>
param(
  [string]$InFile  = "out/reel-raw.mp4",
  [string]$OutFile = "out/reel-final.mp4",
  [double]$TargetLufs = -14.0,
  [double]$TruePeakDb = -1.5
)
# ffmpeg/ffprobe write all progress to stderr; "Stop" would abort on NativeCommandError.
$ErrorActionPreference = "Continue"

function Resolve-Tool([string]$Name) {
  $cmd = Get-Command $Name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $bundled = Join-Path $PSScriptRoot "..\node_modules\@remotion\compositor-win32-x64-msvc\$Name.exe"
  if (Test-Path $bundled) { return (Resolve-Path $bundled).Path }
  throw "$Name not found on PATH nor bundled in node_modules. Run: npm install"
}
$FFMPEG  = Resolve-Tool "ffmpeg"
$FFPROBE = Resolve-Tool "ffprobe"
Write-Host "ffmpeg : $FFMPEG"
Write-Host "ffprobe: $FFPROBE"
if (-not (Test-Path $InFile)) { throw "Input not found: $InFile (render first: npm run render:reel)" }

Write-Host "`n== Input audit =="
& $FFPROBE -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt -show_entries format=duration -of default=noprint_wrappers=1 $InFile

Write-Host "`n== Pass 1: measure loudness =="
# loudnorm analysis on the audio-only decode
$measure = & $FFMPEG -hide_banner -i $InFile -vn -af "loudnorm=I=${TargetLufs}:TP=${TruePeakDb}:LRA=11:print_format=json" -f null - 2>&1
# ffmpeg prints the JSON one field per line to stderr (ErrorRecords in PS 5.1) - join, then regex each field.
$measureText = ($measure | ForEach-Object { [string]$_ }) -join "`n"
function Get-LoudnormField([string]$Name) {
  $hit = [regex]::Match($measureText, "`"$Name`"\s*:\s*`"([^`"]+)`"")
  if (-not $hit.Success) { throw "loudnorm field '$Name' not found in ffmpeg output (see Pass 1 errors above)" }
  return $hit.Groups[1].Value
}
$m = [pscustomobject]@{
  input_i = Get-LoudnormField "input_i"; input_tp = Get-LoudnormField "input_tp"
  input_lra = Get-LoudnormField "input_lra"; input_thresh = Get-LoudnormField "input_thresh"
  target_offset = Get-LoudnormField "target_offset"
}
Write-Host "measured_I=$($m.input_i) measured_TP=$($m.input_tp) measured_LRA=$($m.input_lra) measured_thresh=$($m.input_thresh) offset=$($m.target_offset)"

Write-Host "`n== Pass 2: normalize audio + re-encode video to yuv420p (raw render is yuvj420p full-range) =="
$probe = & $FFPROBE -v error -select_streams v:0 -show_entries stream=codec_name,width,height -of csv=p=0 $InFile
Write-Host "video stream: $probe"
& $FFMPEG -y -hide_banner -i $InFile `
  -af "loudnorm=I=${TargetLufs}:TP=${TruePeakDb}:LRA=11:measured_I=$($m.input_i):measured_TP=$($m.input_tp):measured_LRA=$($m.input_lra):measured_thresh=$($m.input_thresh):offset=$($m.target_offset):linear=true,aformat=sample_rates=48000:channel_layouts=stereo" `
  -vf "scale=in_range=pc:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -color_range tv -c:a aac -b:a 192k -movflags +faststart $OutFile

if (-not (Test-Path $OutFile)) { throw "Finishing failed - no output produced at $OutFile (see ffmpeg errors above)" }
Write-Host "`n== Output audit =="
& $FFPROBE -v error -show_entries stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels -show_entries format=duration,size -of default=noprint_wrappers=1 $OutFile

Write-Host "`n== QA frames (inspect for clipping/overlap!) =="
# NOTE: bundled ffmpeg has no fps/tile/select filters - extract by -ss seek, montage via Pillow.
New-Item -ItemType Directory -Force qa | Out-Null
$qaFrames = @(); $idx = 0
foreach ($t in @(0.5, 3, 6, 10, 15, 21)) {
  $idx++; $p = "qa/frame-{0:D2}.png" -f $idx
  & $FFMPEG -y -hide_banner -ss $t -i $OutFile -frames:v 1 -vf "scale=360:-1" $p 2>$null
  if (Test-Path $p) { $qaFrames += $p }
}
if ((Get-Command python -ErrorAction SilentlyContinue) -and $qaFrames.Count -gt 0) {
  python "$PSScriptRoot/contact_sheet.py" qa/contact-sheet.png 3 @qaFrames
} else { Write-Host "python/Pillow unavailable - inspect qa/frame-*.png individually." }

Write-Host "`n== SHA256 =="
(Get-FileHash $OutFile -Algorithm SHA256).Hash + "  $OutFile"
Write-Host "Done. Next: npm run audit"
