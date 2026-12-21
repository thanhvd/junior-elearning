# Licences of the mock-test listening tracks

The MP3s under `public/content/mock-tests/v1/m*/listen-*.mp3` are made offline by `tools/mock-audio/make.mjs` from the scripts in this folder (openspec change `mt37-pack3`, design D2). Nothing here is used by the app at run time, and the tool is not a dependency of the app (`tools/mock-audio/package.json` has its own lockfile; its `node_modules/` is gitignored). Model weights download into `~/.cache/little-explorer-mock-audio`, never into the repo.

| Part | Version | Licence | Role |
|---|---|---|---|
| Kokoro-82M (`hexgrad/Kokoro-82M`) | revision `f3ff3571791e39611d31c381e3a41a3af07b4987` | Apache-2.0 | the speech model (base weights) |
| Kokoro-82M v1.0 ONNX (`onnx-community/Kokoro-82M-v1.0-ONNX`) | revision `1939ad2a8e416c0acfeecc08a694d14ef25f2231`, `model_quantized.onnx` (q8) | Apache-2.0 | the ONNX export that runs; pinned with `env.remotePathTemplate` in `make.mjs` |
| Voices `bf_emma`, `bm_george` | the `.bin` files bundled in kokoro-js 1.2.1; `make.mjs` stops when they differ from the pinned ONNX revision's `voices/` | Apache-2.0 | the two British voices |
| kokoro-js | 1.2.1 (exact) | Apache-2.0 | runs the model in Node |
| @huggingface/transformers | as locked in `tools/mock-audio/package-lock.json` | Apache-2.0 | ONNX runtime wrapper |
| phonemizer | as locked | Apache-2.0 | text → phonemes |
| espeak-ng (inside phonemizer, WebAssembly) | as locked | GPL-3.0 | tool only, run offline on the scripts; the GPL covers the program, not the speech it helps make |
| ffmpeg + LAME (on the authoring Mac) | system | LGPL/GPL | encoder only |
| Whisper tiny.en (`Xenova/whisper-tiny.en`, the copy in `public/models/`) | revision in `speaking-models.lock.json` | Apache-2.0 card, MIT weights | round-trip check only (WER), never feeds the content |

**Output.** The Kokoro-82M card puts no restriction on the audio it makes ("can be deployed anywhere from production environments to personal projects"). The scripts are templates over the fact registry (`../facts.json`) and the M1 task wording; no source recording, transcript or document from `docs/` is used.

**Training-data caveat (for the owner's rights sign-off at `mt37-release`).** The Kokoro-82M card says its training data is public-domain audio, audio under Apache/MIT licences, and **synthetic audio made with closed TTS services of large providers**. Those providers' terms bind whoever made that training audio, not the users of the model's output, and the card adds no output restriction; still, this is the one open question about the voices. If the owner does not accept it, the fallback is a recording by a family member: replace the MP3 file and keep the script, timing and `tracks.json` row (new sha256, voices, tool, licence).

**Manifest.** `tracks.json` has one row per MP3: path, sha256, duration, channels, sample rate, bit rate, max/mean volume, voices, tool, licence, scene version (asset id + sha256 prefix of the picture the track belongs to), script version (track id, script number + sha256 prefix of the script file), Whisper WER and reviewer (`null` until the owner listens: task 3.4). The build fails when a pack MP3 has no full row or the sha256 differs (`checkTracks` in `src/content/mock-tests/compile.ts`).
