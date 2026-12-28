import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { test } from "node:test";

const ROOT = join(import.meta.dirname, "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const SKIP_DIRS = new Set([".git", "node_modules", ".upstream"]);
function allFiles(dir = ROOT, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) { if (!SKIP_DIRS.has(entry.name)) allFiles(join(dir, entry.name), out); }
    else if (entry.isFile()) out.push(join(dir, entry.name));
  }
  return out;
}
const files = allFiles();
const relFiles = files.map((file) => relative(ROOT, file).split("\\").join("/"));

test("required project files exist", () => {
  for (const file of [
    "AGENTS.md", "README.md", "README.id.md", "LICENSE", "CREDITS.md", "CITATION.cff", "CHANGELOG.md", "CONTRIBUTING.md", "SECURITY.md", "package.json",
    "skills/content-agent-kit/SKILL.md", "skills/not-just-x/SKILL.md", "skills/not-just-x/LICENSE",
    "docs/ARCHITECTURE.md", "docs/ROADMAP.md", "docs/FORMATS.md", "docs/CHANNELS.md", "docs/MIGRATION.md",
    "docs/assets/banner.svg", "docs/assets/demo.svg", "docs/assets/demo.txt",
    "evals/README.md", "evals/rubric.md", "evals/grade.mjs", "evals/run.mjs", "evals/score.mjs", "evals/freeze.mjs", "evals/test-lock.json",
    "examples/README.md", "examples/en/community-repair/final.md", "examples/id/balai-perbaikan/final.md",
    "tools/kit.mjs", "tools/spelling.mjs", "tools/sync-skill.mjs", "tools/links.mjs", "tools/visuals.mjs", "tools/vendor-manifest.json",
    ".github/workflows/test.yml", ".github/workflows/sync-not-just-x.yml",
  ]) assert.ok(existsSync(join(ROOT, file)), file);
});

test("package.json is private, zero-dependency, and Node 20+", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.name, "content-agent-kit");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.private, true);
  assert.equal(pkg.engines.node, ">=20");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  for (const script of ["test", "links", "visuals", "visuals:check", "kit", "spell", "sync:skill", "sync:check", "eval:practice", "eval:test", "eval:grade"]) assert.ok(pkg.scripts[script], script);
  assert.match(pkg.scripts.test, /node --test tests\/\*\.test\.mjs/);
});

test("READMEs keep the switcher, contain no em dash, and use no dash or asterisk bullets", () => {
  const readmes = readdirSync(ROOT).filter((name) => /^README(?:\.[\w-]+)?\.md$/.test(name)).sort();
  assert.deepEqual(readmes, ["README.id.md", "README.md"]);
  for (const readme of readmes) {
    const text = read(readme);
    for (const other of readmes) if (other !== readme) assert.ok(text.includes(`href="${other}"`), `${readme} misses ${other}`);
    assert.ok(!text.includes("\u2014"), `${readme} contains an em dash`);
    let inFence = false;
    for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
      if (/^\s*```/.test(line)) { inFence = !inFence; continue; }
      if (inFence) continue;
      assert.ok(!/^\s*[-*+]\s+/.test(line), `${readme} has a bullet list line: ${line.slice(0, 60)}`);
    }
    for (const format of ["caption", "thread", "newsletter", "article", "email", "script", "carousel", "report", "pitch deck", "one-pager", "proposal", "policy brief"]) assert.ok(text.toLowerCase().includes(format), `${readme} misses ${format}`);
    for (const channel of ["LinkedIn", "Threads", "Instagram", "TikTok", "YouTube Shorts", "Facebook", "Blog", "Newsletter", "Email"]) assert.ok(text.includes(channel), `${readme} misses ${channel}`);
  }
});

test("public files contain no personal archive folders, media, model weights, or secrets", () => {
  const forbiddenDirs = ["rekaman", "konteks", "rencana", "analitik", "konten", "template", ".claude"];
  for (const dir of forbiddenDirs) assert.ok(!existsSync(join(ROOT, dir)), `private archive folder present: ${dir}`);
  const forbiddenExt = new Set([".mp3", ".wav", ".flac", ".m4a", ".ogg", ".mp4", ".mov", ".webm", ".safetensors", ".bin", ".onnx", ".pt", ".pth", ".xlsx", ".zip", ".env", ".pem", ".key"]);
  for (const file of relFiles) assert.ok(!forbiddenExt.has(extname(file).toLowerCase()), `forbidden artifact: ${file}`);
  const secretPatterns = [/sk_[a-f0-9]{32,}/, /sk-ant-[\w-]{20,}/, /gh[opsu]_\w{30,}/, /github_pat_\w{30,}/, /figd_[\w-]{20,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE KEY/];
  for (const file of files) {
    const rel = relative(ROOT, file).split("\\").join("/");
    if (rel === "tests/repo.test.mjs") continue;
    if (![".md", ".json", ".mjs", ".js", ".yml", ".yaml", ".cff", ".txt", ".svg"].includes(extname(file).toLowerCase())) continue;
    const text = readFileSync(file, "utf8");
    assert.ok(!text.includes("\uFFFD"), `replacement character in ${rel}`);
    for (const pattern of secretPatterns) assert.ok(!pattern.test(text), `possible secret in ${rel}: ${pattern}`);
  }
});

test("personal name appears only in credit, citation, migration, or README credit context", () => {
  const allow = new Set(["CREDITS.md", "docs/MIGRATION.md", "README.md", "README.id.md", "skills/not-just-x/LICENSE"]);
  for (const file of files) {
    const rel = relative(ROOT, file).split("\\").join("/");
    if (rel.startsWith("tests/")) continue;
    if (![".md", ".json", ".mjs", ".yml", ".txt", ".cff", ".svg"].includes(extname(file).toLowerCase())) continue;
    const text = readFileSync(file, "utf8");
    if (text.includes("Farras Haykar")) assert.ok(allow.has(rel), `personal name outside credit files: ${rel}`);
  }
  for (const rel of ["templates/en/brief.md", "templates/id/brief.md", "templates/en/formats/caption.md", "templates/id/formats/caption.md", "config/channels.json", "examples/en/community-repair/final.md", "examples/id/balai-perbaikan/final.md"]) assert.ok(!read(rel).includes("Farras"), rel);
});

test("CI workflow runs tests, links, and visuals on Linux, Windows, and macOS", () => {
  const yml = read(".github/workflows/test.yml");
  assert.match(yml, /node: \[20, 22, 26\]/);
  assert.match(yml, /windows-latest/);
  assert.match(yml, /macos-(?:latest|15)/);
  assert.match(yml, /node --test tests\/\*\.test\.mjs/);
  assert.match(yml, /node tools\/links\.mjs/);
  assert.match(yml, /node tools\/visuals\.mjs --check/);
});

test("not-just-x sync workflow checks upstream, tests, opens a PR, and requests auto-merge", () => {
  const yml = read(".github/workflows/sync-not-just-x.yml");
  assert.match(yml, /schedule:/);
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /cron: "23 2 \* \* \*"/);
  assert.match(yml, /repository: farrashaykar\/not-just-x/);
  assert.match(yml, /ref: main/);
  assert.match(yml, /working-directory: \.upstream\/not-just-x[\s\S]*node --test tests\/\*\.test\.mjs/);
  assert.match(yml, /node tools\/sync-skill\.mjs --from \.upstream\/not-just-x/);
  assert.match(yml, /node tools\/links\.mjs/);
  assert.match(yml, /gh pr create/);
  assert.match(yml, /gh pr merge "\$BRANCH" --auto --squash --delete-branch/);
  assert.match(yml, /contents: write/);
  assert.match(yml, /pull-requests: write/);
});

test("link checker and visual asset checker pass", () => {
  const links = spawnSync(process.execPath, [join(ROOT, "tools", "links.mjs")], { cwd: ROOT, encoding: "utf8" });
  assert.equal(links.status, 0, links.stdout + links.stderr);
  assert.match(links.stdout, /links, images, encoding, switchers, and README style ok/);
  const visuals = spawnSync(process.execPath, [join(ROOT, "tools", "visuals.mjs"), "--check"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(visuals.status, 0, visuals.stdout + visuals.stderr);
  assert.match(visuals.stdout, /visuals up to date/);
});

test("docs list every format and channel and mention the phase boundary", () => {
  const formats = read("docs/FORMATS.md"), channels = read("docs/CHANNELS.md"), architecture = read("docs/ARCHITECTURE.md"), roadmap = read("docs/ROADMAP.md"), migration = read("docs/MIGRATION.md");
  for (const format of ["caption", "thread", "carousel", "script", "newsletter", "article", "email", "report", "pitch-deck", "one-pager", "proposal", "policy-brief"]) assert.ok(formats.includes(format), `FORMATS misses ${format}`);
  for (const channel of ["linkedin", "x", "threads", "instagram", "tiktok", "youtube-shorts", "facebook", "blog", "newsletter", "email", "documents"]) assert.ok(channels.includes(`\`${channel}\``), `CHANNELS misses ${channel}`);
  assert.match(architecture, /Zero-dependency rule/);
  assert.match(architecture, /sync-not-just-x/);
  assert.match(roadmap, /Publishing and analytics adapters/);
  assert.match(migration, /stays private|stayed private/i);
  assert.ok(!existsSync(join(ROOT, "docs", "assets", "demo.png")), "unexpected binary asset");
});

test("all text files use UTF-8 without replacement characters", () => {
  for (const file of files) {
    const rel = relative(ROOT, file).split("\\").join("/");
    if (![".md", ".json", ".mjs", ".js", ".yml", ".yaml", ".cff", ".txt", ".svg", ".gitignore", ".gitattributes"].includes(extname(file).toLowerCase()) && !rel.startsWith(".github/")) continue;
    assert.ok(statSync(file).size > 0 || rel === "evals/results/.gitkeep", rel);
    assert.ok(!readFileSync(file, "utf8").includes("\uFFFD"), rel);
  }
});
