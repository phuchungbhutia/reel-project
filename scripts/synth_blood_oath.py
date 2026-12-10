"""Audio-first narration lock for The 1975 Blood Oath (script-to-reel contract §1).

- Per-beat edge-tts synthesis (en-US-AndrewMultilingualNeural, pitch -3Hz)
- Adaptive rate fit toward nominal beat durations (narration_timed.txt)
- Captures exact WordBoundary timings -> out/blood-oath-1975/captions.json + shots.json
- Emits src/videos/blood-oath/timing.generated.ts for Remotion (no hand transcription)

Run: python scripts/synth_blood_oath.py
"""
import asyncio
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
SLUG = "blood-oath-1975"
OUT = ROOT / "out" / SLUG
VOICE_DIR = OUT / "voice"
VOICE = "en-US-AndrewMultilingualNeural"
PITCH = "-3Hz"
FPS = 30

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


FFPROBE = _resolve_tool("ffprobe")
FFMPEG_EXE = _resolve_tool("ffmpeg")

# Nominal beat targets from narration_timed.txt + shot direction (shotlist.md)
BEATS_META = [
    {"title": "Hook", "nominal": 6.0, "camera": "tracking-creep", "filter": "warm-film", "transition": "flash", "hero": True},
    {"title": "The Siege", "nominal": 7.0, "camera": "zoom-creep", "filter": "cool-mystery", "transition": "whip-right", "hero": False},
    {"title": "The Gate Clash", "nominal": 8.0, "camera": "push-in", "filter": "crimson-tension", "transition": "whip-left", "hero": True},
    {"title": "House Arrest", "nominal": 8.0, "camera": "lateral-pan-creep", "filter": "cool-mystery", "transition": "dip", "hero": False},
    {"title": "The Lonely Walk", "nominal": 8.0, "camera": "dolly-back", "filter": "warm-film", "transition": "whip-up", "hero": True},
    {"title": "The Discovery", "nominal": 9.0, "camera": "push-in", "filter": "crimson-tension", "transition": "dip", "hero": True},
    {"title": "The Blood Oath", "nominal": 8.0, "camera": "tilt-up-creep", "filter": "crimson-tension", "transition": "flash", "hero": True},
    {"title": "Closing", "nominal": 6.0, "camera": "zoom-creep", "filter": "golden-cinema", "transition": "dip", "hero": False},
]

HIGHLIGHTS = {
    "blood", "blood-stained", "alone", "five", "thousand", "twenty", "minutes",
    "shot", "dead", "prisoner", "fifty", "yards", "khaki", "colonel-in-chief",
    "stay", "back", "flag", "white-and-crimson", "oath", "forehead", "knelt",
    "dynasty", "1975", "nine", "april", "gate", "gates", "rifle", "levelled",
    "smeared", "generals", "soldiers", "palace", "home", "evening",
}


def parse_narration() -> list[str]:
    text = (ROOT / "scripts/blood-oath/narration_timed.txt").read_text(encoding="utf-8")
    blocks = re.findall(r"\[\d\d:\d\d - \d\d:\d\d\][^\n]*\n(.+?)(?=\n\n|\Z)", text, re.S)
    lines = [" ".join(b.split()) for b in blocks]
    assert len(lines) == 8, f"expected 8 beats, got {len(lines)}"
    return lines


async def synth(text: str, rate_pct: int, dest: Path) -> tuple[list[dict], float]:
    rate = f"{rate_pct:+d}%"
    comm = edge_tts.Communicate(text, VOICE, rate=rate, pitch=PITCH)
    words: list[dict] = []
    with open(dest, "wb") as fh:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                fh.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({
                    "w": chunk["text"],
                    "startMs": round(chunk["offset"] / 10000),
                    "endMs": round((chunk["offset"] + chunk["duration"]) / 10000),
                })
    probe = subprocess.run(
        [str(FFPROBE), "-v", "error", "-show_entries", "format=duration",
         "-of", "json", str(dest)], capture_output=True, text=True, check=True)
    duration = float(json.loads(probe.stdout)["format"]["duration"])
    return words, duration


def clamp_rate(v: float, lo: float = -35, hi: float = 50) -> int:
    return int(round(max(lo, min(hi, v))))


_WHISPER = None


# FFMPEG_EXE resolved at top of file via _resolve_tool()


def whisper_word_times(mp3: Path) -> list[dict]:
    """Word timestamps via faster-whisper (edge_tts 7.x streams only SentenceBoundary).

    Audio is decoded to a float32 array via bundled ffmpeg first: faster-whisper's
    PyAV loader in this env rejects its own metadata_errors kwarg (version skew).
    """
    global _WHISPER
    if _WHISPER is None:
        from faster_whisper import WhisperModel
        _WHISPER = WhisperModel("base", device="cpu", compute_type="int8")
    import wave
    import numpy as np
    wav_path = mp3.with_suffix(".16k.wav")
    subprocess.run(
        [str(FFMPEG_EXE), "-y", "-v", "error", "-i", str(mp3),
         "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", str(wav_path)],
        capture_output=True, check=True)
    with wave.open(str(wav_path), "rb") as wf:
        frames = wf.readframes(wf.getnframes())
    audio = (np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0).copy()
    wav_path.unlink(missing_ok=True)
    segments, _info = _WHISPER.transcribe(audio, language="en", word_timestamps=True, vad_filter=False)
    out = []
    for seg in segments:
        for w in seg.words or []:
            out.append({"w": w.word.strip(), "startMs": round(w.start * 1000), "endMs": round(w.end * 1000)})
    return out


def align_script_words(text: str, timed: list[dict]) -> list[dict]:
    """Script tokens with whisper timings (zip if counts match, else char-proportion interpolation)."""
    tokens = [t for t in text.replace("—", " ").split() if t]
    if len(tokens) == len(timed):
        return [{"w": tok, "startMs": t["startMs"], "endMs": t["endMs"]} for tok, t in zip(tokens, timed)]
    if not timed:
        return [{"w": tok, "startMs": 0, "endMs": 0} for tok in tokens]
    start, end = timed[0]["startMs"], timed[-1]["endMs"]
    total_chars = sum(len(t) + 1 for t in tokens) or 1
    out, cursor = [], start
    for tok in tokens:
        span = round((end - start) * (len(tok) + 1) / total_chars)
        out.append({"w": tok, "startMs": cursor, "endMs": min(end, cursor + span)})
        cursor += span
    return out


def group_captions(words_abs: list[dict]) -> list[dict]:
    """Group WordBoundary words into punchy 1-3 word captions."""
    chunks: list[list[dict]] = []
    cur: list[dict] = []
    starters = {"and", "the", "a", "of", "to", "in", "on", "at", "by", "was", "were", "his", "her"}
    for w in words_abs:
        cur.append(w)
        clean = w["w"].strip(".,—-").lower()
        nxt_break = w["w"].rstrip().endswith((",", ".", "—"))
        if len(cur) >= 3 or (nxt_break and len(cur) >= 1) or (len(cur) >= 2 and clean in starters):
            chunks.append(cur); cur = []
    if cur:
        chunks.append(cur)
    out = []
    for c in chunks:
        out.append({
            "text": " ".join(w["w"] for w in c),
            "startMs": c[0]["startMs"], "endMs": c[-1]["endMs"],
            "timestampMs": c[0]["startMs"], "confidence": None,
            "words": [{"w": w["w"], "startMs": w["startMs"], "endMs": w["endMs"],
                       "highlight": w["w"].strip(".,—").lower() in HIGHLIGHTS} for w in c],
        })
    return out


async def main() -> int:
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    lines = parse_narration()
    beats = []
    for i, (text, meta) in enumerate(zip(lines, BEATS_META), start=1):
        dest = VOICE_DIR / f"beat{i:02d}.mp3"
        log = {"beat": i, "text": text}
        words, dur = await synth(text, 0, dest)
        log["naturalSec"] = round(dur, 3)
        rate = clamp_rate((dur / meta["nominal"] - 1) * 100, -25, 35)
        words, dur = await synth(text, rate, dest)
        log["rate1"] = rate; log["dur1"] = round(dur, 3)
        for _ in range(2):
            if abs(dur - meta["nominal"]) <= 0.6:
                break
            rate = clamp_rate(rate + (dur / meta["nominal"] - 1) * 100)
            words, dur = await synth(text, rate, dest)
            log["rate2"] = rate; log["dur2"] = round(dur, 3)
        log["finalRate"] = rate; log["finalSec"] = round(dur, 3)
        timed = whisper_word_times(dest)
        words = align_script_words(text, timed)
        log["whisperWords"] = len(timed); log["scriptWords"] = len(words)
        beats.append({**meta, "id": i, "narration": text, "file": f"voice/beat{i:02d}.mp3",
                      "words": words, "durationSec": dur, "ratePct": rate, "log": log})
        print(f"beat {i}: natural={log['naturalSec']}s rate={rate:+d}% final={dur:.2f}s (nominal {meta['nominal']}s)")

    # Timeline: place segments back-to-back with 0.15s breath, 0.5s tail.
    cursor = 0.0
    all_words: list[dict] = []
    for b in beats:
        b["startSec"] = round(cursor, 3)
        b["wordsAbs"] = [{**w, "startMs": w["startMs"] + round(cursor * 1000),
                          "endMs": w["endMs"] + round(cursor * 1000)} for w in b["words"]]
        all_words.extend(b["wordsAbs"])
        cursor += b["durationSec"] + 0.15
    total_sec = round(cursor - 0.15 + 0.5, 3)
    total_frames = round(total_sec * FPS)
    for b in beats:
        b["endSec"] = round(b["startSec"] + b["durationSec"] + 0.15, 3) if b["id"] < 8 else total_sec
        b["startFrame"] = round(b["startSec"] * FPS)
        b["endFrame"] = round(b["endSec"] * FPS)
        del b["words"]  # wordsAbs is the timeline truth
    beats[-1]["endFrame"] = total_frames

    captions = group_captions(all_words)
    shots_doc = {
        "slug": SLUG, "title": "The 1975 Blood Oath at the Palace Gates",
        "fps": FPS, "width": 1080, "height": 1920,
        "totalDurationSec": total_sec, "totalFrames": total_frames,
        "voice": {"engine": "edge-tts", "voice": VOICE, "pitch": PITCH},
        "shots": beats,
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "shots.json").write_text(json.dumps(shots_doc, indent=2, ensure_ascii=False), encoding="utf-8")
    (OUT / "captions.json").write_text(json.dumps(
        {"slug": SLUG, "fps": FPS, "captions": captions}, indent=2, ensure_ascii=False), encoding="utf-8")
    (OUT / "synth-log.json").write_text(json.dumps([b.pop("log") for b in beats], indent=2), encoding="utf-8")
    for b in beats:
        b.pop("log", None)

    # Emit Remotion timing module (generated - do not hand-edit; re-run synth script).
    ts_path = ROOT / "src/videos/blood-oath/timing.generated.ts"
    ts_path.parent.mkdir(parents=True, exist_ok=True)
    shots_ts = [{k: b[k] for k in ("id", "title", "startSec", "endSec", "startFrame", "endFrame",
                                    "narration", "camera", "filter", "transition", "hero")}
                for b in beats]
    header = ("// AUTO-GENERATED by scripts/synth_blood_oath.py - do not hand-edit.\n"
              "// Re-run after changing scripts/blood-oath/narration_timed.txt.\n")
    ts_path.write_text(
        header
        + f"export const TOTAL_SEC = {total_sec};\n"
        + f"export const TOTAL_FRAMES = {total_frames};\n"
        + f"export const FPS = {FPS};\n"
        + "export type BloodOathShot = { id: number; title: string; startSec: number; endSec: number;"
          " startFrame: number; endFrame: number; narration: string; camera: string; filter: string;"
          " transition: string; hero: boolean };\n"
        + "export const SHOTS: BloodOathShot[] = " + json.dumps(shots_ts, indent=2) + ";\n"
        + "export type CaptionWord = { w: string; startMs: number; endMs: number; highlight: boolean };\n"
        + "export type ShortCaption = { text: string; startMs: number; endMs: number; timestampMs: number;"
          " confidence: null; words: CaptionWord[] };\n"
        + "export const CAPTIONS: ShortCaption[] = " + json.dumps(captions, indent=2) + ";\n",
        encoding="utf-8")
    print(f"TOTAL {total_sec}s = {total_frames}f | captions={len(captions)} | words={len(all_words)}")
    print(f"wrote {OUT/'shots.json'}, {OUT/'captions.json'}, {ts_path}")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
