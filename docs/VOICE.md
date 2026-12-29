# Voiceover tags and TTS converters

`tools/voice.mjs` checks a neutral voiceover script and converts it to formats for several text-to-speech engines. It uses Node 20+, no npm packages, no network calls, and no bundled voices, models, or recordings. Voice names and models come from the user's own account and stay outside the repository.

## Neutral tags

| Tag | Meaning | Validation |
|---|---|---|
| `[pause 0.5s]` or `[pause 500ms]` | Insert a pause | 50ms to 30000ms; standalone tag |
| `[emphasis]...[/emphasis]` | Moderate emphasis | Paired tag; nesting allowed |
| `[spell]...[/spell]` | Read letter by letter or as characters | Paired tag; nesting allowed |
| `[lang id]...[/lang]` or `[lang en-US]...[/lang]` | Switch language for the enclosed text | Language code like `id` or `en-US` |
| `[slow]...[/slow]` | Slower delivery | Paired tag |
| `[fast]...[/fast]` | Faster delivery | Paired tag |

Text outside tags is spoken as written. Unknown tags, unclosed or mismatched tags, arguments on tags that do not take them, invalid pause values, and invalid language codes fail with a line and column position. A `[fill in: ...]` marker is treated as an unknown tag so unresolved placeholders cannot slip into audio.

## Commands

```text
node tools/voice.mjs check templates/voiceover/example-script.md
node tools/voice.mjs convert templates/voiceover/example-script.md --engine ssml
node tools/voice.mjs convert templates/voiceover/example-script.md --engine azure --voice en-US-ExampleNeural --locale en-US --out script.ssml.xml
node tools/voice.mjs convert templates/voiceover/example-script.md --engine elevenlabs --out script.eleven.txt
node tools/voice.mjs convert templates/voiceover/example-script.md --engine openai --out script.openai.txt
node tools/voice.mjs convert templates/voiceover/example-script.md --engine ssml --json
node tools/voice.mjs engines
```

`check` validates the tags and reports words, characters, pauses, total pause time, and inline tag counts. `convert` prints the converted text to stdout, or writes it with `--out`. Warnings go to stderr or the JSON `warnings` field. The example script lives at `templates/voiceover/example-script.md`.

## Engines

| Engine | Output | Notes |
|---|---|---|
| `ssml` | Generic SSML `<speak>...</speak>` | XML text is escaped. Pause becomes `<break time="Nms"/>`, emphasis `<emphasis level="moderate">`, spell `<say-as interpret-as="characters">`, language `<lang xml:lang="...">`, slow and fast `<prosody rate="slow\|fast">`. No voice is embedded. |
| `azure` | Full Azure Speech SSML with `<speak version="1.0" xmlns="..." xml:lang="..."><voice name="...">` | Requires `--voice <name>` from the user's own Azure Speech account. `--locale` defaults to `en-US`; set it to match the voice, such as `id-ID`. The voice and locale strings are escaped. |
| `elevenlabs` | Plain text with `<break time="0.5s" />` tags | Pauses become break tags. Inline tags are unwrapped to their text and listed in warnings. Break support depends on the ElevenLabs model and voice settings; check the rendered audio. |
| `openai` | Plain text | Pauses become line breaks, and inline tags are unwrapped to text. Warnings list what was simplified. OpenAI TTS reads the plain text; it does not use SSML. |

Engine labels describe the text format, not a bundled model. The kit does not call any TTS service and does not choose a voice for you. Use only voice models, clones, and recordings that you have the right to use.

## Privacy and limits

- Never commit voice recordings, model weights, voice-clone samples, API keys, or personal recordings to this repository. Pass voice names at the command line and keep provider credentials in your own environment.
- `check` validates tag structure and counts, not audio quality, pronunciation, or timing. Listen to the rendered audio before publishing.
- SSML is not one universal dialect. Generic SSML is accepted by many engines, but provider-specific tags, voices, and break limits vary. The Azure wrapper is a starting document; verify with your region and voice.
- `[spell]` and language switching are converted where the target format supports them. ElevenLabs and OpenAI outputs unwrap them and warn, because those text interfaces do not carry the same markup.
- `tests/voiceover.test.mjs` covers parsing, nested tags, escaping, all four converters, warnings, the CLI, and the example template. No network or credentials are used.
