"""Listening back. A speech recogniser writes down what it hears, and that is compared with what should have been said."""

import json
import os
import unicodedata
from math import gcd

import librosa
import numpy as np
import onnx
from onnx import numpy_helper
from scipy.signal import resample_poly

from engines import MODELS, session

HEAR_RATE = 16000
MEL = librosa.filters.mel(sr=HEAR_RATE, n_fft=400, n_mels=80).astype(np.float32)
WINDOW = np.hanning(401)[:-1].astype(np.float32)


def at_16k(wave: np.ndarray, rate: int) -> np.ndarray:
    d = gcd(rate, HEAR_RATE)
    return resample_poly(wave, HEAR_RATE // d, rate // d).astype(np.float32)


def spectrogram(wave: np.ndarray) -> np.ndarray:
    wave = np.pad(np.pad(wave[: 30 * HEAR_RATE], (0, max(0, 30 * HEAR_RATE - len(wave)))), 200, mode="reflect")
    frames = np.lib.stride_tricks.sliding_window_view(wave, 400)[::160][:3000] * WINDOW
    level = np.log10(np.maximum(MEL @ (np.abs(np.fft.rfft(frames, axis=1)) ** 2).T, 1e-10))
    return ((np.maximum(level, level.max() - 8.0) + 4) / 4).astype(np.float32)[None]


def byte_table() -> dict:
    """How the recogniser's vocabulary spells bytes."""
    plain = [*range(33, 127), *range(161, 173), *range(174, 256)]
    rest = [b for b in range(256) if b not in plain]
    return {**{chr(b): b for b in plain}, **{chr(256 + i): b for i, b in enumerate(rest)}}


class Whisper:
    def __init__(self):
        folder = MODELS / "whisper"
        self.decoder = session(folder / "decoder_model_merged_quantized.onnx")
        self.words = {v: k for k, v in json.loads((folder / "vocab.json").read_text("utf8")).items()}
        self.bytes = byte_table()
        config = json.loads((folder / "generation_config.json").read_text("utf8"))
        self.start, self.stop = config["decoder_start_token_id"], config["eos_token_id"]
        self.langs = {k[2:-2]: v for k, v in config["lang_to_id"].items()}
        self.prompt = [config["task_to_id"]["transcribe"], config["no_timestamps_token_id"]]
        self.never = np.array(config["suppress_tokens"])
        self.memory = [i for i in self.decoder.get_inputs() if i.name.startswith("past_key_values")]
        self.results = [o.name for o in self.decoder.get_outputs()]
        self.path, self.ears = folder / "encoder_model_quantized.onnx", {}

    def ear(self, length: int):
        """It always listens to 30 seconds (1500 steps), and most lines are 4. Shorter ears are five times quicker."""
        if length not in self.ears:
            cut = self.path if length == 1500 else self.path.parent / f"encoder_{length}.onnx"
            if not cut.exists():
                model = onnx.load(str(self.path))
                for table in model.graph.initializer:
                    if list(table.dims)[:1] == [1500]:
                        table.CopyFrom(numpy_helper.from_array(numpy_helper.to_array(table)[:length].copy(), table.name))
                del model.graph.value_info[:]
                # Two of these scripts may be starting at once.
                half = cut.with_suffix(f".{os.getpid()}")
                onnx.save(model, str(half))
                half.replace(cut)
            self.ears[length] = session(cut)
        return self.ears[length]

    def step(self, tokens, heard, memory):
        feed = {
            "input_ids": np.array([tokens], dtype=np.int64),
            "encoder_hidden_states": heard,
            "use_cache_branch": np.array([memory is not None]),
        }
        for i in self.memory:
            feed[i.name] = memory[i.name] if memory else np.zeros((1, i.shape[1], 0, 64), dtype=np.float32)
        out = dict(zip(self.results, self.decoder.run(None, feed)))
        # What it heard doesn't change from word to word, so that part of its memory is kept from the first step.
        keep = lambda name: memory is not None and ".encoder." in name
        return out["logits"][0, -1], {
            i.name: memory[i.name] if keep(i.name) else out[i.name.replace("past_key_values", "present")] for i in self.memory
        }

    def hear(self, wave: np.ndarray, rate: int, lang: str, whole: bool = False) -> str:
        wave = at_16k(wave, rate)
        assert len(wave) < 29.5 * HEAR_RATE, "too long to hear in one go"
        length = 1500 if whole else next(n for n in (400, 750, 1500) if n / 50 > len(wave) / HEAR_RATE + 0.3)
        heard = self.ear(length).run(None, {"input_features": spectrogram(wave)[:, :, : 2 * length]})[0]
        tokens, memory, said = [self.start, self.langs[lang], *self.prompt], None, []
        while len(said) < 160:
            scores, memory = self.step(tokens, heard, memory)
            scores[self.never] = -np.inf
            if not said:
                scores[self.stop] = -np.inf
            best = int(scores.argmax())
            if best == self.stop:
                break
            said.append(best)
            tokens = [best]
        raw = bytes(self.bytes[c] for i in said if i in self.words for c in self.words[i] if c in self.bytes)
        return raw.decode("utf8", "replace").strip()


def letters(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).lower()
    return "".join(c for c in text if c.isalnum())


def mistakes(meant: str, heard: str) -> float:
    """The share of letters heard differently: 0 is every one right."""
    a, b = letters(meant), letters(heard)
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        previous, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            previous, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, previous + (x != y))
    return row[-1] / max(1, len(a))
