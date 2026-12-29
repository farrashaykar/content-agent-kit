import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { contrastRatio, extractCssRules, lintDesign, parseColor } from "../tools/lib/design.mjs";

const ROOT = join(import.meta.dirname, "..");
const fixture = (name) => readFileSync(join(ROOT, "tests", "fixtures", "design", name), "utf8");

test("design color helpers parse hex, rgb, named colors, and alpha", () => {
  assert.deepEqual(parseColor("#0f172a"), { r: 15, g: 23, b: 42, a: 1 });
  assert.deepEqual(parseColor("#abc"), { r: 170, g: 187, b: 204, a: 1 });
  assert.deepEqual(parseColor("rgba(255, 255, 255, 0.5)"), { r: 255, g: 255, b: 255, a: 0.5 });
  assert.deepEqual(parseColor("rgb(0 128 0 / 50%)"), { r: 0, g: 128, b: 0, a: 0.5 });
  assert.deepEqual(parseColor("transparent"), { r: 0, g: 0, b: 0, a: 0 });
  assert.equal(parseColor("not-a-color"), null);
  assert.equal(Number(contrastRatio("#000000", "#ffffff").ratio.toFixed(2)), 21);
  const gray = contrastRatio("#777777", "#ffffff").ratio;
  assert.ok(gray > 4.4 && gray < 4.5, `expected borderline gray contrast, got ${gray}`);
  const translucent = contrastRatio("rgba(0, 0, 0, 0.5)", "#ffffff");
  assert.ok(translucent.ratio > 3.9 && translucent.ratio < 4.0, `alpha should blend over white, got ${translucent.ratio}`);
});

test("CSS extraction reads style blocks and skips comments and at-rule wrappers", () => {
  const rules = extractCssRules("<style>/* x */ .a { color: #111; } @media (min-width: 1px) { .b { display: grid; } } @font-face { font-family: X; }</style>");
  assert.deepEqual(rules.map((rule) => rule.selector), [".a", ".b"]);
  assert.equal(rules[1].declarations.get("display"), "grid");
});

test("static design lint passes the clean fixture", () => {
  const result = lintDesign(fixture("clean.html"), { file: "clean.html" });
  assert.equal(result.ok, true, JSON.stringify(result.findings));
  assert.equal(result.errorCount, 0);
  assert.equal(result.warningCount, 0);
});

test("static design lint catches contrast, touch targets, gradients, default fonts, card grids, and decoration", () => {
  const result = lintDesign(fixture("issues.html"), { file: "issues.html" });
  assert.equal(result.ok, false);
  const rules = (severity) => new Set(result.findings.filter((finding) => finding.severity === severity).map((finding) => finding.rule));
  assert.deepEqual([...rules("error")].sort(), ["design-contrast", "design-touch-target"]);
  for (const rule of ["design-default-font", "design-gradient", "design-card-grid", "design-decoration"]) assert.ok(rules("warn").has(rule), rule);
  const touch = result.findings.filter((finding) => finding.rule === "design-touch-target");
  assert.equal(touch.length, 2);
  const decoration = result.findings.filter((finding) => finding.rule === "design-decoration");
  assert.ok(decoration.some((finding) => finding.property === "box-shadow"), "box-shadow blur is caught");
  assert.ok(decoration.some((finding) => finding.property === "backdrop-filter"), "backdrop blur is caught");
  assert.ok(decoration.some((finding) => /glow/.test(finding.selector)), "empty decorative element is caught");
});

test("large text uses the 3:1 contrast threshold while normal text needs 4.5:1", () => {
  const html = "<style>.big { color: #949494; background-color: #ffffff; font-size: 32px; } .small { color: #949494; background-color: #ffffff; font-size: 16px; }</style>";
  const result = lintDesign(html);
  const contrast = result.findings.filter((finding) => finding.rule === "design-contrast");
  assert.equal(contrast.length, 1);
  assert.match(contrast[0].selector, /\.small/);
});

test("design lint CLI supports default and strict warning gates plus JSON", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-design-test-"));
  try {
    const warningOnly = join(dir, "warning.html");
    writeFileSync(warningOnly, "<style>.hero { background: linear-gradient(#000, #111); }</style><h1>Hello</h1>\n");
    const normal = spawnSync(process.execPath, [join(ROOT, "tools", "design-lint.mjs"), warningOnly, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(normal.status, 0, normal.stderr);
    const parsed = JSON.parse(normal.stdout);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.warningCount, 1);
    const strict = spawnSync(process.execPath, [join(ROOT, "tools", "design-lint.mjs"), warningOnly, "--strict"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(strict.status, 1);
    assert.match(strict.stdout, /Result: FAIL \(strict\)/);
    const failing = spawnSync(process.execPath, [join(ROOT, "tools", "design-lint.mjs"), join(ROOT, "tests", "fixtures", "design", "issues.html")], { cwd: ROOT, encoding: "utf8" });
    assert.equal(failing.status, 1);
    assert.match(failing.stdout, /design-contrast/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
