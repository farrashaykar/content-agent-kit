import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { inspect } from "../skills/not-just-x/scripts/slop.mjs";

const ROOT = join(import.meta.dirname, "..");
const CLI = join(ROOT, "tools", "kit.mjs");
const EN = "examples/en/community-repair";
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: ROOT, encoding: "utf8" });
const json = (...args) => {
  const result = run(...args, "--json");
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return JSON.parse(result.stdout);
};

test("formats and channels list the 16 formats and 11 channel profiles", () => {
  const formats = json("formats");
  assert.equal(Object.keys(formats.formats).length, 16);
  assert.equal(Object.keys(formats.channels).length, 11);
  assert.ok(formats.formats.caption && formats.formats["pitch-deck"] && formats.formats["policy-brief"]);
  for (const format of ["landing-page", "product-page", "docs", "support-reply"]) assert.ok(formats.formats[format], format);
  const channels = json("channels");
  assert.equal(Object.keys(channels.channels).length, 11);
  const linkedin = json("channels", "linkedin");
  assert.equal(linkedin.default_format, "caption");
  assert.ok(linkedin.supports.includes("carousel"));
  const human = run("channels", "instagram");
  assert.equal(human.status, 0);
  assert.match(human.stdout, /default format: caption/);
});

test("check uses the vendored not-just-x score and reports format, spelling, gaps, and blockers", () => {
  const file = join(ROOT, EN, "final.md");
  const result = json("check", file, "--format", "article", "--mode", "content");
  assert.equal(result.ok, true);
  assert.equal(result.notJustX.score, inspect(readFileSync(file, "utf8"), { file, mode: "content" }).score);
  assert.equal(result.notJustX.score, 0);
  assert.deepEqual(result.notJustX.findings, []);
  assert.deepEqual(result.spelling, []);
  assert.deepEqual(result.gaps, []);
  assert.equal(result.lint.stats.words, 420);
});

test("edit compares draft and final, reports facts, and agrees with vendored facts guard", () => {
  const result = json("edit", join(ROOT, EN, "draft.md"), join(ROOT, EN, "final.md"), "--format", "article", "--mode", "content");
  assert.equal(result.ok, true);
  assert.equal(result.facts.changed, 0);
  assert.ok(result.before.score > result.after.notJustX.score);
  assert.equal(result.after.notJustX.score, 0);
  assert.deepEqual(result.newPatterns, []);
});

test("strict mode fails on style findings while default check treats them as advisory", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-check-"));
  try {
    const file = join(dir, "caption.md");
    writeFileSync(file, "It's not just a tool, it's a partner for every busy team on the floor.");
    const normal = run("check", file, "--format", "caption");
    assert.equal(normal.status, 0, normal.stderr);
    assert.match(normal.stdout, /en-contrast-frame/);
    const strict = run("check", file, "--format", "caption", "--strict");
    assert.equal(strict.status, 1);
    assert.match(strict.stdout, /Result: FAIL \(strict\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("edit fails when a fact changes or a gap remains", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-edit-"));
  try {
    const before = join(dir, "before.md"), after = join(dir, "after.md");
    writeFileSync(before, "We sold 40 loaves on Monday. The shop opens at seven.");
    writeFileSync(after, "We sold 50 loaves on Tuesday. The shop opens at [fill in: time].");
    const result = run("edit", before, after, "--format", "caption", "--json");
    assert.equal(result.status, 1);
    const data = JSON.parse(result.stdout);
    assert.equal(data.ok, false);
    assert.ok(data.facts.changed > 0);
    assert.ok(data.after.gaps.length > 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("prompt assembly injects workspace files, format contract, channel profile, and target guides", () => {
  const draft = json("prompt", "draft", "--workspace", EN);
  assert.equal(draft.stage, "draft");
  assert.match(draft.prompt, /# Content Brief: Harbor Lane repair morning/);
  assert.match(draft.prompt, /"linter": "document"/);
  assert.match(draft.prompt, /"name": "Blog \/ SEO"/);
  assert.doesNotMatch(draft.prompt, /\{\{[A-Z][A-Z0-9_]*\}\}/);
  const repurpose = json("prompt", "repurpose", "--workspace", EN);
  assert.match(repurpose.prompt, /"caption": \{/);
  assert.match(repurpose.prompt, /"newsletter": \{/);
  assert.doesNotMatch(repurpose.prompt, /\{\{[A-Z][A-Z0-9_]*\}\}/);
  const custom = json("prompt", "brief", "--workspace", EN, "--targets", "email", "--lang", "id");
  assert.match(custom.prompt, /Bahasa Indonesia \(id\)/);
  assert.equal(custom.parameters.targets[0], "email");
});

test("prompt rejects unknown stages, missing workspace, and unknown placeholders never leak", () => {
  const bad = run("prompt", "publish", "--workspace", EN);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Unknown prompt stage/);
  const missing = run("prompt", "draft", "--workspace", join(ROOT, "does-not-exist"));
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /content\.json/);
});

test("init scaffolds an Indonesian workspace and validates content.json parameters", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-init-"));
  try {
    const workspace = join(dir, "kampanye");
    const created = run("init", workspace, "--lang", "id", "--format", "caption", "--channel", "instagram", "--title", "Uji Coba", "--targets", "caption,email", "--json");
    assert.equal(created.status, 0, created.stderr);
    const data = JSON.parse(created.stdout);
    assert.equal(data.config.language, "id");
    assert.equal(data.config.channel, "instagram");
    assert.deepEqual(data.config.targets, ["caption", "email"]);
    for (const file of ["content.json", "brief.md", "notes.md", "research.md", "outline.md", "qa.md", "sources.json"]) assert.ok(existsSync(join(workspace, file)), file);
    assert.ok(existsSync(join(workspace, "repurpose")));
    assert.match(readFileSync(join(workspace, "brief.md"), "utf8"), /# Brief Konten: Uji Coba/);
    const validation = run("validate", workspace);
    assert.equal(validation.status, 1);
    assert.match(validation.stdout, /not ready/);
    const again = run("init", workspace);
    assert.equal(again.status, 1);
    assert.match(again.stderr, /not empty/);
    const forced = run("init", workspace, "--force", "--title", "Baru");
    assert.equal(forced.status, 0, forced.stderr);
    const invalid = run("init", join(dir, "bad"), "--format", "poem");
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /Unknown format/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
