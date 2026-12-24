"""
Records every line in the accents named, listening back to each one.

    python scripts/voices/record.py <folder> en-GB fr-FR ...

Reads <folder>/<accent>.json (made by lines.mjs). Leaves an MP3 for each line in
<folder>/<accent>/, and a note of how it went in <folder>/<accent>.log. Lines
already recorded are skipped, so it can be stopped and started again. To share
the work out, start one with LMF_VOICE_SHARE=1/3, one with 2/3 and one with 3/3.

A line is said again, a little differently, until the recogniser hears every
word of it, and the best attempt is kept. The log shows any it still isn't sure
of: look through those by eye, and listen to them.
"""

import json
import os
import re
import sys
from pathlib import Path

import numpy as np

import sound
from engines import Kokoro, Supertonic
from listen import Whisper, letters, mistakes

CAST = json.loads((Path(__file__).parent / "cast.json").read_text("utf8"))
# What the phonemiser calls each accent. English arrives with its phonemes already worked out.
ESPEAK = {"es-ES": "es", "es-419": "es-419", "fr-FR": "fr-fr", "pt-BR": "pt-br", "it-IT": "it"}
# Kokoro says a line the same way every time, so another take is a little faster or slower, or in a neighbouring manner.
KOKORO_TAKES = ((1, 0), (1.06, 0), (1, 8), (1.12, 0), (0.94, 0), (1, 20), (0.97, 35), (1.04, -6))
SUPERTONIC_TAKES = 14
LONGEST, PAUSE = 190, 0.34


class Studio:
    def __init__(self):
        self.engines, self.phonemisers, self.ears = {}, {}, Whisper()

    def engine(self, kind):
        if kind not in self.engines:
            self.engines[kind] = kind()
        return self.engines[kind]

    def phonemes(self, accent: str, text: str) -> str:
        if accent not in self.phonemisers:
            import espeakng_loader
            from phonemizer.backend.espeak.wrapper import EspeakWrapper

            EspeakWrapper.set_library(espeakng_loader.get_library_path())
            EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
            from misaki.espeak import EspeakG2P

            self.phonemisers[accent] = EspeakG2P(ESPEAK[accent])
        said = self.phonemisers[accent](text)
        return said if isinstance(said, str) else said[0]

    def takes(self, accent: str, part: dict, text: str, phonemes: str | None):
        """Attempts at saying it, the likeliest first."""
        smaller, speed = part.get("smaller", 1), part["speed"] / part.get("smaller", 1)
        if part.get("engine") == "supertonic":
            engine = self.engine(Supertonic)
            for seed in range(SUPERTONIC_TAKES):
                yield sound.resize(engine.say(text, part["voice"], accent[:2], speed, seed), engine.rate, smaller)
        else:
            engine = self.engine(Kokoro)
            phonemes = phonemes or self.phonemes(accent, text)
            for pace, lean in KOKORO_TAKES:
                yield sound.resize(engine.say(phonemes, part["voice"], speed * pace, lean), engine.rate, smaller)

    def best(self, accent: str, part: dict, text: str, phonemes: str | None) -> dict:
        best, transcripts = None, []
        for number, take in enumerate(self.takes(accent, part, text, phonemes)):
            wave = sound.finish(sound.trim(take))
            heard = self.ears.hear(wave, sound.RATE, accent[:2])
            wrong = mistakes(text, heard)
            if wrong and number == 0:
                # Whisper hears a little better with its full thirty seconds, most of it silence.
                again = self.ears.hear(wave, sound.RATE, accent[:2], whole=True)
                if mistakes(text, again) < wrong:
                    heard, wrong = again, mistakes(text, again)
            pace, gap = len(text) / (len(wave) / sound.RATE), sound.longest_gap(wave)
            # Rushed, dragged out or stopping dead counts against a take as much as a wrong word.
            stops = re.search(r"[.,;:!?…]\W*\s", text)
            odd = (pace > 24) + (pace < 6 and len(text) > 20) + (gap > (0.95 if stops else 0.35))
            result = {"wave": wave, "heard": heard, "wrong": wrong, "odd": odd, "take": number, "gap": gap}
            if best is None or (wrong + odd * 0.1) < (best["wrong"] + best["odd"] * 0.1) - 1e-6:
                best = result
            # One letter out can be an "s" that shouldn't be there, so only every letter right will do...
            if not wrong and not odd:
                break
            # ...unless it is only how the recogniser spells it: "420" for "four twenty", or a name of its own.
            transcripts.append(letters(heard))
            if not odd and (any(c.isdigit() for c in heard) or transcripts.count(transcripts[-1]) == 3):
                break
        return best


def breaths(text: str, phonemes: str | None):
    """A long line in sentences or pairs of them: the engines hurry when given too much at once."""
    if len(text) <= LONGEST:
        return [(text, phonemes)]
    ends = r"(?<=[.!?…:])[”\"’»]*\s+"
    texts, sounds = re.split(ends, text), re.split(ends, phonemes) if phonemes else None
    if sounds and len(sounds) != len(texts):
        raise ValueError(f"The phonemes don't fall into the same sentences: {text}")
    groups = []
    for i, sentence in enumerate(texts):
        spoken = sounds[i] if sounds else None
        if groups and len(groups[-1][0]) + len(sentence) < LONGEST * 0.75:
            before, before_spoken = groups[-1]
            groups[-1] = (f"{before} {sentence}", f"{before_spoken} {spoken}" if spoken else None)
        else:
            groups.append((sentence, spoken))
    return groups


def main():
    folder, accents = Path(sys.argv[1]), sys.argv[2:]
    share, shares = map(int, os.environ.get("LMF_VOICE_SHARE", "1/1").split("/"))
    studio = Studio()
    for accent in accents:
        cast = CAST[accent] if isinstance(CAST[accent], dict) else CAST[CAST[accent]]
        lines = json.loads((folder / f"{accent}.json").read_text("utf8"))
        log, out = folder / f"{accent}.log", folder / accent
        out.mkdir(exist_ok=True)
        done = {json.loads(row)["id"] for row in log.read_text("utf8").splitlines()} if log.exists() else set()
        for line in lines[share - 1 :: shares]:
            if line["id"] in done:
                continue
            part = cast[line["role"]]
            text = re.sub(r"\s+", " ", line["text"])
            pieces = [studio.best(accent, part, *piece) for piece in breaths(text, line.get("phonemes"))]
            pause = np.zeros(int(PAUSE * sound.RATE), dtype=np.float32)
            wave = np.concatenate([x for piece in pieces for x in (piece["wave"], pause)][:-1])
            sound.save(wave, out / f"{line['id']}.mp3")
            note = {
                "id": line["id"],
                "role": line["role"],
                "text": text,
                "heard": " ".join(p["heard"] for p in pieces),
                "wrong": round(max(p["wrong"] for p in pieces), 3),
                "odd": sum(p["odd"] for p in pieces),
                "takes": [p["take"] for p in pieces],
                "gap": round(max(p["gap"] for p in pieces), 2),
                "seconds": round(len(wave) / sound.RATE, 2),
                "loudness": round(sound.loudness(wave), 1),
            }
            with log.open("a", encoding="utf8") as f:
                f.write(json.dumps(note, ensure_ascii=False) + "\n")
        print(f"{accent}: finished", flush=True)


if __name__ == "__main__":
    main()
