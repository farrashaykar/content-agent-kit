# Changelog

All notable changes to `content-agent-kit` are recorded here. The format follows Keep a Changelog and the project uses semantic versioning.

## [Unreleased]

### Added

- Core skill `skills/content-agent-kit` with English references for workflow, research, editorial work, formats, channels, QA, data claims, repurposing, and Indonesian editorial checks.
- Vendored `skills/not-just-x` (27 upstream files plus its MIT license), with `tools/sync-skill.mjs`, a SHA-256 manifest, drift checks, and a scheduled GitHub Actions workflow that opens and auto-merges a tested update PR.
- Seven agent roles: content director, research analyst, outline architect, draft writer, humanizer editor, QA editor, and repurposer.
- Five workflows: full pipeline, quick edit, QA only, repurpose pack, and campaign planning.
- Seven prompt stages: brief, research, outline, draft, edit, QA, and repurpose.
- Twelve format contracts in `skills/content-agent-kit/config/formats.json`: caption, thread, newsletter, article, email, script, carousel, report, pitch deck, one-pager, proposal, and policy brief.
- Eleven channel profiles in `skills/content-agent-kit/config/channels.json`: LinkedIn, X, Threads, Instagram, TikTok, YouTube Shorts, Facebook, blog/SEO, newsletter, email, and business documents.
- Zero-dependency CLI `tools/kit.mjs` for workspace scaffolding, format linting, combined checks, draft-to-final comparison, prompt assembly, channel lookup, and workspace validation.
- Pattern-based English and Indonesian spelling checker in `tools/spelling.mjs`.
- Bilingual templates and two full fictional example campaigns in English and Indonesian.
- Practice and held-out test evaluation sets, deterministic grader, optional OpenCode default-model runner, and a SHA-256 lock for the official test set.
- CI across Linux (Node 20, 22, and 26) and Windows (Node 24), link and visual checks, README language switcher, banner, and a terminal demo rendered from real command output.
- Project files: MIT license, CONTRIBUTING, SECURITY, CITATION, CREDITS, ARCHITECTURE, ROADMAP, FORMATS, CHANNELS, and MIGRATION.
- Public repository at [farrashaykar/content-agent-kit](https://github.com/farrashaykar/content-agent-kit), with auto-merge enabled, workflow PR creation allowed, workflow badges, and sync runs that keep the previous date and produce no commit when upstream is unchanged.
- Self-contained core skill layout: `agents/`, `workflows/`, `prompts/`, and `config/` now live inside `skills/content-agent-kit/`. Root has eight areas: `skills`, `templates`, `tools`, `evals`, `examples`, `tests`, `docs`, `.github`.
- User update system: `tools/install-skills.mjs` installs both skills with a SHA-256 manifest and copies a standalone `.content-agent-kit-update.mjs`; `node tools/kit.mjs update [--check] [--install <skills-dir>]` fast-forwards a clean clone and refreshes managed installs. Local edits in managed folders need `--force`.
- Zero-dependency `tools/lint.mjs` checks JavaScript syntax, JSON, UTF-8, CRLF, final newlines, and trailing whitespace. CI runs it on every job.
- Documentation: `docs/README.md` index, `docs/UPDATING.md`, and `docs/id/README.md` as a complete Indonesian guide over the English canonical instructions.
- Open-source hygiene: `CODE_OF_CONDUCT.md`, issue templates for bugs, false positives, and format or rule proposals, `CODEOWNERS`, `CITATION.cff` author credit for Farras Haykar, private vulnerability reporting, repository topics and homepage, wiki disabled, and Dependabot for GitHub Actions.
- Published model-backed baseline in `evals/RESULTS.md` with raw runs under `evals/runs/`: default OpenCode model `vercel/deepseek/deepseek-v4.1-flash-1214`, practice 8/8 passed, official grader 11/13 passed. One official failure was a genuine one-pager length miss (143 words against a 150-word minimum); one was a confirmed grader false positive on a negated sentence, so 12/13 official outputs met requirements on manual review.
- Synced vendored `not-just-x` to upstream 0.4.0 (`365241f`, 68 files, `core`/`language`/`mediums` reference layout). All 80 model-free tests pass with the new layout. The model baseline was measured on the pre-0.4.0 flat-layout vendor (`f355b8a`, skill tree `e60b064`) and was not rerun afterward.
- Cycle 2 evaluation baseline on `not-just-x` 0.4.0 with the default OpenCode model: practice 10/10 passed and official 13/13 passed the deterministic grader. The official set replaced the two exposed cases with `test-en-one-pager-workshop` and `test-en-report-compost`; four official outputs still had advisory `not-just-x` findings outside their case rules. Raw runs are in `evals/runs/2026-12-29-practice.json` and `evals/runs/2026-12-29-test.json`.
- Zero-dependency HTML export tool `tools/render.mjs`: converts HTML to PDF or PNG with a locally installed Chrome, Chromium, Edge, or Brave in headless mode, validates output signatures, and runs browser-computed checks for horizontal and vertical overflow, clipped text, WCAG contrast, and 44px touch targets. Supports `--check`, `--no-check`, `--width`, `--height`, `--scale`, `--browser`, and `--json`.
- Zero-dependency static design lint `tools/design-lint.mjs`, separate from `not-just-x`: errors for low-contrast color/background pairs and touch targets below 44px, warnings for gradients, default font stacks, three-or-more-column card grids, and oversized or empty decoration. Warnings fail under `--strict`.
- Design fixtures `tests/fixtures/design/clean.html`, `issues.html`, and `overflow.html` with tests in `tests/design.test.mjs` and `tests/render.test.mjs`. Browser-backed tests skip when no browser is installed. Documentation is in `docs/DESIGN.md`.
- Zero-dependency licensed asset tool `tools/assets.mjs`: searches the public Openverse image API, filters conservatively (CC0, PDM, and CC BY by default; CC BY-SA opt-in with `--allow-share-alike`; NC, ND, and unknown always rejected), records picked results in an `assets.json` manifest with source, author, license, URL, landing page, and date, and verifies manifests offline. Network tests use a fake fetch; documentation is in `docs/ASSETS.md`.
- Shared visual templates in `templates/html/` and `templates/html/id/`: social cover (1080x1350), carousel slide (1080x1350), pitch slide (1280x720), and report (A4). They use plain HTML/CSS with no personal names, remote assets, or remote fonts, include editable placeholder markers, and pass static design lint plus browser checks at their target sizes. Tests are in `tests/templates.test.mjs`.
- Zero-dependency Figma handoff `tools/figma.mjs` and `tools/lib/figma.mjs`: validates a JSON frame spec, generates a self-contained Figma Plugin API script with named frames, text layers, rectangles, fills, positions, and Inter fallback when a font is unavailable, and makes no network calls. Users create a blank file and run the script with the official Figma MCP `create_new_file` and `use_figma` tools under their own account. Example spec is in `templates/figma/example-frames.json`; tests execute the script against a fake Plugin API; documentation is in `docs/FIGMA.md`.
- Auto-sync updated vendored `not-just-x` to 0.7.0 (`5e76db0`, 70 files) through PR #3 with no manual step.

### Changed

- The `sync-not-just-x` workflow now uses two jobs: a read-only `prepare` job that runs upstream tests and kit checks, and a `open-pr` job with write access that copies only `skills/not-just-x` and `tools/vendor-manifest.json` from an artifact. Upstream code never runs with write permissions.
- `sync-not-just-x` merges its tested PR automatically. It requests GitHub auto-merge first; when branch protection rules are absent, the write job merges the PR directly with squash and deletes the branch, pinned to the tested head commit. Previously GitHub rejected auto-merge without branch protection and left the PR open, so the vendored skill did not update itself. The write path was verified end to end on 28 December 2026: an older vendored snapshot restored on `main` was synced, opened as PR #2, and merged automatically; a follow-up dispatch reported the vendored copy already current and skipped the write job.
- `sync-not-just-x` now runs every 6 hours at 23 minutes past the hour (00:23, 06:23, 12:23, and 18:23 UTC) instead of once daily, so upstream updates arrive sooner and a delayed run is retried the same day.
- Sync hashes and copies text as LF, so the SHA-256 manifest matches checkouts on Windows, Linux, and macOS even when upstream ships CRLF files.
- All workflow Actions are pinned to full commit SHAs. `test.yml` also runs `tools/lint.mjs` and keeps Linux and Windows in the required matrix.
- README, AGENTS.md, CONTRIBUTING.md, SECURITY.md, docs, and tests now describe the self-contained skill, update commands, and the two-language documentation layer.
- Evaluation runner spawns OpenCode without `shell: true` and writes results incrementally after every case. Results include the vendor commit and per-case cost.
- Evaluation runner reads both upstream reference layouts: flat files (`references/english.md`, `references/content.md`) and the 0.4.0 layout (`references/core.md`, `references/language/`, `references/mediums/content/`). Kit editorial notes and prompts point to `not-just-x/SKILL.md` instead of hard-coding old reference paths, so the scheduled sync does not break when upstream reorganizes references.

### Fixed

- `compareFacts` in `tools/lib/workspace.mjs` and the evaluation grader no longer treat connector-only name boundary merges or splits as changed facts. For example, changing `Oak Station to Riverside Clinic` into `Oak Station and Riverside Clinic` passes, while adding or dropping a name token still fails.
- Required evaluation facts may list accepted wordings separated by `|`. Practice case `practice-id-article` now accepts both `380 pengunjung` and `380 orang`, and checks both `720 pengunjung` and `720 orang`.
- The grader's `excluded_claims` and `forbidden_patterns` checks ignore a banned phrase or claim inside the same clause as a negation cue (`no`, `not`, `without`, `tidak`, `belum`, and similar), so a limitation sentence such as "no evidence that it reduced emergency visits" is not treated as an overclaim. Clause scope ends at sentence punctuation, a colon or semicolon, a newline, or a contrast word such as `but`; idioms such as `not only` and `no doubt` are not treated as negation. Unit tests cover English, Indonesian, clause boundaries, contrasts, and idioms.
- Exposed official cases `test-en-one-pager` and `test-en-report` moved to practice as `practice-en-one-pager` and `practice-en-report`. Fresh cases `test-en-one-pager-workshop` and `test-en-report-compost` fill the two official slots, and `evals/test-lock.json` was re-frozen on 2026-12-29.
- Format configs, stage prompts, format docs, and the evaluation prompt now state explicitly that required section headings must be level 2 Markdown (`## Subject`, `## Preview`, `## Body`, and so on). Practice case `practice-en-newsletter` failed when a run used `# Subject`; the clarified contract fixed it on practice rerun.
- The same guidance now states the email exception explicitly: email starts with a plain `Subject:` or `Subjek:` line and contains no Markdown headings. Practice case `practice-id-email` failed when a run used `## Subject` and `## Body`; the clarified contract fixed it on practice rerun.
- The evaluation runner no longer emits Node DEP0190 on Windows and kills timed-out process trees.
- The evaluation runner collects stdout and stderr as Buffers and decodes UTF-8 once at the end, so multi-byte characters such as `€` and `×` stay intact even when a stream chunk splits them. The local vendor drift test now skips a sibling upstream checkout that has uncommitted edits or is ahead of the recorded manifest, because the GitHub sync workflow only merges clean upstream `main` after tests.
- The grader compares number words and digits by value (`4 nurses` accepts `Four nurses`) and accepts simple plural or word-order variants when every token of a required fact appears in one short output window. Missing or changed numbers still fail.

### Migrated and archived

- The private `farrashaykar/konten` repository was archived as private after the public kit was verified. Its history, voice data, analytics, and personal context were not imported.
