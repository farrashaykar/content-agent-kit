#!/usr/bin/env node
// Generates the static SVG assets in docs/assets: banner.svg and demo.svg. Zero dependencies, no scripts inside the SVGs.
//   node tools/visuals.mjs            write docs/assets/banner.svg and docs/assets/demo.svg
//   node tools/visuals.mjs --check    fail if an asset is out of date
// demo.svg is rendered from docs/assets/demo.txt, which is captured from a real CLI run. No numbers or output are invented here.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const ASSETS = join(ROOT, "docs", "assets");
const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const svg = (width, height, title, desc, body, background = "#0b1220") => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(title)}</title>
  <desc id="desc">${esc(desc)}</desc>
  <rect width="${width}" height="${height}" fill="${background}"/>
${body}
</svg>
`;

function banner() {
  const body = `  <defs>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#14b8a6" stop-opacity="0.28"/><stop offset="1" stop-color="#14b8a6" stop-opacity="0"/></radialGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1e293b" stroke-width="1"/></pattern>
  </defs>
  <rect width="1280" height="320" fill="url(#grid)" opacity="0.55"/>
  <circle cx="1130" cy="40" r="250" fill="url(#glow)"/>
  <rect x="0" y="0" width="10" height="320" fill="#14b8a6"/>
  <rect x="64" y="54" width="44" height="5" rx="2.5" fill="#f59e0b"/>
  <text x="64" y="142" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-weight:800;font-size:72px;letter-spacing:-2.5px;fill:#ffffff">content-agent-kit</text>
  <text x="67" y="190" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:25px;fill:#99f6e4">From brief to every channel, without the slop.</text>
  <text x="67" y="224" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;fill:#94a3b8">12 formats &middot; 11 channel profiles &middot; English + Indonesian &middot; MIT &middot; zero dependencies</text>
  <g style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;fill:#e2e8f0">
    <rect x="67" y="252" width="64" height="30" rx="15" fill="#ffffff" fill-opacity="0.08" stroke="#5eead4" stroke-opacity="0.4"/><text x="99" y="272" text-anchor="middle">Brief</text>
    <rect x="141" y="252" width="92" height="30" rx="15" fill="#ffffff" fill-opacity="0.08" stroke="#5eead4" stroke-opacity="0.4"/><text x="187" y="272" text-anchor="middle">Research</text>
    <rect x="243" y="252" width="66" height="30" rx="15" fill="#ffffff" fill-opacity="0.08" stroke="#5eead4" stroke-opacity="0.4"/><text x="276" y="272" text-anchor="middle">Draft</text>
    <rect x="319" y="252" width="96" height="30" rx="15" fill="#ffffff" fill-opacity="0.08" stroke="#5eead4" stroke-opacity="0.4"/><text x="367" y="272" text-anchor="middle">Humanize</text>
    <rect x="425" y="252" width="58" height="30" rx="15" fill="#ffffff" fill-opacity="0.08" stroke="#5eead4" stroke-opacity="0.4"/><text x="454" y="272" text-anchor="middle">QA</text>
    <rect x="493" y="252" width="90" height="30" rx="15" fill="#f59e0b" fill-opacity="0.16" stroke="#fbbf24" stroke-opacity="0.55"/><text x="538" y="272" text-anchor="middle" style="fill:#fde68a">Repurpose</text>
  </g>
  <g>
    <rect x="880" y="70" width="330" height="184" rx="18" fill="#0f172a" stroke="#334155"/>
    <circle cx="904" cy="94" r="5" fill="#f87171"/><circle cx="922" cy="94" r="5" fill="#fbbf24"/><circle cx="940" cy="94" r="5" fill="#34d399"/>
    <text x="906" y="132" style="font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:14px;fill:#5eead4">$ node tools/kit.mjs edit \</text>
    <text x="906" y="154" style="font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:14px;fill:#5eead4">    draft.md final.md --format article</text>
    <text x="906" y="186" style="font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:14px;fill:#94a3b8">facts: nothing changed</text>
    <text x="906" y="208" style="font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:14px;fill:#86efac">Result: PASS</text>
    <text x="906" y="234" style="font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;fill:#64748b">real output: docs/assets/demo.txt</text>
  </g>`;
  return svg(1280, 320, "content-agent-kit: from brief to every channel, without the slop", "Dark ink banner with the project name, pipeline stages Brief, Research, Draft, Humanize, QA, Repurpose, and a small terminal showing a real edit result.", body);
}

function wrap(line, width = 96) {
  const out = [];
  let rest = String(line).replace(/\r/g, "");
  if (!rest) return [""];
  while ([...rest].length > width) {
    let cut = width;
    const candidate = rest.slice(0, width);
    const lastSpace = candidate.lastIndexOf(" ");
    if (lastSpace > width * 0.55) cut = lastSpace;
    out.push(rest.slice(0, cut));
    rest = `  ${rest.slice(cut).trimStart()}`;
  }
  out.push(rest);
  return out;
}

function demo() {
  const source = join(ASSETS, "demo.txt");
  if (!existsSync(source)) throw new Error("docs/assets/demo.txt is missing. Capture a real CLI run first.");
  const raw = readFileSync(source, "utf8").replace(/\r\n?/g, "\n").replace(/\u001b\[[0-9;]*m/g, "").trimEnd().split("\n");
  const lines = raw.flatMap((line) => wrap(line));
  const lineHeight = 23;
  const top = 70;
  const width = 1160;
  const height = top + lines.length * lineHeight + 28;
  const rows = lines.map((line, index) => {
    const y = top + 24 + index * lineHeight;
    const fill = /^\s*(?:\$|PS>|>)/.test(line) ? "#5eead4" : /^Result: PASS/.test(line) ? "#86efac" : /^Result: FAIL/.test(line) ? "#fca5a5" : "#dbe4f0";
    return `  <text x="30" y="${y}" xml:space="preserve" style="font-family:ui-monospace,SFMono-Regular,Consolas,'Liberation Mono',monospace;font-size:14.5px;fill:${fill}">${esc(line)}</text>`;
  }).join("\n");
  const body = `  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="#0b1220" stroke="#1e293b"/>
  <rect x="1" y="1" width="${width - 2}" height="42" rx="15" fill="#111a2e"/>
  <rect x="1" y="28" width="${width - 2}" height="16" fill="#111a2e"/>
  <circle cx="26" cy="22" r="5.5" fill="#f87171"/><circle cx="46" cy="22" r="5.5" fill="#fbbf24"/><circle cx="66" cy="22" r="5.5" fill="#34d399"/>
  <text x="${width / 2}" y="27" text-anchor="middle" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;fill:#94a3b8">content-agent-kit: real CLI output from examples/en/community-repair</text>
${rows}`;
  return svg(width, height, "Real terminal output of content-agent-kit edit", "A terminal capture showing the edit command compare draft.md and final.md for the English example article, reduce the not-just-x score to zero, report no changed facts, and return PASS.", body, "#0b1220");
}

const files = { "banner.svg": banner(), "demo.svg": demo() };
if (!existsSync(ASSETS)) mkdirSync(ASSETS, { recursive: true });
let stale = 0;
for (const [name, content] of Object.entries(files)) {
  const target = join(ASSETS, name);
  if (process.argv.includes("--check")) {
    if (!existsSync(target) || readFileSync(target, "utf8") !== content) { console.log(`out of date: docs/assets/${name}`); stale++; }
  } else {
    writeFileSync(target, content);
    console.log(`wrote docs/assets/${name} (${content.length} bytes)`);
  }
}
if (process.argv.includes("--check")) {
  if (stale) process.exit(1);
  console.log("visuals up to date");
}
