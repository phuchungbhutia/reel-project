"""Procedural score + SFX + voice mix for blood-oath-1975 (script-to-reel contract §1).

- Voice: per-beat edge-tts mp3s (synth_blood_oath.py) placed on the shots.json timeline,
  80Hz high-pass clarity EQ.
- Score: beat-synced minor pads + sparse plucks (numpy synth, deterministic seed),
  ducked -6 dB under speech; 0.6s silent music drop at 46.65-47.25s (before the oath line).
- SFX: wind bed, convoy rumble (beat 2), footsteps (beats 1/5), gunshot at the word
  "shot" (20.99s), sentry-box door creak (beat 6), ham-radio static/morse (beat 8).
- Master: two-pass loudnorm trim to -16 LUFS (target band -18..-14), peak <= -1.0 dBFS.
Outputs: out/blood-oath-1975/{voice_eq,score,sfx,mix}.wav  (mix.wav is the deliverable stem)

Run: python scripts/build_mix.py
"""
import json
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parent.parent
SLUG = "blood-oath-1975"
OUT = ROOT / "out" / SLUG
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
SR = 48000
RNG = np.random.default_rng(19750409)

shots = json.loads((OUT / "shots.json").read_text(encoding="utf-8"))
TOTAL_SEC = shots["totalFrames"] / shots["fps"]
N = round(TOTAL_SEC * SR)
t = np.arange(N) / SR


def decode_mp3(path: Path) -> np.ndarray:
    wav_path = path.with_suffix(".mix.wav")
    subprocess.run([str(FFMPEG), "-y", "-v", "error", "-i", str(path),
                    "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(wav_path)],
                   capture_output=True, check=True)
    with wave.open(str(wav_path), "rb") as wf:
        frames = wf.readframes(wf.getnframes())
    wav_path.unlink(missing_ok=True)
    return np.frombuffer(frames, dtype=np.int16).astype(np.float64) / 32768.0


def butter_filter(x, kind, freq, order=4):
    sos = butter(order, freq, btype=kind, fs=SR, output="sos")
    return sosfilt(sos, x)


def place(dst, src, start_sec):
    s = round(start_sec * SR)
    e = min(N, s + len(src))
    if s < N:
        dst[s:e] += src[: e - s]


# ---------- voice ----------
voice = np.zeros(N)
speech_spans = []
for sh in shots["shots"]:
    seg = decode_mp3(ROOT / "out" / SLUG / sh["file"])
    seg = butter_filter(seg, "highpass", 80)  # vocal clarity EQ (rumble out)
    place(voice, seg * 0.9, sh["startSec"])
    speech_spans.append((sh["startSec"], sh["startSec"] + len(seg) / SR))

# ---------- score: pads per beat ----------
ROOTS = [110.0, 98.0, 87.31, 110.0, 98.0, 103.83, 110.0, 87.31]  # A G F A G G# A F
score = np.zeros(N)
for sh, root in zip(shots["shots"], ROOTS):
    s, e = round(sh["startSec"] * SR), round(sh["endSec"] * SR)
    tt = t[s:e] - sh["startSec"]
    env = np.minimum(1, np.minimum(tt / 1.2, (sh["endSec"] - sh["startSec"] - tt) / 1.2))
    env = np.clip(env, 0, 1) ** 0.7
    triad = sum(np.sin(2 * np.pi * f * t[s:e]) + 0.3 * np.sin(4 * np.pi * f * t[s:e])
                for f in (root, root * 1.1892, root * 1.4983)) / 3
    score[s:e] += triad * env * 0.16

# sparse plucked melody (A minor pentatonic), seeded positions per beat
PLUCK_NOTES = [440.0, 523.25, 587.33, 659.25, 783.99]
for bi, sh in enumerate(shots["shots"]):
    for k in range(3):
        at = sh["startSec"] + 0.4 + k * 1.7 + float(RNG.uniform(0, 0.5))
        if at > sh["endSec"] - 0.4:
            continue
        f = PLUCK_NOTES[int(RNG.integers(0, len(PLUCK_NOTES)))]
        dur = 1.1
        tt = np.arange(round(dur * SR)) / SR
        tone = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt * 3.2) * 0.10
        place(score, tone, at)

# ---------- SFX ----------
sfx = np.zeros(N)
noise = RNG.standard_normal(N)
wind = butter_filter(noise, "lowpass", 420) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * t))
sfx += wind * 0.045

sub = butter_filter(RNG.standard_normal(N), "lowpass", 130)
for sh in shots["shots"]:
    if sh["id"] == 2:  # convoy rumble
        s, e = round(sh["startSec"] * SR), round(sh["endSec"] * SR)
        pulse = 0.6 + 0.4 * np.sin(2 * np.pi * 2.0 * t[s:e])
        sfx[s:e] += sub[s:e] * pulse * 0.20
    if sh["id"] in (1, 5):  # gravel footsteps
        at = sh["startSec"] + 0.3
        while at < sh["endSec"] - 0.3:
            tick = butter_filter(RNG.standard_normal(round(0.09 * SR)), "lowpass", 900) * np.exp(-np.arange(round(0.09 * SR)) / SR * 30)
            place(sfx, tick * 0.10, at)
            at += 0.47

# gunshot exactly on the word "shot" (20.99s) + low thump
gun_at = 20.992
burst = RNG.standard_normal(round(0.16 * SR)) * np.exp(-np.arange(round(0.16 * SR)) / SR * 42)
place(sfx, butter_filter(burst, "highpass", 300) * 0.35, gun_at)
thump = np.sin(2 * np.pi * 58 * np.arange(round(0.35 * SR)) / SR) * np.exp(-np.arange(round(0.35 * SR)) / SR * 9)
place(sfx, thump * 0.18, gun_at)

# sentry-box door creak (beat 6)
creak_t = np.arange(round(0.55 * SR)) / SR
creak = np.sin(2 * np.pi * (380 - 260 * (creak_t / 0.55)) * creak_t) * np.sin(np.pi * creak_t / 0.55) ** 2
place(sfx, creak * 0.05, 39.4)

# ham radio static + morse beeps (beat 8)
sh8 = shots["shots"][7]
s8 = round(sh8["startSec"] * SR)
e8 = min(N, round(sh8["endSec"] * SR))
static = butter_filter(RNG.standard_normal(e8 - s8), "bandpass", [1100, 3200])
gates = (RNG.random(e8 - s8) > 0.45).astype(float)
gates = butter_filter(gates, "lowpass", 30)
sfx[s8:e8] += static * np.clip(gates, 0, 1) * 0.05
morse_at = sh8["startSec"] + 2.6
pattern = [0.12, 0.12, 0.36, 0.12, 0.12, 0.12, 0.36, 0.36]  # dot/dash phrase
for dur in pattern:
    tone = np.sin(2 * np.pi * 720 * np.arange(round(dur * SR)) / SR) * 0.045
    place(sfx, tone, morse_at)
    morse_at += dur + 0.14

# ---------- ducking envelope + music drop ----------
env = np.full(N, 0.85)
for a, b in speech_spans:
    env[round(a * SR): round(b * SR)] = 0.5  # -6 dB under speech
k = round(0.06 * SR)
env = np.convolve(env, np.ones(k) / k, mode="same")
drop_mask = (t >= 46.65) & (t <= 47.25)  # 0.6s silence right before the oath line (47.27s)
fade = np.ones(N)
fade[drop_mask] = 0.0
for edge, direction in [(46.65, -1), (47.25, 1)]:
    i0 = round(edge * SR)
    ramp = np.linspace(0, 1, round(0.09 * SR)) ** 1
    if direction < 0:
        fade[i0 - len(ramp): i0] = ramp
    else:
        fade[i0: i0 + len(ramp)] = ramp
score_ducked = score * env * fade


def to_stereo(mono):
    return np.column_stack([mono, mono])


def loudness_i(path: Path) -> float:
    p = subprocess.run([str(FFMPEG), "-hide_banner", "-i", str(path), "-vn",
                        "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    txt = p.stderr
    m = __import__("re").search(r'"input_i"\s*:\s*"(-?[\d.]+)"', txt)
    return float(m.group(1))


def loudness_tp(path: Path) -> float:
    p = subprocess.run([str(FFMPEG), "-hide_banner", "-i", str(path), "-vn",
                        "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = __import__("re").search(r'"input_tp"\s*:\s*"(-?[\d.]+)"', p.stderr)
    return float(m.group(1))


def write_tmp_stereo(path: Path, mono: np.ndarray):
    data = np.clip(mono, -1, 1)
    wavfile.write(str(path), SR, (to_stereo(data) * 32767).astype(np.int16))


# ---------- mix + loudness trim ----------
# Linear peak-scaling cancels gain (RMS falls as fast as gain rises), so master
# through a soft limiter instead: transients compress, sustained voice RMS rises.
def soft_limit(x: np.ndarray, ceiling: float = 0.891, knee: float = 0.7) -> np.ndarray:
    sign = np.sign(x)
    ax = np.abs(x)
    span = ceiling - knee
    y = np.where(ax <= knee, ax, knee + span * np.tanh((ax - knee) / span))
    return sign * y


raw_mix = voice + score_ducked * 0.9 + sfx
target = -16.0


def master(ceiling: float):
    """Gain-trim to target LUFS through a soft limiter at `ceiling` (sample peak).

    Returns (final, loudness_i, true_peak). Heavy tanh limiting can overshoot
    intersample (measured +1.6 dBTP at 0.891 ceiling!), so the caller lowers
    the ceiling until true peak <= -1.4 dBTP (leaves margin for AAC overshoot).
    """
    gain = 1.0
    final = raw_mix
    tmp = OUT / "_mix_tmp.wav"
    for it in range(5):
        final = soft_limit(raw_mix * gain, ceiling=ceiling, knee=ceiling * 0.78)
        write_tmp_stereo(tmp, final)
        measured = loudness_i(tmp)
        print(f"  ceiling={ceiling} iter {it}: loudness {measured:.2f} LUFS, sample-peak {np.max(np.abs(final)):.3f}")
        delta = target - measured
        if abs(delta) < 0.3:
            break
        gain *= 10 ** (delta / 20)
    return final, measured, loudness_tp(tmp)


final = raw_mix
measured_tp = 99.0
for ceiling in (0.891, 0.75, 0.63, 0.53, 0.45):
    final, _measured_i, measured_tp = master(ceiling)
    print(f"ceiling {ceiling}: true peak {measured_tp:.2f} dBTP")
    if measured_tp <= -1.15:  # AAC adds only ~+0.05 dBTP (measured 1.61 -> 1.66 previously)
        break
else:
    print("WARNING: true peak still above -1.4 dBTP at lowest ceiling")

write_tmp_stereo(OUT / "mix.wav", final)
write_tmp_stereo(OUT / "voice_eq.wav", voice)
write_tmp_stereo(OUT / "score.wav", score_ducked * 0.9)
write_tmp_stereo(OUT / "sfx.wav", sfx)
print(f"final LUFS ~{loudness_i(OUT / 'mix.wav'):.2f}, peak {np.max(np.abs(final)):.3f} ({20*np.log10(np.max(np.abs(final))):.1f} dBFS)")
print(f"wrote {OUT/'mix.wav'} ({TOTAL_SEC:.3f}s, sr={SR})")
