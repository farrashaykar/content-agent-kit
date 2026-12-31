# Static documentation site

`tools/docs-site.mjs` builds a static HTML documentation site from `docs/` with no dependencies, no browser, no network, and no client-side scripts. It renders every Markdown file under `docs/`, copies assets under `docs/assets/`, and writes plain HTML and inline CSS.

## Build

```text
node tools/docs-site.mjs build
node tools/docs-site.mjs build --out docs/_site --json
node tools/docs-site.mjs build --out /tmp/kit-docs --force
```

- Default output is `docs/_site`, which is ignored by Git.
- `--json` prints `{ ok, out, pages, assets, title }`.
- An existing output directory is replaced only if it contains the `.kit-docs-site` marker or `--force` is passed. The generator refuses to write into the repository root or directly into `docs/`.
- The build is idempotent: stale files in a generated output directory are removed on rebuild.

## Pages and links

- `docs/README.md` becomes `index.html`.
- `docs/id/README.md` becomes `id/index.html`; other files keep their relative path with `.md` changed to `.html`.
- Sidebar navigation lists English pages and the Indonesian guide with the active page marked.
- Links between files inside `docs/` are rewritten to relative `.html` links.
- Links to files outside `docs/` (for example `../README.md` or `../evals/README.md`) point to the same path on GitHub `main` so they do not break in the static site.
- Asset links under `docs/assets/` are copied and rewritten to relative asset paths.
- The header switches between the English home and the Indonesian guide.

## Markdown support

The renderer is intentionally small and deterministic. It supports:

- ATX headings `#` through `######` with stable anchor ids
- paragraphs and hard line wrapping
- pipe tables with left, right, and center alignment
- fenced code blocks with optional language label, escaped as text
- unordered, ordered, and task lists
- blockquotes and horizontal rules
- inline code, bold, italic, strikethrough, links, and images
- HTML comment removal and HTML escaping for raw tags

It does not support nested lists, footnotes, syntax highlighting, MDX, or raw HTML blocks. Raw HTML is escaped rather than executed, which keeps the generated site script-free.

## Deployment

The site is live at [farrashaykar.github.io/content-agent-kit](https://farrashaykar.github.io/content-agent-kit/). The `pages` workflow in `.github/workflows/pages.yml` builds `docs/_site` on every push to `main` or manual dispatch, uploads the artifact with pinned Actions, and deploys it with GitHub Pages. Repository Pages settings use `build_type: workflow`; the Markdown files in `docs/` remain the source of truth. The workflow requires Pages enabled for the repository. Permissions are scoped per job: the build job has `contents: read` and `pages: read`, and the deploy job has `pages: write` and `id-token: write`.

The output is plain static files, so another host can serve it with a build command of `node tools/docs-site.mjs build --out site` and a publish directory of `site/`.

## Verification and limits

- `tests/docs-site.test.mjs` covers Markdown rendering, tables, code fences, escaping, page generation, link rewriting, asset copying, idempotent rebuilds, unsafe-directory refusal, `--force`, and CLI JSON output.
- Generated HTML contains no `<script>` and no remote stylesheet or font request. The inline CSS uses local system fonts.
- The site is a convenience mirror of `docs/`; the Markdown files remain the source of truth.
