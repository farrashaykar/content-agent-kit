# Video plan, credits, and HTML timeline

`tools/video.mjs` validates a video scene plan and generates a credit sheet for the assets used in scenes. `templates/video/html-timeline/` provides an optional 1280 x 720 HTML scene template that works with HyperFrames, another HTML-to-video capture flow, or a screen recorder. Nothing here is required at runtime, and no video, audio, or model weights are bundled.

## Commands

```text
node tools/video.mjs validate templates/video/video-plan.json
node tools/video.mjs validate video-plan.json --allow-share-alike --json
node tools/video.mjs credits templates/video/video-plan.json --format markdown --out CREDITS.md
node tools/video.mjs credits templates/video/video-plan.json --format text
```

`validate` exits 1 on any problem. `credits` validates first, then prints or writes the credit sheet for every asset used in a scene.

## Video plan manifest

`templates/video/video-plan.json` is a fictional example with two scenes and one licensed asset.

| Field | Rule |
|---|---|
| `schema` | Must be `1` |
| `title`, `language` | Non-empty title and a language code such as `en` or `id` |
| `format` | Optional, such as `vertical-9x16` |
| `scenes` | Non-empty array. Each scene needs a unique `id`, non-negative `startSec`, `endSec` after start, non-empty `visual`, optional `voiceover`, and optional `assets` array of asset ids. Scenes must be in order and must not overlap |
| `assets` | Asset metadata records. Required fields match `assets.json`: `id`, `source`, `author`, `license`, `license_code`, `license_url`, `url`, `page_url`, `date`; `title` is recommended. Licenses use the same conservative allowlist as `tools/assets.mjs` |
| `credits` | One entry per asset and placement: `asset_id`, `placement` (`description`, `end-card`, `on-screen`, or `caption`), and `text` |

Credit rules:

- Every asset referenced by a scene must have at least one credit entry. Unused assets in `assets` are allowed and omitted from the sheet.
- A credit must reference a known asset, use a valid placement, and appear only once per asset and placement.
- Credit text must include the author (unless the author is `Unknown`) and the license label, such as `CC BY 4.0`. Add the source URL from the manifest or the generated sheet.
- The default license allowlist is `cc0`, `pdm`, and `by`. `by-sa` requires `--allow-share-alike` for both `validate` and `credits`. Non-commercial, no-derivatives, and unknown licenses are always rejected.

Generate the asset metadata with `tools/assets.mjs` and keep the `page_url`, `license_url`, author, license, and date together. The validator checks metadata and credit text structure; it does not replace reading the source license.

## Credit sheet

`--format markdown` (default) writes a `# Credits: <title>` document with one section per used asset, every placement line, license URL, source page, and retrieval date. `--format text` prints one line per credit placement with the source page. `--json` returns the structured sheet instead.

```text
# Credits: Repair clinic explainer

## Repair table at the hall

- Photo: J. Rivera, "Repair table at the hall", CC BY 4.0, via Openverse (description)
- License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)
- Source: https://example.org/photos/repair-table
- Retrieved: 2026-12-29
```

## HTML timeline template

`templates/video/html-timeline/index.html` is a 1280 x 720 stage with three scenes in plain HTML, CSS, and a tiny script. Open `index.html` for scene 1 or `index.html?scene=2` and `?scene=3` for the others. The selected scene gets an `.active` class and the root element receives `data-scene` for deterministic capture. There is no timer, remote asset, remote font, library, or personal name in the template.

```text
node tools/design-lint.mjs templates/video/html-timeline/index.html --strict
node tools/render.mjs templates/video/html-timeline/index.html --check --width 1280 --height 720
node tools/render.mjs templates/video/html-timeline/index.html --out scene-01.png --width 1280 --height 720
```

Use it directly with HyperFrames or another capture tool, or copy the scene structure into your own renderer. Voiceover and timing are separate: keep neutral scripts in `templates/voiceover/`, keep audio and model files outside the repository, and record the plan and credits in the manifest.

## Privacy and limits

- The tools read JSON only and never download assets, render video, mix audio, or upload anything.
- Do not commit recordings, generated voice models, downloaded video, or unclear-license frames. `.gitignore` excludes common media and model files.
- The validator checks scene order, duration, asset references, license allowlist, and credit completeness. It cannot check whether the video matches the script, whether the credit is visible long enough, or whether a license has changed since retrieval.
- Platform safe zones, caption sizes, and duration limits vary. Review the rendered video on the target app before publishing.
- `tests/video.test.mjs` covers plan validation, license flags, credit generation, CLI output, and the HTML timeline template with design lint plus browser checks.
