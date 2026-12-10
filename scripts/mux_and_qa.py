"""Range-convert silent render + mux mix.wav -> final MP4, then full QA audit.

Usage:
  python scripts/mux_and_qa.py out/<slug>/video_silent.mp4 out/<slug>/mix.wav \
      out/<slug>/final_2k.mp4 out/<slug>/qa out/<slug>/shots.json

QA checks (report.json/md in the qa dir):
- streams: h264 1440x2560 (or source size), aac 48kHz stereo, A/V duration delta <= 0.15s
- loudness: integrated in [-18,-14] LUFS, true peak <= -1.0 dBTP (target < -1.0 after AAC)
- decoded frame count matches shots.json totalFrames (never silently dropped frames)
- probe frames every 0.5s: no near-black (<8 mean lum) / near-white (>247) frames
- frozen spans: consecutive probe frames nearly identical (mean abs diff < 0.15) flagged
- contact sheets: per-shot stills (shots/*.jpg beside qa dir if present) + probe montage

NOTE: Remotion-bundled ffmpeg here is stripped (no blackdetect/fps/tile filters,
no wrapped_avframe encoder), so black/freeze detection is done by extracting
probe frames with -ss seeks and measuring luminance with Pillow instead.
"""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
def _resolve_tool(name: str) -> Path:
    """ffmpeg/ffprobe resolution: system PATH first, then Remotion's bundled
    compositor binaries (win32/darwin/linux) from node_modules. Keeps the
    pipeline portable — Windows needs nothing extra; macOS/Linux can use the
    bundled compositor or a system ffmpeg from brew/apt."""
    on_path = shutil.which(name)
    if on_path:
        return Path(on_path)
    subs = [("compositor-win32-x64-msvc", ".exe"), ("compositor-darwin-arm64", ""),
            ("compositor-darwin-x64", ""), ("compositor-linux-x64-gnu", "")]
    for sub, ext in subs:
        cand = ROOT / "node_modules/@remotion" / sub / f"{name}{ext}"
        if cand.exists():
            return cand
    return Path(name)


FFMPEG = _resolve_tool("ffmpeg")
FFPROBE = _resolve_tool("ffprobe")


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def probe(path: Path) -> dict:
    out = run([str(FFPROBE), "-v", "error", "-show_entries",
               "stream=codec_type,codec_name,width,height,pix_fmt,avg_frame_rate,sample_rate,channels",
               "-show_entries", "format=duration", "-of", "json", str(path)])
    return json.loads(out.stdout)


def stream_duration(path: Path, selector: str) -> float:
    out = run([str(FFPROBE), "-v", "error", "-select_streams", selector,
               "-show_entries", "stream=duration", "-of", "json", str(path)])
    streams = json.loads(out.stdout).get("streams", [])
    return float(streams[0]["duration"]) if streams and "duration" in streams[0] else -1.0


def loudnorm(path: Path) -> dict:
    p = run([str(FFMPEG), "-hide_banner", "-i", str(path), "-vn",
             "-af", "loudnorm=print_format=json", "-f", "null", "-"])
    fields = {}
    for key in ("input_i", "input_tp", "input_lra"):
        m = re.search(rf'"{key}"\s*:\s*"(-?[\d.]+)"', p.stderr)
        fields[key] = float(m.group(1)) if m else None
    return fields


def decoded_frames(path: Path) -> int:
    out = run([str(FFPROBE), "-v", "error", "-count_frames", "-select_streams", "v:0",
               "-show_entries", "stream=nb_read_frames", "-of", "json", str(path)])
    streams = json.loads(out.stdout).get("streams", [])
    return int(streams[0]["nb_read_frames"]) if streams else -1


def mean_lum(img: Image.Image) -> float:
    arr = np.asarray(img.convert("L"), dtype=np.float64)
    return float(arr.mean())


def main() -> int:
    if len(sys.argv) != 6:
        print("usage: python scripts/mux_and_qa.py VIDEO_SILENT MIX_WAV FINAL_MP4 QA_DIR SHOTS_JSON")
        return 2
    silent, mix_wav, final, qa_dir, shots_path = [Path(p) for p in sys.argv[1:]]
    qa_dir.mkdir(parents=True, exist_ok=True)
    shots = json.loads(shots_path.read_text(encoding="utf-8"))
    checks = []

    def check(name, ok, detail):
        checks.append({"check": name, "pass": bool(ok), "detail": detail})
        print(f"[{'PASS' if ok else 'FAIL'}] {name}: {detail}")

    # ---- mux: range-convert video (Remotion renders yuvj420p full-range, which
    # platforms can wash out -> limited yuv420p at near-lossless CRF 10 for flat
    # pixel art) + AAC 192k audio from the mastered mix ----
    mux = run([str(FFMPEG), "-y", "-v", "error", "-i", str(silent), "-i", str(mix_wav),
               "-map", "0:v:0", "-map", "1:a:0",
               "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p",
               "-c:v", "libx264", "-crf", "10", "-preset", "medium",
               "-c:a", "aac", "-b:a", "192k",
               "-ar", "48000", "-ac", "2", "-movflags", "+faststart", str(final)])
    if mux.returncode != 0 or not final.exists():
        print(mux.stderr[-2000:])
        check("mux", False, "ffmpeg copy-mux failed")
        (qa_dir / "report.json").write_text(json.dumps({"checks": checks}, indent=2), encoding="utf-8")
        return 1
    check("mux", True, f"{final.name} ({final.stat().st_size/1e6:.2f} MB)")

    info = probe(final)
    streams = {s["codec_type"]: s for s in info["streams"]}
    v, a = streams.get("video", {}), streams.get("audio", {})
    check("streams", v.get("codec_name") == "h264" and a.get("codec_name") == "aac",
          f"video={v.get('codec_name')} {v.get('width')}x{v.get('height')} {v.get('pix_fmt')} @{v.get('avg_frame_rate')}; "
          f"audio={a.get('codec_name')} {a.get('sample_rate')}Hz {a.get('channels')}ch")
    exp = os.environ.get("EXPECTED_SIZE", "1440x2560")
    try:
        ew, eh = (int(x) for x in exp.lower().split("x"))
    except ValueError:
        ew, eh = 1440, 2560
    check("size_2k", v.get("width") == ew and v.get("height") == eh,
          f"{v.get('width')}x{v.get('height')} (expect {ew}x{eh})")

    vd, ad = stream_duration(final, "v:0"), stream_duration(final, "a:0")
    check("av_sync", abs(vd - ad) <= 0.15, f"video={vd:.3f}s audio={ad:.3f}s delta={abs(vd-ad):.3f}s")

    ln = loudnorm(final)
    check("loudness_lufs", ln["input_i"] is not None and -18.0 <= ln["input_i"] <= -14.0,
          f"integrated={ln['input_i']} LUFS (band -18..-14)")
    check("loudness_tp", ln["input_tp"] is not None and ln["input_tp"] <= -1.0,
          f"true_peak={ln['input_tp']} dBTP (<= -1.0)")
    check("loudness_lra", ln["input_lra"] is not None, f"LRA={ln['input_lra']} LU")

    nframes = decoded_frames(final)
    check("frame_count", nframes == shots["totalFrames"],
          f"decoded={nframes} expected={shots['totalFrames']}")

    # ---- probe frames every 0.5s: black/white/frozen via Pillow ----
    probe_dir = qa_dir / "probe"
    probe_dir.mkdir(exist_ok=True)
    total = shots["totalDurationSec"]
    times = [round(0.25 + i * 0.5, 2) for i in range(int(total / 0.5))]
    lums, prev, frozen_hits, probe_paths = [], None, [], []
    for i, tsec in enumerate(times):
        p = probe_dir / f"p{i:03d}.jpg"
        run([str(FFMPEG), "-y", "-v", "error", "-ss", str(tsec), "-i", str(final),
             "-frames:v", "1", "-vf", "scale=216:-1", str(p)])
        if not p.exists():
            continue
        probe_paths.append(p)
        img = Image.open(p).convert("L")
        lum = float(np.asarray(img, dtype=np.float64).mean())
        lums.append((tsec, lum))
        if prev is not None:
            diff = float(np.abs(np.asarray(img, dtype=np.float64) - np.asarray(prev, dtype=np.float64)).mean())
            # Threshold 0.15 (of 255) at logical 216px width: truly frozen frames
            # differ only by JPEG noise (~<0.05); slow camera creep on dark
            # scenes still exceeds 0.15 over a 0.5s probe gap.
            if diff < 0.15:
                frozen_hits.append((tsec, round(diff, 3)))
        prev = img.copy()
    black = [(t, round(l, 1)) for t, l in lums if l < 8]
    white = [(t, round(l, 1)) for t, l in lums if l > 247]
    check("no_black_frames", not black, f"near-black probes={black if black else 'none'}")
    check("no_white_frames", not white, f"near-white probes={white if white else 'none'}")
    check("no_frozen_spans", not frozen_hits, f"frozen-adjacent probes={frozen_hits if frozen_hits else 'none'}")

    # ---- contact sheet from per-shot stills (fast-stills) or probes ----
    stills_dir = shots_path.parent / "shots"
    sheet_src = sorted(stills_dir.glob("shot*.jpg")) if stills_dir.exists() else []
    using = "per-shot stills"
    if not sheet_src:
        sheet_src = probe_paths[::6]
        using = "probe frames (still if missing)"
    if sheet_src:
        imgs = [Image.open(p).convert("RGB") for p in sheet_src[:12]]
        cols = 4
        w, h = imgs[0].size
        rows = (len(imgs) + cols - 1) // cols
        gap = 8
        sheet = Image.new("RGB", (cols * w + gap * (cols + 1), rows * h + gap * (rows + 1)), (24, 24, 28))
        for i, im in enumerate(imgs):
            sheet.paste(im, (gap + (i % cols) * (w + gap), gap + (i // cols) * (h + gap)))
        sheet.save(qa_dir / "sheet_final.jpg")
        check("contact_sheet", True, f"qa/sheet_final.jpg from {using} ({len(imgs)} frames)")

    report = {
        "file": str(final),
        "checks": checks,
        "loudnorm": ln,
        "durations": {"video": vd, "audio": ad},
        "probe_luminance_min": round(min(l for _, l in lums), 1) if lums else None,
        "probe_luminance_max": round(max(l for _, l in lums), 1) if lums else None,
    }
    (qa_dir / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    lines = [f"# QA Report — {final.name}", ""]
    for c in checks:
        lines.append(f"- [{'PASS' if c['pass'] else 'FAIL'}] **{c['check']}** — {c['detail']}")
    (qa_dir / "report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    failed = [c for c in checks if not c["pass"]]
    print(f"\nQA: {len(checks)-len(failed)}/{len(checks)} pass -> {qa_dir/'report.md'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
