# Contributing to content-agent-kit

Thanks for improving the kit. Good contributions are small, testable, and honest about what they change.

## Ways to help

- **Report a format or QA gap.** Include the format, language, channel, input, actual output, and why it fails.
- **Improve a reference, template, or prompt.** Keep English instructions canonical and update Indonesian README, examples, or templates when behavior changes.
- **Propose a linter rule.** Give one valid example, one invalid example, the language, and the format. Hard checks belong in `config/formats.json` plus tests.
- **Add an evaluation case.** Practice cases may be used for tuning. Official test cases are frozen; see the policy below.
- **Improve the vendored `not-just-x` engine.** Send anti-slop, humanizer, fact-guard, and voice fixes upstream to [farrashaykar/not-just-x](https://github.com/farrashaykar/not-just-x). This repository syncs them automatically.

## Before you open a pull request

1. Run `npm test` or `node --test tests/*.test.mjs`. All tests must pass.
2. Run `node tools/links.mjs`. All local links, encoding, switchers, and README style checks must pass.
3. If you changed visuals or `docs/assets/demo.txt`, run `npm run visuals` and commit the regenerated SVGs.
4. If you changed templates, prompts, formats, channels, or examples, run `node tools/kit.mjs validate <workspace>` on every example workspace.
5. Keep commit messages short and specific: what changed and why.

## Vendored `not-just-x`

Do not edit files under `skills/not-just-x/` by hand. That folder is a byte-for-byte copy of `skills/not-just-x/` from upstream plus its `LICENSE`.

- Local refresh from a sibling checkout: `npm run sync:skill`
- Verify the manifest and local copy: `npm run sync:check`
- CI refresh: the `sync-not-just-x` workflow runs daily and on manual dispatch, tests upstream and this kit, then opens and auto-merges a pull request when everything passes.
- Upstream changes that add rules, references, scripts, or license files are copied automatically. Local kit logic must call the upstream scripts and exports instead of reimplementing their rules.

## Practice and official test sets

`evals/cases/practice/` is for writing and tuning prompts. `evals/cases/test/` is the official held-out set.

- Never inspect or tune prompts, templates, or grading rules against the official test set.
- If a test case is exposed during tuning, move it to practice, write a replacement, and re-freeze with `node evals/freeze.mjs`.
- `tests/evals.test.mjs` verifies that `evals/test-lock.json` matches every test case. Any intentional change to the test set must update the lock and explain why in the pull request.
- Practice and test cases must use fictional or clearly licensed material with no personal data or real private sources.

## Data and privacy

- Examples, evaluation cases, and templates must use fictional people, organizations, or clearly licensed public material.
- Use reserved domains such as `.example` for fictional links and emails.
- Never commit real voice recordings, voice model weights, analytics exports, private client content, personal context files, API keys, or tokens.
- Automated tests reject common secret patterns, audio/video artifacts, and personal context folders.

## Linter and format rules

- Hard checks must be deterministic, explainable, and conservative enough for careful writers.
- Do not flag a single em dash, passive voice, formal register, or second-language English as a defect. `not-just-x` owns anti-slop judgments.
- Every format has an English and Indonesian template with matching headings.
- Update `docs/FORMATS.md` when a limit or required section changes.

## Language policy

- `AGENTS.md`, skills, references, prompts, agent roles, and code comments are written in English.
- `README.id.md`, Indonesian templates, Indonesian examples, and Indonesian editorial guidance are written directly in Indonesian, not translated sentence by sentence.
- Every README must keep the language switcher links to every other root README.

## Commits and licensing

By contributing you agree your changes are released under the MIT license. Third-party material must keep its license and attribution in `CREDITS.md` or the relevant license file.
