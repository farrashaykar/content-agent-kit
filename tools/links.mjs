#!/usr/bin/env node
// Check local Markdown links and images, encoding, README language switchers, and README style.
// README style: no em dash characters and no hyphen or asterisk bullet lists. Tables, prose, and code blocks are fine.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const SKIP_DIRS = new Set([".git", "node_modules", ".upstream", "tmp", "results"]);
const SKIP_PATHS = [join("skills", "not-just-x")];

function markdownFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    const rel = relative(ROOT, full);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || SKIP_PATHS.some((skip) => rel === skip || rel.startsWith(`${skip}${process.platform === "win32" ? "\\" : "/"}`))) continue;
      markdownFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith(".md")) out.push(rel);
  }
  return out;
}

const files = markdownFiles(ROOT).sort();
const readmes = readdirSync(ROOT).filter((name) => /^README(?:\.[\w-]+)?\.md$/.test(name)).sort();
let bad = 0;
const report = (message) => { console.log(message); bad++; };

for (const rel of files) {
  const file = join(ROOT, rel);
  const text = readFileSync(file, "utf8");
  if (text.includes("\uFFFD")) report(`${rel}: replacement character`);
  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const link = match[1];
    if (/^(?:https?:|mailto:|#)/.test(link)) continue;
    const target = resolve(dirname(file), decodeURIComponent(link.split("#")[0]));
    if (link.startsWith("#") || !link.split("#")[0]) continue;
    if (!existsSync(target)) report(`${rel}: missing link target ${link}`);
  }
  for (const match of text.matchAll(/<img[^>]+src="([^"]+)"/g)) {
    if (/^https?:/.test(match[1])) continue;
    if (!existsSync(resolve(dirname(file), match[1]))) report(`${rel}: missing image ${match[1]}`);
  }
}

for (const readme of readmes) {
  const text = readFileSync(join(ROOT, readme), "utf8");
  for (const other of readmes) if (other !== readme && !text.includes(`href="${other}"`)) report(`${readme}: switcher is missing ${other}`);
  if (text.includes("\u2014")) report(`${readme}: contains an em dash`);
  let inFence = false;
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  lines.forEach((line, index) => {
    if (/^\s*```/.test(line)) { inFence = !inFence; return; }
    if (inFence) return;
    if (/^\s*[-*+]\s+/.test(line)) report(`${readme}:${index + 1}: dash or asterisk bullet list is not allowed in README`);
    if (line.includes("\u2014")) report(`${readme}:${index + 1}: contains an em dash`);
  });
}

if (!readmes.includes("README.md")) report("README.md is missing");
console.log(`${files.length} markdown files checked, ${readmes.length} README translation(s) (${readmes.join(", ")})`);
if (bad) { console.log(`${bad} problem${bad === 1 ? "" : "s"} found`); process.exit(1); }
console.log("links, images, encoding, switchers, and README style ok");
