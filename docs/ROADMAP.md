# Roadmap

`content-agent-kit` is an **agent playbook plus executable CLI quality layer** for English and Indonesian content work with a Simplified Chinese workspace language pack. Phase 1 covered the text core across the 12 core formats and 11 channels, with self-contained skills, user updates, and `not-just-x` synced automatically. Phases 2 to 5 added production, audio/video, publishing, and ecosystem adapters without putting personal data in the public repository.

## Status at a glance

| Phase | Focus | Status |
|---|---|---|
| 0 | Audit private `konten` workspace and design the public split | Done |
| 1 | Text core: 12 core formats, 11 channels, self-contained skill, agents, workflows, prompts, templates, CLI, QA, evaluation, auto-updates | Done; public repository, ruleset-required CI checks, model baselines, tag and release v0.1.0 |
| 1.1 | Open-source hardening: structure, Indonesian layer, grader fixes, workflow security, community files, model baseline | Done |
| 2 | Production adapters: visual HTML export, Figma, licensed asset search, design lint | Done: export, browser checks, design lint, assets, shared templates, Figma handoff |
| 3 | Audio and video adapters: voiceover tags, subtitle checks, recording and training pipeline interfaces | Done: voiceover, subtitles, teleprompter/training manifest, HTML timeline, video credits |
| 4 | Publishing and analytics adapters with human approval gates | Done: draft payloads, approval gate, analytics import/review, templates and channel checklists |
| 5 | Ecosystem: more languages, plugin packaging, community format packs | Done: Chinese pack, four format packs, GitHub Action, MCP wrapper, static docs site deployed on GitHub Pages |

## Phase 1: text core

- [x] Core skill `skills/content-agent-kit` and English references.
- [x] Vendored `skills/not-just-x` with MIT license, SHA-256 manifest, sync script, drift checks, and a scheduled workflow that tests upstream, opens a PR, and merges the tested snapshot automatically.
- [x] Seven agent roles, five workflows, seven stage prompts.
- [x] Twelve core format contracts and linters: caption, thread, newsletter, article, email, script, carousel, report, pitch deck, one-pager, proposal, policy brief. Four format-pack formats were added in Phase 5.
- [x] Eleven channel profiles: LinkedIn, X, Threads, Instagram, TikTok, YouTube Shorts, Facebook, blog/SEO, newsletter, email, business documents.
- [x] English and Indonesian templates for every format and stage.
- [x] Two full fictional example workspaces validated end to end.
- [x] CLI with init, prompt, lint, check, edit, validate, formats, and channels.
- [x] Pattern-based English and Indonesian spelling checker.
- [x] Practice set, frozen official test set covering all 12 core formats, deterministic grader, optional OpenCode default-model runner.
- [x] CI on Linux and Windows (hosted macOS runners were unavailable, so macOS is not in the required matrix); README switcher; link and visual checks; banner and real terminal demo.
- [x] Publish public repository at `farrashaykar/content-agent-kit`, enable auto-merge, and allow GitHub Actions to create update pull requests. Tag and GitHub release `v0.1.0` were published by the maintainer.

### Phase 1.1 hardening

- [x] Move agents, workflows, prompts, and config inside `skills/content-agent-kit/` so the core skill is self-contained. Root now has eight areas: `skills`, `templates`, `tools`, `evals`, `examples`, `tests`, `docs`, `.github`.
- [x] Add `compareFacts` name-boundary normalization so connector-only merges and splits of the same names are not treated as changed facts, while real name changes still fail.
- [x] Spawn the evaluation runner without `shell: true`; on Windows invoke `cmd.exe` explicitly. Remove Node DEP0190 and shell argument risk.
- [x] Split `sync-not-just-x` into a read-only `prepare` job and a write-only `open-pr` job that copies only the skill folder and manifest from an artifact. The write job requests auto-merge and merges the tested PR directly with squash when branch protection rules are absent, so no manual click is needed. Verified end to end with a restored older snapshot: PR #2 opened and merged automatically, then a no-op dispatch skipped the write job.
- [x] Pin GitHub Actions to full commit SHAs and add Dependabot for `github-actions`.
- [x] Add managed skill installer, standalone `.content-agent-kit-update.mjs`, `kit update`, manifest hashes, and local-edit protection so users keep clones and installed copies current.
- [x] Add `tools/lint.mjs`, `CODE_OF_CONDUCT.md`, issue templates, `CODEOWNERS`, private vulnerability reporting, GitHub topics/homepage, and `CITATION.cff` credit for Farras Haykar.
- [x] Add `docs/README.md` and `docs/id/README.md` as a complete Indonesian guide over the English canonical instructions.
- [x] Record model-backed practice and official baseline results in `evals/RESULTS.md` without tuning on the official test set. Practice: 8/8. Official grader: 11/13, with one genuine one-pager length miss and one confirmed grader false positive on a negated sentence (12/13 after manual review). Raw runs are in `evals/runs/`.
- [x] Make the evaluation runner read both the flat `not-just-x` reference layout and the 0.4.0 `core`/`language`/`mediums` layout; sync to upstream 0.4.0 (`365241f`) passes all model-free tests.
- [x] Cycle 2 evaluation: moved `test-en-one-pager` and `test-en-report` to practice, added `test-en-one-pager-workshop` and `test-en-report-compost` to the official set, made excluded-claim and forbidden-pattern checks negation-aware in the same clause, re-froze the 13-case lock, and ran a fresh baseline on `not-just-x` 0.4.0. Practice: 10/10. Official: 13/13 grader passes, with 4 advisory `not-just-x` findings outside case rules. Raw runs are in `evals/runs/` and the full record is in `evals/RESULTS.md`.
- [x] Cycle 3 evaluation: after every Cycle 2 official case was exposed by raw runs, moved all 13 to practice as `practice-cycle2-*`, wrote 13 fresh official cases, re-froze the lock, ran practice 23/23, then ran official once: 11/13 grader passes (12/13 after manual review; one genuine missing organization name in a Threads caption and one exact-phrase grader false negative on a report). Raw runs: `evals/runs/2026-12-29-practice-cycle3.json`, `evals/runs/2026-12-29-test-cycle3.json`.
- [x] Expanded practice coverage to 28 cases with all four format-pack formats and one Chinese article. The first full pass scored 26/28; two equivalence misses were fixed on practice data or generic normalization: a practice alias accepts "share 6 wrenches" and `normalizeForFact` ignores whitespace adjacent to Han characters, with unit tests. Regrading the same outputs gives 28/28. Raw first-pass run: `evals/runs/2026-12-30-practice-expanded.json`.
- [x] P1 audit items: verified and documented the Skills CLI install route; added `.github/workflows/pages.yml` with pinned full-SHA Actions and deployed [the docs site](https://farrashaykar.github.io/content-agent-kit/); enabled the active `main-protection` ruleset requiring the four `tests` matrix checks with `integration_id` 15368, blocking deletion and non-fast-forward updates, and keeping an admin-role bypass for direct maintainer pushes; updated the sync workflow to approve its automation PR test run, wait for required checks, squash-merge, and dispatch `tests` on `main`. Sync PR #5 merged vendored `not-just-x` at `9c96772` in run `52589108710` after the required checks passed; auto-approval was confirmed in run `52675399027`, which approved PR #6's `action_required` test run and merged vendored `not-just-x` at `bc345db` with no manual step.
- [x] Cycle 4 evaluation: moved all 13 exposed Cycle 3 official cases to practice as `practice-cycle3-*` (41 practice cases total), wrote 13 fresh official cases with new scenarios and coverage parity, and re-froze the 13-case lock on `not-just-x` `9c96772`. Practice ran first: 40/41 first pass (`practice-en-landing-page` required `does not guarantee savings` while output said `Savings are not guaranteed`; practice alias added, same output passes), so 41/41 after regrade. Official ran once: 11/13 grader passes, 13/13 after manual review because both misses were exact-phrase false negatives (`tiket masuk gratis` vs `tidak membayar tiket`; `belum dihitung` vs `belum menghitung`). Two passing outputs had advisory findings outside case rules (pitch deck score 82, thread score 40). Raw runs: `evals/runs/2026-12-30-practice-cycle4.json`, `evals/runs/2026-12-30-test-cycle4.json`; full record in `evals/RESULTS.md`. Cycle 4 official outputs are now exposed, so Cycle 5 must rotate the set before a new official score.
- [x] Cycle 5 evaluation: moved all 13 exposed Cycle 4 official cases to practice as `practice-cycle4-*` (54 practice cases total), wrote 14 fresh official cases so the official set genuinely covers all 12 core formats and all 11 channels, re-froze `evals/test-lock.json` on `not-just-x` `9c96772`, and added tests enforcing official format and channel coverage. Added generic Indonesian suffix and active/passive prefix stemming to required-fact matching with unit tests. Practice ran first: 54/54 passed, cost `$0.69944` (run resumed after 31 cases following a local harness restart, same model and vendor). Official ran once: 14/14 passed, cost `$0.15966`; six passing outputs had advisory findings outside case rules. Raw runs: `evals/runs/2026-12-30-practice-cycle5.json`, `evals/runs/2026-12-30-test-cycle5.json`; full record in `evals/RESULTS.md`. Cycle 5 official outputs are now exposed, so Cycle 6 must rotate all 14 cases before a new official score.
- [x] Cycle 6 preparation: moved all 14 exposed Cycle 5 official cases to practice as `practice-cycle5-*` (practice set now 68 cases), wrote 14 fresh official cases preserving full coverage of all 12 core formats and all 11 channels, both languages, and edit/write tasks, and re-froze `evals/test-lock.json`. Cycle 6 practice and official results are added after their single runs.

## Phase 2: production adapters

These existed in the private `konten` workspace and are intentionally outside the public Phase 1.

- [x] Generalized HTML to PDF/PNG export with layout, overflow, and contrast checks, platform-neutral (Chromium or installed Edge/Chrome). `tools/render.mjs` finds Chrome, Chromium, Edge, or Brave on Windows, macOS, or Linux, exports via headless browser, validates the file signature, and audits horizontal/vertical overflow, clipped text, computed contrast, and 44px touch targets. Browser-backed tests skip when no browser is installed.
- [x] Figma adapter for creating a new file and sending exported frames as editable layers, using official APIs and user-owned credentials. `tools/figma.mjs` validates a JSON frame spec and generates a self-contained Plugin API script with named frames, text layers, rectangles, fills, positions, and font fallback. The user runs `create_new_file` and `use_figma` through the official Figma MCP server with their own account; the CLI makes no network calls and stores no tokens. Tested with a fake Plugin API in Node; detailed in `docs/FIGMA.md`.
- [x] Design lint separated from `not-just-x`: gradients, default fonts, card grids, decoration, contrast, touch targets. `tools/design-lint.mjs` is static and zero-dependency; contrast and touch targets are errors, visual habits are warnings that fail under `--strict`. Detailed in `docs/DESIGN.md`.
- [x] Licensed asset search with manifest recording (source, author, license, URL, date) and conservative license filters. `tools/assets.mjs` searches the public Openverse API, defaults to CC0/PDM/CC BY, opens CC BY-SA only with `--allow-share-alike`, always rejects NC/ND/unknown licenses, records picked results in `assets.json`, and verifies manifests offline. Detailed in `docs/ASSETS.md`.
- [x] Cross-platform templates for carousel, report, pitch deck, and social covers with no personal name baked in. English and Indonesian HTML/CSS templates live in `templates/html/` (social cover 1080x1350, carousel slide 1080x1350, pitch slide 1280x720, report A4), with no remote assets or fonts, placeholder markers, and passing design lint plus browser audits.
- [x] Tests and fixtures that do not depend on private assets. Design fixtures, render fixtures, and visual templates are original fictional files under `tests/fixtures/` and `templates/html/`; browser tests skip when no browser is installed.

## Phase 3: audio and video adapters

- [x] Neutral voiceover tag schema and converters for multiple TTS engines; user-supplied voice models only. `tools/voice.mjs` validates `[pause]`, `[emphasis]`, `[spell]`, `[lang]`, `[slow]`, and `[fast]` tags and converts to generic SSML, Azure Speech SSML (user-supplied voice and locale), ElevenLabs break-tag text, and OpenAI plain text. No voice models, recordings, credentials, or network calls are bundled. Detailed in `docs/VOICE.md`.
- [x] Subtitle format and reading-speed checker, cross-platform. `tools/subtitles.mjs` parses and converts SRT/WebVTT and checks timing, overlaps, minimum duration, two-line and 42-character limits, 17 CPS reading speed, and number-unit line splits; warnings fail under `--strict`. Detailed in `docs/SUBTITLES.md`.
- [x] Recording teleprompter and training pipeline interfaces without bundling voice recordings or model weights. `tools/recording.mjs` outputs plain teleprompter text with a pressure-free duration estimate (words per minute plus pauses) and validates a voice project manifest with consent, external audio paths, unique recording ids, training consent, sample references, and an external output model path. `.gitignore` and repository tests exclude audio/video/model artifacts. Detailed in `docs/RECORDING.md`.
- [x] HyperFrames or equivalent HTML-to-video project template, generic and optional. `templates/video/html-timeline/index.html` is a 1280x720, three-scene HTML/CSS/JS stage with deterministic `?scene=N` selection, no remote assets or libraries, and passing design lint plus browser checks. Detailed in `docs/VIDEO.md`.
- [x] Asset and credit manifest flow for video scenes. `tools/video.mjs` validates ordered non-overlapping scenes, asset metadata under the conservative license allowlist, required credits for every used asset, author and license text in each credit, and generates markdown or text credit sheets. Example plan is in `templates/video/video-plan.json`; detailed in `docs/VIDEO.md`.

## Phase 4: publishing and analytics adapters

- [x] Draft-only interfaces for Buffer, newsletter platforms, CMS, and YouTube. `tools/publish.mjs` writes local draft payloads only, with `status: "draft"` and no network calls or stored credentials. Detailed in `docs/PUBLISHING.md`.
- [x] Scheduling requires explicit per-post human approval and is blocked otherwise, on every platform. Any `action: "schedule"` post needs `approved_by`, `approved_at`, and a `content_sha256` matching the exact content file; edits invalidate approval. `approve` requires `--by` and `--confirm`.
- [x] Analytics import with clear-data rules; no scraping logged-in social platforms. `tools/analytics.mjs` imports local aggregate CSV/JSON only, rejects unknown columns and email-like values, validates metric numbers and dates, and flags `sample_size` below 30.
- [x] Performance review templates that compare similar posts and treat small samples as clues. `tools/analytics.mjs review` groups by platform and format, reports median engagement rate and clue flags; bilingual templates live in `templates/en/analytics/` and `templates/id/analytics/`.
- [x] Channel policy checklists kept current. Bilingual checklists listing all 11 channel keys, review dates, source URLs, and a change log live in `templates/en/publishing/` and `templates/id/publishing/`; a test verifies every channel key is listed in both languages. Detailed in `docs/ANALYTICS.md`.

## Phase 5: ecosystem

- [x] Additional language packs beyond English and Indonesian, starting with languages where `not-just-x` has references. Simplified Chinese (`--lang zh`) workspace templates, brief heading aliases, prompt label, gap pattern, and editorial reference are in `templates/zh/` and `skills/content-agent-kit/references/language-packs/zh.md`; detailed in `docs/LANGUAGE_PACKS.md`.
- [x] Format packs for product pages, landing pages, docs, and support replies. `landing-page`, `product-page`, `docs`, and `support-reply` contracts, English/Indonesian templates, channel support, and linter tests are in `config/formats.json` and `templates/{en,id}/formats/`; detailed in `docs/FORMAT_PACKS.md`.
- [x] Optional MCP wrapper for the CLI. `tools/mcp.mjs` is a zero-dependency read-only stdio JSON-RPC 2.0 server exposing `kit_lint`, `kit_check`, `kit_validate`, `kit_formats`, `design_lint`, and `subtitles_check`; no network, file writes, or credentials. Detailed in `docs/MCP.md`.
- [x] GitHub Action for checking content changes in pull requests. Root `action.yml` is a composite action backed by `tools/action.mjs`; it checks explicit files or changed Markdown files from `git diff`, supports path filters and strict mode, and requires no write permissions. Detailed in `docs/ACTION.md`.
- [x] Static documentation site generated from `docs/`. `tools/docs-site.mjs` renders Markdown docs, tables, code fences, lists, and links to static HTML with inline CSS, copies docs assets, rewrites internal links, points outside links to GitHub, and protects unsafe output directories. Default output `docs/_site` is ignored. Detailed in `docs/SITE.md`.

## Principles for every phase

- Do not include private recordings, voice models, analytics, customer data, personal brand rules, or unclear-license assets in the public repository.
- Do not fork `not-just-x` rules. Anti-slop improvements go upstream.
- Keep tests model-free and zero-dependency. Model evaluation is optional and explicit.
- Keep practice and official test sets separate. Freeze every test-set change.
- Human approval before publishing, scheduling, sending, or changing external accounts.
