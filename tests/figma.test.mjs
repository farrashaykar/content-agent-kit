import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildFigmaScript, figmaFontList, hexToRgb, normalizeFrameSpec, validateFrameSpec } from "../tools/lib/figma.mjs";

const ROOT = join(import.meta.dirname, "..");
const SPEC = join(ROOT, "templates", "figma", "example-frames.json");
const example = () => JSON.parse(readFileSync(SPEC, "utf8"));

function fakeFigma({ rejectFonts = [] } = {}) {
  let nextId = 0;
  const created = [];
  const makeNode = (kind) => {
    const node = {
      id: String(++nextId), kind, children: [], fills: [], name: "", x: 0, y: 0, width: 0, height: 0,
      resize(width, height) { this.width = width; this.height = height; },
      appendChild(child) { this.children.push(child); child.parent = this; return child; },
    };
    created.push(node);
    return node;
  };
  const page = makeNode("page");
  page.name = "Page 1";
  const figma = {
    currentPage: page,
    async loadFontAsync(font) { if (rejectFonts.includes(`${font.family} ${font.style}`)) throw new Error("font unavailable"); },
    createFrame() { return makeNode("frame"); },
    createText() { return makeNode("text"); },
    createRectangle() { return makeNode("rect"); },
  };
  return { figma, page, created };
}

test("Figma example spec validates, normalizes, and lists fonts", () => {
  const spec = example();
  assert.deepEqual(validateFrameSpec(spec), []);
  const normalized = normalizeFrameSpec(spec);
  assert.equal(normalized.frames.length, 2);
  assert.equal(normalized.frames[0].x, 0);
  assert.equal(normalized.frames[1].x, 1200);
  assert.equal(normalized.frames[1].y, 0);
  assert.equal(normalized.frames[0].layers[1].fill, "#b45309");
  assert.equal(normalized.frames[0].layers[4].fontFamily, "Inter");
  assert.deepEqual(figmaFontList(spec), [
    { family: "Georgia", style: "Bold" },
    { family: "Georgia", style: "Regular" },
    { family: "Inter", style: "Regular" },
  ]);
  assert.deepEqual(hexToRgb("#ff8000"), { r: 1, g: 128 / 255, b: 0 });
  assert.equal(hexToRgb("not-a-color"), null);
});

test("Figma spec validation reports structural, layer, and color errors", () => {
  assert.ok(validateFrameSpec(null).some((problem) => /JSON object/.test(problem)));
  const spec = example();
  spec.schema = 2;
  spec.frames[0].width = 0;
  spec.frames[0].background = "beige";
  spec.frames[1].name = "Social cover";
  spec.frames[0].layers[0].color = "#12";
  spec.frames[0].layers[1].fill = "#12345";
  spec.frames[0].layers[1].opacity = 2;
  spec.frames[0].layers[2].type = "image";
  spec.frames[0].layers[3].fontSize = -4;
  const problems = validateFrameSpec(spec);
  for (const pattern of [/schema must be 1/, /width must be a positive number/, /background must be/, /duplicate frame name/, /color must be/, /fill must be/, /opacity must be/, /type must be text or rect/, /fontSize must be/]) {
    assert.ok(problems.some((problem) => pattern.test(problem)), `${pattern}: ${problems.join(" | ")}`);
  }
  assert.throws(() => buildFigmaScript(spec), /Invalid Figma frame spec/);
});

test("generated Figma script creates editable frames, text, and rectangles with a fake Plugin API", async () => {
  const built = buildFigmaScript(example());
  assert.equal(built.ok, true);
  assert.equal(built.frameCount, 2);
  assert.match(built.script, /figma\.createFrame\(\)/);
  assert.match(built.script, /figma\.createText\(\)/);
  assert.match(built.script, /figma\.createRectangle\(\)/);
  assert.doesNotMatch(built.script, /fetch\(|XMLHttpRequest|import\s|require\(/);
  assert.doesNotThrow(() => new Function("figma", built.script));
  const { figma, page, created } = fakeFigma();
  const result = await new Function("figma", `return ${built.script}`)(figma);
  assert.equal(page.name, "Campaign frames example");
  assert.equal(page.children.length, 2);
  assert.deepEqual(result.frames.map((frame) => frame.name), ["Social cover", "Pitch slide"]);
  assert.equal(result.notes.length, 0);
  const [cover, slide] = page.children;
  assert.equal(cover.kind, "frame");
  assert.equal(cover.width, 1080);
  assert.equal(cover.height, 1350);
  assert.equal(cover.x, 0);
  assert.equal(slide.x, 1200);
  assert.equal(cover.children.length, 5);
  assert.equal(cover.children[0].kind, "text");
  assert.equal(cover.children[0].characters, "Campaign name");
  assert.deepEqual(cover.children[0].fontName, { family: "Georgia", style: "Bold" });
  assert.equal(cover.children[0].fontSize, 26);
  assert.equal(cover.children[0].textAutoResize, "HEIGHT");
  assert.equal(cover.children[0].letterSpacing.value, 2);
  assert.equal(cover.children[1].kind, "rect");
  assert.equal(cover.children[1].width, 160);
  assert.equal(cover.children[1].height, 12);
  assert.equal(cover.children[1].cornerRadius, 0);
  assert.equal(cover.children[1].fills[0].opacity, 1);
  assert.equal(cover.fills[0].type, "SOLID");
  assert.equal(cover.fills[0].color.r, 241 / 255);
  assert.equal(created.filter((node) => node.kind === "text").length, 7);
});

test("generated Figma script falls back to Inter when a requested font is unavailable", async () => {
  const spec = example();
  spec.frames[0].layers[0].fontFamily = "Missing Serif";
  spec.frames[0].layers[0].fontStyle = "Bold";
  const built = buildFigmaScript(spec);
  const { figma, page } = fakeFigma({ rejectFonts: ["Missing Serif Bold"] });
  const result = await new Function("figma", `return ${built.script}`)(figma);
  assert.equal(result.notes.length, 1);
  assert.match(result.notes[0], /Missing Serif Bold unavailable; used Inter Bold/);
  const kicker = page.children[0].children[0];
  assert.deepEqual(kicker.fontName, { family: "Inter", style: "Bold" });
});

test("Figma CLI validates specs and writes a build script", () => {
  const cli = join(ROOT, "tools", "figma.mjs");
  const validateRun = spawnSync(process.execPath, [cli, "validate", SPEC, "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(validateRun.status, 0, validateRun.stderr);
  const validated = JSON.parse(validateRun.stdout);
  assert.equal(validated.ok, true);
  assert.equal(validated.frameCount, 2);
  const dir = mkdtempSync(join(tmpdir(), "kit-figma-test-"));
  try {
    const out = join(dir, "build-figma.js");
    const buildRun = spawnSync(process.execPath, [cli, "build", SPEC, "--out", out, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(buildRun.status, 0, buildRun.stderr);
    const built = JSON.parse(buildRun.stdout);
    assert.equal(built.ok, true);
    assert.equal(built.out, out);
    assert.equal(existsSync(out), true);
    assert.match(readFileSync(out, "utf8"), /figma\.createFrame\(\)/);
    const bad = join(dir, "bad.json");
    writeFileSync(bad, `${JSON.stringify({ schema: 1, frames: [{ name: "x", width: -1, height: 10, layers: [] }] })}\n`);
    const badRun = spawnSync(process.execPath, [cli, "validate", bad], { cwd: ROOT, encoding: "utf8" });
    assert.equal(badRun.status, 1);
    assert.match(badRun.stdout, /Result: FAIL/);
    const badBuild = spawnSync(process.execPath, [cli, "build", bad, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(badBuild.status, 1);
    assert.equal(JSON.parse(badBuild.stdout).ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
