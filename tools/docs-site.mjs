#!/usr/bin/env node
// Static documentation site generator for docs/. Zero dependencies, no network.
//   node tools/docs-site.mjs build [--out docs/_site] [--force] [--json]
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = join(import.meta.dirname, "..");
const DOCS_DIR = join(ROOT, "docs");
const MARKER = ".kit-docs-site";
const GITHUB_BASE = (() => {
  try {
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
    const raw = String(pkg.repository?.url ?? "").replace(/^git\+/, "").replace(/\.git$/, "");
    if (/^https?:\/\//.test(raw)) return `${raw.replace(/\/$/, "")}/blob/main/`;
  } catch { /* fall through */ }
  return "https://github.com/farrashaykar/content-agent-kit/blob/main/";
})();

function escapeHtml(value) {
  return String(value ?? "").replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

function walk(dir, base = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "_site" || entry.name === ".kit-docs-site") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, base, out);
    else if (entry.isFile()) out.push(relative(base, full).split("\\").join("/"));
  }
  return out.sort();
}

function outputFor(rel) {
  if (rel === "README.md") return "index.html";
  if (rel.endsWith("/README.md")) return `${rel.slice(0, -"README.md".length)}index.html`;
  return rel.replace(/\.md$/i, ".html");
}

function slugify(value) {
  const base = String(value).toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  return base || "section";
}

function firstHeading(markdown) {
  for (const line of String(markdown).split(/\r?\n/)) {
    const match = line.match(/^#\s+(.+?)\s*#*\s*$/);
    if (match) return match[1].replace(/[*_`]/g, "").trim();
  }
  return null;
}

function splitTableRow(line) {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|") && !text.endsWith("\\|")) text = text.slice(0, -1);
  const cells = [];
  let current = "";
  let code = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "`") { code = !code; current += ch; continue; }
    if (ch === "\\" && text[i + 1] === "|" && !code) { current += "|"; i++; continue; }
    if (ch === "|" && !code) { cells.push(current.trim()); current = ""; continue; }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparator(line) {
  if (!line || !line.includes("|")) return false;
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()));
}

function normalizeRepoPath(value) {
  const parts = [];
  for (const part of String(value).replace(/\\/g, "/").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

function relativeHref(fromOut, toOut) {
  const rel = posix.relative(posix.dirname(fromOut), toOut);
  return rel || posix.basename(toOut);
}

function makeLinkRewriter({ page, pages, assetSet }) {
  return (href) => {
    const raw = String(href ?? "").trim();
    if (!raw) return "";
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) return raw;
    if (raw.startsWith("#")) return raw;
    const hashIndex = raw.indexOf("#");
    const pathPart = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
    const hash = hashIndex >= 0 ? raw.slice(hashIndex) : "";
    if (!pathPart) return hash || "#";
    const decoded = pathPart.replace(/%20/g, " ");
    const baseDir = posix.dirname(page.repoPath);
    const target = decoded.startsWith("/") ? normalizeRepoPath(decoded.slice(1)) : normalizeRepoPath(posix.join(baseDir, decoded));
    if (pages.has(target)) return `${relativeHref(page.outRel, pages.get(target).outRel)}${hash}`;
    if (target.startsWith("docs/")) {
      const inside = target.slice("docs/".length);
      if (assetSet.has(inside)) return `${relativeHref(page.outRel, inside)}${hash}`;
    }
    return `${GITHUB_BASE}${target}${hash}`;
  };
}

function inlineMarkdown(text, context) {
  const parts = String(text).split(/(`+[^`]*`+)/g);
  let output = "";
  for (const part of parts) {
    if (/^`+[^`]*`+$/.test(part)) {
      const code = part.replace(/^`+|`+$/g, "");
      output += `<code>${escapeHtml(code)}</code>`;
      continue;
    }
    let segment = escapeHtml(part);
    segment = segment.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;|\s+"[^"]*")?\)/g, (_, alt, src) => `<img src="${escapeAttr(context.rewrite(src))}" alt="${escapeAttr(alt)}" loading="lazy">`);
    segment = segment.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;|\s+"[^"]*")?\)/g, (_, label, href) => `<a href="${escapeAttr(context.rewrite(href))}">${label}</a>`);
    segment = segment.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    segment = segment.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    segment = segment.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    segment = segment.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    output += segment;
  }
  return output;
}

export function renderMarkdown(markdown, context) {
  const lines = String(markdown ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, "").split("\n");
  const html = [];
  const headings = [];
  const usedIds = new Map();
  let title = null;
  const headingId = (text) => {
    const base = slugify(text);
    const count = usedIds.get(base) ?? 0;
    usedIds.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  };
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index++; continue; }
    const fence = line.match(/^\s*```([\w-]*)\s*$/);
    if (fence) {
      const lang = fence[1] || "";
      const code = [];
      index++;
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) { code.push(lines[index]); index++; }
      if (index < lines.length) index++;
      html.push(`<pre><code${lang ? ` class="language-${escapeAttr(lang)}"` : ""}>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = headingId(text.replace(/[*_`]/g, ""));
      if (level === 1 && title === null) title = text.replace(/[*_`]/g, "").trim();
      headings.push({ level, id, text: text.replace(/[*_`]/g, "") });
      html.push(`<h${level} id="${id}">${inlineMarkdown(text, context)}</h${level}>`);
      index++;
      continue;
    }
    if (line.includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      const headers = splitTableRow(line);
      const separators = splitTableRow(lines[index + 1]);
      const alignments = headers.map((_, column) => {
        const cell = separators[column] ?? "";
        if (/^:-+:$/.test(cell)) return "center";
        if (/^-+:$/.test(cell)) return "right";
        return null;
      });
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].trim() && lines[index].includes("|")) { rows.push(splitTableRow(lines[index])); index++; }
      const cellHtml = (tag, cell, column) => `<${tag}${alignments[column] ? ` align="${alignments[column]}"` : ""}>${inlineMarkdown(cell ?? "", context)}</${tag}>`;
      html.push(`<table><thead><tr>${headers.map((cell, column) => cellHtml("th", cell, column)).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${headers.map((_, column) => cellHtml("td", row[column] ?? "", column)).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { html.push("<hr>"); index++; continue; }
    if (/^\s*>/.test(line)) {
      const quote = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) { quote.push(lines[index].replace(/^\s*>\s?/, "")); index++; }
      html.push(`<blockquote>${renderMarkdown(quote.join("\n"), context).html}</blockquote>`);
      continue;
    }
    const unordered = /^(\s*)[-*+]\s+(.*)$/.exec(line);
    const ordered = /^(\s*)\d+[.)]\s+(.*)$/.exec(line);
    if (unordered || ordered) {
      const tag = ordered ? "ol" : "ul";
      const items = [];
      while (index < lines.length) {
        const match = tag === "ol" ? /^(\s*)\d+[.)]\s+(.*)$/.exec(lines[index]) : /^(\s*)[-*+]\s+(.*)$/.exec(lines[index]);
        if (match) { items.push({ text: match[2], task: null }); index++; continue; }
        if (items.length && lines[index].trim() && /^\s{2,}\S/.test(lines[index]) && !/^\s*(?:[-*+]|\d+[.)])\s+/.test(lines[index])) { items[items.length - 1].text += ` ${lines[index].trim()}`; index++; continue; }
        break;
      }
      const htmlItems = items.map((item) => {
        const task = item.text.match(/^\[([ xX])\]\s+(.*)$/);
        if (task) return `<li class="task"><input type="checkbox" disabled${task[1].toLowerCase() === "x" ? " checked" : ""}> ${inlineMarkdown(task[2], context)}</li>`;
        return `<li>${inlineMarkdown(item.text, context)}</li>`;
      }).join("");
      html.push(`<${tag}>${htmlItems}</${tag}>`);
      continue;
    }
    const paragraph = [line.trim()];
    index++;
    while (index < lines.length && lines[index].trim()
      && !/^(#{1,6})\s+/.test(lines[index]) && !/^\s*```/.test(lines[index]) && !/^\s*>/.test(lines[index])
      && !/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(lines[index]) && !/^(\s*)[-*+]\s+/.test(lines[index]) && !/^(\s*)\d+[.)]\s+/.test(lines[index])
      && !(lines[index].includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1]))) {
      paragraph.push(lines[index].trim());
      index++;
    }
    html.push(`<p>${inlineMarkdown(paragraph.join(" "), context)}</p>`);
  }
  return { html: html.join("\n"), headings, title };
}

const CSS = `:root { color-scheme: light; --ink: #1c1917; --muted: #57534e; --paper: #faf7f0; --panel: #ffffff; --line: #e2d9c9; --accent: #14532d; --accent-soft: #e7f0e9; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--paper); color: var(--ink); font-family: "Source Serif 4", "Iowan Old Style", Georgia, serif; line-height: 1.62; }
a { color: var(--accent); text-underline-offset: 0.15em; }
.site-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 28px; background: #102a2a; color: #f8f5ef; border-bottom: 4px solid #b45309; }
.site-header a { color: #f8f5ef; text-decoration: none; }
.brand { font-size: 20px; font-weight: 700; letter-spacing: -0.01em; }
.site-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 18px; font-family: "IBM Plex Mono", "Courier New", monospace; font-size: 14px; }
.layout { display: grid; grid-template-columns: minmax(220px, 280px) minmax(0, 1fr); gap: 32px; max-width: 1280px; margin: 0 auto; padding: 28px 24px 64px; }
.sidebar { position: sticky; top: 18px; align-self: start; max-height: calc(100vh - 36px); overflow: auto; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 18px 16px; }
.sidebar h2 { margin: 14px 0 8px; font-family: "IBM Plex Mono", "Courier New", monospace; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.sidebar h2:first-child { margin-top: 0; }
.sidebar ul { list-style: none; margin: 0; padding: 0; }
.sidebar li { margin: 2px 0; }
.sidebar a { display: block; padding: 5px 8px; border-radius: 6px; text-decoration: none; font-size: 14px; line-height: 1.35; }
.sidebar a:hover { background: var(--accent-soft); }
.sidebar a[aria-current="page"] { background: var(--accent-soft); font-weight: 700; }
.content { min-width: 0; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 34px 40px 44px; }
.content h1, .content h2, .content h3 { font-family: "Fraunces", "Iowan Old Style", Georgia, serif; line-height: 1.15; letter-spacing: -0.01em; }
.content h1 { margin-top: 0; font-size: 38px; }
.content h2 { margin-top: 36px; padding-top: 12px; border-top: 1px solid var(--line); font-size: 26px; }
.content h3 { margin-top: 26px; font-size: 20px; }
.content p, .content li { font-size: 16.5px; }
.content code { font-family: "IBM Plex Mono", "Courier New", monospace; font-size: 0.88em; background: #f4efe6; border-radius: 4px; padding: 0.12em 0.32em; }
.content pre { overflow-x: auto; background: #102a2a; color: #f8f5ef; border-radius: 8px; padding: 16px 18px; }
.content pre code { background: transparent; color: inherit; padding: 0; font-size: 0.85em; }
.content table { width: 100%; border-collapse: collapse; margin: 18px 0; display: block; overflow-x: auto; }
.content th, .content td { border: 1px solid var(--line); padding: 8px 10px; text-align: left; vertical-align: top; font-size: 14.5px; }
.content th { background: #f4efe6; }
.content img { max-width: 100%; height: auto; }
.content blockquote { margin: 18px 0; border-left: 4px solid #b45309; padding: 4px 16px; color: var(--muted); }
.content li.task { list-style: none; margin-left: -1.2em; }
.page-footer { margin-top: 36px; border-top: 1px solid var(--line); padding-top: 16px; color: var(--muted); font-size: 14px; }
@media (max-width: 860px) { .layout { grid-template-columns: 1fr; } .sidebar { position: static; max-height: none; } .content { padding: 24px 20px 32px; } .content h1 { font-size: 30px; } }`;

function pageHtml({ page, pages, body }) {
  const order = (list) => [...list].sort((a, b) => (a.rel.endsWith("README.md") ? 0 : 1) - (b.rel.endsWith("README.md") ? 0 : 1) || a.title.localeCompare(b.title));
  const enPages = order([...pages.values()].filter((item) => item.language === "en"));
  const idPages = order([...pages.values()].filter((item) => item.language === "id"));
  const navGroup = (title, list) => `<h2>${escapeHtml(title)}</h2><ul>${list.map((item) => `<li><a href="${escapeAttr(relativeHref(page.outRel, item.outRel))}"${item.outRel === page.outRel ? ' aria-current="page"' : ""}>${escapeHtml(item.title)}</a></li>`).join("")}</ul>`;
  const home = relativeHref(page.outRel, "index.html");
  const idHome = relativeHref(page.outRel, "id/index.html");
  const switchHref = page.language === "id" ? home : idHome;
  const switchLabel = page.language === "id" ? "English" : "Bahasa Indonesia";
  const sourceUrl = `${GITHUB_BASE}${page.repoPath}`;
  return `<!doctype html>
<html lang="${page.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(page.title)} &middot; content-agent-kit docs</title>
<style>${CSS}</style>
</head>
<body>
<header class="site-header">
  <a class="brand" href="${escapeAttr(home)}">content-agent-kit docs</a>
  <nav class="site-nav" aria-label="Site">
    <a href="${escapeAttr(home)}">Docs</a>
    <a href="${escapeAttr(idHome)}">Panduan Indonesia</a>
    <a href="${escapeAttr(switchHref)}">${switchLabel}</a>
    <a href="${escapeAttr(`${GITHUB_BASE}README.md`)}">GitHub</a>
  </nav>
</header>
<div class="layout">
  <aside class="sidebar" aria-label="Documentation">
    ${navGroup("English", enPages)}
    ${navGroup("Bahasa Indonesia", idPages)}
  </aside>
  <main class="content">
    <article>
${body}
    </article>
    <footer class="page-footer">Source: <a href="${escapeAttr(sourceUrl)}">${escapeHtml(page.repoPath)}</a></footer>
  </main>
</div>
</body>
</html>
`;
}

function collectFiles(dir, base = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "_site" || entry.name === MARKER) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, base, out);
    else if (entry.isFile()) out.push(relative(base, full).split("\\").join("/"));
  }
  return out.sort();
}

export function buildDocsSite({ out, force = false, root = ROOT, docsDir = join(root, "docs") } = {}) {
  const rootResolved = resolve(root);
  const docsResolved = resolve(docsDir);
  const outDir = resolve(out ?? join(root, "docs", "_site"));
  if (outDir === rootResolved || rootResolved.startsWith(outDir + sep)) throw new Error(`Refusing to generate into ${outDir}: it would replace the repository root.`);
  if (outDir === docsResolved) throw new Error(`Refusing to generate into the docs source directory: ${outDir}`);
  if (existsSync(outDir)) {
    const entries = readdirSync(outDir);
    if (entries.length && !existsSync(join(outDir, MARKER)) && !force) throw new Error(`Output directory is not empty and was not generated by docs-site: ${outDir}. Pass --force or choose another directory.`);
    rmSync(outDir, { recursive: true, force: true });
  }
  mkdirSync(outDir, { recursive: true });
  const files = collectFiles(docsResolved);
  const markdownFiles = files.filter((file) => file.toLowerCase().endsWith(".md"));
  const assetFiles = files.filter((file) => !file.toLowerCase().endsWith(".md"));
  const assetSet = new Set(assetFiles);
  const pages = new Map();
  for (const rel of markdownFiles) {
    const repoPath = `docs/${rel}`;
    const content = readFileSync(join(docsDir, rel), "utf8");
    pages.set(repoPath, {
      rel, repoPath, outRel: outputFor(rel),
      language: rel.startsWith("id/") ? "id" : "en",
      title: firstHeading(content) ?? rel.replace(/\.md$/i, ""),
      content,
    });
  }
  for (const rel of assetFiles) {
    const target = join(outDir, rel);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(docsDir, rel), target);
  }
  let rendered = 0;
  for (const page of pages.values()) {
    const context = { rewrite: makeLinkRewriter({ page, pages, assetSet }) };
    const result = renderMarkdown(page.content, context);
    if (result.title) page.title = result.title;
    const html = pageHtml({ page, pages, body: result.html });
    const target = join(outDir, page.outRel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
    rendered++;
  }
  writeFileSync(join(outDir, MARKER), "generated by tools/docs-site.mjs; safe to replace\n");
  return { ok: true, out: outDir, pages: rendered, assets: assetFiles.length, title: "content-agent-kit docs" };
}

const USAGE = `Usage:
  node tools/docs-site.mjs build [--out docs/_site] [--force] [--json]

Generates a static HTML documentation site from docs/ with no dependencies and no network calls.
Default output is docs/_site (ignored by Git). Links outside docs/ point to GitHub.`;

export function main(argv = process.argv.slice(2)) {
  const positional = [];
  const flags = {};
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--json" || arg === "--force" || arg === "--help") flags[arg.slice(2)] = true;
    else if (arg === "--out") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error("Missing value for --out");
      flags.out = value;
      index++;
    } else if (arg.startsWith("--")) throw new Error(`Unknown option: ${arg}`);
    else positional.push(arg);
  }
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  if (positional[0] !== "build") throw new Error(`Unknown command "${positional[0]}". Run: node tools/docs-site.mjs --help`);
  const result = buildDocsSite({ out: flags.out, force: Boolean(flags.force) });
  if (flags.json) console.log(JSON.stringify(result, null, 2));
  else console.log(`generated ${result.pages} page${result.pages === 1 ? "" : "s"} and ${result.assets} asset${result.assets === 1 ? "" : "s"} in ${result.out}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`docs-site: ${error.message}`); process.exitCode = 1; }
}
