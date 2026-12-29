import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { browserCandidates, findBrowser } from "../tools/lib/browser.mjs";
import { auditHtml, renderHtml } from "../tools/render.mjs";

const ROOT = join(import.meta.dirname, "..");
const fixture = (name) => join(ROOT, "tests", "fixtures", "design", name);
const browser = findBrowser();
const skip = browser ? false : "no Chromium-family browser installed in this environment";

test("browser discovery builds platform candidates and rejects an explicit missing path", () => {
  const windows = browserCandidates({ platform: "win32", env: { ProgramFiles: "C:\\Program Files", "ProgramFiles(x86)": "C:\\Program Files (x86)", LOCALAPPDATA: "C:\\Users\\x\\AppData\\Local" } });
  assert.ok(windows.some((item) => item.endsWith(join("Google", "Chrome", "Application", "chrome.exe"))));
  assert.ok(windows.some((item) => item.endsWith(join("Microsoft", "Edge", "Application", "msedge.exe"))));
  const mac = browserCandidates({ platform: "darwin", env: { HOME: "/Users/x" } });
  assert.ok(mac.some((item) => item.replace(/\\/g, "/").includes("Google Chrome.app/Contents/MacOS/Google Chrome")));
  const linux = browserCandidates({ platform: "linux", env: { PATH: "/usr/local/bin:/usr/bin" } });
  assert.ok(linux.some((item) => item.replace(/\\/g, "/").endsWith("/usr/bin/google-chrome")));
  assert.throws(() => findBrowser(join(ROOT, "definitely-not-a-browser.exe")), /Browser not found/);
});

test("audit passes the clean fixture and reports overflow, clipping, contrast, and touch targets", { skip }, () => {
  const clean = auditHtml({ input: fixture("clean.html"), width: 800, height: 600, browser });
  assert.equal(clean.ok, true, JSON.stringify(clean.checks));
  assert.deepEqual(clean.checks.map((check) => check.name), ["layout_overflow", "clipped_text", "contrast", "touch_targets"]);
  const broken = auditHtml({ input: fixture("overflow.html"), width: 600, height: 400, browser });
  assert.equal(broken.ok, false);
  for (const check of broken.checks) assert.equal(check.pass, false, `${check.name}: ${check.detail}`);
  assert.ok(broken.findings.overflow.horizontal.elements.some((item) => item.selector.includes("wide")));
  assert.ok(broken.findings.clipped.some((item) => item.selector.includes("clipped")));
  assert.ok(broken.findings.contrast.failures.some((item) => /2\.1:1/.test(`${item.ratio}:1`)));
  assert.ok(broken.findings.touchTargets.failures.length >= 1);
});

test("render exports a PNG and a PDF with valid signatures and pixel dimensions", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-render-test-"));
  try {
    const png = join(dir, "clean.png");
    const pngResult = renderHtml({ input: fixture("clean.html"), out: png, width: 800, height: 600, browser });
    assert.equal(pngResult.ok, true, JSON.stringify(pngResult.audit?.checks));
    assert.equal(pngResult.format, "png");
    assert.deepEqual(pngResult.pixelSize, { width: 800, height: 600 });
    const pngData = readFileSync(png);
    assert.equal(pngData.subarray(0, 4).toString("hex"), "89504e47");
    const pdf = join(dir, "clean.pdf");
    const pdfResult = renderHtml({ input: fixture("clean.html"), out: pdf, browser });
    assert.equal(pdfResult.ok, true, JSON.stringify(pdfResult.audit?.checks));
    assert.equal(pdfResult.format, "pdf");
    assert.equal(readFileSync(pdf).subarray(0, 5).toString("ascii"), "%PDF-");
    assert.equal(existsSync(png), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("render CLI check mode exits 1 on failed audit and accepts --no-check for export", { skip }, () => {
  const cli = join(ROOT, "tools", "render.mjs");
  const failed = spawnSync(process.execPath, [cli, fixture("overflow.html"), "--check", "--width", "600", "--height", "400", "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(failed.status, 1, failed.stderr);
  const parsed = JSON.parse(failed.stdout);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.audit.checks.every((check) => check.pass === false), true);
  const dir = mkdtempSync(join(tmpdir(), "kit-render-cli-"));
  try {
    const out = join(dir, "skip.png");
    const skipped = spawnSync(process.execPath, [cli, fixture("overflow.html"), "--out", out, "--width", "600", "--height", "400", "--no-check", "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(skipped.status, 0, skipped.stderr);
    const result = JSON.parse(skipped.stdout);
    assert.equal(result.ok, true);
    assert.equal(result.audit, null);
    assert.equal(existsSync(out), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
