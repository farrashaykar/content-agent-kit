# Language packs

The core workspace supports English (`en`) and Indonesian (`id`). A language pack adds workspace templates, brief heading aliases, prompt labels, and editorial notes for another language whose anti-slop reference exists in `not-just-x`.

## Chinese (`zh`)

The first additional pack is Simplified Chinese, matching the Chinese reference vendored from `not-just-x`.

```text
node tools/kit.mjs init ./kampanye --lang zh --format article --channel blog --title "社区维修日"
node tools/kit.mjs prompt brief --workspace ./kampanye
node tools/kit.mjs prompt draft --workspace ./kampanye
```

- Workspace templates live in `templates/zh/`: `brief.md`, `notes.md`, `research.md`, `outline.md`, and `qa-report.md`.
- Brief headings accept Chinese aliases: 目标, 受众, 格式与渠道, 语言与语域, 核心信息, 证据与来源, 行动号召, 限制条件, 成功指标.
- `[标题]` in templates is replaced by `--title`, and `[待补: ...]` placeholders are rejected by brief validation like `[fill in: ...]` and `[isi: ...]`.
- The prompt language label is `简体中文 (zh)`.
- Editorial notes are in `skills/content-agent-kit/references/language-packs/zh.md`. They defer sentence-level rules to the vendored `not-just-x` skill and its `chinese.md` reference.
- The QA template keeps the machine-readable `Decision: PASS` line so `tools/kit.mjs validate` works unchanged.

### Chinese format behavior

- Caption, thread, carousel, article, and script lint checks are language-neutral.
- Structured formats use the section aliases in `config/formats.json`. New format pack sections include Chinese aliases such as 问题, 方案, 证据, 异议, 下一步, 概览, 功能, 价格, 步骤, 故障排查, 限制, 回答, 原因.
- `countWords` in `tools/lib/formats.mjs` counts each Han character as one unit. Chinese pieces therefore hit word limits faster than English pieces; check the format contract and keep sections within range.
- Format Markdown templates remain English and Indonesian. Chinese workspaces copy the five workspace templates, and the format contract plus reference guide shape output.

### Limits and evaluation

- Practice includes one Chinese article case (`practice-zh-article`), and the evaluation schema, runner prompt compiler, and grader accept `zh`. Official evaluation sets remain English and Indonesian. Adding Chinese cases to the official set requires re-freezing `evals/test-lock.json` and a fresh cycle.
- Required-fact matching ignores whitespace adjacent to Han characters, so spaced case facts such as `松林路 12 号` match standard unspaced output such as `松林路12号`. A unit test covers this normalization. Spelling checks remain English and Indonesian pattern checks; Chinese cases set `check_spelling: false`.
- `tests/language-pack.test.mjs` covers `--lang zh` scaffolding, Chinese brief validation, gap detection, template replacement, language label, and the reference file.

## Adding another language pack

1. Confirm `not-just-x` ships a language reference for the language. Do not invent anti-slop rules locally; update `not-just-x` upstream if needed.
2. Add `templates/<code>/` workspace templates (`brief.md`, `notes.md`, `research.md`, `outline.md`, `qa-report.md`).
3. Add the language code to `LANGUAGES` in `tools/lib/workspace.mjs`, add brief section aliases, update `GAP_PATTERN` and the `[标题]`-style title replacement when needed.
4. Add the prompt label in `tools/kit.mjs` and a reference in `skills/content-agent-kit/references/language-packs/<code>.md`.
5. Add tests and document the pack here and in `docs/id/README.md`.

Language packs carry no recordings, models, private context, or personal data.
