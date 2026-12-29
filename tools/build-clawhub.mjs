#!/usr/bin/env node
// Build a standalone ClawHub skill package from the repository sources.
// The published ClawHub skill lives in one folder, so it must carry the core
// skill, the vendored not-just-x engine, templates, and the CLI helper files
// instead of relying on paths outside skills/content-agent-kit.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(import.meta.dirname, "..");
const DEFAULT_OUT = join(ROOT, "dist", "clawhub", "content-agent-kit");
const TOOL_FILES = [
  "tools/kit.mjs",
  "tools/install-skills.mjs",
  "tools/spelling.mjs",
  "tools/lib/formats.mjs",
  "tools/lib/workspace.mjs",
  "tools/lib/self-update.mjs",
];
const UPDATE_STEP_OLD = "1. Keep the kit current before starting, if network access is allowed. In a clean Git clone of `content-agent-kit`, run `node tools/kit.mjs update --quiet` once. In a managed install (when `../.content-agent-kit-update.mjs` and `../.content-agent-kit-manifest.json` exist next to this skill), run `node ../.content-agent-kit-update.mjs --quiet` once. If the working tree is dirty, the updater is unavailable, or the agent is offline, skip it, continue, and do not retry in a loop. Never pull over local changes.";
const UPDATE_STEP_NEW = "1. Keep the kit current before starting, if network access is allowed. In a clean Git clone of `content-agent-kit`, run `node tools/kit.mjs update --quiet` once. In a managed install (when `../.content-agent-kit-update.mjs` and `../.content-agent-kit-manifest.json` exist next to this skill), run `node ../.content-agent-kit-update.mjs --quiet` once. In a standalone package install (for example from ClawHub), there is no Git remote to update: skip this step and reinstall a newer package when available. If the working tree is dirty, the updater is unavailable, or the agent is offline, skip it, continue, and do not retry in a loop. Never pull over local changes.";
const STAY_CURRENT_OLD = "- **Stay current.** Use the updater described in `../../docs/UPDATING.md` when available. Installed skill copies update through their bundled `.content-agent-kit-update.mjs`; do not edit managed copies by hand.";
const STAY_CURRENT_NEW = "- **Stay current.** In a Git clone, use the updater described in `docs/UPDATING.md` when available. Installed skill copies update through their bundled `.content-agent-kit-update.mjs`; standalone package installs are refreshed by reinstalling a newer package; do not edit managed copies by hand.";

function assertSafeOutput(out) {
  const rel = relative(ROOT, out);
  const inside = rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
  if (out === ROOT || (inside && rel.split(sep)[0] !== "dist")) {
    throw new Error(`Refusing to overwrite ${out}: choose a path outside the repository or under dist/`);
  }
}

function copyFile(rel, out) {
  const src = join(ROOT, rel);
  const dest = join(out, rel);
  if (!existsSync(src)) throw new Error(`Missing source file: ${rel}`);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
}

function rewriteMarkdown(dir, replacements) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteMarkdown(path, replacements);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      const before = readFileSync(path, "utf8");
      let after = before;
      for (const [from, to] of replacements) after = after.split(from).join(to);
      if (after !== before) writeFileSync(path, after, "utf8");
    }
  }
}

function replaceExact(path, from, to) {
  const before = readFileSync(path, "utf8");
  if (!before.includes(from)) throw new Error(`Expected text not found in ${path}: ${from.slice(0, 80)}`);
  writeFileSync(path, before.split(from).join(to), "utf8");
}

function countFiles(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) count += countFiles(join(dir, entry.name));
    else if (entry.isFile()) count += 1;
  }
  return count;
}

export function buildClawHubPackage({ out = DEFAULT_OUT } = {}) {
  const destination = resolve(out);
  assertSafeOutput(destination);
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });

  // Skill files at the package root (what a skill-reading agent opens).
  cpSync(join(ROOT, "skills", "content-agent-kit"), destination, { recursive: true });
  // Repository-layout copies for the bundled CLI (ROOT/skills/content-agent-kit).
  cpSync(join(ROOT, "skills", "content-agent-kit"), join(destination, "skills", "content-agent-kit"), { recursive: true });
  cpSync(join(ROOT, "skills", "not-just-x"), join(destination, "skills", "not-just-x"), { recursive: true });
  cpSync(join(ROOT, "templates"), join(destination, "templates"), { recursive: true });
  copyFile("LICENSE", destination);
  copyFile("docs/UPDATING.md", destination);
  for (const file of TOOL_FILES) copyFile(file, destination);

  // Root skill instructions run from the package root; point them at the bundled engine.
  // Keep the repo-layout copy under skills/content-agent-kit unchanged: its
  // ../not-just-x/ paths resolve correctly from there for the bundled CLI.
  const skillPath = join(destination, "SKILL.md");
  replaceExact(skillPath, "../not-just-x/", "skills/not-just-x/");
  replaceExact(skillPath, UPDATE_STEP_OLD, UPDATE_STEP_NEW);
  replaceExact(skillPath, STAY_CURRENT_OLD, STAY_CURRENT_NEW);
  for (const dir of ["agents", "workflows", "prompts", "references"]) {
    rewriteMarkdown(join(destination, dir), [["../not-just-x/", "skills/not-just-x/"]]);
  }

  const summary = {
    out: destination,
    files: countFiles(destination),
    bytes: statSync(destination).size,
  };
  return summary;
}

function main() {
  const args = process.argv.slice(2);
  let out = DEFAULT_OUT;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--out") {
      const value = args[i + 1];
      if (!value) throw new Error("--out requires a directory");
      out = resolve(value);
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${args[i]}`);
    }
  }
  const result = buildClawHubPackage({ out });
  console.log(`Built standalone ClawHub package: ${result.out} (${result.files} files)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
