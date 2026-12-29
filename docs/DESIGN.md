# HTML export and design lint

Phase 2 adds two visual adapters that stay outside `not-just-x`: HTML to PDF/PNG export with browser-computed checks, and a static design lint. Both use only Node 20+ and, for export or browser checks, a locally installed Chrome, Chromium, Edge, or Brave. No npm packages are required and no shell is involved.

## Export HTML to PDF or PNG

```text
node tools/render.mjs page.html --out page.pdf
node tools/render.mjs card.html --out card.png --width 1080 --height 1350
node tools/render.mjs card.html --out card.png --width 1080 --height 1350 --scale 2
node tools/render.mjs page.html --check --width 1200 --height 1600 --json
```

Options:

| Option | Meaning |
|---|---|
| `--out <file>` | Output path. `.pdf` and `.png` set the format automatically. Parent folders are created. |
| `--format pdf\|png` | Override format detection when the extension is unusual. |
| `--width`, `--height` | CSS viewport in pixels. Defaults are 1200 and 1600. PNG uses these as the screenshot frame. |
| `--scale` | Device scale factor for PNG. `--scale 2` doubles the pixel dimensions while keeping the CSS viewport. |
| `--check` | Run the browser checks without exporting. Can be combined with `--format pdf` to skip vertical overflow for flowing pages. |
| `--no-check` | Export only. The file is produced even if checks would fail. |
| `--browser <path>` | Explicit browser executable. `KIT_BROWSER` sets the same value. |
| `--json` | Print the structured result. |

Browser discovery checks the explicit path or `KIT_BROWSER` first, then common install paths for Chrome, Edge, Chromium, and Brave on Windows, macOS, and Linux, then `PATH` entries on Linux. If none is found, the command fails with a hint instead of downloading a browser.

Every export validates the written file: PDFs must start with `%PDF-`, and PNGs must have a valid signature with a readable IHDR size. Each run uses a temporary browser profile and removes it afterward.

### Browser checks

| Check | What it catches |
|---|---|
| `layout_overflow` | Horizontal content wider than the target viewport, and vertical content taller than a PNG frame. Vertical overflow is skipped for PDF because pages flow. |
| `clipped_text` | Text-bearing elements with `overflow: hidden` or `clip` where content is clipped. An ellipsis on a single line is treated as intentional. |
| `contrast` | Computed text color against the composited ancestor backgrounds, using WCAG 2.1 thresholds: 4.5:1 for normal text, 3:1 for large text (24px, or 18.66px and bold). Elements over an image or gradient background are skipped and counted as skipped. |
| `touch_targets` | Visible buttons, controls, role=button elements, tabbable elements, and non-inline links smaller than 44 by 44 CSS pixels. Inline links inside prose are skipped. |

The audit runs in a temporary copy of the HTML with a small inline script appended before `</body>` and local Content-Security-Policy meta tags removed in that copy only. It runs against screen media, waits for the page load and fonts, and does not change the source file. Checks use the configured viewport frame, not a full-page scroll height. A page with infinite animations or resources that never finish loading may need `--no-check`; PDF layout can still differ from screen layout because print media and page margins apply.

The command exits 1 when an export succeeds but a check fails, or when `--check` finds a failure. Use `--no-check` when a failing audit is expected and the file is still wanted.

## Static design lint

```text
node tools/design-lint.mjs page.html
node tools/design-lint.mjs page.html --strict
node tools/design-lint.mjs page.html --json
```

The lint reads `<style>` blocks, inline `style` attributes, and HTML structure. It does not use a browser, network, or `not-just-x`.

| Rule | Severity | Flags |
|---|---|---|
| `design-gradient` | warn | `linear-gradient`, `radial-gradient`, `conic-gradient`, and repeating variants anywhere a declaration accepts an image. |
| `design-default-font` | warn | A `font-family` stack with no distinctive family outside the common default set (`Inter`, `Roboto`, `Arial`, `system-ui`, `Segoe UI`, generic families, and similar). Stacks using `var(...)` are skipped. |
| `design-card-grid` | warn | A grid with three or more equal or responsive columns (`repeat(3, 1fr)`, `1fr 1fr 1fr`, `repeat(auto-fit, minmax(...))`). |
| `design-decoration` | warn | Soft shadows with blur of 32px or more, text-shadow blur of 8px or more, `backdrop-filter: blur(...)`, and empty elements whose class or id names a decoration such as `glow`, `blob`, or `sparkle`. |
| `design-contrast` | error | A rule or inline style that sets both a text color and a solid background color with contrast below 4.5:1, or 3:1 for large text. |
| `design-touch-target` | error | Interactive selectors or inline controls with an explicit width, height, min-width, or min-height below 44px. |

Errors fail the command. Warnings are advisory and fail only with `--strict`. The static lint resolves declarations inside one rule or inline style only; it cannot compute inheritance, cascade, or rendered geometry. Use the browser audit in `tools/render.mjs` for computed contrast, clipping, overflow, and actual touch-target sizes. Neither tool replaces manual accessibility review or real device testing.

## Shared HTML visual templates

`templates/html/` contains platform-neutral starting points in English and Indonesian for a social cover, carousel slide, pitch slide, and report. They use plain HTML and CSS, load no remote fonts or assets, carry no personal names, and pass both static design lint and the browser audit at their target sizes.

| Template | Size | Export |
|---|---|---|
| `social-cover.html` | 1080 x 1350 | PNG |
| `carousel-slide.html` | 1080 x 1350 | PNG per slide |
| `pitch-slide.html` | 1280 x 720 | PNG or PDF |
| `report.html` | A4 print | PDF |

English files sit directly in `templates/html/`; Indonesian files sit in `templates/html/id/`. Copy a template before editing, replace `[fill in: ...]` or `[isi: ...]` markers with sourced facts, and keep the source line. `templates/html/README.md` lists exact commands.

## Fixtures and tests

`tests/fixtures/design/` holds original fictional HTML fixtures with no external assets:

| Fixture | Purpose |
|---|---|
| `clean.html` | Passes static design lint and all browser checks. |
| `issues.html` | Triggers every static design rule, including contrast and small controls. |
| `overflow.html` | Triggers all four browser checks: horizontal and vertical overflow, clipped text, low contrast, and a small touch target. |

`tests/design.test.mjs` covers color and contrast math, CSS extraction, all static rules, thresholds, and CLI gates. `tests/render.test.mjs` covers browser discovery, audit findings, PNG and PDF output signatures and dimensions, and CLI exit behavior. Browser-backed tests skip when no Chromium-family browser is installed, so CI remains zero-dependency.
