import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { LANGUAGES, validateBrief, validateContentConfig } from "../tools/lib/workspace.mjs";

const ROOT = join(import.meta.dirname, "..");
const CLI = join(ROOT, "tools", "kit.mjs");

const CHINESE_BRIEF = `# 内容简报：社区维修站

## 目标

让附近居民知道周六可以带一件坏掉的东西来检查。

## 受众

住在社区附近、家里有小家电或家具需要检查的居民。

## 格式与渠道

主要格式为文章，发布在博客；改写为目标渠道的简短说明。

## 语言与语域

简体中文，中性语域，使用“你”称呼读者。

## 核心信息

志愿者会在周六上午和你一起检查一件坏掉的东西。

## 证据与来源

来源 s1：社区维修站的活动记录，仅使用已核实的事实。

## 行动号召

告诉读者活动时间、地点以及需要带什么。

## 限制条件

不要承诺一定修好，不要编造参与人数。

## 成功指标

发布后检查读者是否收藏或转发活动时间。
`;

test("Chinese language pack is listed, has workspace templates, and validates Chinese briefs", () => {
  assert.ok(LANGUAGES.includes("zh"));
  assert.deepEqual(validateBrief(CHINESE_BRIEF).errors, []);
  const gap = validateBrief(CHINESE_BRIEF.replace("让附近居民知道", "[待补: 目标] 让附近居民知道"));
  assert.ok(gap.errors.some((error) => /unresolved placeholder/.test(error)));
  for (const file of ["brief.md", "notes.md", "research.md", "outline.md", "qa-report.md"]) {
    assert.ok(existsSync(join(ROOT, "templates", "zh", file)), `missing zh template ${file}`);
  }
  const reference = readFileSync(join(ROOT, "skills", "content-agent-kit", "references", "language-packs", "zh.md"), "utf8");
  assert.match(reference, /not-just-x/);
  assert.match(reference, /--lang zh/);
  assert.match(reference, /templates\/zh\//);
  const config = { schema: 1, title: "社区维修站", language: "zh", format: "article", channel: "blog", register: "neutral", targets: ["caption"] };
  assert.deepEqual(validateContentConfig(config).errors, []);
});

test("kit CLI scaffolds a Chinese workspace and compiles a Chinese prompt", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-zh-test-"));
  try {
    const workspace = join(dir, "campaign");
    const init = spawnSync(process.execPath, [CLI, "init", workspace, "--lang", "zh", "--format", "article", "--channel", "blog", "--title", "社区维修日", "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(init.status, 0, init.stderr);
    const created = JSON.parse(init.stdout);
    assert.equal(created.config.language, "zh");
    assert.equal(created.config.title, "社区维修日");
    const brief = readFileSync(join(workspace, "brief.md"), "utf8");
    assert.match(brief, /^# 内容简报：社区维修日/);
    assert.equal(brief.includes("[标题]"), false);
    assert.match(readFileSync(join(workspace, "qa.md"), "utf8"), /^Decision: REVISE$/m);
    const prompt = spawnSync(process.execPath, [CLI, "prompt", "brief", "--workspace", workspace, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(prompt.status, 0, prompt.stderr);
    const compiled = JSON.parse(prompt.stdout);
    assert.equal(compiled.parameters.language, "zh");
    assert.match(compiled.prompt, /简体中文 \(zh\)/);
    assert.match(compiled.prompt, /内容简报/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
