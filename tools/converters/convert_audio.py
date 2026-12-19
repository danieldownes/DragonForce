"""Decode the three ADPCM mission cues to PCM WAV using only Python's standard library."""

import argparse
from array import array
from pathlib import Path
import struct
import sys

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "assets/original/sounds"
OUTPUT = ROOT / "assets/converted/sounds"
CUES = ("engine_startup.wav", "e1.wav", "win_game.wav")

MS_ADAPT = (230, 230, 230, 230, 307, 409, 512, 614, 768, 614, 512, 409, 307, 230, 230, 230)
IMA_ADAPT = (-1, -1, -1, -1, 2, 4, 6, 8)
IMA_STEPS = (
    7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45,
    50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230,
    253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
    1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024,
    3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493,
    10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623,
    27086, 29794, 32767,
)


def clamp16(value):
    return max(-32768, min(32767, value))


def microsoft_block(block, channels, coefficients):
    # Two history frames, newest first in the header. Each following byte
    # contains consecutive mono samples or one left/right stereo pair.
    predictors = [coefficients[i] for i in block[:channels]]
    delta = list(struct.unpack_from(f"<{channels}H", block, channels))
    latest = list(struct.unpack_from(f"<{channels}h", block, 3 * channels))
    older = list(struct.unpack_from(f"<{channels}h", block, 5 * channels))
    yield from older
    yield from latest
    for byte in block[7 * channels:]:
        for channel, code in ((0, byte >> 4), (channels - 1, byte & 15)):
            a, b = predictors[channel]
            estimate = int((a * latest[channel] + b * older[channel]) / 256)
            error = code if code < 8 else code - 16
            sample = clamp16(estimate + error * delta[channel])
            delta[channel] = max(16, MS_ADAPT[code] * delta[channel] // 256)
            older[channel], latest[channel] = latest[channel], sample
            yield sample


def ima_block(block, channels):
    # IMA WAV packs runs of eight samples per channel, low nibble first.
    current, indices = map(list, zip(*struct.iter_unpack("<hBx", block[:4 * channels])))
    yield from current
    for group in range(4 * channels, len(block), 4 * channels):
        for n in range(8):
            for ch in range(channels):
                byte = block[group + 4 * ch + n // 2]
                code = byte >> 4 if n % 2 else byte & 15
                step = IMA_STEPS[indices[ch]]
                # Round each contribution down separately, as the IMA decoder does.
                diff = step >> 3
                if code & 1:
                    diff += step >> 2
                if code & 2:
                    diff += step >> 1
                if code & 4:
                    diff += step
                current[ch] = clamp16(current[ch] + (-diff if code & 8 else diff))
                indices[ch] = max(0, min(88, indices[ch] + IMA_ADAPT[code & 7]))
                yield current[ch]


def convert(raw):
    if raw[:4] != b"RIFF" or raw[8:12] != b"WAVE":
        raise ValueError("Expected a RIFF WAVE file")
    chunks = {}
    offset = 12
    while offset + 8 <= len(raw):
        tag, length = struct.unpack_from("<4sI", raw, offset)
        chunks[tag] = raw[offset + 8:offset + 8 + length]
        offset += 8 + length + (length & 1)
    fmt = chunks[b"fmt "]
    codec, channels, rate, _, size, bits, _, frames = struct.unpack_from("<HHIIHHHH", fmt)
    data = chunks[b"data"]
    if (codec not in (2, 17) or channels not in (1, 2) or bits != 4
            or size <= 7 * channels or len(data) % size):
        raise ValueError("Expected complete Microsoft or IMA ADPCM blocks")
    if codec == 2:
        coefficients = list(struct.iter_unpack("<hh", fmt[22:]))
    pcm = array("h")
    for start in range(0, len(data), size):
        block = data[start:start + size]
        pcm.extend(microsoft_block(block, channels, coefficients) if codec == 2
                   else ima_block(block, channels))
    # The last compressed block contains padding. The fact chunk gives the
    # original frame count, including both channels in a stereo frame.
    count, = struct.unpack_from("<I", chunks[b"fact"])
    if len(pcm) != len(data) // size * frames * channels or not 0 <= len(pcm) // channels - count < frames:
        raise ValueError("Incorrect sample count")
    del pcm[channels * count:]
    if sys.byteorder == "big":
        pcm.byteswap()
    byte_rate = 2 * channels * rate
    header = struct.pack("<4sIHHIIHH", b"fmt ", 16, 1, channels, rate, byte_rate, 2 * channels, 16)
    body = b"WAVE" + header + struct.pack("<4sI", b"data", 2 * len(pcm)) + pcm.tobytes()
    # Preserve the embedded author and copyright credits in e1.wav.
    info = chunks.get(b"LIST", b"")
    if info.startswith(b"INFO"):
        body += struct.pack("<4sI", b"LIST", len(info)) + info + bytes(len(info) & 1)
    return b"RIFF" + struct.pack("<I", len(body)) + body


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare without writing")
    args = parser.parse_args()
    for name in CUES:
        wav = convert((SOURCE / name).read_bytes())
        path = OUTPUT / name
        if args.check:
            if not path.is_file() or path.read_bytes() != wav:
                raise SystemExit(f"Missing or stale PCM sample: {name}")
        else:
            OUTPUT.mkdir(parents=True, exist_ok=True)
            path.write_bytes(wav)
        print(name, len(wav), "bytes")
