<#
.SYNOPSIS
  Post-render audit (Audit 2): streams/sync, loudness, black/frozen frames, contact sheet.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/audit.ps1 [-File out/reel-final.mp4]
#>
param([string]$File = "out/reel-final.mp4")
# ffmpeg/ffprobe write all progress to stderr; "Stop" would abort on NativeCommandError.
$ErrorActionPreference = "Continue"
function Resolve-Tool([string]$Name) {
  $cmd = Get-Command $Name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $bundled = Join-Path $PSScriptRoot "..\node_modules\@remotion\compositor-win32-x64-msvc\$Name.exe"
  if (Test-Path $bundled) { return (Resolve-Path $bundled).Path }
  throw "$Name not found."
}
$FFMPEG = Resolve-Tool "ffmpeg"; $FFPROBE = Resolve-Tool "ffprobe"
if (-not (Test-Path $File)) { throw "Not found: $File" }

Write-Host "== Streams (expect h264 1080x1920 yuv420p 30fps + aac 48000 stereo, |A/V delta| <= 0.15s) =="
& $FFPROBE -v error -show_entries stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,avg_frame_rate,sample_rate,channels -show_entries format=duration -of default=noprint_wrappers=1 $File

Write-Host "`n== Loudness (expect integrated ~ -14 LUFS, TP <= -1.0 dBTP) =="
& $FFMPEG -hide_banner -i $File -vn -af loudnorm=print_format=json -f null - 2>&1 | Select-String -Pattern 'input_i|input_tp|input_lra|input_thresh|target_offset'

Write-Host "`n== Black / frozen frames (expect none unintended) =="
# The Remotion-bundled ffmpeg is stripped: blackdetect/freezedetect may be absent.
# Only claim a pass if the filters actually ran.
$filterList = & $FFMPEG -hide_banner -filters 2>&1 | Out-String
if ($filterList -match 'blackdetect' -and $filterList -match 'freezedetect') {
  & $FFMPEG -hide_banner -i $File -vf "blackdetect=d=0.1:pix_th=0.10,freezedetect=n=0.003:d=0.5" -f null - 2>&1 | Select-String -Pattern 'black_|freeze_'
  Write-Host "(no lines above = no black/frozen segments detected)"
} else {
  Write-Host "WARNING: blackdetect/freezedetect unavailable in this ffmpeg build - result NOT verified automatically."
  Write-Host "Fallback: contact-sheet visual check below (incl. transition frames) + full decode frame count:"
  Write-Host "(expect nb_read_frames=690 for this reel; '-f null -' also fails here - no wrapped_avframe encoder in this build)"
  & $FFPROBE -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,avg_frame_rate -of default=noprint_wrappers=1 $File
}

Write-Host "`n== Contact sheet =="
# NOTE: bundled ffmpeg has no fps/tile/select filters - extract by -ss seek, montage via Pillow.
New-Item -ItemType Directory -Force qa | Out-Null
$qaFrames = @(); $idx = 0
foreach ($i in 0..11) {
  $idx++; $t = 0.5 + $i * 1.9; $p = "qa/full-{0:D2}.png" -f $idx
  & $FFMPEG -y -hide_banner -ss $t -i $File -frames:v 1 -vf "scale=270:-1" $p 2>$null
  if (Test-Path $p) { $qaFrames += $p }
}
if ((Get-Command python -ErrorAction SilentlyContinue) -and $qaFrames.Count -gt 0) {
  python "$PSScriptRoot/contact_sheet.py" qa/contact-sheet-full.png 4 @qaFrames
} else { Write-Host "python/Pillow unavailable - inspect qa/full-*.png individually." }
Write-Host "Visually verify contact sheet: no text clipping, no overlaps, subjects inside safe zone."
