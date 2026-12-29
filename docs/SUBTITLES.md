# Subtitle checks and conversion

`tools/subtitles.mjs` checks SRT and WebVTT captions for timing, line length, and reading speed, and converts between the two formats. It uses Node 20+ and no npm packages, so it runs the same on Windows, macOS, and Linux.

## Commands

```text
node tools/subtitles.mjs check captions.srt
node tools/subtitles.mjs check captions.vtt --json
node tools/subtitles.mjs check captions.srt --max-cps 15 --max-line-chars 38 --strict
node tools/subtitles.mjs convert captions.srt --to vtt --out captions.vtt
node tools/subtitles.mjs convert captions.vtt --to srt --out captions.srt
```

`convert` defaults to the other format when `--to` is omitted. Without `--out`, it prints the converted file to stdout.

## Default limits

The defaults follow the subtitle notes in the social format reference for vertical video:

| Threshold | Default | Meaning |
|---|---|---|
| Lines per cue | 2 | More than two lines fails |
| Characters per line | 42 | Counted in Unicode code points after removing markup tags and trimming |
| Reading speed | 17 characters per second | Visible text characters including spaces, divided by cue duration; line breaks count as one space |
| Minimum cue duration | 1 second | Shorter cues fail |

Override each limit with `--max-lines`, `--max-line-chars`, `--max-cps`, and `--min-duration`. JSON output includes the active thresholds and measured stats such as maximum lines, maximum line length, maximum CPS, total characters, words, and last end time.

## Rules

| Rule | Severity | Fails when |
|---|---|---|
| `timing_order` | error | A cue's end time is not after its start time |
| `negative_time` | error | A start time is negative |
| `min_duration` | error | A cue lasts less than the minimum |
| `overlap` | error | A cue starts before the previous cue ends |
| `cue_order` | error | Cues are not in start-time order |
| `max_lines` | error | A cue has more lines than allowed |
| `max_line_chars` | error | Any line exceeds the character limit |
| `reading_speed` | error | Visible characters per second exceed the limit |
| `empty`, `empty_text` | error | There are no cues or a cue has no visible text |
| `number_unit_split` | warn | A line ends with a number or currency symbol and the next line starts with a unit such as `kg`, `%`, `juta`, `million`, or `dollars` |

Errors always fail. Warnings pass by default and fail with `--strict`. Markup such as `<b>`, `<i>`, `<c>`, or `{\an8}` is removed before counting line length and reading speed. Cue text is preserved as written.

## Parsing and conversion

- SRT blocks accept `HH:MM:SS,mmm --> HH:MM:SS,mmm` timestamps, with an optional numeric cue index.
- WebVTT requires a `WEBVTT` header, skips `NOTE`, `STYLE`, and `REGION` blocks, accepts optional cue identifiers and cue settings after the end time, and accepts `MM:SS.mmm` or `HH:MM:SS.mmm`.
- Conversion writes SRT with comma timestamps and numeric indices, and WebVTT with `WEBVTT`, dot timestamps, numeric cue identifiers, and any parsed VTT cue settings.
- Conversion changes only the container format. It does not retime, rewrap, translate, or burn subtitles into video.

## Fixtures and tests

`tests/fixtures/subtitles/` contains a passing SRT, a fixture that triggers every error and the number-unit warning, and a warning-only SRT. `tests/subtitles.test.mjs` covers parsing, conversion, thresholds, every rule, strict mode, JSON output, and invalid input.

## Limits

- The checker cannot tell whether captions match the audio. Listen and spot-check sync before publishing.
- Reading speed counts characters, not words or language complexity. It is a mechanical limit, not a guarantee of comprehension.
- Line-break guidance cannot detect every split name or phrase. It only warns about a number at the end of a line followed by a unit on the next line.
- Platform limits change. Adjust flags for the target platform when its published limits differ from the defaults.
