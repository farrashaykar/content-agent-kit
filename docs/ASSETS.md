# Licensed asset search and manifest

`tools/assets.mjs` searches the public Openverse image catalog, applies a conservative license allowlist, and records chosen assets in a manifest with source, author, license, URL, and date. It uses Node 20+ and no npm packages. Search needs network access; manifest verification works offline.

## Search

```text
node tools/assets.mjs search "community garden" --limit 5
node tools/assets.mjs search "community garden" --allow-share-alike --limit 5 --json
node tools/assets.mjs search "community garden" --record assets.json --pick 1,3
```

Search calls `https://api.openverse.org/v1/images/` with `q`, `page_size`, and `mature=false`. The tool asks for up to 20 candidates, filters them again locally, removes unsafe or incomplete entries, and returns at most `--limit` results (1 to 20, default 8). It sends a descriptive `User-Agent`, times out after 20 seconds, and reports HTTP or network failures as errors. No API key is required.

Each result includes:

| Field | Meaning |
|---|---|
| `id` | Stable local id, `openverse-<catalog id>` |
| `provider`, `source` | Catalog and original source, such as `flickr` |
| `title`, `author` | Title and creator; missing titles become `Untitled`, missing authors become `Unknown` |
| `license`, `license_code`, `license_url` | Normalized license label, allowlist code, and license URL |
| `url` | Direct asset URL (http or https only) |
| `page_url` | Original landing page for attribution and license checks |
| `width`, `height` | Pixel dimensions when the catalog provides them |
| `date`, `query` | Retrieval date (YYYY-MM-DD) and search query |

## Conservative license filters

| License code | Default | With `--allow-share-alike` | Notes |
|---|---|---|---|
| `cc0` | Allowed | Allowed | Public domain dedication |
| `pdm` | Allowed | Allowed | Public Domain Mark |
| `by` | Allowed | Allowed | Attribution required; version is kept in the label |
| `by-sa` | Rejected | Allowed | Share-alike obligations attach to adaptations |
| `by-nc`, `by-nc-sa`, `by-nc-nd` | Rejected | Rejected | Non-commercial restriction |
| `by-nd` | Rejected | Rejected | No derivatives |
| `sampling+`, `nc-sampling+`, missing or unknown | Rejected | Rejected | Not conservative enough for automatic use |

The allowlist reduces risk but does not replace checking the license on the source page. Catalog metadata can be wrong or change. Keep the `page_url` and `license_url` with the asset, and credit the author as the license requires. This tool is not legal advice.

## Manifest recording

`--record <manifest.json>` must be paired with `--pick <n>[,<n>]`, using the 1-based numbers printed by search. Example search output:

```text
1. Seed swap table | J. Rivera | CC BY 4.0 | flickr, 1200x800
   https://example.org/photos/seed-swap
```

`--pick 1` appends that result to the manifest:

```json
{
  "schema": 1,
  "assets": [
    {
      "id": "openverse-example-001",
      "provider": "openverse",
      "source": "flickr",
      "title": "Seed swap table",
      "author": "J. Rivera",
      "license": "CC BY 4.0",
      "license_code": "by",
      "license_url": "https://creativecommons.org/licenses/by/4.0/",
      "url": "https://example.org/images/seed-swap.jpg",
      "page_url": "https://example.org/photos/seed-swap",
      "width": 1200,
      "height": 800,
      "date": "2026-12-29",
      "query": "seed swap"
    }
  ]
}
```

Recording rules:

- An existing manifest is validated before it is changed; an unsafe or broken manifest is not overwritten.
- Choosing an `id` that already exists replaces that entry instead of duplicating it.
- `date` is the retrieval or recording date in UTC, formatted `YYYY-MM-DD`.
- Parent folders are created. The manifest is written as UTF-8 JSON with a final newline.
- The tool records metadata only. It does not download the asset, publish it, or alter content files.

## Verify a manifest

```text
node tools/assets.mjs verify assets.json
node tools/assets.mjs verify assets.json --allow-share-alike --json
```

`verify` checks `schema: 1`, required fields (`id`, `source`, `author`, `license`, `license_code`, `license_url`, `url`, `page_url`, `date`), http(s) URLs, date format, duplicate ids, and the conservative license allowlist. It exits 1 on any problem. A manifest containing `by-sa` needs `--allow-share-alike` at both record and verify time. Run this in CI or before publishing a workspace that uses external assets.

## Limits

- Search depends on the public Openverse API and its uptime, rate limits, and catalog coverage. A zero-result search can mean the filter rejected every candidate.
- Network calls are not part of the test suite. Tests use a fake `fetch` for search behavior and cover filtering, normalization, manifest validation, CLI verification, and error messages offline.
- The tool does not scrape platforms, read logged-in pages, or bundle any asset. Fixtures and examples in this repository stay fictional and self-contained.
