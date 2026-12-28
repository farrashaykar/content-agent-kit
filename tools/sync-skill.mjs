#!/usr/bin/env node
// Copy the upstream not-just-x skill into skills/not-just-x and record an exact manifest.
//   node tools/sync-skill.mjs                         sync from ../not-just-x (or NOT_JUST_X_DIR)
//   node tools/sync-skill.mjs --from <repo-or-dir>    sync from another checkout
//   node tools/sync-skill.mjs --check                 verify manifest hashes, and compare with source when available
//   node tools/sync-skill.mjs --from <path> --check   fail when the vendored copy differs from that source
// Options: --dest <dir>, --manifest <file>, --json. The vendored logic is never edited here.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = join(import.meta.dirname, "..");
const REPOSITORY = "https://github.com/farrashaykar/not-just-x";
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const toPosix = (value) => value.split("\\").join("/");

function flag(args, name, fallback) {
  const index = args.indexOf(`--${name}`);
  if (index < 0) return fallback;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`Missing value for --${name}`);
  return value;
}

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => toPosix(relative(dir, join(entry.parentPath, entry.name))))
    .sort();
}

function hashes(dir) {
  return Object.fromEntries(listFiles(dir).map((file) => [file, sha256(readFileSync(join(dir, file)))]));
}

// The repository normalizes text to LF through .gitattributes. Normalize before hashing and copying so
// the manifest matches every checkout on Windows, Linux, and macOS, even if upstream ships CRLF files.
function normalizedBytes(file) {
  const data = readFileSync(file);
  if (data.includes(0)) return data;
  return Buffer.from(data.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
}

function treeSha(files) {
  const hash = createHash("sha256");
  for (const [file, digest] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) hash.update(`${file}\0${digest}\n`);
  return hash.digest("hex");
}

function git(repo, args) {
  if (!repo) return null;
  const result = spawnSync("git", ["-C", repo, ...args], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
}

export function resolveSource(input) {
  const candidate = resolve(input);
  if (!existsSync(candidate)) throw new Error(`Upstream path does not exist: ${candidate}`);
  const nested = join(candidate, "skills", "not-just-x");
  if (existsSync(join(nested, "SKILL.md"))) return { repo: candidate, skill: nested };
  if (existsSync(join(candidate, "SKILL.md"))) {
    const repo = basename(dirname(candidate)) === "skills" ? dirname(dirname(candidate)) : null;
    return { repo, skill: candidate };
  }
  throw new Error(`No skills/not-just-x/SKILL.md or SKILL.md found under ${candidate}`);
}

export function buildManifest(source, { syncedAt = new Date().toISOString().slice(0, 10) } = {}) {
  const { repo, skill } = resolveSource(source);
  const files = {};
  for (const file of listFiles(skill)) files[file] = sha256(normalizedBytes(join(skill, file)));
  const license = existsSync(join(skill, "LICENSE")) ? join(skill, "LICENSE") : repo ? join(repo, "LICENSE") : null;
  if (!license || !existsSync(license)) throw new Error("Upstream MIT LICENSE file was not found.");
  files.LICENSE = sha256(normalizedBytes(license));
  const commit = repo ? git(repo, ["rev-parse", "HEAD"]) : null;
  const branch = repo ? git(repo, ["rev-parse", "--abbrev-ref", "HEAD"]) : null;
  const status = repo ? git(repo, ["status", "--porcelain", "--", "skills/not-just-x"]) : null;
  return {
    schema: 1,
    name: "not-just-x",
    repository: REPOSITORY,
    source: "skills/not-just-x",
    commit,
    branch,
    dirty: status === null ? null : Boolean(status),
    syncedAt,
    fileCount: Object.keys(files).length,
    treeSha256: treeSha(files),
    files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))),
    _licenseSource: license,
    _skillSource: skill,
  };
}

function publicManifest(manifest) {
  const { _licenseSource, _skillSource, ...rest } = manifest;
  return rest;
}

export function syncSkill({ from, dest, manifestPath, check = false, syncedAt, compareSource = true } = {}) {
  const destination = resolve(dest ?? join(ROOT, "skills", "not-just-x"));
  const recordPath = resolve(manifestPath ?? join(ROOT, "tools", "vendor-manifest.json"));
  const sourceWasGiven = Boolean(from);
  const defaultSource = join(ROOT, "..", "not-just-x");
  const candidate = from ?? process.env.NOT_JUST_X_DIR ?? defaultSource;
  const sourceExists = existsSync(candidate);
  if (sourceWasGiven && !sourceExists) throw new Error(`Upstream path does not exist: ${resolve(candidate)}`);

  if (check) {
    const problems = [];
    let manifest = null;
    if (!existsSync(recordPath)) problems.push(`manifest missing: ${recordPath}`);
    else {
      try { manifest = JSON.parse(readFileSync(recordPath, "utf8")); } catch { problems.push(`manifest is not valid JSON: ${recordPath}`); }
    }
    if (manifest) {
      const current = hashes(destination);
      const expected = manifest.files ?? {};
      for (const file of Object.keys(expected)) if (!(file in current)) problems.push(`missing vendored file: ${file}`);
      for (const file of Object.keys(current)) if (!(file in expected)) problems.push(`unexpected vendored file: ${file}`);
      for (const file of Object.keys(expected)) if (file in current && current[file] !== expected[file]) problems.push(`vendored file differs from manifest: ${file}`);
      const tree = treeSha(current);
      if (Object.keys(expected).length && tree !== manifest.treeSha256) problems.push("vendored tree hash differs from manifest");
      if ((manifest.fileCount ?? Object.keys(expected).length) !== Object.keys(current).length) problems.push("vendored file count differs from manifest");
    }
    let compared = false;
    if (compareSource && sourceExists) {
      const built = buildManifest(candidate, { syncedAt: manifest?.syncedAt });
      const expected = publicManifest(built);
      if (manifest) {
        if (manifest.commit !== expected.commit) problems.push(`upstream commit differs: manifest ${manifest.commit ?? "none"}, source ${expected.commit ?? "none"}`);
        if (manifest.dirty !== expected.dirty) problems.push(`upstream dirty flag differs: manifest ${manifest.dirty}, source ${expected.dirty}`);
      }
      const current = hashes(destination);
      for (const file of Object.keys(expected.files)) {
        if (!(file in current)) problems.push(`source file not vendored: ${file}`);
        else if (current[file] !== expected.files[file]) problems.push(`vendored file differs from source: ${file}`);
      }
      for (const file of Object.keys(current)) if (!(file in expected.files)) problems.push(`vendored file not in source: ${file}`);
      compared = true;
    }
    return { ok: problems.length === 0, mode: "check", comparedSource: compared, source: compared ? resolve(candidate) : null, destination, manifestPath: recordPath, problems };
  }

  if (!sourceExists) throw new Error(`Upstream path does not exist: ${resolve(candidate)}. Pass --from <checkout> or set NOT_JUST_X_DIR.`);
  const manifest = buildManifest(candidate, { syncedAt });
  // Keep the previous sync date when the upstream snapshot is identical, so a scheduled run does not open a no-op PR every day.
  if (existsSync(recordPath)) {
    try {
      const previous = JSON.parse(readFileSync(recordPath, "utf8"));
      const sameFiles = JSON.stringify(previous.files ?? {}) === JSON.stringify(manifest.files);
      if (previous.commit === manifest.commit && previous.dirty === manifest.dirty && previous.treeSha256 === manifest.treeSha256 && sameFiles && previous.syncedAt) manifest.syncedAt = previous.syncedAt;
    } catch { /* an unreadable old manifest is replaced */ }
  }
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  for (const file of Object.keys(manifest.files)) {
    const sourceFile = file === "LICENSE" ? manifest._licenseSource : join(manifest._skillSource, file);
    const targetFile = join(destination, file);
    mkdirSync(dirname(targetFile), { recursive: true });
    writeFileSync(targetFile, normalizedBytes(sourceFile));
  }
  mkdirSync(dirname(recordPath), { recursive: true });
  writeFileSync(recordPath, `${JSON.stringify(publicManifest(manifest), null, 2)}\n`);
  const checkResult = syncSkill({ from: candidate, dest: destination, manifestPath: recordPath, check: true });
  if (!checkResult.ok) throw new Error(`sync verification failed: ${checkResult.problems.join("; ")}`);
  return { ok: true, mode: "sync", comparedSource: true, source: resolve(candidate), destination, manifestPath: recordPath, manifest: publicManifest(manifest), problems: [] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    const check = args.includes("--check");
    const from = flag(args, "from", undefined);
    const dest = flag(args, "dest", undefined);
    const manifestPath = flag(args, "manifest", undefined);
    const result = syncSkill({ from, dest, manifestPath, check });
    if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
    else if (check) {
      if (result.ok) console.log(`ok: manifest and vendored files match${result.comparedSource ? ` (source ${result.source})` : " (source not available, manifest self-check only)"}`);
      else { console.error("not-just-x drift:"); for (const problem of result.problems) console.error(`  ${problem}`); }
    } else {
      console.log(`synced ${result.manifest.fileCount} files from ${result.source}`);
      console.log(`commit ${result.manifest.commit ?? "unknown"}, dirty=${result.manifest.dirty}, tree ${result.manifest.treeSha256.slice(0, 12)}`);
      console.log(`wrote ${result.manifestPath}`);
    }
    if (!result.ok) process.exitCode = 1;
  } catch (error) {
    console.error(`sync-skill: ${error.message}`);
    process.exitCode = 1;
  }
}
