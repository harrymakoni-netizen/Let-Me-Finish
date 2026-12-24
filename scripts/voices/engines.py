"""The two voice engines. Both are small neural models that run on this computer: nothing is sent anywhere."""

import json
import os
import re
import struct
import unicodedata
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort

MODELS = Path(os.environ.get("LMF_VOICE_MODELS", Path(__file__).parent / "models"))
THREADS = int(os.environ.get("LMF_VOICE_THREADS", "2"))


def session(model) -> ort.InferenceSession:
    """From a file, or from a model already read."""
    options = ort.SessionOptions()
    options.intra_op_num_threads, options.inter_op_num_threads, options.log_severity_level = THREADS, 1, 3
    return ort.InferenceSession(model if isinstance(model, bytes) else str(model), options, providers=["CPUExecutionProvider"])


class Kokoro:
    """Kokoro-82M: English, Spanish, French, Italian and Portuguese. Reads phonemes."""

    rate = 24000
    LENGTHS = "/encoder/Clip_output_0"

    def __init__(self):
        # As published it takes one speed for the whole line. This lets each sound have its own.
        model = onnx.load(str(MODELS / "kokoro/model.onnx"))
        pace = next(i for i in model.graph.input if i.name == "speed")
        pace.type.tensor_type.shape.dim[0].dim_param = "sounds"
        # It also works out how long each sound lasts, in fortieths of a second, and keeps that to itself.
        model.graph.output.append(onnx.helper.make_tensor_value_info(self.LENGTHS, onnx.TensorProto.FLOAT, None))
        self.model = session(model.SerializeToString())
        tokens = json.loads((MODELS / "kokoro/tokenizer.json").read_text("utf8"))
        self.vocab = tokens.get("model", tokens).get("vocab", tokens)
        self.voices = {}

    def style(self, recipe: str) -> np.ndarray:
        """"bf_emma", or a mix such as "bf_lily*0.5+bf_alice*0.5"."""
        if recipe not in self.voices:
            parts = [part.partition("*") for part in recipe.split("+")]
            read = lambda name: np.fromfile(MODELS / f"kokoro/voices/{name}.bin", dtype=np.float32).reshape(-1, 1, 256)
            self.voices[recipe] = sum(read(name) * float(share or 1) for name, _, share in parts)
        return self.voices[recipe]

    def say(self, phonemes: str, voice: str, speed: float, lean: int = 0) -> np.ndarray:
        """Each voice has a slightly different manner for every length of line. `lean` borrows a neighbour's."""
        unknown = {c for c in phonemes if c not in self.vocab}
        if unknown - {"\u200d", "-", "¿", "¡"}:
            print(f"  no sound for {unknown} in {phonemes}")
        said = [c for c in phonemes if c in self.vocab]
        ids = [self.vocab[c] for c in said]
        assert 0 < len(ids) <= 500, f"{len(ids)} phonemes is too many to say in one go"
        # Only the words are slowed. Given a longer silence before or after them, it fills it: a grunt, or an extra "s".
        stops = len(said) - len("".join(said).rstrip(".!?…"))
        tokens, style, pace = (i.name for i in self.model.get_inputs())
        feed = {
            tokens: np.array([[0, *ids, 0]], dtype=np.int64),
            style: self.style(voice)[min(max(len(ids) + lean, 0), 509)].astype(np.float32),
            pace: np.array([1, *[speed] * (len(ids) - stops), *[6] * stops, 1], dtype=np.float32),
        }
        wave, lengths = (out.squeeze() for out in self.model.run(None, feed))
        ends = np.cumsum(lengths).astype(int) * (self.rate // 40)
        return self.breathe(wave, [(ends[i], ends[i + 2]) for i, c in enumerate(said[:-2]) if c in ".!?…" and said[i + 1] == " "])

    def breathe(self, wave: np.ndarray, places: list, pause: float = 0.36) -> np.ndarray:
        """A pause between sentences: left alone it often runs one straight into the next. `places` is where each full stop is."""
        step, fade = self.rate // 100, self.rate // 50
        loud = np.sqrt(np.mean(wave[: len(wave) // step * step].reshape(-1, step) ** 2, axis=1))
        quiet = loud < loud.max() / 100
        for start, end in reversed(places):
            first, last = max(0, start // step - 5), min(len(loud), end // step + 5)
            # In the middle of the longest silence there, or at the quietest moment if there is none.
            longest, run, middle = 0, 0, first + int(loud[first:last].argmin())
            for i in range(first, last):
                run = run + 1 if quiet[i] else 0
                if run > longest:
                    longest, middle = run, i - run // 2
            missing = int((pause - longest / 100) * self.rate)
            if missing <= 0:
                continue
            cut = middle * step + step // 2
            before, after = wave[:cut].copy(), wave[cut:].copy()
            before[-fade:] *= np.linspace(1, 0, len(before[-fade:]))
            after[:fade] *= np.linspace(0, 1, len(after[:fade]))
            wave = np.concatenate([before, np.zeros(missing, dtype=wave.dtype), after])
        return wave


class Supertonic:
    """Supertonic 3: German, and the voices Kokoro has too few of. Reads plain text, and every seed is another take."""

    STEPS = 10

    def __init__(self):
        folder = MODELS / "supertonic"
        names = ("duration_predictor", "text_encoder", "vector_estimator", "vocoder")
        self.duration, self.text, self.flow, self.vocoder = (session(folder / f"{n}.onnx") for n in names)
        config = json.loads((folder / "tts.json").read_text("utf8"))
        self.index = np.fromfile(folder / "unicode_indexer.bin", dtype=np.int32)
        raw = (folder / "voice.bin").read_bytes()
        shape, floats = struct.unpack("<6q", raw[:48]), np.frombuffer(raw[48:], dtype=np.float32)
        size = shape[0] * shape[1] * shape[2]
        self.timbre, self.rhythm = floats[:size].reshape(shape[:3]), floats[size:].reshape(shape[3:])
        self.rate = config["ae"]["sample_rate"]
        self.chunk = config["ae"]["base_chunk_size"] * config["ttl"]["chunk_compress_factor"]
        self.width = config["ttl"]["latent_dim"] * config["ttl"]["chunk_compress_factor"]

    @staticmethod
    def prepare(text: str, lang: str) -> str:
        text = unicodedata.normalize("NFKD", text)
        text = text.translate(str.maketrans({"–": "-", "—": "-", "“": '"', "”": '"', "„": '"', "«": '"', "»": '"', "‘": "'", "’": "'"}))
        text = re.sub(r"\s+", " ", text).strip()
        return f"<{lang}>{text if re.search(r'[.!?…]\W*$', text) else text + '.'}</{lang}>"

    def say(self, text: str, voice: int, lang: str, speed: float, seed: int) -> np.ndarray:
        ids = self.index[[ord(c) for c in self.prepare(text, lang)]].astype(np.int64)[None]
        words = {"text_ids": ids, "text_mask": np.ones((1, 1, ids.shape[1]), dtype=np.float32)}
        timbre, rhythm = self.timbre[voice : voice + 1].copy(), self.rhythm[voice : voice + 1].copy()
        samples = int(self.duration.run(None, {**words, "style_dp": rhythm})[0].max() / speed * self.rate)
        meaning = self.text.run(None, {**words, "style_ttl": timbre})[0]
        length = (samples + self.chunk - 1) // self.chunk
        x = np.random.default_rng(seed).standard_normal((1, self.width, length)).astype(np.float32)
        still = {
            "text_emb": meaning,
            "style_ttl": timbre,
            "text_mask": words["text_mask"],
            "latent_mask": np.ones((1, 1, length), dtype=np.float32),
            "total_step": np.array([self.STEPS], dtype=np.float32),
        }
        for step in range(self.STEPS):
            x = self.flow.run(None, {"noisy_latent": x, "current_step": np.array([step], dtype=np.float32), **still})[0]
        return self.vocoder.run(None, {"latent": x})[0].squeeze()[:samples]
