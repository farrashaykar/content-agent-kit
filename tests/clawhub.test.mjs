import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const ROOT = resolve(import.meta.dirname, "..");
const run = (args, cwd = ROOT) => spawnSync(process.execPath, args, { cwd, encoding: "utf8" });

function markdownFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownFiles(path));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) out.push(path);
  }
  return out;
}

test("ClawHub standalone bundle carries the engine, CLI, templates, and package-relative references", () => {
  const out = mkdtempSync(join(tmpdir(), "cak-clawhub-"));
  const workspace = mkdtempSync(join(tmpdir(), "cak-clawhub-ws-"));
  try {
    const build = run([join(ROOT, "tools", "build-clawhub.mjs"), "--out", out]);
    assert.equal(build.status, 0, build.stderr || build.stdout);

    for (const rel of [
      "SKILL.md", "LICENSE", "docs/UPDATING.md",
      "agents/content-director.md", "config/formats.json", "config/channels.json",
      "prompts/01-brief.md", "references/editorial.md", "workflows/full-pipeline.md",
      "tools/kit.mjs", "tools/install-skills.mjs", "tools/spelling.mjs",
      "tools/lib/formats.mjs", "tools/lib/workspace.mjs", "tools/lib/self-update.mjs",
      "templates/en/brief.md", "templates/id/brief.md", "templates/sources.json",
      "skills/content-agent-kit/SKILL.md", "skills/not-just-x/SKILL.md", "skills/not-just-x/scripts/slop.mjs",
    ]) assert.ok(existsSync(join(out, rel)), `missing ${rel}`);

    const skill = readFileSync(join(out, "SKILL.md"), "utf8");
    assert.match(skill, /skills\/not-just-x\/SKILL\.md/);
    assert.doesNotMatch(skill, /\.\.\/not-just-x\//);
    assert.match(skill, /standalone package install/i);
    assert.match(skill, /docs\/UPDATING\.md/);
    assert.doesNotMatch(skill, /\.\.\/\.\.\/docs\/UPDATING\.md/);

    for (const dir of ["agents", "workflows", "prompts", "references"]) {
      for (const file of markdownFiles(join(out, dir))) {
        const text = readFileSync(file, "utf8");
        assert.doesNotMatch(text, /\.\.\/not-just-x\//, file);
      }
    }
    assert.match(readFileSync(join(out, "skills", "content-agent-kit", "SKILL.md"), "utf8"), /\.\.\/not-just-x\/SKILL\.md/);

    const init = run([join(out, "tools", "kit.mjs"), "init", workspace, "--lang", "en", "--format", "article", "--channel", "blog", "--title", "Standalone bundle check"], out);
    assert.equal(init.status, 0, init.stderr || init.stdout);
    assert.ok(existsSync(join(workspace, "brief.md")));
    assert.ok(existsSync(join(workspace, "sources.json")));

    const prompt = run([join(out, "tools", "kit.mjs"), "prompt", "brief", "--workspace", workspace], out);
    assert.equal(prompt.status, 0, prompt.stderr || prompt.stdout);
    assert.match(prompt.stdout, /Stage 1: Content brief/);

    const update = run([join(out, "tools", "kit.mjs"), "update"], out);
    assert.equal(update.status, 0, update.stderr || update.stdout);
    assert.match(update.stdout, /Not a Git checkout|UP TO DATE/i);
  } finally {
    rmSync(out, { recursive: true, force: true });
    rmSync(workspace, { recursive: true, force: true });
  }
});
