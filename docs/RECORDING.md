# Teleprompter and voice project manifest

`tools/recording.mjs` turns a neutral voiceover script into plain teleprompter text and validates a voice project manifest that records intent, consent, and external file references. It does not read or write audio, train a model, or bundle recordings, voice models, or model weights.

## Teleprompter

```text
node tools/recording.mjs teleprompter templates/voiceover/example-script.md
node tools/recording.mjs teleprompter templates/voiceover/example-script.md --wpm 130 --out prompter.txt
node tools/recording.mjs teleprompter templates/voiceover/example-script.md --json
```

The output keeps spoken text, removes inline tags such as `[emphasis]`, and turns every `[pause ...]` into a blank line for a natural breath. It also reports words, characters, pauses, pause time, and an estimated duration:

```text
estimated seconds = words / wpm * 60 + pauseMs / 1000
```

The default `--wpm` is 145. Set it to the measured pace of the speaker or language. The estimate is a planning aid, not a claimed runtime. Measure real audio before publishing a duration.

## Voice project manifest

`templates/voiceover/voice-project.json` is a fictional example. Copy it outside the repository or edit it for your own project.

```json
{
  "schema": 1,
  "project": "Repair clinic voiceover",
  "language": "en",
  "script": "templates/voiceover/example-script.md",
  "voice": {
    "mode": "licensed-api",
    "provider": "azure",
    "name": "en-US-ExampleNeural",
    "consent": "Account terms and script approval on file."
  },
  "recordings": [
    {
      "id": "take-01",
      "file": "recordings/repair-clinic-take-01.wav",
      "durationSec": 28.4,
      "date": "2026-12-29",
      "speaker": "narrator",
      "consent": true,
      "notes": "Keep the audio file outside the repository."
    }
  ],
  "training": {
    "enabled": false,
    "consent": false,
    "samples": [],
    "output_model": null
  }
}
```

```text
node tools/recording.mjs check templates/voiceover/voice-project.json
node tools/recording.mjs check voice-project.json --json
```

| Field | Rule |
|---|---|
| `schema` | Must be `1` |
| `project` | Non-empty name |
| `language` | Language code such as `en` or `id-ID` |
| `script` | Relative path without `..`, absolute roots, or URLs; usually a neutral voiceover script |
| `voice.mode` | `licensed-api`, `user-supplied-model`, or `human-recording` |
| `voice.provider`, `voice.name` | Non-empty provider and voice or speaker name |
| `voice.model_ref` | Required for `user-supplied-model`; a reference to your model, never weights in this repository |
| `voice.consent` | Required for `user-supplied-model`; `true` or a non-empty description of the consent on file |
| `recordings` | Optional array of metadata records. Each needs a unique `id`, a relative audio path (`.wav`, `.mp3`, `.m4a`, `.flac`, `.ogg`), positive `durationSec`, `date` as `YYYY-MM-DD`, a `speaker`, and `consent: true` |
| `training.enabled` | Boolean |
| `training.consent` | Must be `true` when training is enabled |
| `training.samples` | Recording ids; non-empty and all known when training is enabled |
| `training.output_model` | Relative model path; required when training is enabled. Weights stay outside the repository |

When `training.enabled` is true, the manifest must use `voice.mode: "user-supplied-model"`, have training consent, list valid recording samples, and name an output model path outside version control. This is an interface and validation boundary, not a training implementation. Run any training pipeline in a private environment with your own data rights, access controls, and retention rules.

## Privacy boundary

- The validator reads only the JSON manifest. It never opens the script, audio file, or model path, and never executes training or synthesis.
- Do not put voice recordings, reference samples, clone audio, model weights, or personal speaker data in the repository. `.gitignore` excludes common audio, video, and model formats plus `recordings/` and `models/`.
- Use only voices, recordings, and models you have the right to use. Cloning or training a person's voice needs their informed consent and a record of that consent.
- `tests/recording.test.mjs` covers teleprompter output, duration estimation, consent rules, path checks, training rules, and the CLI. No audio files are needed.

## Limits

- The manifest is documentation plus deterministic validation. It cannot verify that a consent document exists, that a speaker is who they claim, or that a model license covers your use.
- Teleprompter text does not add punctuation or fix pronunciation. Adjust the script and test with the actual speaker or engine.
- Duration estimates vary with language, pauses, editing, and voice style. Re-measure after recording.
