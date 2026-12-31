import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const ROOT = join(import.meta.dirname, "..");
const CLI = join(ROOT, "tools", "action.mjs");

function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout.trim();
}

test("action.yml is a composite action that runs the local content checker", () => {
  const text = readFileSync(join(ROOT, "action.yml"), "utf8");
  assert.match(text, /^name: content-agent-kit content check/m);
  assert.match(text, /using: composite/);
  for (const input of ["format", "files", "channel", "mode", "strict", "paths", "base-sha", "head-sha"]) assert.match(text, new RegExp(`^  ${input}:`, "m"), input);
  assert.match(text, /node "\$\{\{ github\.action_path \}\}\/tools\/action\.mjs"/);
  assert.match(text, /shell: bash/);
  assert.doesNotMatch(text, /uses:\s*actions\//);
});

test("action.yml metadata fits GitHub Marketplace limits", () => {
  const text = readFileSync(join(ROOT, "action.yml"), "utf8");
  const name = text.match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const description = text.match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const icon = text.match(/^\s+icon:\s*([a-z0-9-]+)\s*$/m)?.[1] ?? "";
  const color = text.match(/^\s+color:\s*([a-z-]+)\s*$/m)?.[1] ?? "";
  assert.ok(name.length > 0 && name.length <= 255, `name must be 1-255 characters, got ${name.length}`);
  assert.ok(description.length > 0 && description.length <= 125, `description must be 1-125 characters, got ${description.length}`);
  assert.match(icon, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, "branding.icon must be a Feather icon name");
  assert.ok(["white", "yellow", "blue", "green", "orange", "red", "purple", "gray-dark"].includes(color), `branding.color must be an allowed Marketplace color, got ${color}`);
});

test("action CLI checks explicit files and fails on format errors", () => {
  const pass = spawnSync(process.execPath, [CLI, "--files", "examples/en/community-repair/final.md", "--format", "article", "--channel", "blog", "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(pass.status, 0, pass.stderr);
  const passed = JSON.parse(pass.stdout);
  assert.equal(passed.ok, true);
  assert.equal(passed.checked, 1);
  assert.equal(passed.files[0].file, "examples/en/community-repair/final.md");
  const dir = mkdtempSync(join(tmpdir(), "kit-action-file-"));
  try {
    const bad = join(dir, "bad.md");
    writeFileSync(bad, "Short\n");
    const failed = spawnSync(process.execPath, [CLI, "--files", bad, "--format", "caption", "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(failed.status, 1);
    const parsed = JSON.parse(failed.stdout);
    assert.equal(parsed.ok, false);
    assert.equal(parsed.files[0].formatOk, false);
    const missing = spawnSync(process.execPath, [CLI, "--files", join(dir, "missing.md"), "--format", "article"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /Content file not found/);
    const badFormat = spawnSync(process.execPath, [CLI, "--files", "examples/en/community-repair/final.md", "--format", "poem"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(badFormat.status, 1);
    assert.match(badFormat.stderr, /Unknown format/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("action CLI detects changed Markdown files in a git diff and honors path filters", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-action-git-"));
  try {
    git(dir, ["init", "-q"]);
    git(dir, ["config", "user.email", "test@example.org"]);
    git(dir, ["config", "user.name", "Test"]);
    writeFileSync(join(dir, "README.md"), "# Base\n");
    git(dir, ["add", "README.md"]);
    git(dir, ["commit", "-q", "-m", "base"]);
    const base = git(dir, ["rev-parse", "HEAD"]);
    mkdirSync(join(dir, "content"), { recursive: true });
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "content", "post.md"), "A concrete caption with enough characters to pass the minimum check.\n");
    writeFileSync(join(dir, "docs", "notes.md"), "Short\n");
    writeFileSync(join(dir, "content", "asset.txt"), "not markdown\n");
    git(dir, ["add", "."]);
    git(dir, ["commit", "-q", "-m", "content"]);
    const head = git(dir, ["rev-parse", "HEAD"]);
    const run = spawnSync(process.execPath, [CLI, "--format", "caption", "--paths", "content/", "--base-sha", base, "--head-sha", head, "--json"], { cwd: dir, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    const parsed = JSON.parse(run.stdout);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.checked, 1);
    assert.equal(parsed.files[0].file, "content/post.md");
    const noFilter = spawnSync(process.execPath, [CLI, "--format", "caption", "--paths", "empty/", "--base-sha", base, "--head-sha", head, "--json"], { cwd: dir, encoding: "utf8" });
    assert.equal(noFilter.status, 0, noFilter.stderr);
    assert.equal(JSON.parse(noFilter.stdout).checked, 0);
    const all = spawnSync(process.execPath, [CLI, "--format", "caption", "--base-sha", base, "--head-sha", head, "--json"], { cwd: dir, encoding: "utf8" });
    assert.equal(all.status, 1);
    assert.equal(JSON.parse(all.stdout).checked, 2);
    const envRun = spawnSync(process.execPath, [CLI], { cwd: dir, encoding: "utf8", env: { ...process.env, INPUT_FORMAT: "caption", INPUT_PATHS: "content/", INPUT_BASE_SHA: base, INPUT_HEAD_SHA: head, INPUT_STRICT: "false", INPUT_FILES: "" } });
    assert.equal(envRun.status, 0, envRun.stderr || envRun.stdout);
    assert.match(envRun.stdout, /PASS content\/post\.md/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
