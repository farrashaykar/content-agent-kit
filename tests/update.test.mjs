import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { MANIFEST_NAME, UPDATER_NAME, installManagedSkills, obtainSource, sourceSnapshot } from "../tools/install-skills.mjs";
import { updateFromOrigin, updateKit } from "../tools/lib/self-update.mjs";

const ROOT = join(import.meta.dirname, "..");
const INSTALLER = join(ROOT, "tools", "install-skills.mjs");
const makeTemp = (prefix) => mkdtempSync(join(tmpdir(), prefix));
const readText = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const git = (cwd, args) => {
  const result = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8" });
  assert.equal(result.status, 0, `${args.join(" ")}: ${result.stderr || result.stdout}`);
  return result.stdout.trim();
};

function fakeSource(dir, label = "v1") {
  mkdirSync(join(dir, "skills", "content-agent-kit"), { recursive: true });
  mkdirSync(join(dir, "skills", "not-just-x"), { recursive: true });
  mkdirSync(join(dir, "tools"), { recursive: true });
  writeFileSync(join(dir, "skills", "content-agent-kit", "SKILL.md"), `# content-agent-kit ${label}\n`);
  writeFileSync(join(dir, "skills", "not-just-x", "SKILL.md"), `# not-just-x ${label}\n`);
  cpSync(INSTALLER, join(dir, "tools", "install-skills.mjs"));
  return dir;
}

test("installer writes both skills, manifest, and standalone updater; check reports current", () => {
  const base = makeTemp("kit-install-");
  try {
    const target = join(base, "skills");
    mkdirSync(join(target, "other-skill"), { recursive: true });
    writeFileSync(join(target, "other-skill", "SKILL.md"), "# keep me\n");
    const installed = installManagedSkills({ target, source: ROOT, mode: "install" });
    assert.equal(installed.upToDate, true);
    assert.ok(existsSync(join(target, "content-agent-kit", "SKILL.md")));
    assert.ok(existsSync(join(target, "content-agent-kit", "agents", "content-director.md")));
    assert.ok(existsSync(join(target, "content-agent-kit", "workflows", "full-pipeline.md")));
    assert.ok(existsSync(join(target, "content-agent-kit", "prompts", "01-brief.md")));
    assert.ok(existsSync(join(target, "content-agent-kit", "config", "formats.json")));
    assert.ok(existsSync(join(target, "not-just-x", "LICENSE")));
    assert.ok(existsSync(join(target, UPDATER_NAME)));
    const manifest = JSON.parse(readFileSync(join(target, MANIFEST_NAME), "utf8"));
    assert.equal(manifest.schema, 1);
    assert.ok(manifest.files["content-agent-kit/SKILL.md"]);
    assert.ok(manifest.files[UPDATER_NAME]);
    assert.equal(readFileSync(join(target, "other-skill", "SKILL.md"), "utf8"), "# keep me\n");
    const checked = installManagedSkills({ target, source: ROOT, mode: "update", check: true });
    assert.equal(checked.ok, true, JSON.stringify(checked.differences));
    assert.equal(checked.upToDate, true);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("installer refuses an unmanaged existing skill folder unless forced", () => {
  const base = makeTemp("kit-install-conflict-");
  try {
    const source = fakeSource(join(base, "source"));
    const target = join(base, "target");
    mkdirSync(join(target, "content-agent-kit"), { recursive: true });
    writeFileSync(join(target, "content-agent-kit", "SKILL.md"), "mine");
    assert.throws(() => installManagedSkills({ target, source, mode: "install" }), /already contains content-agent-kit/);
    const forced = installManagedSkills({ target, source, mode: "install", force: true });
    assert.equal(forced.upToDate, true);
    assert.match(readFileSync(join(target, "content-agent-kit", "SKILL.md"), "utf8"), /v1/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("installer detects upstream changes, local edits, force overwrite, and standalone updater CLI", () => {
  const base = makeTemp("kit-update-");
  try {
    const source = fakeSource(join(base, "source"));
    const target = join(base, "skills");
    installManagedSkills({ target, source, mode: "install" });
    const updater = join(target, UPDATER_NAME);
    const checkUpdater = () => spawnSync(process.execPath, [updater, "--from", source, "--check", "--json"], { encoding: "utf8" });
    const runUpdater = (...args) => spawnSync(process.execPath, [updater, "--from", source, ...args, "--json"], { encoding: "utf8" });
    assert.equal(checkUpdater().status, 0, checkUpdater().stderr);
    writeFileSync(join(source, "skills", "content-agent-kit", "SKILL.md"), "# content-agent-kit v2\n");
    const stale = checkUpdater();
    assert.equal(stale.status, 1);
    const staleJson = JSON.parse(stale.stdout);
    assert.equal(staleJson.upToDate, false);
    assert.ok(staleJson.differences.some((entry) => entry.includes("differs from upstream")));
    const updated = runUpdater();
    assert.equal(updated.status, 0, updated.stderr);
    assert.match(readFileSync(join(target, "content-agent-kit", "SKILL.md"), "utf8"), /v2/);
    assert.equal(checkUpdater().status, 0);
    writeFileSync(join(source, "skills", "not-just-x", "SKILL.md"), "# not-just-x v3\n");
    writeFileSync(join(target, "content-agent-kit", "SKILL.md"), "# local edit\n");
    const local = checkUpdater();
    assert.equal(local.status, 1);
    assert.ok(JSON.parse(local.stdout).differences.some((entry) => entry.includes("modified locally")));
    const blocked = runUpdater();
    assert.equal(blocked.status, 1);
    assert.match(blocked.stderr, /modified locally/);
    const forced = runUpdater("--force");
    assert.equal(forced.status, 0, forced.stderr);
    assert.match(readFileSync(join(target, "content-agent-kit", "SKILL.md"), "utf8"), /v2/);
    assert.match(readFileSync(join(target, "not-just-x", "SKILL.md"), "utf8"), /v3/);
    const after = spawnSync(process.execPath, [updater, "--from", source, "--check"], { encoding: "utf8" });
    assert.equal(after.status, 0, after.stdout + after.stderr);
    assert.match(after.stdout, /up to date/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("source snapshot reads local checkouts and obtainSource cleans temporary clones", () => {
  const base = makeTemp("kit-source-");
  try {
    const source = fakeSource(join(base, "source"), "local");
    const snapshot = sourceSnapshot(source);
    assert.ok(snapshot.files["content-agent-kit/SKILL.md"]);
    assert.ok(snapshot.files["not-just-x/SKILL.md"]);
    assert.ok(snapshot.files[UPDATER_NAME]);
    const obtained = obtainSource(source);
    assert.equal(obtained.repo, source);
    obtained.cleanup();
    assert.equal(existsSync(source), true);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("updateKit refreshes a managed install from a non-git local snapshot and reports check status", () => {
  const base = makeTemp("kit-updatekit-");
  try {
    const source = fakeSource(join(base, "source"), "a");
    const target = join(base, "skills");
    installManagedSkills({ target, source, mode: "install" });
    writeFileSync(join(source, "skills", "content-agent-kit", "SKILL.md"), "# content-agent-kit b\n");
    const check = updateKit({ repo: source, installTarget: target, check: true });
    assert.equal(check.git.isGit, false);
    assert.equal(check.install.ok, false);
    assert.equal(check.install.upToDate, false);
    const updated = updateKit({ repo: source, installTarget: target });
    assert.equal(updated.install.changed, true);
    assert.match(readFileSync(join(target, "content-agent-kit", "SKILL.md"), "utf8"), /content-agent-kit b/);
    const current = updateKit({ repo: source, installTarget: target, check: true });
    assert.equal(current.install.ok, true);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("updateFromOrigin fast-forwards a clean clone, reports check status, and refuses a dirty tree", () => {
  const base = makeTemp("kit-git-update-");
  try {
    const remote = join(base, "remote.git");
    const author = join(base, "author");
    const consumer = join(base, "consumer");
    assert.equal(spawnSync("git", ["init", "--bare", "--initial-branch=main", remote], { encoding: "utf8" }).status, 0);
    assert.equal(spawnSync("git", ["clone", remote, author], { encoding: "utf8" }).status, 0);
    git(author, ["config", "user.name", "Test"]);
    git(author, ["config", "user.email", "test@example.com"]);
    writeFileSync(join(author, "README.md"), "v1\n");
    git(author, ["add", "README.md"]);
    git(author, ["commit", "-m", "v1"]);
    git(author, ["push", "origin", "main"]);
    assert.equal(spawnSync("git", ["clone", "-b", "main", remote, consumer], { encoding: "utf8" }).status, 0);
    git(author, ["config", "user.name", "Test"]);
    writeFileSync(join(author, "README.md"), "v2\n");
    git(author, ["commit", "-am", "v2"]);
    git(author, ["push", "origin", "main"]);
    const check = updateFromOrigin(consumer, { check: true });
    assert.equal(check.upToDate, false);
    assert.equal(check.behind, 1);
    assert.equal(readText(join(consumer, "README.md")), "v1\n");
    const updated = updateFromOrigin(consumer);
    assert.equal(updated.updated, true);
    assert.equal(updated.upToDate, true);
    assert.equal(readText(join(consumer, "README.md")), "v2\n");
    writeFileSync(join(consumer, "README.md"), "local change\n");
    writeFileSync(join(author, "README.md"), "v3\n");
    git(author, ["commit", "-am", "v3"]);
    git(author, ["push", "origin", "main"]);
    const dirtyCheck = updateFromOrigin(consumer, { check: true });
    assert.equal(dirtyCheck.upToDate, false);
    assert.equal(dirtyCheck.dirty, true);
    assert.throws(() => updateFromOrigin(consumer), /local changes/);
    assert.equal(readText(join(consumer, "README.md")), "local change\n");
  } finally { rmSync(base, { recursive: true, force: true }); }
});
