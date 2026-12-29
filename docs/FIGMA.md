# Figma handoff

`tools/figma.mjs` turns a JSON frame spec into a self-contained Figma Plugin API script. The script creates one editable frame per spec entry, with named text and rectangle layers, solid fills, positions, and font loading. The tool makes no network calls and stores no credentials. Creating the file and running the script happen in the user's own Figma account through the official Figma MCP server.

Figma's REST file endpoints are read-focused for personal plans and do not provide a general endpoint to create a file and write arbitrary layers. The official Figma MCP server provides `create_new_file` and `use_figma`, authenticated with the user's own account, so the kit generates the Plugin API script and leaves account access to the host's official Figma integration.

## Workflow

1. Copy `templates/figma/example-frames.json` or write your own frame spec. Replace every `[fill in: ...]` marker with sourced text. Use no personal data you do not have permission to put in Figma.
2. Validate and build the script:

```text
node tools/figma.mjs validate frames.json
node tools/figma.mjs build frames.json --out build-figma.js
node tools/figma.mjs build frames.json --json
```

3. In an agent or client connected to the official Figma MCP server, confirm the user wants a new file, call `create_new_file` for a blank Design file, then call `use_figma` in that file session with the contents of `build-figma.js`.
4. The script returns `{ frames, notes }`. Each frame is a real editable Frame with Text and Rectangle layers, not a flattened image. `notes` lists any font that was unavailable and replaced with Inter Bold or Regular.
5. If a preview is needed for review, render the HTML source with `tools/render.mjs` or export preview images from Figma. Keep the PNG/PDF preview separate from the editable Figma file.

Creating or editing a Figma file is an external side effect. Run `create_new_file` and `use_figma` only after the user approves that file and account action. The kit never calls Figma itself and never asks for a token in repository files.

## Frame spec

```json
{
  "schema": 1,
  "name": "Campaign frames example",
  "frames": [
    {
      "name": "Social cover",
      "width": 1080,
      "height": 1350,
      "background": "#f1eadc",
      "layers": [
        { "type": "text", "name": "Kicker", "x": 88, "y": 96, "width": 904, "text": "Campaign name", "fontFamily": "Georgia", "fontStyle": "Bold", "fontSize": 26, "letterSpacing": 2, "color": "#4c463f" },
        { "type": "rect", "name": "Accent rule", "x": 88, "y": 160, "width": 160, "height": 12, "fill": "#b45309" }
      ]
    }
  ]
}
```

| Field | Required | Notes |
|---|---|---|
| `schema` | yes | Must be `1` |
| `name` | no | Page name; defaults to `content-agent-kit frames` |
| `frames` | yes | Non-empty array; frame names must be unique |
| `frame.name` | yes | Layer frame name in Figma |
| `frame.width`, `frame.height` | yes | Positive numbers in CSS pixels |
| `frame.x`, `frame.y` | no | Frame position. Missing values place frames in one horizontal row with 120px gaps |
| `frame.background` | no | `#rgb` or `#rrggbb`; defaults to white |
| `frame.layers` | yes | Array of `text` and `rect` layers, drawn in order |
| `layer.type` | yes | `text` or `rect` |
| `layer.name` | no | Layer name; defaults to `Text N` or `Rectangle N` |
| `layer.x`, `layer.y`, `layer.width` | yes | Position and width; positive width |
| `rect.height`, `rect.fill` | yes | Positive height and `#rgb` or `#rrggbb` fill |
| `rect.radius`, `rect.opacity` | no | Non-negative corner radius, opacity from 0 to 1 |
| `text.text` | yes | Non-empty string |
| `text.fontFamily`, `text.fontStyle` | no | Default `Inter` and `Regular` |
| `text.fontSize`, `text.lineHeight` | no | Positive numbers; default 24 and 1.3 |
| `text.letterSpacing` | no | Number in pixels; default 0 |
| `text.align` | no | `LEFT`, `CENTER`, `RIGHT`, or `JUSTIFIED`; default `LEFT` |
| `text.color` | no | `#rgb` or `#rrggbb`; default `#111111` |

Colors are normalized to lowercase six-digit hex. Text layers use auto height at the given width. Font loading tries the requested family and style first; if Figma cannot load it, the script loads Inter Bold or Regular and records a note.

## Generated script

The script is plain JavaScript with no imports, no `fetch`, and no external calls. It uses only the Figma Plugin API:

- `figma.currentPage`, `page.name = spec.name`
- `figma.createFrame()`, `frame.resize()`, `frame.fills`, `frame.clipsContent`
- `figma.createText()`, `figma.loadFontAsync()`, `textAutoResize`, line height, letter spacing, alignment
- `figma.createRectangle()`, fills, corner radius

`tests/figma.test.mjs` executes the generated script against a fake `figma` object in Node, checks created frames, text, rectangles, fills, positions, and font fallback, and checks the CLI. No Figma account or network access is used in tests.

## Limits

- The adapter is one-way: it creates layers from a spec. It does not read existing Figma files, sync changes back, or merge into an existing frame.
- Only frames, text, and rectangles are generated. Components, auto-layout, vectors, images, and variables are not part of this first adapter.
- Re-running the script in the same file creates another set of frames with the same names; run it in a fresh file or remove old frames first.
- Figma MCP availability, seats, and rate limits depend on the user's Figma plan and the host client. The kit does not bypass them.
- Fonts available in Figma vary by account and plan. Always check `notes` after running and review the rendered result in Figma.
