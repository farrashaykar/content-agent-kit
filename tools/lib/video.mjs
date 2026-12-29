// Video scene plan validation and credit sheet generation. Zero dependencies.
// Reuses the conservative asset manifest rules from tools/lib/assets.mjs.
import { validateAsset } from "./assets.mjs";

const LANG_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const PLACEMENTS = ["description", "end-card", "on-screen", "caption"];

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function validateVideoPlan(plan, { allowShareAlike = false } = {}) {
  const problems = [];
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) return ["video plan must be a JSON object"];
  if (plan.schema !== 1) problems.push("schema must be 1");
  if (typeof plan.title !== "string" || !plan.title.trim()) problems.push("title must be a non-empty string");
  if (!LANG_PATTERN.test(String(plan.language ?? ""))) problems.push("language must be a language code like en or id");
  if (plan.format !== undefined && (typeof plan.format !== "string" || !plan.format.trim())) problems.push("format must be a non-empty string when present");

  const assets = plan.assets === undefined ? [] : plan.assets;
  const assetMap = new Map();
  if (!Array.isArray(assets)) problems.push("assets must be an array");
  else {
    assets.forEach((asset, index) => {
      const label = asset?.id ? `asset ${asset.id}` : `asset #${index + 1}`;
      for (const problem of validateAsset(asset, { allowShareAlike })) problems.push(`${label}: ${problem}`);
      if (typeof asset?.id === "string" && asset.id.trim()) {
        if (assetMap.has(asset.id)) problems.push(`${label}: duplicate id`);
        else assetMap.set(asset.id, asset);
      }
    });
  }

  const scenes = plan.scenes;
  const usedAssets = [];
  if (!Array.isArray(scenes) || scenes.length === 0) problems.push("scenes must be a non-empty array");
  else {
    const sceneIds = new Set();
    let previous = null;
    scenes.forEach((scene, index) => {
      const label = scene?.id ? `scene ${scene.id}` : `scene #${index + 1}`;
      if (!scene || typeof scene !== "object" || Array.isArray(scene)) { problems.push(`${label} must be an object`); return; }
      if (typeof scene.id !== "string" || !scene.id.trim()) problems.push(`${label}: id must be a non-empty string`);
      else if (sceneIds.has(scene.id)) problems.push(`${label}: duplicate id`);
      else sceneIds.add(scene.id);
      if (!isFiniteNumber(scene.startSec) || scene.startSec < 0) problems.push(`${label}: startSec must be a non-negative number`);
      if (!isFiniteNumber(scene.endSec)) problems.push(`${label}: endSec must be a number`);
      if (isFiniteNumber(scene.startSec) && isFiniteNumber(scene.endSec) && !(scene.endSec > scene.startSec)) problems.push(`${label}: endSec must be after startSec`);
      if (typeof scene.visual !== "string" || !scene.visual.trim()) problems.push(`${label}: visual must be a non-empty string`);
      if (scene.voiceover !== undefined && typeof scene.voiceover !== "string") problems.push(`${label}: voiceover must be a string when present`);
      if (previous && isFiniteNumber(scene.startSec) && isFiniteNumber(previous.endSec) && scene.startSec < previous.endSec) {
        const kind = scene.startSec < previous.startSec ? "out of order or overlaps" : "overlaps";
        problems.push(`${label}: ${kind} previous scene ${previous.id} (${previous.endSec}s end, ${scene.startSec}s start)`);
      }
      const sceneAssets = scene.assets === undefined ? [] : scene.assets;
      if (!Array.isArray(sceneAssets) || sceneAssets.some((item) => typeof item !== "string")) problems.push(`${label}: assets must be an array of asset ids`);
      else {
        for (const assetId of sceneAssets) {
          if (!assetMap.has(assetId)) problems.push(`${label}: references unknown asset "${assetId}"`);
          else if (!usedAssets.includes(assetId)) usedAssets.push(assetId);
        }
      }
      if (isFiniteNumber(scene.startSec) && isFiniteNumber(scene.endSec)) previous = { id: scene.id, startSec: scene.startSec, endSec: scene.endSec };
    });
  }

  const credits = plan.credits === undefined ? [] : plan.credits;
  const creditKeys = new Set();
  const credited = new Set();
  if (!Array.isArray(credits)) problems.push("credits must be an array");
  else {
    credits.forEach((credit, index) => {
      const label = credit?.asset_id ? `credit ${credit.asset_id}` : `credit #${index + 1}`;
      if (!credit || typeof credit !== "object" || Array.isArray(credit)) { problems.push(`${label} must be an object`); return; }
      if (typeof credit.asset_id !== "string" || !credit.asset_id.trim()) problems.push(`${label}: asset_id must be a non-empty string`);
      else if (!assetMap.has(credit.asset_id)) problems.push(`${label}: references unknown asset "${credit.asset_id}"`);
      else credited.add(credit.asset_id);
      if (!PLACEMENTS.includes(credit.placement)) problems.push(`${label}: placement must be one of: ${PLACEMENTS.join(", ")}`);
      if (typeof credit.text !== "string" || !credit.text.trim()) problems.push(`${label}: text must be a non-empty string`);
      const key = `${credit.asset_id}|${credit.placement}`;
      if (creditKeys.has(key)) problems.push(`${label}: duplicate placement "${credit.placement}" for the same asset`);
      creditKeys.add(key);
      const asset = assetMap.get(credit.asset_id);
      if (asset && typeof credit.text === "string" && credit.text.trim()) {
        const lower = credit.text.toLowerCase();
        if (typeof asset.author === "string" && asset.author.trim() && asset.author.trim().toLowerCase() !== "unknown" && !lower.includes(asset.author.trim().toLowerCase())) {
          problems.push(`${label}: credit text must name the author "${asset.author}"`);
        }
        if (typeof asset.license === "string" && asset.license.trim() && !lower.includes(asset.license.trim().toLowerCase())) {
          problems.push(`${label}: credit text must include the license "${asset.license}"`);
        }
      }
    });
  }
  for (const assetId of usedAssets) {
    if (!credited.has(assetId)) problems.push(`asset ${assetId} is used in a scene but has no credit entry`);
  }
  return problems;
}

export function creditSheet(plan, { allowShareAlike = false } = {}) {
  const problems = validateVideoPlan(plan, { allowShareAlike });
  if (problems.length) throw new Error(`Invalid video plan: ${problems.join("; ")}`);
  const usedIds = [];
  for (const scene of plan.scenes ?? []) {
    for (const assetId of scene.assets ?? []) if (!usedIds.includes(assetId)) usedIds.push(assetId);
  }
  const assetMap = new Map((plan.assets ?? []).map((asset) => [asset.id, asset]));
  const entries = usedIds.map((assetId) => {
    const asset = assetMap.get(assetId);
    return {
      asset_id: assetId,
      title: asset.title ?? assetId,
      author: asset.author,
      license: asset.license,
      license_url: asset.license_url,
      page_url: asset.page_url,
      date: asset.date,
      credits: (plan.credits ?? []).filter((credit) => credit.asset_id === assetId).map((credit) => ({ placement: credit.placement, text: credit.text })),
    };
  });
  return { schema: 1, title: plan.title, language: plan.language, entries };
}

export function formatCreditSheet(sheet, format = "markdown") {
  if (format === "text") {
    const lines = [`Credits for ${sheet.title}`];
    for (const entry of sheet.entries) {
      for (const credit of entry.credits) lines.push(`[${credit.placement}] ${credit.text} | ${entry.page_url}`);
    }
    return `${lines.join("\n")}\n`;
  }
  if (format === "markdown") {
    const lines = [`# Credits: ${sheet.title}`, ""];
    for (const entry of sheet.entries) {
      lines.push(`## ${entry.title}`, "");
      for (const credit of entry.credits) lines.push(`- ${credit.text} (${credit.placement})`);
      lines.push(`- License: ${entry.license} (${entry.license_url})`);
      lines.push(`- Source: ${entry.page_url}`);
      lines.push(`- Retrieved: ${entry.date}`, "");
    }
    return `${lines.join("\n").trimEnd()}\n`;
  }
  throw new Error(`Unknown credit format: ${format}. Use markdown or text.`);
}
