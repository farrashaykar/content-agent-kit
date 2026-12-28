import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { syncSkill } from "../tools/sync-skill.mjs";

const ROOT = join(import.meta.dirname, "..");
const DEST = join(ROOT, "skills", "not-just-x");
const MANIFEST = join(ROOT, "tools", "vendor-manifest.json");
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const listFiles = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => relative(dir, join(entry.parentPath, entry.name)).split("\\").join("/")).sort();

test("vendor manifest records the upstream snapshot and every vendored file hash", () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  assert.equal(manifest.schema, 1);
  assert.equal(manifest.name, "not-just-x");
  assert.equal(manifest.repository, "https://github.com/farrashaykar/not-just-x");
  assert.match(manifest.commit, /^[0-9a-f]{40}$/);
  assert.equal(typeof manifest.dirty, "boolean");
  assert.equal(manifest.fileCount, Object.keys(manifest.files).length);
  assert.ok(manifest.fileCount >= 28);
  const actual = listFiles(DEST);
  assert.deepEqual(actual, Object.keys(manifest.files).sort());
  for (const [file, digest] of Object.entries(manifest.files)) assert.equal(sha256(readFileSync(join(DEST, file))), digest, file);
  const tree = createHash("sha256");
  for (const [file, digest] of Object.entries(manifest.files).sort(([a], [b]) => a.localeCompare(b))) tree.update(`${file}\0${digest}\n`);
  assert.equal(tree.digest("hex"), manifest.treeSha256);
  assert.ok(actual.includes("SKILL.md") && actual.includes("LICENSE") && actual.includes("rules/weights.json") && actual.includes("scripts/check.mjs"));
});

test("vendored license keeps upstream copyright and MIT terms", () => {
  const license = readFileSync(join(DEST, "LICENSE"), "utf8");
  assert.match(license, /MIT License/);
  assert.match(license, /Copyright \(c\) 2026 Farras Haykar/);
});

test("manifest self-check passes", () => {
  const result = syncSkill({ check: true, compareSource: false });
  assert.equal(result.ok, true, result.problems.join("; "));
  assert.equal(result.mode, "check");
  assert.equal(result.comparedSource, false);
});

test("vendored copy matches the sibling upstream checkout when one exists at the recorded commit", (t) => {
  const upstream = join(ROOT, "..", "not-just-x");
  if (!existsSync(upstream)) { t.skip("sibling not-just-x checkout is not available in this environment"); return; }
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  const head = require_commit(upstream);
  const status = spawnSync("git", ["-C", upstream, "status", "--porcelain", "--", "skills/not-just-x"], { encoding: "utf8" });
  if (status.status !== 0) { t.skip("sibling not-just-x is not a readable Git checkout"); return; }
  if (status.stdout.trim() || head !== manifest.commit) {
    t.skip(`sibling upstream is being edited or is at ${head.slice(0, 7)} while the manifest records ${String(manifest.commit).slice(0, 7)}; the GitHub sync workflow only merges clean upstream main after tests`);
    return;
  }
  const result = syncSkill({ from: upstream, check: true });
  assert.equal(result.comparedSource, true);
  assert.equal(result.ok, true, `run npm run sync:skill: ${result.problems.join("; ")}`);
  assert.equal(manifest.commit, head);
});

function require_commit(repo) {
  const result = spawnSync("git", ["-C", repo, "rev-parse", "HEAD"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

test("sync copies files and license, removes stale files, and check detects drift in either direction", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-sync-"));
  try {
    const upstream = join(dir, "upstream");
    const skill = join(upstream, "skills", "not-just-x");
    mkdirSync(join(skill, "references"), { recursive: true });
    writeFileSync(join(skill, "SKILL.md"), "---\nname: not-just-x\n---\n\n# Fake upstream\n");
    writeFileSync(join(skill, "references", "content.md"), "# Content\n");
    writeFileSync(join(skill, "references", "windows.md"), "line one\r\nline two\r\n");
    writeFileSync(join(upstream, "LICENSE"), "MIT License\n\nCopyright (c) 2026 Fake\n");
    const dest = join(dir, "vendored"), manifestPath = join(dir, "manifest.json");
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, "stale.md"), "remove me");
    const synced = syncSkill({ from: upstream, dest, manifestPath, syncedAt: "2026-01-02" });
    assert.equal(synced.ok, true);
    assert.deepEqual(listFiles(dest), ["LICENSE", "SKILL.md", "references/content.md", "references/windows.md"]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    assert.equal(manifest.fileCount, 4);
    assert.equal(manifest.syncedAt, "2026-01-02");
    assert.equal(manifest.commit, null);
    assert.equal(manifest.files["LICENSE"], sha256("MIT License\n\nCopyright (c) 2026 Fake\n"));
    assert.equal(readFileSync(join(dest, "references", "windows.md"), "utf8"), "line one\nline two\n");
    assert.equal(manifest.files["references/windows.md"], sha256("line one\nline two\n"));
    assert.equal(syncSkill({ from: upstream, dest, manifestPath, check: true }).ok, true);
    const noOp = syncSkill({ from: upstream, dest, manifestPath, syncedAt: "2026-01-03" });
    assert.equal(JSON.parse(readFileSync(manifestPath, "utf8")).syncedAt, "2026-01-02", "an unchanged re-sync keeps the old date and produces no manifest diff");
    assert.equal(noOp.manifest.syncedAt, "2026-01-02");
    writeFileSync(join(skill, "references", "content.md"), "# Content changed upstream\n");
    const upstreamDrift = syncSkill({ from: upstream, dest, manifestPath, check: true });
    assert.equal(upstreamDrift.ok, false);
    assert.ok(upstreamDrift.problems.some((problem) => /differs from source/.test(problem)));
    assert.ok(!upstreamDrift.problems.some((problem) => /differs from manifest/.test(problem)));
    writeFileSync(join(dest, "references", "content.md"), "# Tampered locally\n");
    const localDrift = syncSkill({ from: upstream, dest, manifestPath, check: true });
    assert.ok(localDrift.problems.some((problem) => /differs from manifest/.test(problem)));
    assert.ok(localDrift.problems.some((problem) => /differs from source/.test(problem)));
    assert.throws(() => syncSkill({ from: join(dir, "missing"), dest, manifestPath }), /does not exist/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
