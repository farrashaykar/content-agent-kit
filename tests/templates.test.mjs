import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { lintDesign } from "../tools/lib/design.mjs";
import { findBrowser } from "../tools/lib/browser.mjs";
import { auditHtml } from "../tools/render.mjs";

const ROOT = join(import.meta.dirname, "..");
const HTML_DIR = join(ROOT, "templates", "html");
const browser = findBrowser();

function htmlFiles(dir = HTML_DIR, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(full, out);
    else if (entry.isFile() && entry.name.endsWith(".html")) out.push(full);
  }
  return out.sort();
}

const templates = htmlFiles();
const rel = (file) => relative(ROOT, file).split("\\").join("/");

function targetFor(file) {
  const name = file.split(/[\\/]/).pop();
  if (name === "social-cover.html" || name === "carousel-slide.html") return { width: 1080, height: 1350, mode: "png" };
  if (name === "pitch-slide.html") return { width: 1280, height: 720, mode: "png" };
  if (name === "report.html") return { width: 1200, height: 1600, mode: "pdf" };
  throw new Error(`No target size configured for ${file}`);
}

test("visual templates cover carousel, report, pitch deck, and social cover in both languages", () => {
  assert.equal(templates.length, 8);
  assert.deepEqual(templates.map((file) => rel(file)), [
    "templates/html/carousel-slide.html",
    "templates/html/id/carousel-slide.html",
    "templates/html/id/pitch-slide.html",
    "templates/html/id/report.html",
    "templates/html/id/social-cover.html",
    "templates/html/pitch-slide.html",
    "templates/html/report.html",
    "templates/html/social-cover.html",
  ]);
});

test("visual templates pass static design lint and have no personal names or remote assets", () => {
  for (const file of templates) {
    const text = readFileSync(file, "utf8");
    const lint = lintDesign(text, { file: rel(file) });
    assert.equal(lint.ok, true, `${rel(file)}: ${JSON.stringify(lint.findings)}`);
    assert.equal(lint.errorCount + lint.warningCount, 0, `${rel(file)} has design lint findings`);
    assert.doesNotMatch(text, /Farras|Haykar|farrashaykar/i, `${rel(file)} contains a personal name`);
    assert.doesNotMatch(text, /(?:src|href)\s*=\s*["']https?:/i, `${rel(file)} loads a remote asset`);
    assert.doesNotMatch(text, /url\(\s*["']?https?:/i, `${rel(file)} uses a remote CSS asset`);
    assert.doesNotMatch(text, /@import/i, `${rel(file)} imports a remote stylesheet`);
    assert.match(text, /\[(?:fill in|isi):/i, `${rel(file)} has no editable placeholder`);
    assert.match(text, /<html lang="(?:en|id)">/, `${rel(file)} has no language`);
  }
});

test("visual templates pass browser checks at their target sizes", { skip: browser ? false : "no Chromium-family browser installed in this environment" }, () => {
  for (const file of templates) {
    const target = targetFor(file);
    const audit = auditHtml({ input: file, width: target.width, height: target.height, mode: target.mode, browser });
    assert.equal(audit.ok, true, `${rel(file)}: ${JSON.stringify(audit.checks)}`);
  }
});
