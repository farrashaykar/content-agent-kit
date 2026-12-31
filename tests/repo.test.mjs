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
const rootDirs = readdirSync(ROOT, { withFileTypes: true }).filter((entry) => entry.isDirectory() && ![".git", ".upstream", "node_modules"].includes(entry.name)).map((entry) => entry.name).sort();

test("required project files exist and the root layout is self-contained", () => {
  for (const file of [
    "AGENTS.md", "README.md", "README.id.md", "LICENSE", "CREDITS.md", "CITATION.cff", "CHANGELOG.md", "CONTRIBUTING.md", "SECURITY.md", "CODE_OF_CONDUCT.md", "package.json",
    "skills/content-agent-kit/SKILL.md", "skills/content-agent-kit/references/editorial.md", "skills/content-agent-kit/agents/content-director.md", "skills/content-agent-kit/workflows/full-pipeline.md", "skills/content-agent-kit/prompts/01-brief.md",
    "skills/content-agent-kit/config/formats.json", "skills/content-agent-kit/config/channels.json",
    "skills/not-just-x/SKILL.md", "skills/not-just-x/LICENSE",
    "docs/README.md", "docs/id/README.md", "docs/ARCHITECTURE.md", "docs/ROADMAP.md", "docs/FORMATS.md", "docs/CHANNELS.md", "docs/MIGRATION.md", "docs/UPDATING.md",
    "docs/assets/banner.svg", "docs/assets/demo.svg", "docs/assets/demo.txt",
    "evals/README.md", "evals/rubric.md", "evals/grade.mjs", "evals/run.mjs", "evals/score.mjs", "evals/freeze.mjs", "evals/compare.mjs", "evals/test-lock.json", "evals/RESULTS.md",
    "examples/README.md", "examples/en/community-repair/final.md", "examples/id/balai-perbaikan/final.md", "examples/comparison/README.md",
    "evals/runs/2026-12-29-compare-report-article.json", "evals/runs/2026-12-29-compare-email.json", "evals/runs/2026-12-29-compare-newsletter.json",
    "templates/html/README.md", "templates/html/social-cover.html", "templates/html/report.html", "templates/html/id/social-cover.html",
    "templates/figma/example-frames.json", "templates/voiceover/example-script.md", "templates/voiceover/voice-project.json",
    "templates/video/video-plan.json", "templates/video/html-timeline/index.html", "templates/video/html-timeline/README.md",
    "templates/publishing/publish-plan.json", "templates/publishing/sample-post.md",
    "templates/en/analytics/performance-review.md", "templates/id/analytics/performance-review.md",
    "templates/en/publishing/channel-policy-checklist.md", "templates/id/publishing/channel-policy-checklist.md",
    "templates/zh/brief.md", "templates/zh/notes.md", "templates/zh/research.md", "templates/zh/outline.md", "templates/zh/qa-report.md",
    "templates/en/formats/landing-page.md", "templates/en/formats/product-page.md", "templates/en/formats/docs.md", "templates/en/formats/support-reply.md",
    "templates/id/formats/landing-page.md", "templates/id/formats/product-page.md", "templates/id/formats/docs.md", "templates/id/formats/support-reply.md",
    "skills/content-agent-kit/references/language-packs/zh.md",
    "tools/kit.mjs", "tools/spelling.mjs", "tools/design-lint.mjs", "tools/render.mjs", "tools/assets.mjs", "tools/figma.mjs", "tools/voice.mjs", "tools/subtitles.mjs", "tools/recording.mjs", "tools/video.mjs", "tools/publish.mjs", "tools/analytics.mjs", "tools/action.mjs", "tools/mcp.mjs", "tools/docs-site.mjs", "tools/install-skills.mjs", "tools/lint.mjs", "tools/sync-skill.mjs", "tools/links.mjs", "tools/visuals.mjs", "tools/vendor-manifest.json", "tools/lib/self-update.mjs", "tools/lib/design.mjs", "tools/lib/browser.mjs", "tools/lib/assets.mjs", "tools/lib/figma.mjs", "tools/lib/voiceover.mjs", "tools/lib/subtitles.mjs", "tools/lib/recording.mjs", "tools/lib/video.mjs", "tools/lib/publish.mjs", "tools/lib/analytics.mjs", "docs/DESIGN.md", "docs/ASSETS.md", "docs/FIGMA.md", "docs/VOICE.md", "docs/SUBTITLES.md", "docs/RECORDING.md", "docs/VIDEO.md", "docs/PUBLISHING.md", "docs/ANALYTICS.md", "docs/LANGUAGE_PACKS.md", "docs/FORMAT_PACKS.md", "docs/ACTION.md", "docs/MCP.md", "docs/SITE.md", "docs/PEERS.md", "docs/AUDIT.md", "action.yml",
    ".github/workflows/test.yml", ".github/workflows/sync-not-just-x.yml", ".github/workflows/pages.yml", ".github/dependabot.yml", ".github/CODEOWNERS",
    ".github/ISSUE_TEMPLATE/config.yml", ".github/ISSUE_TEMPLATE/bug_report.yml", ".github/ISSUE_TEMPLATE/false_positive.yml", ".github/ISSUE_TEMPLATE/format_or_rule_proposal.yml",
  ]) assert.ok(existsSync(join(ROOT, file)), file);
  assert.deepEqual(rootDirs, [".github", "docs", "evals", "examples", "skills", "templates", "tests", "tools"]);
  for (const old of ["agents", "workflows", "prompts", "config"]) assert.ok(!existsSync(join(ROOT, old)), `old root folder should be moved into the skill: ${old}`);
});

test("package.json is private, zero-dependency, Node 20+, and exposes the CLI and update scripts", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.name, "content-agent-kit");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.private, true);
  assert.equal(pkg.engines.node, ">=20");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.equal(pkg.repository.url, "git+https://github.com/farrashaykar/content-agent-kit.git");
  for (const script of ["test", "lint", "links", "visuals", "visuals:check", "kit", "update", "install:skills", "spell", "design", "render", "assets", "figma", "voice", "subtitles", "recording", "video", "publish", "analytics", "action", "mcp", "docs", "sync:skill", "sync:check", "eval:practice", "eval:test", "eval:grade", "eval:compare"]) assert.ok(pkg.scripts[script], script);
  assert.match(pkg.scripts.test, /node --test tests\/\*\.test\.mjs/);
  assert.match(pkg.scripts.lint, /node tools\/lint\.mjs/);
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
    for (const format of ["caption", "thread", "newsletter", "article", "email", "script", "carousel", "report", "pitch deck", "one-pager", "proposal", "policy brief", "landing page", "product page", "documentation", "support reply"]) assert.ok(text.toLowerCase().includes(format), `${readme} misses ${format}`);
    for (const channel of ["LinkedIn", "Threads", "Instagram", "TikTok", "YouTube Shorts", "Facebook", "Blog", "Newsletter", "Email"]) assert.ok(text.includes(channel), `${readme} misses ${channel}`);
    assert.match(text, /update --install|Update a clone|Perbarui clone/i);
    assert.ok(text.includes("npx skills add farrashaykar/content-agent-kit"), `${readme} misses the Skills CLI install path`);
    assert.ok(text.includes("https://farrashaykar.github.io/content-agent-kit/"), `${readme} misses the live docs site link`);
  }
});

test("skill entry points declare matching frontmatter names for Skills CLI discovery", () => {
  for (const name of ["content-agent-kit", "not-just-x"]) {
    const skill = read(`skills/${name}/SKILL.md`);
    assert.match(skill, new RegExp(`^---\\nname: ${name}\\n`), `${name} frontmatter name must match its folder`);
    assert.match(skill, /^description:/m, `${name} needs a description`);
  }
});

test("public files contain no personal archive folders, media, model weights, or secrets", () => {
  const forbiddenDirs = ["rekaman", "konteks", "rencana", "analitik", "konten", "template", ".claude"];
  for (const dir of forbiddenDirs) assert.ok(!existsSync(join(ROOT, dir)), `private archive folder present: ${dir}`);
  const forbiddenExt = new Set([".mp3", ".wav", ".flac", ".m4a", ".ogg", ".aac", ".opus", ".mp4", ".mov", ".webm", ".mkv", ".safetensors", ".bin", ".onnx", ".pt", ".pth", ".gguf", ".ckpt", ".xlsx", ".zip", ".env", ".pem", ".key"]);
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
  const allow = new Set(["CREDITS.md", "CITATION.cff", "CHANGELOG.md", "docs/MIGRATION.md", "docs/ROADMAP.md", "README.md", "README.id.md", "skills/not-just-x/LICENSE"]);
  for (const file of files) {
    const rel = relative(ROOT, file).split("\\").join("/");
    if (rel.startsWith("tests/")) continue;
    if (![".md", ".json", ".mjs", ".yml", ".txt", ".cff", ".svg"].includes(extname(file).toLowerCase())) continue;
    const text = readFileSync(file, "utf8");
    if (text.includes("Farras Haykar")) assert.ok(allow.has(rel), `personal name outside credit files: ${rel}`);
  }
  for (const rel of ["templates/en/brief.md", "templates/id/brief.md", "templates/en/formats/caption.md", "templates/id/formats/caption.md", "skills/content-agent-kit/config/channels.json", "examples/en/community-repair/final.md", "examples/id/balai-perbaikan/final.md", "docs/id/README.md"]) assert.ok(!read(rel).includes("Farras Haykar"), rel);
  const citation = read("CITATION.cff");
  assert.match(citation, /family-names: Haykar/);
  assert.match(citation, /given-names: Farras/);
  assert.match(citation, /repository-code: "https:\/\/github\.com\/farrashaykar\/content-agent-kit"/);
});

test("CI workflow runs lint, tests, links, and visuals on Linux and Windows with pinned actions", () => {
  const yml = read(".github/workflows/test.yml");
  assert.match(yml, /node: \[20, 22, 26\]/);
  assert.match(yml, /windows-latest/);
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /node tools\/lint\.mjs/);
  assert.match(yml, /node --test tests\/\*\.test\.mjs/);
  assert.match(yml, /node tools\/links\.mjs/);
  assert.match(yml, /node tools\/visuals\.mjs --check/);
  assert.match(yml, /pull_request:/);
  assert.doesNotMatch(yml, /automation\/sync-not-just-x/);
  assert.match(yml, /uses: actions\/checkout@[0-9a-f]{40}[^\n]*\n\s+with:\n\s+persist-credentials: false/);
  const uses = [...yml.matchAll(/uses:\s*([^\s]+)/g)].map((match) => match[1]);
  assert.ok(uses.length >= 2);
  for (const action of uses) assert.match(action, /^actions\/[\w-]+@[0-9a-f]{40}$/, `unpinned action: ${action}`);
});

test("pages workflow builds the docs site and deploys it with Pages permissions and pinned actions", () => {
  const yml = read(".github/workflows/pages.yml");
  assert.match(yml, /push:\n    branches: \[main\]/);
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /^permissions:\n  contents: read\n/m);
  const topLevel = yml.split(/^jobs:/m)[0];
  assert.doesNotMatch(topLevel, /pages: write|id-token: write/);
  assert.match(yml, /  build:\n[\s\S]*?    permissions:\n      contents: read\n      pages: read/);
  assert.match(yml, /  deploy:\n    needs: build\n    permissions:\n      pages: write\n      id-token: write/);
  assert.match(yml, /node tools\/docs-site\.mjs build --out docs\/_site --force/);
  assert.match(yml, /actions\/upload-pages-artifact@[0-9a-f]{40}/);
  assert.match(yml, /path: docs\/_site/);
  assert.match(yml, /actions\/deploy-pages@[0-9a-f]{40}/);
  assert.match(yml, /environment:\n      name: github-pages/);
  const uses = [...yml.matchAll(/uses:\s*([^\s]+)/g)].map((match) => match[1]);
  assert.ok(uses.length >= 5);
  for (const action of uses) assert.match(action, /^actions\/[\w-]+@[0-9a-f]{40}$/, `unpinned action: ${action}`);
});

test("not-just-x sync workflow separates read-only preparation from the write job and merges tested updates", () => {
  const yml = read(".github/workflows/sync-not-just-x.yml");
  assert.match(yml, /schedule:/);
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /cron: "23 \*\/6 \* \* \*"/);
  assert.match(yml, /^permissions:\n  contents: read/m);
  assert.match(yml, /  prepare:\n[\s\S]*?    permissions:\n      contents: read/);
  assert.match(yml, /  open-pr:\n    needs: prepare\n    if: needs\.prepare\.outputs\.changed == 'true'[\s\S]*?    permissions:\n      contents: write\n      pull-requests: write\n      actions: write/);
  assert.match(yml, /repository: farrashaykar\/not-just-x/);
  assert.match(yml, /ref: main/);
  assert.match(yml, /working-directory: \.upstream\/not-just-x[\s\S]*node --test tests\/\*\.test\.mjs/);
  assert.match(yml, /node tools\/sync-skill\.mjs --from \.upstream\/not-just-x/);
  assert.match(yml, /actions\/upload-artifact@[0-9a-f]{40}/);
  assert.match(yml, /actions\/download-artifact@[0-9a-f]{40}/);
  assert.match(yml, /find \.sync -type l/);
  assert.match(yml, /UNEXPECTED=/);
  assert.match(yml, /gh pr create/);
  assert.match(yml, /actions\/runs\/\$PR_RUN_ID\/approve/);
  assert.match(yml, /gh pr checks "\$PR_NUMBER" --watch --fail-fast --interval 15/);
  assert.match(yml, /gh pr merge "\$PR_NUMBER" --squash --delete-branch --match-head-commit "\$HEAD_SHA"/);
  assert.match(yml, /if \[ "\$merged" != "true" \]; then/);
  assert.match(yml, /gh workflow run test\.yml --ref main/);
  const uses = [...yml.matchAll(/uses:\s*([^\s]+)/g)].map((match) => match[1]);
  for (const action of uses) assert.match(action, /^actions\/[\w-]+@[0-9a-f]{40}$/, `unpinned action: ${action}`);
  const dependabot = read(".github/dependabot.yml");
  assert.match(dependabot, /package-ecosystem: github-actions/);
});

test("community and OSS files are present and sensible", () => {
  const conduct = read("CODE_OF_CONDUCT.md");
  assert.match(conduct, /Contributor Covenant/);
  assert.match(conduct, /Enforcement/);
  assert.equal(read(".github/CODEOWNERS").trim(), "* @farrashaykar");
  for (const template of ["bug_report.yml", "false_positive.yml", "format_or_rule_proposal.yml", "config.yml"]) assert.ok(read(`.github/ISSUE_TEMPLATE/${template}`).length > 80, template);
  assert.match(read(".github/ISSUE_TEMPLATE/bug_report.yml"), /node tools\/links\.mjs/);
  assert.match(read(".github/ISSUE_TEMPLATE/config.yml"), /security\/advisories\/new/);
  assert.match(read("SECURITY.md"), /security\/advisories\/new/);
  assert.match(read("SECURITY.md"), /prepare` job has `contents: read`/);
});

test("link checker, lint, and visual asset checker pass", () => {
  const links = spawnSync(process.execPath, [join(ROOT, "tools", "links.mjs")], { cwd: ROOT, encoding: "utf8" });
  assert.equal(links.status, 0, links.stdout + links.stderr);
  assert.match(links.stdout, /links, images, encoding, switchers, and README style ok/);
  const visuals = spawnSync(process.execPath, [join(ROOT, "tools", "visuals.mjs"), "--check"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(visuals.status, 0, visuals.stdout + visuals.stderr);
  assert.match(visuals.stdout, /visuals up to date/);
  const lint = spawnSync(process.execPath, [join(ROOT, "tools", "lint.mjs")], { cwd: ROOT, encoding: "utf8" });
  assert.equal(lint.status, 0, lint.stdout + lint.stderr);
  assert.match(lint.stdout, /lint ok:/);
});

test("docs cover every format and channel and document the self-contained skill and update paths", () => {
  const formats = read("docs/FORMATS.md"), channels = read("docs/CHANNELS.md"), architecture = read("docs/ARCHITECTURE.md"), roadmap = read("docs/ROADMAP.md"), migration = read("docs/MIGRATION.md"), updating = read("docs/UPDATING.md"), docsIndex = read("docs/README.md"), idGuide = read("docs/id/README.md");
  for (const format of ["caption", "thread", "carousel", "script", "newsletter", "article", "email", "report", "pitch-deck", "one-pager", "proposal", "policy-brief"]) {
    assert.ok(formats.includes(format), `FORMATS misses ${format}`);
    assert.ok(idGuide.includes(format), `docs/id misses ${format}`);
  }
  for (const format of ["landing-page", "product-page", "docs", "support-reply"]) assert.ok(formats.includes(format), `FORMATS misses pack format ${format}`);
  for (const channel of ["linkedin", "x", "threads", "instagram", "tiktok", "youtube-shorts", "facebook", "blog", "newsletter", "email", "documents"]) assert.ok(channels.includes(`\`${channel}\``), `CHANNELS misses ${channel}`);
  for (const channel of ["LinkedIn", "X", "Threads", "Instagram", "TikTok", "YouTube Shorts", "Facebook", "Blog dan SEO", "Newsletter", "Email", "Dokumen bisnis"]) assert.ok(idGuide.includes(channel), `docs/id misses channel ${channel}`);
  assert.match(architecture, /self-contained/i);
  assert.match(architecture, /Two-job sync workflow/);
  assert.match(architecture, /Name-boundary normalization/);
  assert.match(roadmap, /Publishing and analytics adapters/);
  assert.match(migration, /stays private|stayed private/i);
  assert.match(updating, /node tools\/kit\.mjs update/);
  assert.match(updating, /\.content-agent-kit-update\.mjs/);
  assert.match(docsIndex, /\(id\/README\.md\)/);
  assert.match(idGuide, /\(\.\.\/README\.md\)/);
  assert.match(idGuide, /\| Practice \|[^\n]*\| 96 \|/);
  assert.match(idGuide, /\| Test resmi \|[^\n]*\| 14 \|/);
  assert.doesNotMatch(idGuide, /belum dimigrasikan|Adapter visual, audio\/video, dan publish belum ada/);
  assert.match(read("docs/ACTION.md"), /Publish this Action to the GitHub Marketplace/);
  for (const readme of ["README.md", "README.id.md"]) assert.match(read(readme), /Marketplace/);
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
