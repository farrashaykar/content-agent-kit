#!/usr/bin/env node
// Zero-dependency HTML to PDF/PNG export with browser-computed layout, overflow, contrast, and touch-target checks.
//   node tools/render.mjs page.html --out page.pdf
//   node tools/render.mjs card.html --out card.png --width 1080 --height 1350
//   node tools/render.mjs page.html --check --json
// Uses an installed Chrome, Chromium, Edge, or Brave in headless mode. No npm packages and no shell.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { browserHint, findBrowser } from "./lib/browser.mjs";

const DEFAULT_WIDTH = 1200;
const DEFAULT_HEIGHT = 1600;
const USAGE = `Usage:
  node tools/render.mjs <input.html> --out <output.pdf|output.png> [--width 1200] [--height 1600] [--scale 1] [--browser <path>] [--no-check] [--json]
  node tools/render.mjs <input.html> --check [--width 1200] [--height 1600] [--format png|pdf] [--browser <path>] [--json]`;

function runBrowser(browser, args, timeout = 90000) {
  const result = spawnSync(browser, args, { encoding: "utf8", timeout, windowsHide: true, maxBuffer: 20 * 1024 * 1024 });
  if (result.error) throw new Error(`Browser failed: ${result.error.message}`);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim().split(/\r?\n/).filter(Boolean).slice(-3).join(" | ");
    throw new Error(`Browser exited with status ${result.status}${detail ? `: ${detail}` : ""}`);
  }
  return { stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function removeTempDir(dir) {
  // On Windows a Chrome child can briefly keep profile files open after spawnSync returns.
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      rmSync(dir, { recursive: true, force: true });
      return;
    } catch (error) {
      if (!["EPERM", "EBUSY", "ENOTEMPTY", "EACCES"].includes(error.code)) throw error;
      if (attempt === 11) return;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50 * (attempt + 1));
    }
  }
}

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47 || buffer.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function buildAuditScript(config) {
  // This function is serialized and runs inside the browser page. Keep it self-contained.
  function auditInPage(options) {
    const toBytes = (text) => new TextEncoder().encode(text);
    const base64 = (text) => {
      const bytes = toBytes(text);
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    };
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    function parseColor(value) {
      const text = String(value || "").trim().toLowerCase();
      const rgb = text.match(/^rgba?\((.*)\)$/i);
      if (!rgb) return null;
      const inner = rgb[1].trim();
      const parts = inner.includes(",") ? inner.split(",").map((part) => part.trim()) : inner.replace(/\//g, " ").split(/\s+/).filter(Boolean);
      if (parts.length < 3) return null;
      const channel = (part) => (part.endsWith("%") ? Math.round((parseFloat(part) / 100) * 255) : Math.round(parseFloat(part)));
      const r = channel(parts[0]);
      const g = channel(parts[1]);
      const b = channel(parts[2]);
      const a = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
      if ([r, g, b, a].some((number) => !Number.isFinite(number))) return null;
      return { r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255), a: clamp(a, 0, 1) };
    }
    function blend(top, bottom) {
      const alpha = top.a + bottom.a * (1 - top.a);
      if (alpha === 0) return { r: 255, g: 255, b: 255, a: 1 };
      return {
        r: Math.round((top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / alpha),
        g: Math.round((top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / alpha),
        b: Math.round((top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / alpha),
        a: alpha,
      };
    }
    function luminance(color) {
      const channel = (value) => {
        const s = value / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
    }
    function contrast(fg, bg) {
      const a = luminance(fg);
      const b = luminance(bg);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }
    function selectorFor(element) {
      if (!element || element.nodeType !== 1) return "document";
      const tag = element.tagName.toLowerCase();
      if (element.id) return `${tag}#${element.id}`;
      const classes = Array.from(element.classList || []).slice(0, 2).map((name) => `.${name}`).join("");
      if (element === document.body) return `body${classes}`;
      if (!element.parentElement) return `${tag}${classes}`;
      const index = Array.from(element.parentElement.children).indexOf(element) + 1;
      return `${tag}${classes}:nth-child(${index})`;
    }
    function isHidden(element) {
      if (element.closest("[hidden]")) return true;
      for (let node = element; node && node.nodeType === 1; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) return true;
      }
      return false;
    }
    function hasDirectText(element) {
      for (const node of element.childNodes) if (node.nodeType === 3 && node.textContent.trim()) return true;
      return false;
    }
    function effectiveBackground(element) {
      const chain = [];
      for (let node = element; node && node.nodeType === 1; node = node.parentElement) chain.push(node);
      chain.reverse();
      let color = { r: 255, g: 255, b: 255, a: 1 };
      let unknown = false;
      for (const node of chain) {
        const style = getComputedStyle(node);
        if (style.backgroundImage && style.backgroundImage !== "none" && /gradient\(|url\(/i.test(style.backgroundImage)) unknown = true;
        const bg = parseColor(style.backgroundColor);
        if (bg && bg.a > 0) color = blend(bg, color);
      }
      return { color, unknown };
    }
    function rounded(value) {
      return Math.round(value * 100) / 100;
    }
    function run() {
      const width = options.width;
      const height = options.height;
      const result = {
        viewport: { width, height, innerWidth: window.innerWidth, innerHeight: window.innerHeight },
        mode: options.mode,
        overflow: {
          horizontal: { overflow: false, scrollWidth: document.documentElement.scrollWidth, limit: width, elements: [] },
          vertical: { checked: options.mode !== "pdf", overflow: false, scrollHeight: document.documentElement.scrollHeight, limit: options.height, elements: [] },
        },
        clipped: [],
        contrast: { checked: 0, skipped: 0, failures: [] },
        touchTargets: { checked: 0, failures: [] },
        error: null,
      };
      try {
        const body = document.body || document.documentElement;
        const all = [body, ...body.querySelectorAll("*")];
        const horizontal = result.overflow.horizontal;
        const vertical = result.overflow.vertical;
        if (horizontal.scrollWidth > width + 1) horizontal.overflow = true;
        if (vertical.checked && vertical.scrollHeight > options.height + 1) vertical.overflow = true;
        for (const element of all) {
          const tag = element.tagName.toLowerCase();
          if (["script", "style", "meta", "link", "title", "head", "html", "body"].includes(tag)) continue;
          if (isHidden(element)) continue;
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0) continue;
          if (horizontal.elements.length < 20 && (rect.right > width + 1 || rect.left < -1)) {
            horizontal.elements.push({ selector: selectorFor(element), left: rounded(rect.left), right: rounded(rect.right), width: rounded(rect.width) });
            horizontal.overflow = true;
          }
          if (vertical.checked && vertical.elements.length < 20 && rect.bottom > options.height + 1) {
            vertical.elements.push({ selector: selectorFor(element), top: rounded(rect.top), bottom: rounded(rect.bottom), height: rounded(rect.height) });
            vertical.overflow = true;
          }
          if (hasDirectText(element)) {
            if (result.contrast.checked + result.contrast.skipped < 400) {
              const fg = parseColor(style.color);
              const background = effectiveBackground(element);
              if (fg && !background.unknown) {
                result.contrast.checked += 1;
                const solidFg = fg.a < 1 ? blend(fg, background.color) : fg;
                const ratio = contrast(solidFg, background.color);
                const size = parseFloat(style.fontSize) || 16;
                const weightText = String(style.fontWeight || "400");
                const bold = weightText === "bold" || parseInt(weightText, 10) >= 700;
                const large = size >= 24 || (size >= 18.66 && bold);
                const required = large ? 3 : 4.5;
                if (ratio + 0.005 < required && result.contrast.failures.length < 40) {
                  const text = Array.from(element.childNodes).filter((node) => node.nodeType === 3).map((node) => node.textContent.trim()).join(" ").replace(/\s+/g, " ").slice(0, 70);
                  result.contrast.failures.push({
                    selector: selectorFor(element),
                    text,
                    foreground: `rgb(${solidFg.r}, ${solidFg.g}, ${solidFg.b})`,
                    background: `rgb(${background.color.r}, ${background.color.g}, ${background.color.b})`,
                    ratio: rounded(ratio),
                    required,
                  });
                }
              } else result.contrast.skipped += 1;
            }
          }
          const overflowX = style.overflowX;
          const overflowY = style.overflowY;
          const hidesX = overflowX === "hidden" || overflowX === "clip";
          const hidesY = overflowY === "hidden" || overflowY === "clip";
          const clippedX = hidesX && style.textOverflow !== "ellipsis" && element.scrollWidth > element.clientWidth + 1;
          const clippedY = hidesY && element.scrollHeight > element.clientHeight + 1;
          if (hasDirectText(element) && (clippedX || clippedY) && result.clipped.length < 30) {
            result.clipped.push({ selector: selectorFor(element), axis: clippedX && clippedY ? "both" : clippedX ? "x" : "y", scrollWidth: element.scrollWidth, clientWidth: element.clientWidth, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight });
          }
        }
        const controls = document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])');
        for (const element of controls) {
          if (isHidden(element) || element.disabled) continue;
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          if (element.tagName.toLowerCase() === "a" && style.display === "inline") continue;
          result.touchTargets.checked += 1;
          if ((rect.width < 43.5 || rect.height < 43.5) && result.touchTargets.failures.length < 30) {
            result.touchTargets.failures.push({ selector: selectorFor(element), width: rounded(rect.width), height: rounded(rect.height), minimum: 44 });
          }
        }
      } catch (error) {
        result.error = String(error && error.message ? error.message : error);
      }
      document.documentElement.setAttribute("data-kit-audit", base64(JSON.stringify(result)));
    }
    const start = () => {
      const runSoon = () => setTimeout(run, 0);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(runSoon).catch(runSoon);
      else runSoon();
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
  }
  return `(${auditInPage.toString()})(${JSON.stringify(config)});`;
}

function auditHtml({ input, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, mode = "png", browser }) {
  const executable = browser || findBrowser();
  if (!executable) throw new Error(`No Chromium-family browser found. ${browserHint()}`);
  const source = readFileSync(input, "utf8");
  // The audit script is injected into a temporary copy. Local CSP meta tags are removed in that copy only.
  const cleaned = source.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi, "");
  const script = `<script data-kit-audit-script>${buildAuditScript({ width, height, mode })}</script>`;
  const closing = cleaned.toLowerCase().lastIndexOf("</body>");
  const auditHtmlText = closing >= 0 ? `${cleaned.slice(0, closing)}${script}${cleaned.slice(closing)}` : `${cleaned}${script}`;
  const temp = mkdtempSync(join(tmpdir(), "kit-audit-"));
  try {
    const auditFile = join(temp, "audit.html");
    writeFileSync(auditFile, auditHtmlText);
    const profile = join(temp, "profile");
    mkdirSync(profile, { recursive: true });
    const args = [
      "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
      "--disable-background-networking", "--disable-sync", "--metrics-recording-only", "--mute-audio", "--hide-scrollbars",
      `--user-data-dir=${profile}`, `--window-size=${width},${height}`, "--virtual-time-budget=3000", "--dump-dom",
      pathToFileURL(auditFile).href,
    ];
    const { stdout } = runBrowser(executable, args);
    const marker = stdout.match(/data-kit-audit="([^"]+)"/);
    if (!marker) throw new Error("The browser audit script did not finish. Check that the page loads without blocking resources.");
    const raw = JSON.parse(Buffer.from(marker[1], "base64").toString("utf8"));
    if (raw.error) throw new Error(`Browser audit error: ${raw.error}`);
    const horizontal = raw.overflow.horizontal;
    const vertical = raw.overflow.vertical;
    const checks = [
      { name: "layout_overflow", pass: !horizontal.overflow && (raw.mode === "pdf" || !vertical.overflow), detail: `horizontal scrollWidth ${horizontal.scrollWidth} vs ${horizontal.limit}; vertical ${vertical.checked ? `scrollHeight ${vertical.scrollHeight} vs ${vertical.limit}` : "not checked for PDF"}` },
      { name: "clipped_text", pass: raw.clipped.length === 0, detail: raw.clipped.length ? `${raw.clipped.length} clipped element(s)` : "no clipped text" },
      { name: "contrast", pass: raw.contrast.failures.length === 0, detail: `${raw.contrast.checked} checked, ${raw.contrast.skipped} skipped (image/gradient background), ${raw.contrast.failures.length} failed` },
      { name: "touch_targets", pass: raw.touchTargets.failures.length === 0, detail: `${raw.touchTargets.checked} interactive target(s) checked, ${raw.touchTargets.failures.length} below 44px` },
    ];
    return { ok: checks.every((check) => check.pass), width, height, mode, checks, findings: { overflow: raw.overflow, clipped: raw.clipped, contrast: raw.contrast, touchTargets: raw.touchTargets } };
  } finally {
    removeTempDir(temp);
  }
}

function renderHtml({ input, out, format, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, scale = 1, browser, check = true, auditMode }) {
  const executable = browser || findBrowser();
  if (!executable) throw new Error(`No Chromium-family browser found. ${browserHint()}`);
  const inputPath = resolve(input);
  if (!existsSync(inputPath)) throw new Error(`HTML file not found: ${inputPath}`);
  const formatName = (format || extname(out || "").slice(1)).toLowerCase();
  if (!["pdf", "png"].includes(formatName)) throw new Error("Output must be .pdf or .png, or pass --format pdf|png.");
  if (!out) throw new Error("render requires --out <file> unless --check is used alone.");
  const outPath = resolve(out);
  mkdirSync(dirname(outPath), { recursive: true });
  rmSync(outPath, { force: true });
  const temp = mkdtempSync(join(tmpdir(), "kit-render-"));
  let bytes;
  let pixelSize = null;
  try {
    const profile = join(temp, "profile");
    mkdirSync(profile, { recursive: true });
    const url = pathToFileURL(inputPath).href;
    const common = ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync", "--metrics-recording-only", "--mute-audio", "--hide-scrollbars", `--user-data-dir=${profile}`];
    if (formatName === "pdf") {
      runBrowser(executable, [...common, "--no-pdf-header-footer", `--print-to-pdf=${outPath}`, url]);
      if (!existsSync(outPath)) throw new Error("Browser exited without writing the PDF.");
      const data = readFileSync(outPath);
      if (data.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error("Browser output is not a PDF file.");
      bytes = data.length;
    } else {
      runBrowser(executable, [...common, `--window-size=${width},${height}`, `--force-device-scale-factor=${scale}`, `--screenshot=${outPath}`, url]);
      if (!existsSync(outPath)) throw new Error("Browser exited without writing the PNG.");
      const data = readFileSync(outPath);
      pixelSize = pngSize(data);
      if (!pixelSize) throw new Error("Browser output is not a PNG file.");
      bytes = data.length;
    }
  } finally {
    removeTempDir(temp);
  }
  const audit = check ? auditHtml({ input: inputPath, width, height, mode: auditMode ?? (formatName === "pdf" ? "pdf" : "png"), browser: executable }) : null;
  return { ok: audit ? audit.ok : true, input: inputPath, output: outPath, format: formatName, bytes, pixelSize, width, height, scale, browser: executable, audit };
}

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "check", "no-check", "help"]);
  const values = new Set(["out", "format", "width", "height", "scale", "browser"]);
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (!arg.startsWith("--")) { positional.push(arg); continue; }
    const name = arg.slice(2);
    if (booleans.has(name)) { flags[name] = true; continue; }
    if (!values.has(name)) throw new Error(`Unknown option: --${name}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for --${name}`);
    flags[name] = value;
    index++;
  }
  return { positional, flags };
}

function positiveNumber(value, name, fallback) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`--${name} must be a positive number.`);
  return number;
}

function printAudit(audit) {
  for (const check of audit.checks) {
    console.log(`  ${check.pass ? "PASS" : "FAIL"} ${check.name}: ${check.detail}`);
    if (check.name === "layout_overflow") {
      for (const item of audit.findings.overflow.horizontal.elements.slice(0, 5)) console.log(`    overflow-x ${item.selector} left=${item.left} right=${item.right}`);
      for (const item of audit.findings.overflow.vertical.elements.slice(0, 5)) console.log(`    overflow-y ${item.selector} top=${item.top} bottom=${item.bottom}`);
    }
    if (check.name === "clipped_text") for (const item of audit.findings.clipped.slice(0, 5)) console.log(`    clipped ${item.selector} (${item.axis})`);
    if (check.name === "contrast") for (const item of audit.findings.contrast.failures.slice(0, 5)) console.log(`    contrast ${item.selector}: ${item.ratio}:1 < ${item.required}:1 "${item.text}"`);
    if (check.name === "touch_targets") for (const item of audit.findings.touchTargets.failures.slice(0, 5)) console.log(`    target ${item.selector}: ${item.width}x${item.height} < ${item.minimum}`);
  }
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const input = resolve(positional[0]);
  if (!existsSync(input)) throw new Error(`HTML file not found: ${input}`);
  const width = Math.round(positiveNumber(flags.width, "width", DEFAULT_WIDTH));
  const height = Math.round(positiveNumber(flags.height, "height", DEFAULT_HEIGHT));
  const scale = positiveNumber(flags.scale, "scale", 1);
  const browser = findBrowser(flags.browser);
  if (!browser) throw new Error(`No Chromium-family browser found. ${browserHint()}`);
  if (flags.check && !flags.out) {
    const mode = (flags.format || "png").toLowerCase();
    if (!["png", "pdf"].includes(mode)) throw new Error("--format must be png or pdf.");
    const audit = auditHtml({ input, width, height, mode, browser });
    const result = { ok: audit.ok, mode: "check", input, format: mode, width, height, browser, audit };
    if (flags.json) console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`${input}`);
      printAudit(audit);
      console.log(result.ok ? "Result: PASS" : "Result: FAIL");
    }
    if (!result.ok) process.exitCode = 1;
    return;
  }
  if (!flags.out) throw new Error(USAGE);
  if (flags["no-check"] && flags.check) throw new Error("Use either --check or --no-check, not both.");
  const result = renderHtml({ input, out: flags.out, format: flags.format, width, height, scale, browser, check: !flags["no-check"] });
  if (flags.json) console.log(JSON.stringify(result, null, 2));
  else {
    const size = result.pixelSize ? `, ${result.pixelSize.width}x${result.pixelSize.height}px` : "";
    console.log(`${result.input} -> ${result.output} (${result.format}, ${result.bytes} bytes${size})`);
    if (result.audit) {
      console.log("checks:");
      printAudit(result.audit);
    } else console.log("checks: skipped (--no-check)");
    console.log(result.ok ? "Result: PASS" : "Result: FAIL");
  }
  if (!result.ok) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`render: ${error.message}`); process.exitCode = 1; }
}

export { auditHtml, renderHtml };
