# The natural voices

Everything the app itself can say was spoken in advance and saved as a short MP3 in `public/voice/<accent>/`. The app plays those files; it never makes speech itself, and none of what is here is sent to anyone's browser.

The voices are computer-generated: nobody was recorded, and no real person's voice was copied. The app says so in Settings, and it should go on saying so.

## When a line changes

A recording is named after its exact words and the voice that says them. Change a word, in any language, and that line quietly uses the device's own voice until it has been recorded again. `npm test` fails and names the line.

```bash
npm install --no-save misaki-js@0.2.0       # how English words sound
pip install -r scripts/voices/requirements.txt
export LMF_VOICE_MODELS=/somewhere/models   # see below

node scripts/voices/lines.mjs work          # 1. write down every line
python scripts/voices/record.py work en-GB  # 2. record the accents you name
node scripts/voices/publish.mjs work        # 3. put them in the app
npm test
```

Keep the `work` folder and only lines that are new get recorded the next time. From nothing, all eight accents take about two hours on four ordinary processor cores.

**Listen to them.** Each recording is checked by a speech recogniser, which writes down what it hears; if a word is wrong, the line is said again, up to eight times (fourteen for German), and the best is kept. That catches swallowed and mangled words. It can't tell you whether a voice is warm, or puts the stress in the wrong place. `work/<accent>.log` has what was heard for every line, and `wrong` above 0.02 is worth a listen. Most of those are only spelling: it writes "420" for "four twenty".

## Who says what

`cast.json` gives each part a voice in each accent. The parts are in `src/lib/speech/clips.ts`, and each scene names the part its partner plays (`voice` in `src/lib/content/`).

- `voice` is one of the engine's own voices, or a mix of several (`bf_lily*0.5+bf_alice*0.5`).
- `smaller` above 1 makes a smaller person of it: the sound is sped up, which raises both the pitch and the resonance of the throat, after being spoken more slowly to make up for it. That is how a child's voice comes from an adult's.
- `speed` is how fast they talk. Everyone here takes their time.

## The models

None of these are in the repository. `LMF_VOICE_MODELS` needs three folders:

| Folder | What goes in it | Made by | Licence |
| --- | --- | --- | --- |
| `kokoro/` | `model.onnx` (the 8-bit version, `model_quantized.onnx`), `tokenizer.json` and `voices/*.bin`, from [onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) | [hexgrad](https://huggingface.co/hexgrad/Kokoro-82M) | Apache 2.0 |
| `supertonic/` | [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) as converted for [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx): `duration_predictor.onnx`, `text_encoder.onnx`, `vector_estimator.onnx`, `vocoder.onnx`, `tts.json`, `unicode_indexer.bin`, `voice.bin` | Supertone | OpenRAIL-M |
| `whisper/` | `encoder_model_quantized.onnx`, `decoder_model_merged_quantized.onnx`, `vocab.json` and `generation_config.json`, from [Xenova/whisper-small](https://huggingface.co/Xenova/whisper-small) | OpenAI | Apache 2.0 |

Kokoro speaks English, Spanish, Italian and most of the Portuguese and French parts. Supertonic speaks German, and a few parts in the others where Kokoro has too few voices to tell people apart.

Supertonic's licence comes with conditions that carry over to what it makes. Among them: say that the speech is computer-generated, and don't use it to harm or exploit children, to impersonate anyone, or to give medical advice. Nothing the app says should come near those, but have someone read the licence before launch. Changing the Supertonic parts in `cast.json` to Kokoro voices removes the question, everywhere but in German.

The French Kokoro voice was trained on the [SIWIS](https://datashare.ed.ac.uk/handle/10283/2353) recordings (CC BY 4.0). `espeak-ng` (GPL) and Whisper are only used while recording; nothing of theirs ships with the app.

A file is named after the words it says, and browsers keep it for 30 days. If you record a line again without changing
its words after the app has been published, people who have already heard it keep the old recording until then.
