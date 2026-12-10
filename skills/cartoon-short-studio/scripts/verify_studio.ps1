param(
    [string]$KitDir = ".\cartoon-short-kit"
)

$ErrorActionPreference = "Stop"

Write-Host "=== 1. TypeScript check ==="
npm --prefix $KitDir run typecheck
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== 2. Python dependency check ==="
python -c "import numpy, scipy, scipy.signal, scipy.ndimage, PIL, cv2, playwright, yt_dlp; print('Python deps OK:', numpy.__version__, scipy.__version__, PIL.__version__)"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== 3. Audio DSP & shot extraction check ==="
Push-Location $KitDir
try {
    python scripts/bridge_shots.py
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    python -c "import sys; sys.path.insert(0, 'audio'); import dsp, instruments, timeline, sfx_gen, sfx, music; print('Audio DSP modules OK')"
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "=== 4. Test stills render ==="
    npm run stills
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "=== 5. Side-by-side contact sheet check ==="
    python scripts/sbs_sheet.py out/bridge/test_sheet.jpg --ours out/bridge/still_100.jpg out/bridge/still_400.jpg out/bridge/still_1200.jpg --h 640
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}

Write-Host "=== ALL CHECKS PASSED ==="
