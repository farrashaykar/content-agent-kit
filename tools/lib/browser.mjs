// Locate an installed Chromium-family browser for headless HTML export. Zero dependencies.
import { existsSync, statSync } from "node:fs";
import { delimiter, join } from "node:path";

function envValue(env, ...names) {
  for (const name of names) {
    const value = env[name] ?? env[name.toUpperCase()] ?? env[name.toLowerCase()];
    if (value) return value;
  }
  return "";
}

export function browserCandidates({ platform = process.platform, env = process.env } = {}) {
  const candidates = [];
  const programFiles = envValue(env, "ProgramFiles", "PROGRAMFILES");
  const programFilesX86 = envValue(env, "ProgramFiles(x86)", "PROGRAMFILES(X86)");
  const localAppData = envValue(env, "LOCALAPPDATA", "LocalAppData");
  const home = envValue(env, "HOME", "USERPROFILE");
  if (platform === "win32") {
    for (const root of [programFiles, programFilesX86, localAppData]) {
      if (!root) continue;
      candidates.push(
        join(root, "Google", "Chrome", "Application", "chrome.exe"),
        join(root, "Microsoft", "Edge", "Application", "msedge.exe"),
        join(root, "Chromium", "Application", "chrome.exe"),
        join(root, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
      );
    }
  } else if (platform === "darwin") {
    for (const root of ["/Applications", home ? join(home, "Applications") : ""]) {
      if (!root) continue;
      candidates.push(
        join(root, "Google Chrome.app", "Contents", "MacOS", "Google Chrome"),
        join(root, "Chromium.app", "Contents", "MacOS", "Chromium"),
        join(root, "Microsoft Edge.app", "Contents", "MacOS", "Microsoft Edge"),
        join(root, "Brave Browser.app", "Contents", "MacOS", "Brave Browser"),
      );
    }
  } else {
    const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "microsoft-edge-stable", "brave-browser"];
    const pathEntries = String(envValue(env, "PATH", "Path") ?? "").split(delimiter).filter(Boolean);
    for (const dir of pathEntries) for (const name of names) candidates.push(join(dir, name));
    for (const name of names) candidates.push(join("/usr/bin", name), join("/snap/bin", name));
  }
  return candidates;
}

export function findBrowser(explicit, { platform = process.platform, env = process.env } = {}) {
  const requested = explicit || envValue(env, "KIT_BROWSER", "kit_browser");
  if (requested) {
    if (!existsSync(requested) || !statSync(requested).isFile()) throw new Error(`Browser not found: ${requested}`);
    return requested;
  }
  for (const candidate of browserCandidates({ platform, env })) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

export function browserHint() {
  return "Install Chrome, Chromium, Edge, or Brave, or pass --browser <path> (or set KIT_BROWSER).";
}
