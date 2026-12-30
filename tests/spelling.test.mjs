import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkSpelling } from "../tools/spelling.mjs";

const ROOT = join(import.meta.dirname, "..");
const CLI = join(ROOT, "tools", "spelling.mjs");

test("flags known Indonesian and English spelling patterns and mechanics", () => {
  const bad = "Analisa ini dibuat di laptop. Resiko nya besar, dimana datanya di simpan dirumah sakit. Siapapun boleh lihat. Biaya Rp 40 juta atau 5 % dari total total anggaran. We discuss about an electronic record and recieve a example.\n#AIProductivy";
  const found = checkSpelling(bad).findings.map((item) => item.found);
  for (const expected of ["Analisa", "Resiko", "dimana", "di simpan", "dirumah", "Siapapun", "Rp 4", "5 %", "total total", "discuss about", "recieve", "a example", "#AIProductivy"]) assert.ok(found.includes(expected), `missing ${expected}: ${found.join(", ")}`);
});

test("leaves natural bilingual prose, code, URLs, and repeated words that are allowed alone", () => {
  const good = "Kami menyimpan datanya di rumah sakit dan siapa pun boleh keluar masuk. Biayanya Rp40 juta atau 5%. Masing-masing bagian dicek lagi, lalu dikirim ke luar negeri. Panitia menyediakan 100 gelas teh gratis. We checked an example that that team built; the link https://example.com/recieve stays a URL. `recieve teh` is code.\n#Blockchain #RekamMedis";
  const result = checkSpelling(good);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.hashtags.map((tag) => tag.words), ["Blockchain", "Rekam Medis"]);
  assert.deepEqual(checkSpelling("Teh hangat untuk tamu.").findings, []);
});

test("hashtags are split for reading and misspellings inside hashtags are flagged", () => {
  const result = checkSpelling("Good post.\n#RekamMedis #Blockchain");
  assert.deepEqual(result.hashtags.map((tag) => tag.words), ["Rekam Medis", "Blockchain"]);
  assert.deepEqual(result.findings, []);
  const typo = checkSpelling("Post.\n#AIProductivy");
  assert.ok(typo.findings.some((item) => item.rule === "hashtag_spelling" && item.found === "#AIProductivy"));
});

test("CLI exits 2 on findings and 0 on clean files, with JSON output", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-spell-"));
  try {
    const good = join(dir, "good.md"), bad = join(dir, "bad.md");
    writeFileSync(good, "Teks yang sudah benar dan memakai ejaan baku.\n");
    writeFileSync(bad, "Teks yang memakai analisa dan resiko.\n");
    const ok = spawnSync(process.execPath, [CLI, good, "--json"], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(JSON.parse(ok.stdout).findings.length, 0);
    const fail = spawnSync(process.execPath, [CLI, bad, "--json"], { encoding: "utf8" });
    assert.equal(fail.status, 2);
    assert.ok(JSON.parse(fail.stdout).findings.length >= 2);
    const usage = spawnSync(process.execPath, [CLI], { encoding: "utf8" });
    assert.equal(usage.status, 1);
    assert.match(usage.stderr, /Usage/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
