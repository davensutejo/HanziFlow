#!/usr/bin/env python3
"""Local Open-Source Neural Mandarin TTS Generator for HanziFlow 1000.

Uses sherpa-onnx (Kokoro v1.1 multi-lang or Matcha Icefall ZH Baker) on local CPU
to generate normalized 48 kbps mono MP3 clips into audio/ + audio/manifest.json.
Model weights are cached outside the repository (~/.cache/hanziflow-tts).
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import av
import imageio_ffmpeg
import numpy as np
import sherpa_onnx

ROOT = Path(__file__).resolve().parent.parent
DATA_JS_PATH = ROOT / "js" / "data.js"
AUDIO_DIR = ROOT / "audio"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"
DEFAULT_CACHE_DIR = Path.home() / ".cache" / "hanziflow-tts"

KOKORO_TAR_URL = (
    "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/"
    "kokoro-multi-lang-v1_1.tar.bz2"
)
MATCHA_TAR_URL = (
    "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/"
    "matcha-icefall-zh-baker.tar.bz2"
)
VOCOS_URL = (
    "https://github.com/k2-fsa/sherpa-onnx/releases/download/vocoder-models/"
    "vocos-22khz-univ.onnx"
)
AUDIO_CMN_BASE = "https://raw.githubusercontent.com/hugolpz/audio-cmn/master/64k"
SAMPLE_EXTRA_IDS = {37, 39}
VALID_MP3_RATES = {8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000}

EXTRA_SAMPLES = [
    "你好，今天学习中文。",
    "你好！今天我们来学习中文。",
    "你好，欢迎学习中文！",
]

FST_PRIORITY = [
    "phone-zh.fst",
    "date-zh.fst",
    "number-zh.fst",
    "phone.fst",
    "date.fst",
    "number.fst",
    "new_heteronym.fst",
]


def parse_args() -> argparse.Namespace:
    default_threads = max(2, min(8, os.cpu_count() or 4))
    parser = argparse.ArgumentParser(
        description="Generate local neural Mandarin MP3 clips with sherpa-onnx."
    )
    parser.add_argument(
        "--model",
        choices=("kokoro", "matcha", "hybrid"),
        default="hybrid",
        help="TTS/audio backend: hybrid (human words + Matcha sentences), matcha, or kokoro",
    )
    parser.add_argument(
        "--sid",
        type=int,
        default=3,
        help="Speaker ID for multi-speaker Kokoro (default: 3 = zf_001)",
    )
    parser.add_argument(
        "--speed",
        type=float,
        default=0.92,
        help="Sentence speaking speed multiplier (default: 0.92)",
    )
    parser.add_argument(
        "--word-speed",
        type=float,
        default=0.84,
        help="Isolated vocabulary word speed multiplier (default: 0.84)",
    )
    parser.add_argument(
        "--scope",
        choices=("sample", "words-and-examples", "all"),
        default="sample",
        help="Clip set to generate (default: sample)",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Optional cap on number of clips (0 = no cap)",
    )
    parser.add_argument(
        "--threads",
        type=int,
        default=default_threads,
        help=f"CPU threads for ONNX Runtime (default: {default_threads})",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Regenerate even if output MP3 already exists",
    )
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=DEFAULT_CACHE_DIR,
        help=f"Model cache directory outside repo (default: {DEFAULT_CACHE_DIR})",
    )
    return parser.parse_args()


def load_vocab() -> list[dict]:
    """Load HF.VOCAB JSON array directly from js/data.js."""
    text = DATA_JS_PATH.read_text(encoding="utf-8")
    marker = "HF.VOCAB = "
    idx = text.find(marker)
    if idx < 0:
        raise RuntimeError(f"Could not find {marker!r} in {DATA_JS_PATH}")
    start = text.find("[", idx + len(marker))
    if start < 0:
        raise RuntimeError(f"Could not find array start after {marker!r}")
    vocab, _ = json.JSONDecoder().raw_decode(text, start)
    return vocab


def hash_text(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


def build_clip_plan(vocab: list[dict], scope: str) -> list[dict]:
    """Build deterministic clip list matching scripts/generate-audio.mjs."""
    items: list[dict] = []
    seen_text: set[str] = set()

    def add_item(kind: str, text: str, rel_path: str, pinyin: str = "") -> None:
        clean = str(text or "").strip()
        if not clean or clean in seen_text:
            return
        seen_text.add(clean)
        items.append({"kind": kind, "text": clean, "relPath": rel_path, "pinyin": pinyin})

    if scope == "sample":
        for sample in EXTRA_SAMPLES:
            add_item("sample", sample, f"s/{hash_text(sample)}.mp3")
        sample_words = sorted(
            [w for w in vocab if w.get("id", 0) <= 5 or w.get("id") in SAMPLE_EXTRA_IDS],
            key=lambda w: w.get("id", 0),
        )
        for w in sample_words:
            add_item("word", w["simp"], f"w/{int(w['id']):03d}.mp3", w.get("pinyin", ""))
        for w in sample_words:
            ex_list = w.get("ex") or []
            if ex_list and ex_list[0].get("zh"):
                zh = ex_list[0]["zh"].strip()
                add_item("example", zh, f"s/{hash_text(zh)}.mp3")
        return items

    for w in vocab:
        add_item("word", w["simp"], f"w/{int(w['id']):03d}.mp3", w.get("pinyin", ""))

    for w in vocab:
        for ex in w.get("ex") or []:
            if ex and ex.get("zh"):
                zh = ex["zh"].strip()
                add_item("example", zh, f"s/{hash_text(zh)}.mp3")

    if scope == "all":
        for w in vocab:
            for u in w.get("usage") or []:
                if u and u.get("p"):
                    phrase = u["p"].strip()
                    add_item("usage", phrase, f"s/{hash_text(phrase)}.mp3")

    for sample in EXTRA_SAMPLES:
        add_item("sample", sample, f"s/{hash_text(sample)}.mp3")

    return items


def download_file(url: str, dest: Path) -> None:
    """Download URL to dest with Range resume, Content-Length check, and atomic rename."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = dest.with_suffix(dest.suffix + ".part")

    print(f"Downloading {url} -> {dest}")
    expected_total = 0
    for attempt in range(1, 6):
        existing = tmp_path.stat().st_size if tmp_path.is_file() else 0
        headers = {"User-Agent": "HanziFlow-Local-TTS-Setup/1.0"}
        if existing > 0:
            headers["Range"] = f"bytes={existing}-"

        req = urllib.request.Request(url, headers=headers)
        last_report = 0.0
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                status = getattr(resp, "status", 200)
                if status == 206 and existing > 0:
                    mode = "ab"
                    downloaded = existing
                    cr = resp.headers.get("Content-Range") or ""
                    if "/" in cr and cr.rsplit("/", 1)[1].isdigit():
                        expected_total = int(cr.rsplit("/", 1)[1])
                    else:
                        rem = int(resp.headers.get("Content-Length") or 0)
                        expected_total = existing + rem if rem > 0 else expected_total
                    print(f"  Resuming from {existing / (1024 * 1024):.1f} MB (attempt {attempt})", flush=True)
                else:
                    mode = "wb"
                    downloaded = 0
                    expected_total = int(resp.headers.get("Content-Length") or 0)

                with tmp_path.open(mode) as fh:
                    while True:
                        chunk = resp.read(1024 * 256)
                        if not chunk:
                            break
                        fh.write(chunk)
                        downloaded += len(chunk)
                        now = time.monotonic()
                        if now - last_report >= 5.0 or (expected_total and downloaded >= expected_total):
                            last_report = now
                            mb = downloaded / (1024 * 1024)
                            if expected_total > 0:
                                tot_mb = expected_total / (1024 * 1024)
                                pct = (downloaded * 100.0) / expected_total
                                print(f"  {mb:.1f} / {tot_mb:.1f} MB ({pct:.0f}%)", flush=True)
                            else:
                                print(f"  {mb:.1f} MB downloaded...", flush=True)

            if expected_total > 0 and downloaded != expected_total:
                raise EOFError(f"Incomplete download: {downloaded} of {expected_total} bytes")
            tmp_path.replace(dest)
            return
        except Exception as exc:
            print(f"  Download attempt {attempt} interrupted: {exc}", flush=True)
            if attempt == 5:
                raise
            time.sleep(2)


def safe_extract_tar_bz2(archive_path: Path, target_parent: Path) -> None:
    """Extract .tar.bz2 safely inside target_parent without path traversal."""
    print(f"Extracting {archive_path} -> {target_parent}")
    parent_resolved = target_parent.resolve()
    with tarfile.open(archive_path, "r:bz2") as tf:
        for member in tf.getmembers():
            member_dest = (target_parent / member.name).resolve()
            if not str(member_dest).startswith(str(parent_resolved)):
                raise RuntimeError(f"Unsafe archive member path: {member.name}")
        tf.extractall(target_parent, filter="data")


def extract_or_redownload(url: str, archive: Path, cache_dir: Path) -> None:
    if not archive.is_file():
        download_file(url, archive)
    try:
        safe_extract_tar_bz2(archive, cache_dir)
    except (EOFError, tarfile.TarError) as exc:
        print(f"Corrupt or incomplete archive ({exc}); resuming/redownloading...", flush=True)
        part = archive.with_suffix(archive.suffix + ".part")
        if archive.is_file():
            archive.replace(part)
        download_file(url, archive)
        safe_extract_tar_bz2(archive, cache_dir)


def find_rule_fsts(model_dir: Path) -> str:
    """Collect comma-separated FST normalization files in priority order."""
    found: list[str] = []
    seen: set[Path] = set()
    for name in FST_PRIORITY:
        cand = model_dir / name
        if cand.is_file() and cand not in seen:
            found.append(str(cand))
            seen.add(cand)
    for cand in sorted(model_dir.glob("*.fst")):
        if cand not in seen:
            found.append(str(cand))
            seen.add(cand)
    return ",".join(found)


def find_kokoro_lexicons(model_dir: Path) -> str:
    """Collect Mandarin and English lexicons if present in model_dir."""
    candidates = [
        "lexicon-zh.txt",
        "lexicon-us-en.txt",
        "lexicon-gb-en.txt",
        "lexicon.txt",
    ]
    found = [str(model_dir / name) for name in candidates if (model_dir / name).is_file()]
    return ",".join(found)


def ensure_kokoro_assets(cache_dir: Path) -> Path:
    model_dir = cache_dir / "kokoro-multi-lang-v1_1"
    required = [model_dir / "model.onnx", model_dir / "voices.bin", model_dir / "tokens.txt"]
    if all(p.is_file() for p in required):
        return model_dir

    archive = cache_dir / "kokoro-multi-lang-v1_1.tar.bz2"
    extract_or_redownload(KOKORO_TAR_URL, archive, cache_dir)
    if not all(p.is_file() for p in required):
        raise RuntimeError(f"Kokoro files missing after extract in {model_dir}")
    return model_dir


def ensure_matcha_assets(cache_dir: Path) -> tuple[Path, Path]:
    model_dir = cache_dir / "matcha-icefall-zh-baker"
    vocoder = cache_dir / "vocos-22khz-univ.onnx"
    req_model = [model_dir / "model-steps-3.onnx", model_dir / "model.onnx"]
    if not (any(p.is_file() for p in req_model) and (model_dir / "tokens.txt").is_file()):
        archive = cache_dir / "matcha-icefall-zh-baker.tar.bz2"
        extract_or_redownload(MATCHA_TAR_URL, archive, cache_dir)
    if not vocoder.is_file() or vocoder.stat().st_size < 5_000_000:
        download_file(VOCOS_URL, vocoder)
    return model_dir, vocoder


TONE_CHAR_MAP: dict[str, tuple[str, int]] = {
    "ā": ("a", 1), "á": ("a", 2), "ǎ": ("a", 3), "à": ("a", 4),
    "ē": ("e", 1), "é": ("e", 2), "ě": ("e", 3), "è": ("e", 4),
    "ī": ("i", 1), "í": ("i", 2), "ǐ": ("i", 3), "ì": ("i", 4),
    "ō": ("o", 1), "ó": ("o", 2), "ǒ": ("o", 3), "ò": ("o", 4),
    "ū": ("u", 1), "ú": ("u", 2), "ǔ": ("u", 3), "ù": ("u", 4),
    "ǖ": ("v", 1), "ǘ": ("v", 2), "ǚ": ("v", 3), "ǜ": ("v", 4),
    "ü": ("v", 0),
}


def load_matcha_tokens(tokens_path: Path) -> set[str]:
    valid: set[str] = set()
    for line in tokens_path.read_text(encoding="utf-8").splitlines():
        tok = line.strip().split(" ")[0] if line.strip() else ""
        if tok and tok[0].isalpha():
            base = tok.rstrip("12345")
            if base not in {"eng", "ong"}:
                valid.add(tok)
    return valid


def _split_score(tokens: list[str]) -> tuple[int, int]:
    """Prefer natural C+V onset splits over bare-vowel continuations."""
    vowel_starts = sum(
        1 for tok in tokens[1:] if tok[0] in {"a", "e", "o"}
    )
    return (len(tokens), vowel_starts)


def _decode_pinyin_chunk(chunk: str, valid_bases: set[str]) -> list[str] | None:
    """Segment a connected pinyin chunk like 'xǐhuan' into ['xi3', 'huan']."""
    raw = chunk.lower().strip()
    if not raw:
        return []

    n = len(raw)
    memo: dict[int, list[str] | None] = {}

    def solve(i: int) -> list[str] | None:
        if i == n:
            return []
        if i in memo:
            return memo[i]

        best: list[str] | None = None
        max_end = min(n, i + 7)
        for j in range(max_end, i, -1):
            sub = raw[i:j]
            tone = 0
            tones_seen = 0
            letters: list[str] = []
            bad = False
            for ch in sub:
                if ch in TONE_CHAR_MAP:
                    base_ch, t = TONE_CHAR_MAP[ch]
                    letters.append(base_ch)
                    if t:
                        tone = t
                        tones_seen += 1
                elif "a" <= ch <= "z":
                    letters.append(ch)
                else:
                    bad = True
                    break
            if bad or tones_seen > 1:
                continue
            syl_v = "".join(letters)
            syl_u = syl_v.replace("v", "u")
            candidates = [syl_v] + ([syl_u] if syl_u != syl_v else [])
            matched_tok = None
            for base in candidates:
                tok = f"{base}{tone}" if tone else base
                if tok in valid_bases:
                    matched_tok = tok
                    break
            if matched_tok is None:
                continue
            rest = solve(j)
            if rest is not None:
                cand_list = [matched_tok] + rest
                if best is None or _split_score(cand_list) < _split_score(best):
                    best = cand_list
        memo[i] = best
        return best

    return solve(0)


def pinyin_to_matcha_tokens(pinyin_str: str, valid_tokens: set[str]) -> str | None:
    """Convert display pinyin (with tone marks) into Matcha token sequence."""
    s = str(pinyin_str or "").split(";")[0].split(",")[0].strip().lower()
    if not s:
        return None
    parts = [p for p in s.replace("'", " ").replace("-", " ").split() if p]
    out_tokens: list[str] = []
    for part in parts:
        cleaned = "".join(ch for ch in part if ch.isalpha() or ch in TONE_CHAR_MAP)
        if not cleaned:
            continue
        seg = _decode_pinyin_chunk(cleaned, valid_tokens)
        if not seg:
            return None
        out_tokens.extend(seg)
    return " ".join(out_tokens) if out_tokens else None


def build_citation_lexicon(
    orig_lexicon_path: Path,
    tokens_path: Path,
    vocab: list[dict],
    out_path: Path,
) -> tuple[Path, dict]:
    """Patch Matcha lexicon with exact citation tones from js/data.js for isolated words."""
    valid_tokens = load_matcha_tokens(tokens_path)
    lines = orig_lexicon_path.read_text(encoding="utf-8").splitlines()
    entries: dict[str, str] = {}
    order: list[str] = []
    for line in lines:
        stripped = line.strip()
        if not stripped or " " not in stripped:
            continue
        word, phones = stripped.split(" ", 1)
        if word not in entries:
            order.append(word)
        entries[word] = phones.strip()

    patched = 0
    added = 0
    skipped = 0
    examples: list[tuple[str, str, str]] = []
    for w in vocab:
        simp = str(w.get("simp") or "").strip()
        py = str(w.get("pinyin") or "").strip()
        if not simp or not py:
            continue
        target = pinyin_to_matcha_tokens(py, valid_tokens)
        if not target or len(target.split()) != len(simp):
            skipped += 1
            continue
        prev = entries.get(simp)
        if prev is None:
            # Avoid adding compound overrides containing u/v typos (e.g. nǔ/yū)
            py_lower = py.lower()
            if (
                any(k in simp and "u" in target for k in ("女", "绿"))
                or "yū" in py_lower
                or "nǔ" in py_lower
            ):
                skipped += 1
                continue
            entries[simp] = target
            order.append(simp)
            added += 1
        elif len(simp) == 1 and prev != target:
            # Never overwrite valid nv/lv with nu/lu typos, nor lose voiced 'v'
            if "v" in prev and "v" not in target:
                skipped += 1
                continue
            if len(examples) < 15:
                examples.append((simp, prev, target))
            entries[simp] = target
            patched += 1
        elif prev != target and simp == "角色":
            examples.append((simp, prev, target))
            entries[simp] = target
            patched += 1

    out_lines = [f"{word} {entries[word]}" for word in order]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(out_lines) + "\n", encoding="utf-8")
    return out_path, {
        "patched": patched,
        "added": added,
        "skipped": skipped,
        "examples": examples,
        "ge_reading": entries.get("个"),
    }


def _create_matcha_engine(
    model_dir: Path,
    vocoder: Path,
    lexicon_path: str,
    rule_fsts: str,
    threads: int,
) -> sherpa_onnx.OfflineTts:
    acoustic = model_dir / "model-steps-3.onnx"
    if not acoustic.is_file():
        acoustic = model_dir / "model.onnx"

    matcha_cfg = sherpa_onnx.OfflineTtsMatchaModelConfig(
        acoustic_model=str(acoustic),
        vocoder=str(vocoder),
        lexicon=lexicon_path,
        tokens=str(model_dir / "tokens.txt"),
        noise_scale=0.667,
    )
    model_cfg = sherpa_onnx.OfflineTtsModelConfig(
        matcha=matcha_cfg,
        num_threads=threads,
        debug=False,
        provider="cpu",
    )
    tts_cfg = sherpa_onnx.OfflineTtsConfig(
        model=model_cfg,
        rule_fsts=rule_fsts,
        max_num_sentences=1,
        silence_scale=0.2,
    )
    if not tts_cfg.validate():
        raise RuntimeError("Invalid Matcha OfflineTtsConfig")
    return sherpa_onnx.OfflineTts(tts_cfg)


def build_tts_engines(
    args: argparse.Namespace, vocab: list[dict]
) -> tuple[sherpa_onnx.OfflineTts, sherpa_onnx.OfflineTts, str, str]:
    """Initialize (word_engine, sentence_engine, voice_label, rev)."""
    if args.model == "kokoro":
        model_dir = ensure_kokoro_assets(args.cache_dir)
        files = sorted(p.name for p in model_dir.iterdir())
        print(f"Kokoro dir contents ({model_dir}): {files}")

        lexicon = find_kokoro_lexicons(model_dir)
        rule_fsts = find_rule_fsts(model_dir)

        kokoro_cfg = sherpa_onnx.OfflineTtsKokoroModelConfig(
            model=str(model_dir / "model.onnx"),
            voices=str(model_dir / "voices.bin"),
            tokens=str(model_dir / "tokens.txt"),
            lexicon=lexicon,
        )
        model_cfg = sherpa_onnx.OfflineTtsModelConfig(
            kokoro=kokoro_cfg,
            num_threads=args.threads,
            debug=False,
            provider="cpu",
        )
        tts_cfg = sherpa_onnx.OfflineTtsConfig(
            model=model_cfg,
            rule_fsts=rule_fsts,
            max_num_sentences=1,
            silence_scale=0.2,
        )
        if not tts_cfg.validate():
            raise RuntimeError("Invalid Kokoro OfflineTtsConfig")

        engine = sherpa_onnx.OfflineTts(tts_cfg)
        sid_tag = "zf_001" if args.sid == 3 else f"sid-{args.sid}"
        voice_label = f"kokoro-v1.1-zh ({sid_tag})"
        rev = f"kokoro-sid{args.sid}-w{int(round(args.word_speed * 100))}-s{int(round(args.speed * 100))}"
        return engine, engine, voice_label, rev

    if args.model in ("matcha", "hybrid"):
        model_dir, vocoder = ensure_matcha_assets(args.cache_dir)
        files = sorted(p.name for p in model_dir.iterdir())
        print(f"Matcha dir contents ({model_dir}): {files}")

        orig_lexicon = model_dir / "lexicon.txt"
        tokens_path = model_dir / "tokens.txt"
        rule_fsts = find_rule_fsts(model_dir)

        citation_lex_path = args.cache_dir / "matcha-citation-lexicon.txt"
        _, cit_stats = build_citation_lexicon(orig_lexicon, tokens_path, vocab, citation_lex_path)
        print(
            f"Citation lexicon ready ({citation_lex_path}): "
            f"patched={cit_stats['patched']} added={cit_stats['added']} "
            f"skipped={cit_stats['skipped']} 个={cit_stats['ge_reading']}"
        )

        sentence_engine = _create_matcha_engine(
            model_dir, vocoder, str(orig_lexicon), rule_fsts, args.threads
        )
        word_engine = _create_matcha_engine(
            model_dir, vocoder, str(citation_lex_path), rule_fsts, args.threads
        )
        if args.model == "hybrid":
            voice_label = (
                "audio-cmn human words (Yue Tan, Chen Wang, CC BY-SA) + "
                "Matcha Beijing studio sentences"
            )
            rev = f"hybrid-cmn-matcha-s{int(round(args.speed * 100))}"
        else:
            voice_label = "matcha-icefall-zh-baker (Beijing studio)"
            rev = f"matcha-w{int(round(args.word_speed * 100))}-s{int(round(args.speed * 100))}"
        return word_engine, sentence_engine, voice_label, rev


def decode_mp3_pcm(path: Path) -> tuple[np.ndarray, int]:
    """Decode an MP3 file to mono float32 PCM [-1, 1] and sample rate."""
    chunks: list[np.ndarray] = []
    rate = 24000
    with av.open(str(path), mode="r") as container:
        stream = container.streams.audio[0]
        rate = int(stream.rate or 24000)
        channels = max(1, int(stream.channels or 1))
        for frame in container.decode(stream):
            fmt_name = frame.format.name
            arr = frame.to_ndarray()
            if arr.ndim == 2 and arr.shape[0] == channels and frame.format.is_planar:
                mono = arr.astype(np.float32).mean(axis=0)
            elif channels > 1:
                mono = arr.reshape(-1, channels).astype(np.float32).mean(axis=1)
            else:
                mono = arr.reshape(-1).astype(np.float32)

            if "s16" in fmt_name or fmt_name in ("u8", "u8p"):
                mono = mono / (128.0 if "u8" in fmt_name else 32768.0)
            elif "s32" in fmt_name:
                mono = mono / 2147483648.0
            chunks.append(mono)
    if not chunks:
        raise RuntimeError(f"Decoded 0 audio frames from {path}")
    return np.concatenate(chunks), rate


def process_waveform(
    samples: list[float] | np.ndarray,
    sample_rate: int,
    trim_margin_sec: float = 0.030,
    lead_pad_sec: float = 0.050,
    tail_pad_sec: float = 0.090,
) -> np.ndarray:
    """Trim dead air, normalize peak to -1.5 dBFS (0.84), and pad edges."""
    wav = np.asarray(samples, dtype=np.float32)
    if wav.size == 0:
        raise RuntimeError("Empty audio samples")

    threshold = 0.004  # ~ -48 dBFS
    active = np.flatnonzero(np.abs(wav) >= threshold)
    margin = int(round(trim_margin_sec * sample_rate))
    if active.size > 0:
        lo = max(0, int(active[0]) - margin)
        hi = min(wav.size, int(active[-1]) + 1 + margin)
        wav = wav[lo:hi]

    peak = float(np.max(np.abs(wav)))
    if peak > 1e-5:
        wav = wav * (0.84 / peak)

    lead = np.zeros(int(round(lead_pad_sec * sample_rate)), dtype=np.float32)
    tail = np.zeros(int(round(tail_pad_sec * sample_rate)), dtype=np.float32)
    return np.concatenate([lead, wav, tail]).astype(np.float32, copy=False)


def safe_replace(src: Path, dst: Path) -> None:
    """Atomically move src -> dst with retries and copy fallback for Windows file locks."""
    for attempt in range(5):
        try:
            src.replace(dst)
            return
        except PermissionError:
            time.sleep(0.08 * (attempt + 1))
    try:
        if dst.exists():
            os.chmod(dst, 0o666)
        shutil.copyfile(src, dst)
    finally:
        src.unlink(missing_ok=True)


def encode_mp3_pyav(wav: np.ndarray, sample_rate: int, out_path: Path, bit_rate: int = 48000) -> None:
    """Encode float32 mono waveform to MP3 via PyAV."""
    tmp_path = out_path.with_suffix(".mp3.tmp")
    chunk_size = 1152 * 4
    try:
        with av.open(str(tmp_path), mode="w", format="mp3") as container:
            stream = container.add_stream("libmp3lame", rate=sample_rate)
            stream.bit_rate = bit_rate
            stream.layout = "mono"
            pts = 0
            for start in range(0, wav.size, chunk_size):
                chunk = np.ascontiguousarray(wav[start : start + chunk_size])
                frame = av.AudioFrame.from_ndarray(
                    chunk[np.newaxis, :], format="fltp", layout="mono"
                )
                frame.sample_rate = sample_rate
                frame.pts = pts
                pts += chunk.size
                for packet in stream.encode(frame):
                    container.mux(packet)
            for packet in stream.encode(None):
                container.mux(packet)
        safe_replace(tmp_path, out_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


def encode_mp3_ffmpeg_cli(wav: np.ndarray, sample_rate: int, out_path: Path, bit_rate: int = 48000) -> None:
    """Fallback MP3 encoder using bundled imageio-ffmpeg executable."""
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    pcm16 = np.clip(wav * 32767.0, -32768, 32767).astype("<i2")
    kbps = f"{max(24, bit_rate // 1000)}k"
    with tempfile.TemporaryDirectory() as td:
        raw_path = Path(td) / "clip.s16le"
        raw_path.write_bytes(pcm16.tobytes())
        tmp_out = Path(td) / "clip.mp3"
        cmd = [
            ffmpeg,
            "-y",
            "-f",
            "s16le",
            "-ar",
            str(sample_rate),
            "-ac",
            "1",
            "-i",
            str(raw_path),
            "-c:a",
            "libmp3lame",
            "-b:a",
            kbps,
            str(tmp_out),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        shutil.move(str(tmp_out), str(out_path))


def encode_mp3(wav: np.ndarray, sample_rate: int, out_path: Path, bit_rate: int = 48000) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        encode_mp3_pyav(wav, sample_rate, out_path, bit_rate=bit_rate)
    except Exception:
        encode_mp3_ffmpeg_cli(wav, sample_rate, out_path, bit_rate=bit_rate)


def validate_mp3(path: Path) -> tuple[int, float, float]:
    """Decode MP3 with PyAV and verify bytes, duration >= 0.25s, RMS > 0.003."""
    size = path.stat().st_size if path.is_file() else 0
    if size <= 512:
        raise RuntimeError(f"Generated MP3 too small ({size} bytes): {path}")

    pcm, rate = decode_mp3_pcm(path)
    dur = float(pcm.size) / float(rate)
    rms = float(np.sqrt(np.mean(pcm * pcm))) if pcm.size else 0.0
    if dur < 0.25:
        raise RuntimeError(f"Clip duration too short ({dur:.3f}s): {path}")
    if rms <= 0.003:
        raise RuntimeError(f"Clip RMS too low ({rms:.5f}): {path}")
    return size, dur, rms


def normalize_mp3_file(src_path: Path, out_path: Path, bit_rate: int = 64000) -> None:
    """Decode human recording, normalize loudness/padding, and write MP3."""
    pcm, rate = decode_mp3_pcm(src_path)
    if rate not in VALID_MP3_RATES:
        target_rate = 24000
        old_idx = np.linspace(0.0, 1.0, pcm.size)
        new_len = max(1, int(round(pcm.size * (target_rate / float(rate)))))
        new_idx = np.linspace(0.0, 1.0, new_len)
        pcm = np.interp(new_idx, old_idx, pcm).astype(np.float32)
        rate = target_rate
    wav = process_waveform(pcm, rate, trim_margin_sec=0.035, lead_pad_sec=0.040, tail_pad_sec=0.070)
    encode_mp3(wav, rate, out_path, bit_rate=bit_rate)


def fetch_url_bytes(url: str) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": "HanziFlow-Local-TTS-Setup/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.read()
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            return None
        raise


def _pinyin_to_cmn_syllable(pinyin_str: str) -> str | None:
    s = str(pinyin_str or "").split(";")[0].split(",")[0].strip().lower()
    if not s:
        return None
    tone = 0
    letters: list[str] = []
    for ch in s:
        if ch in TONE_CHAR_MAP:
            b, t = TONE_CHAR_MAP[ch]
            letters.append(b)
            if t:
                tone = t
        elif "a" <= ch <= "z":
            letters.append(ch)
    if not letters:
        return None
    base = "".join(letters)
    return f"{base}{tone}" if tone else base


def load_miss_cache(path: Path) -> set[str]:
    if not path.is_file():
        return set()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return set(data) if isinstance(data, list) else set()
    except Exception:
        return set()


def save_miss_cache(path: Path, misses: set[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(sorted(misses), ensure_ascii=False), encoding="utf-8")


def load_audio_cmn_tree_index(cache_dir: Path) -> tuple[set[str], set[str]] | None:
    """Load or fetch the hugolpz/audio-cmn 64k HSK & syllable filename sets."""
    index_path = cache_dir / "audio-cmn" / "tree_index.json"
    if index_path.is_file():
        try:
            data = json.loads(index_path.read_text(encoding="utf-8"))
            hsk = set(data.get("hsk") or [])
            syl = set(data.get("syllabs") or [])
            if hsk and syl:
                return hsk, syl
        except Exception:
            pass

    url = "https://api.github.com/repos/hugolpz/audio-cmn/git/trees/master?recursive=1"
    req = urllib.request.Request(url, headers={"User-Agent": "HanziFlow-Local-TTS-Setup/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            tree = json.loads(resp.read().decode("utf-8"))
        hsk_set = {
            x["path"][len("64k/hsk/") :]
            for x in tree.get("tree", [])
            if x.get("path", "").startswith("64k/hsk/cmn-") and x["path"].endswith(".mp3")
        }
        syl_set = {
            x["path"][len("64k/syllabs/") :]
            for x in tree.get("tree", [])
            if x.get("path", "").startswith("64k/syllabs/cmn-") and x["path"].endswith(".mp3")
        }
        index_path.parent.mkdir(parents=True, exist_ok=True)
        index_path.write_text(
            json.dumps({"hsk": sorted(hsk_set), "syllabs": sorted(syl_set)}, ensure_ascii=False),
            encoding="utf-8",
        )
        return hsk_set, syl_set
    except Exception as exc:
        print(f"Note: could not load audio-cmn tree index ({exc}); falling back to per-file fetch.")
        return None


def _download_one_cmn(url: str, dest: Path) -> bool:
    for attempt in range(3):
        try:
            raw = fetch_url_bytes(url)
            if raw and len(raw) > 256:
                dest.parent.mkdir(parents=True, exist_ok=True)
                tmp = dest.with_suffix(".mp3.part")
                tmp.write_bytes(raw)
                safe_replace(tmp, dest)
                return True
            return False
        except Exception:
            if attempt < 2:
                time.sleep(0.5 * (attempt + 1))
    return False


def prefetch_audio_cmn(
    plan: list[dict], cache_dir: Path
) -> tuple[set[str], set[str]] | None:
    """Concurrently pre-fetch missing audio-cmn files using cached tree index."""
    tree_index = load_audio_cmn_tree_index(cache_dir)
    if tree_index is None:
        return None
    hsk_files, syl_files = tree_index
    cmn_root = cache_dir / "audio-cmn" / "64k"
    hsk_dir = cmn_root / "hsk"
    syl_dir = cmn_root / "syllabs"
    hsk_dir.mkdir(parents=True, exist_ok=True)
    syl_dir.mkdir(parents=True, exist_ok=True)

    tasks: list[tuple[str, Path]] = []
    seen_dest: set[Path] = set()
    for item in plan:
        if item["kind"] != "word":
            continue
        text = item["text"]
        hsk_name = f"cmn-{text}.mp3"
        if hsk_name in hsk_files:
            dest = hsk_dir / hsk_name
            if dest not in seen_dest and (not dest.is_file() or dest.stat().st_size <= 256):
                seen_dest.add(dest)
                tasks.append((f"{AUDIO_CMN_BASE}/hsk/{urllib.parse.quote(hsk_name)}", dest))
            continue

        if len(text) == 1:
            syl = _pinyin_to_cmn_syllable(item.get("pinyin", ""))
            if syl:
                for cand in (syl, f"_{syl}"):
                    syl_name = f"cmn-{cand}.mp3"
                    if syl_name in syl_files:
                        dest = syl_dir / syl_name
                        if dest not in seen_dest and (not dest.is_file() or dest.stat().st_size <= 256):
                            seen_dest.add(dest)
                            tasks.append((f"{AUDIO_CMN_BASE}/syllabs/{urllib.parse.quote(syl_name)}", dest))
                        break

    if not tasks:
        print("audio-cmn pre-fetch: all human recordings already cached.")
        return tree_index

    print(f"Pre-fetching {len(tasks)} human recordings from audio-cmn (12 workers)...", flush=True)
    ok_count = 0
    done_count = 0
    t0 = time.perf_counter()
    with ThreadPoolExecutor(max_workers=12) as pool:
        futs = [pool.submit(_download_one_cmn, url, dest) for url, dest in tasks]
        for fut in as_completed(futs):
            done_count += 1
            if fut.result():
                ok_count += 1
            if done_count % 100 == 0 or done_count == len(tasks):
                dt = time.perf_counter() - t0
                print(
                    f"  audio-cmn pre-fetch: {done_count}/{len(tasks)} ({ok_count} ok, {dt:.1f}s)",
                    flush=True,
                )
    return tree_index


def fetch_human_word_mp3(
    text: str,
    pinyin: str,
    cache_dir: Path,
    miss_cache: set[str],
    tree_index: tuple[set[str], set[str]] | None = None,
) -> tuple[Path, str] | None:
    """Fetch human recording from audio-cmn 64k/hsk or 64k/syllabs into cache_dir."""
    cmn_root = cache_dir / "audio-cmn" / "64k"
    hsk_dir = cmn_root / "hsk"
    syl_dir = cmn_root / "syllabs"
    hsk_dir.mkdir(parents=True, exist_ok=True)
    syl_dir.mkdir(parents=True, exist_ok=True)

    hsk_files = tree_index[0] if tree_index else None
    syl_files = tree_index[1] if tree_index else None

    hsk_name = f"cmn-{text}.mp3"
    hsk_local = hsk_dir / hsk_name
    hsk_key = f"hsk:{hsk_name}"
    if hsk_local.is_file() and hsk_local.stat().st_size > 256:
        return hsk_local, "human-hsk"
    if (hsk_files is None or hsk_name in hsk_files) and hsk_key not in miss_cache:
        url = f"{AUDIO_CMN_BASE}/hsk/{urllib.parse.quote(hsk_name)}"
        raw = fetch_url_bytes(url)
        if raw and len(raw) > 256:
            hsk_local.write_bytes(raw)
            return hsk_local, "human-hsk"
        miss_cache.add(hsk_key)

    if len(text) == 1:
        syl = _pinyin_to_cmn_syllable(pinyin)
        if syl:
            for cand in (syl, f"_{syl}"):
                syl_name = f"cmn-{cand}.mp3"
                syl_local = syl_dir / syl_name
                syl_key = f"syl:{syl_name}"
                if syl_local.is_file() and syl_local.stat().st_size > 256:
                    return syl_local, "human-syl"
                if (syl_files is None or syl_name in syl_files) and syl_key not in miss_cache:
                    url = f"{AUDIO_CMN_BASE}/syllabs/{urllib.parse.quote(syl_name)}"
                    raw = fetch_url_bytes(url)
                    if raw and len(raw) > 256:
                        syl_local.write_bytes(raw)
                        return syl_local, "human-syl"
                    miss_cache.add(syl_key)

    return None


def write_manifest(provider: str, voice: str, rev: str, clips: dict[str, str]) -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    payload = {
        "version": 1,
        "provider": provider,
        "voice": voice,
        "rev": rev,
        "generatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "count": len(clips),
        "clips": clips,
    }
    text = json.dumps(payload, ensure_ascii=False, indent=2)
    tmp = MANIFEST_PATH.with_suffix(".json.tmp")
    tmp.write_text(text, encoding="utf-8")
    safe_replace(tmp, MANIFEST_PATH)


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    args = parse_args()
    vocab = load_vocab()
    plan = build_clip_plan(vocab, args.scope)
    if args.limit > 0:
        plan = plan[: args.limit]

    (AUDIO_DIR / "w").mkdir(parents=True, exist_ok=True)
    (AUDIO_DIR / "s").mkdir(parents=True, exist_ok=True)

    word_engine, sentence_engine, voice_label, rev = build_tts_engines(args, vocab)
    provider_label = "audio-cmn+sherpa-onnx" if args.model == "hybrid" else "sherpa-onnx"
    print(
        f"Engine ready: model={args.model} provider={provider_label} voice={voice_label} "
        f"sample_rate={sentence_engine.sample_rate} word_speed={args.word_speed} "
        f"sentence_speed={args.speed} scope={args.scope} clips={len(plan)}"
    )

    miss_cache_path = args.cache_dir / "audio-cmn" / "misses.json"
    miss_cache = load_miss_cache(miss_cache_path) if args.model == "hybrid" else set()
    tree_index = prefetch_audio_cmn(plan, args.cache_dir) if args.model == "hybrid" else None

    clips_map: dict[str, str] = {}
    if args.scope != "sample" and not args.force and MANIFEST_PATH.is_file():
        try:
            prev = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
            if prev.get("rev") == rev and isinstance(prev.get("clips"), dict):
                clips_map.update(prev["clips"])
        except Exception:
            pass

    synth_count = 0
    skipped = 0
    total_synth_time = 0.0
    total_bytes = 0
    sid = args.sid if args.model == "kokoro" else 0
    source_counts = {"human-hsk": 0, "human-syl": 0, "matcha-word": 0, "matcha-sent": 0}

    for idx, item in enumerate(plan, start=1):
        out_path = AUDIO_DIR / item["relPath"]
        text = item["text"]
        if not args.force and out_path.is_file() and out_path.stat().st_size > 512:
            clips_map[text] = item["relPath"]
            skipped += 1
            total_bytes += out_path.stat().st_size
            continue

        t0 = time.perf_counter()
        source_tag = "matcha-word" if item["kind"] == "word" else "matcha-sent"
        human = None
        if args.model == "hybrid" and item["kind"] == "word":
            human = fetch_human_word_mp3(
                text, item.get("pinyin", ""), args.cache_dir, miss_cache, tree_index=tree_index
            )

        if human is not None:
            human_src, source_tag = human
            normalize_mp3_file(human_src, out_path, bit_rate=64000)
        else:
            active_engine = word_engine if item["kind"] == "word" else sentence_engine
            clip_speed = args.word_speed if item["kind"] == "word" else args.speed
            audio = active_engine.generate(text, sid=sid, speed=clip_speed)
            wav = process_waveform(audio.samples, int(audio.sample_rate))
            encode_mp3(wav, int(audio.sample_rate), out_path, bit_rate=48000)

        size, dur, rms = validate_mp3(out_path)
        dt = time.perf_counter() - t0

        synth_count += 1
        source_counts[source_tag] = source_counts.get(source_tag, 0) + 1
        total_synth_time += dt
        total_bytes += size
        clips_map[text] = item["relPath"]

        if args.scope == "sample" or synth_count % 25 == 0 or idx == len(plan):
            print(
                f"[{idx}/{len(plan)}] {item['kind']:7s} {source_tag:11s} "
                f"{item['relPath']:18s} {dur:4.2f}s {size:6d}B rms={rms:.3f} "
                f"{dt*1000:5.0f}ms  {text}",
                flush=True,
            )

        if args.scope != "sample" and synth_count % 50 == 0:
            write_manifest(provider_label, voice_label, rev, clips_map)
            if args.model == "hybrid":
                save_miss_cache(miss_cache_path, miss_cache)

    write_manifest(provider_label, voice_label, rev, clips_map)
    if args.model == "hybrid":
        save_miss_cache(miss_cache_path, miss_cache)

    if synth_count > 0:
        cps = synth_count / max(total_synth_time, 1e-6)
        avg_bytes = total_bytes / max(synth_count + skipped, 1)
        eta_2538_min = (2538.0 / cps) / 60.0
        eta_4809_min = (4809.0 / cps) / 60.0
        mb_2538 = (2538.0 * avg_bytes) / (1024 * 1024)
        mb_4809 = (4809.0 * avg_bytes) / (1024 * 1024)
        print(
            f"\nSummary: generated={synth_count} skipped={skipped} "
            f"total_in_manifest={len(clips_map)} sources={source_counts} "
            f"speed={cps:.2f} clips/s avg_size={avg_bytes:.0f}B\n"
            f"Projected 2,538 clips: ~{eta_2538_min:.1f} min, ~{mb_2538:.1f} MB\n"
            f"Projected 4,809 clips: ~{eta_4809_min:.1f} min, ~{mb_4809:.1f} MB"
        )
    else:
        print(
            f"\nSummary: generated=0 skipped={skipped} total_in_manifest={len(clips_map)}"
        )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
