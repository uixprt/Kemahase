#!/usr/bin/env python3
"""
Reusable audio-to-slide & transcript sync audit script for all shiurim.

Checks for every shiur:
1. Real audio duration (ffprobe) vs declared durationSeconds.
2. Adaptive speech-band silence detection (ffmpeg silencedetect) across the full file.
3. For every slide start: whether it lands inside a silence interval or far from
   a speech onset (offset from nearest silence_end when near a pause).
4. Transcript checks: monotonic seconds, out-of-range timestamps, and lines longer
   than single-line display threshold (default 72 chars).

Usage:
  python3 scripts/audit-shiur-sync.py
  python3 scripts/audit-shiur-sync.py --shiur purim-shnei-hatzchokim
  python3 scripts/audit-shiur-sync.py --json audit-report.json
"""

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


ROOT = Path(__file__).resolve().parent.parent
MAX_SINGLE_LINE_CHARS = 72


def fmt_time(sec: float) -> str:
    total = max(0, int(round(sec)))
    h, rem = divmod(total, 3600)
    m, s = divmod(rem, 60)
    if h > 0:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m:02d}:{s:02d}"


def load_catalog_via_esbuild() -> List[Dict[str, Any]]:
    """Bundles src/data/shiurim/index.ts into a temp ESM module and exports structured data."""
    with tempfile.TemporaryDirectory(prefix="shiur_audit_") as tmp:
        bundle_path = Path(tmp) / "catalog.mjs"
        runner_path = Path(tmp) / "dump.mjs"
        esbuild_cmd = [
            "npx",
            "esbuild",
            str(ROOT / "src/data/shiurim/index.ts"),
            "--bundle",
            "--format=esm",
            "--platform=node",
            f"--outfile={bundle_path}",
            "--loader:.jpg=text",
            "--loader:.jpeg=text",
            "--loader:.png=text",
            "--loader:.webp=text",
            "--define:import.meta.env.BASE_URL='/'",
            "--define:import.meta.env.VITE_AUDIO_BASE_URL='audio/'",
        ]
        res = subprocess.run(esbuild_cmd, cwd=ROOT, capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"esbuild failed:\n{res.stderr}\n{res.stdout}")

        runner_path.write_text(
            f"""
import {{ SHIURIM }} from {json.dumps(bundle_path.as_uri())};
const out = SHIURIM.map((s) => ({{
  id: s.id,
  code: s.code,
  title: s.shortTitle || s.title,
  durationSeconds: s.durationSeconds,
  audioUrl: s.audioUrl,
  chapters: s.chapters.map((c) => ({{ id: c.id, time: c.time, seconds: c.seconds, title: c.title }})),
  slides: s.slides.map((sl) => ({{ id: sl.id, number: sl.number, time: sl.time, endTime: sl.endTime, seconds: sl.seconds, title: sl.title }})),
  transcript: s.transcript.map((tr) => ({{ id: tr.id, time: tr.time, seconds: tr.seconds, text: tr.text, chapterId: tr.chapterId }})),
}}));
console.log(JSON.stringify(out));
""",
            encoding="utf-8",
        )
        node_res = subprocess.run(["node", str(runner_path)], cwd=ROOT, capture_output=True, text=True)
        if node_res.returncode != 0:
            raise RuntimeError(f"node dump failed:\n{node_res.stderr}\n{node_res.stdout}")
        return json.loads(node_res.stdout)


def resolve_audio_path(audio_url: Optional[str]) -> Optional[Path]:
    if not audio_url:
        return None
    name = audio_url.split("?")[0].rstrip("/").split("/")[-1]
    candidate = ROOT / "public" / "audio" / name
    return candidate if candidate.exists() else None


def probe_duration(audio_path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=nw=1:nk=1",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        raise RuntimeError(f"ffprobe failed on {audio_path}: {res.stderr}")
    return float(res.stdout.strip())


def detect_speech_band_volume(audio_path: Path) -> float:
    # Sample first 240s to get representative speech-band loudness quickly
    res = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(audio_path),
            "-t",
            "240",
            "-af",
            "highpass=f=250,lowpass=f=3200,volumedetect",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
    )
    m = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", res.stderr)
    return float(m.group(1)) if m else -20.0


def detect_silences(audio_path: Path, noise_db: float, min_dur: float = 0.5) -> List[Tuple[float, float]]:
    res = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(audio_path),
            "-af",
            f"highpass=f=250,lowpass=f=3200,silencedetect=noise={noise_db:.1f}dB:d={min_dur:.2f}",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
    )
    silences: List[Tuple[float, float]] = []
    cur_start: Optional[float] = None
    for line in res.stderr.splitlines():
        ms = re.search(r"silence_start:\s*([\d.]+)", line)
        if ms:
            cur_start = float(ms.group(1))
            continue
        me = re.search(r"silence_end:\s*([\d.]+)", line)
        if me and cur_start is not None:
            silences.append((cur_start, float(me.group(1))))
            cur_start = None
    return silences


def analyze_slide_alignment(
    slide_sec: float, silences: List[Tuple[float, float]]
) -> Dict[str, Any]:
    """Checks if slide start lands inside silence or slightly early/late relative to a nearby pause."""
    inside: Optional[Tuple[float, float]] = None
    nearest_onset: Optional[float] = None
    nearest_dist = 9999.0

    for s_start, s_end in silences:
        if s_start <= slide_sec <= s_end:
            inside = (s_start, s_end)
        dist = abs(s_end - slide_sec)
        if dist < nearest_dist:
            nearest_dist = dist
            nearest_onset = s_end

    if inside is not None:
        s_start, s_end = inside
        remaining_silence = s_end - slide_sec
        return {
            "status": "in_silence" if remaining_silence >= 0.7 else "near_onset",
            "detail": f"inside silence [{fmt_time(s_start)}–{fmt_time(s_end)}], speech resumes in +{remaining_silence:.1f}s",
            "suggestedSeconds": round(s_end, 1),
            "deltaSeconds": round(s_end - slide_sec, 1),
        }

    # Check if a silence ends right before the slide (slide might be late by 1-4s)
    if nearest_onset is not None and 0.8 <= (slide_sec - nearest_onset) <= 4.0:
        return {
            "status": "possibly_late",
            "detail": f"speech resumed at {fmt_time(nearest_onset)} ({slide_sec - nearest_onset:.1f}s earlier)",
            "suggestedSeconds": round(nearest_onset, 1),
            "deltaSeconds": round(nearest_onset - slide_sec, 1),
        }

    return {
        "status": "ok",
        "detail": "on active speech" if nearest_dist > 0.8 else f"aligned near onset ({nearest_onset - slide_sec:+.1f}s)",
        "suggestedSeconds": slide_sec,
        "deltaSeconds": 0.0,
    }


def audit_shiur(shiur: Dict[str, Any]) -> Dict[str, Any]:
    audio_path = resolve_audio_path(shiur.get("audioUrl"))
    report: Dict[str, Any] = {
        "id": shiur["id"],
        "code": shiur["code"],
        "title": shiur["title"],
        "audioFile": str(audio_path.relative_to(ROOT)) if audio_path else None,
        "declaredDuration": shiur["durationSeconds"],
        "actualDuration": None,
        "durationDiffSeconds": None,
        "meanVolumeDb": None,
        "silenceThresholdDb": None,
        "silenceCount": 0,
        "slideCount": len(shiur["slides"]),
        "flaggedSlides": [],
        "transcriptCount": len(shiur["transcript"]),
        "longLinesCount": 0,
        "maxLineLength": 0,
        "avgLineLength": 0,
        "nonMonotonicTranscript": [],
        "outOfRangeTranscript": [],
    }

    # Transcript structural & line-length checks
    lengths = [len(t["text"]) for t in shiur["transcript"]]
    if lengths:
        report["maxLineLength"] = max(lengths)
        report["avgLineLength"] = round(sum(lengths) / len(lengths), 1)
        report["longLinesCount"] = sum(1 for n in lengths if n > MAX_SINGLE_LINE_CHARS)

    prev_sec = -1
    for t in shiur["transcript"]:
        if t["seconds"] < prev_sec:
            report["nonMonotonicTranscript"].append({"id": t["id"], "time": t["time"], "seconds": t["seconds"], "prev": prev_sec})
        prev_sec = t["seconds"]

    if not audio_path:
        return report

    actual_dur = probe_duration(audio_path)
    report["actualDuration"] = round(actual_dur, 2)
    report["durationDiffSeconds"] = round(actual_dur - shiur["durationSeconds"], 2)

    for t in shiur["transcript"]:
        if t["seconds"] > actual_dur + 1:
            report["outOfRangeTranscript"].append({"id": t["id"], "time": t["time"], "seconds": t["seconds"]})

    mean_db = detect_speech_band_volume(audio_path)
    # Adaptive threshold tuned for Torah lecture recordings (loud studio vs older cassette)
    noise_db = max(-42.0, min(-15.0, mean_db - 6.5))
    silences = detect_silences(audio_path, noise_db=noise_db, min_dur=0.5)
    report["meanVolumeDb"] = round(mean_db, 1)
    report["silenceThresholdDb"] = round(noise_db, 1)
    report["silenceCount"] = len(silences)

    for sl in shiur["slides"]:
        check = analyze_slide_alignment(float(sl["seconds"]), silences)
        if check["status"] != "ok":
            report["flaggedSlides"].append(
                {
                    "id": sl["id"],
                    "number": sl["number"],
                    "time": sl["time"],
                    "seconds": sl["seconds"],
                    "title": sl["title"],
                    **check,
                }
            )

    return report


def print_report(reports: List[Dict[str, Any]]) -> None:
    for r in reports:
        print(f"\n=== [{r['code']}] {r['id']} — {r['title']} ===")
        print(
            f"Audio: {r['audioFile']} | declared={fmt_time(r['declaredDuration'])} ({r['declaredDuration']}s) "
            f"| actual={fmt_time(r['actualDuration'] or 0)} ({r['actualDuration']}s) | diff={r['durationDiffSeconds']}s"
        )
        print(
            f"Levels: speech_mean={r['meanVolumeDb']} dB | silence_thresh={r['silenceThresholdDb']} dB | pauses={r['silenceCount']}"
        )
        print(
            f"Transcript: {r['transcriptCount']} entries | avg={r['avgLineLength']} chars | max={r['maxLineLength']} chars "
            f"| >{MAX_SINGLE_LINE_CHARS} chars={r['longLinesCount']} | non_mono={len(r['nonMonotonicTranscript'])} "
            f"| out_of_range={len(r['outOfRangeTranscript'])}"
        )
        flagged = r["flaggedSlides"]
        print(f"Slides: {r['slideCount']} total | flagged={len(flagged)}")
        for fs in flagged:
            print(
                f"  - Slide {fs['number']} ({fs['time']} / {fs['seconds']}s) [{fs['status']}]: "
                f"{fs['detail']} -> suggested {fmt_time(fs['suggestedSeconds'])} ({fs['deltaSeconds']:+.1f}s) | {fs['title']}"
            )


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit shiur slide/transcript sync against audio silences")
    parser.add_argument("--shiur", help="Filter to a single shiur id")
    parser.add_argument("--json", help="Write full JSON report to path")
    args = parser.parse_args()

    catalog = load_catalog_via_esbuild()
    if args.shiur:
        catalog = [s for s in catalog if s["id"] == args.shiur]
        if not catalog:
            print(f"No shiur found with id={args.shiur}", file=sys.stderr)
            return 1

    reports = [audit_shiur(s) for s in catalog]
    print_report(reports)

    if args.json:
        Path(args.json).write_text(json.dumps(reports, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nSaved JSON report to {args.json}")

    has_issues = any(
        r["longLinesCount"] > 0
        or r["nonMonotonicTranscript"]
        or r["outOfRangeTranscript"]
        or any(f["status"] == "in_silence" for f in r["flaggedSlides"])
        for r in reports
    )
    return 1 if has_issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
