"""Turning what an engine says into a finished recording."""

import subprocess
from fractions import Fraction

import numpy as np
from scipy.signal import butter, lfilter, resample_poly, sosfiltfilt

RATE = 24000
LOUDNESS = -18.0  # LUFS: level with other speech on a phone
CEILING = 10 ** (-1.5 / 20)
KBPS = 40


def resize(wave: np.ndarray, rate: int, smaller: float) -> np.ndarray:
    """To our sample rate. `smaller` above 1 is a shorter throat: a child's voice, higher in pitch and in tone."""
    step = Fraction(RATE / (rate * smaller)).limit_denominator(480)
    return resample_poly(wave.astype(np.float64), step.numerator, step.denominator)


def biquad(kind: str, freq: float, q: float, gain: float = 0):
    w, a = 2 * np.pi * freq / RATE, 10 ** (gain / 40)
    c, s = np.cos(w), np.sin(w) / (2 * q)
    if kind == "high":
        b, d = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + s, -2 * c, 1 - s]
    else:
        r = 2 * np.sqrt(a) * s
        b = [a * ((a + 1) + (a - 1) * c + r), -2 * a * ((a - 1) + (a + 1) * c), a * ((a + 1) + (a - 1) * c - r)]
        d = [(a + 1) - (a - 1) * c + r, 2 * ((a - 1) - (a + 1) * c), (a + 1) - (a - 1) * c - r]
    return np.array(b) / d[0], np.array(d) / d[0]


def loudness(wave: np.ndarray) -> float:
    """As people hear it (ITU-R BS.1770), leaving out the gaps between words."""
    heard = lfilter(*biquad("high", 38.1, 0.5), lfilter(*biquad("shelf", 1681.97, 0.7072, 4.0), wave))
    size = int(0.4 * RATE)
    heard = np.pad(heard, (0, max(0, size - len(heard))))
    power = np.array([np.mean(heard[i : i + size] ** 2) for i in range(0, len(heard) - size + 1, size // 4)]) + 1e-12
    level = -0.691 + 10 * np.log10(power)
    if not (level > -70).any():
        return -70.0
    gate = -0.691 + 10 * np.log10(power[level > -70].mean()) - 10
    return float(-0.691 + 10 * np.log10(power[level > max(gate, -70)].mean()))


def levels(wave: np.ndarray) -> np.ndarray:
    """How loud each hundredth of a second is, in dB below the loudest."""
    n = RATE // 100
    frames = np.array([np.sqrt(np.mean(wave[i : i + n] ** 2)) for i in range(0, max(1, len(wave) - n), n)]) + 1e-9
    return 20 * np.log10(frames / frames.max())


def spoken(wave: np.ndarray) -> tuple[int, int]:
    """The first and last hundredths of a second with speech in them, not counting a stray click on its own at either end."""
    loud = np.where(levels(wave) > -42)[0]
    runs = np.split(loud, np.where(np.diff(loud) > 15)[0] + 1)
    while len(runs) > 1 and len(runs[0]) < 5:
        runs.pop(0)
    while len(runs) > 1 and len(runs[-1]) < 5:
        runs.pop()
    return int(runs[0][0]), int(runs[-1][-1]) + 1


def trim(wave: np.ndarray, before: float = 0.05, after: float = 0.14) -> np.ndarray:
    """Just the speech, with a breath either side."""
    first, last = spoken(wave)
    wave = wave[max(0, int((first / 100 - before) * RATE)) : int((last / 100 + after) * RATE)].copy()
    fade_in, fade_out = int(0.012 * RATE), int(0.05 * RATE)
    wave[:fade_in] *= np.linspace(0, 1, fade_in)
    wave[-fade_out:] *= np.linspace(1, 0, fade_out) ** 2
    return wave


def longest_gap(wave: np.ndarray) -> float:
    """Seconds of near-silence between words, where too many would sound as if it had stopped."""
    first, last = spoken(wave)
    longest = run = 0
    for quiet in levels(wave)[first:last] < -40:
        run = run + 1 if quiet else 0
        longest = max(longest, run)
    return longest / 100


def finish(wave: np.ndarray) -> np.ndarray:
    """No rumble, and the same loudness as every other recording."""
    wave = sosfiltfilt(butter(2, 65, "highpass", fs=RATE, output="sos"), wave)
    wave = wave * 10 ** ((LOUDNESS - loudness(wave)) / 20)
    # Round off the few peaks that would be too loud, and leave everything else exactly as it was.
    knee = CEILING * 0.7
    over = np.abs(wave) > knee
    wave[over] = np.sign(wave[over]) * (knee + (CEILING - knee) * np.tanh((np.abs(wave[over]) - knee) / (CEILING - knee)))
    return wave.astype(np.float32)


def save(wave: np.ndarray, path) -> None:
    command = ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "libmp3lame"]
    command += ["-b:a", f"{KBPS}k", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", str(path)]
    subprocess.run(command, input=wave.astype("<f4").tobytes(), check=True)


def load(path) -> np.ndarray:
    command = ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-"]
    return np.frombuffer(subprocess.run(command, capture_output=True, check=True).stdout, dtype="<f4")
