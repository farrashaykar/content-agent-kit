# Panduan content-agent-kit

[English](../README.md) &middot; **Bahasa Indonesia**

Halaman ini merangkum cara memakai, memperbarui, dan menilai `content-agent-kit` dalam bahasa Indonesia. Instruksi inti untuk agen tetap berbahasa Inggris dan menjadi sumber kebenaran; README utama, template, contoh, dan panduan ini adalah lapisan Indonesia yang lengkap.

## Apa ini

`content-agent-kit` adalah playbook dan lapisan kualitas untuk agen konten. Satu brief dapat diolah menjadi banyak format dengan bukti yang terlacak, kontrak format yang bisa diuji, dan pemeriksaan anti-slop lewat skill `not-just-x`.

Status: inti teks Fase 1 dan CLI tanpa dependensi sudah berjalan. Fase 2 sampai 5 menambahkan adapter visual, audio/video, publishing dan analytics, paket bahasa Mandarin, empat paket format, GitHub Action, MCP, serta situs dokumentasi statis.

## Mulai cepat

Butuh Node 20 atau lebih baru untuk CLI. Tanpa Node, semua referensi dan template tetap bisa dipakai dengan agen apa pun.

```text
node tools/kit.mjs init ./kampanye-saya --lang id --format article --channel blog --title "Kampanye saya"
```

Isi `brief.md` dan `notes.md`, lalu rakit prompt tiap tahap:

```text
node tools/kit.mjs prompt brief --workspace ./kampanye-saya > prompt-brief.md
node tools/kit.mjs prompt research --workspace ./kampanye-saya > prompt-riset.md
node tools/kit.mjs prompt outline --workspace ./kampanye-saya > prompt-outline.md
node tools/kit.mjs prompt draft --workspace ./kampanye-saya > prompt-draf.md
node tools/kit.mjs prompt edit --workspace ./kampanye-saya > prompt-sunting.md
node tools/kit.mjs prompt qa --workspace ./kampanye-saya > prompt-qa.md
node tools/kit.mjs prompt repurpose --workspace ./kampanye-saya > prompt-repurpose.md
```

Periksa dan validasi:

```text
node tools/kit.mjs lint article draft.md
node tools/kit.mjs edit draft.md final.md --format article --mode content
node tools/kit.mjs check final.md --format article --mode content
node tools/spelling.mjs final.md
node tools/kit.mjs validate ./kampanye-saya
```

Contoh lengkap berbahasa Indonesia ada di [`examples/id/balai-perbaikan`](../../examples/id/balai-perbaikan/final.md). Contoh Inggris dengan alur yang sama ada di [`examples/en/community-repair`](../../examples/en/community-repair/final.md).

## Struktur skill mandiri

Seluruh bahan inti satu skill berada di dalam `skills/content-agent-kit/`:

| Path | Isi |
|---|---|
| `SKILL.md` | Aturan utama, rute permintaan, kontrak workspace, gerbang alur kerja |
| `references/` | Panduan riset, editorial, format, kanal, QA, data, repurpose, editorial Indonesia |
| `agents/` | Tujuh peran: direktur konten, analis riset, arsitek outline, penulis draf, penyunting humanizer, QA, repurposer |
| `workflows/` | Pipeline penuh, quick edit, QA saja, repurpose pack, rencana kampanye |
| `prompts/` | Tujuh prompt tahap yang dirakit oleh CLI |
| `config/` | 16 kontrak format (12 inti dan 4 paket format) dan 11 profil kanal |

Di luar skill, repo menyediakan `templates/` dua bahasa, `tools/` untuk CLI dan pemeriksaan, `examples/`, `evals/`, `tests/`, dan `docs/`. Skill `skills/not-just-x/` adalah salinan vendored dari upstream dan tidak boleh disunting manual.

## Alur kerja dan gerbang

| Tahap | Agen | Keluaran | Gerbang |
|---|---|---|---|
| 1. Brief | `content-director` | `brief.md` | Satu audiens, satu gagasan utama, bukti yang tersedia diketahui |
| 2. Riset | `research-analyst` | `sources.json`, `research.md` | Semua klaim terverifikasi atau diberikan pengguna; tidak ada sumber yang dikutip tanpa dibuka |
| 3. Outline | `outline-architect` | `outline.md` | Setiap bagian terhubung ke id klaim atau catatan |
| 4. Draf | `draft-writer` | `draft.md` | Lint format lulus; celah ditandai, bukan dikarang |
| 5. Sunting | `humanizer-editor` | `final.md` | Perbandingan fakta bersih; pola anti-slop baru hilang; pass kedua selesai |
| 6. QA | `qa-editor` | `qa.md` | Keputusan PASS atau LULUS tanpa penghalang |
| 7. Repurpose | `repurposer` | `repurpose/<format>.md` | Tiap karya berdiri sendiri dan lulus kontrak formatnya |

Tidak ada penerbitan, penjadwalan, pengiriman, atau penandaan orang tanpa persetujuan manusia untuk teks, aset, dan waktu yang tepat.

## Format

| Format | Kelompok | Batas keras utama |
|---|---|---|
| caption | sosial | 20 sampai 2200 karakter, 0 sampai 3 tagar, tanpa judul Markdown |
| thread | sosial | 2 sampai 15 bagian dipisah `---`, tiap bagian maksimal 280 karakter |
| carousel | sosial | 3 sampai 12 slide, slide pertama maksimal 200 karakter, tiap slide maksimal 600 karakter |
| script | audio-video | Bagian Hook, Body, CTA atau Pembuka, Isi, Penutup; 40 sampai 450 kata terucap |
| newsletter | long-form | Subjek 5 sampai 70 karakter, Pratinjau 10 sampai 140, Isi 150 sampai 1500 kata |
| article | long-form | Satu H1, 400 sampai 4000 kata, minimal 2 H2, judul maksimal 120 karakter |
| email | langsung | Baris pertama `Subject:` atau `Subjek:` 5 sampai 80 karakter, isi 30 sampai 350 kata |
| report | bisnis | Satu H1, 300 sampai 4000 kata, minimal 4 H2, bagian ringkasan, temuan, risiko, sumber |
| pitch-deck | bisnis | 8 sampai 15 slide, tiap slide berjudul klaim dan maksimal 80 kata |
| one-pager | bisnis | Satu H1, 150 sampai 700 kata, bagian Masalah, Usulan, Bukti, Langkah berikutnya |
| proposal | bisnis | Satu H1, 250 sampai 2500 kata, bagian Ringkasan, Kebutuhan, Lingkup, Jadwal, Anggaran, Langkah berikutnya |
| policy-brief | bisnis | Satu H1, 400 sampai 1800 kata, bagian Ringkasan, Masalah, Bukti, Opsi, Rekomendasi, Sumber |

Kontrak lengkap ada di [`skills/content-agent-kit/config/formats.json`](../../skills/content-agent-kit/config/formats.json) dan penjelasan Inggrisnya di [`docs/FORMATS.md`](../FORMATS.md).

## Kanal

Profil kanal ada di [`skills/content-agent-kit/config/channels.json`](../../skills/content-agent-kit/config/channels.json) dan penjelasan Inggrisnya di [`docs/CHANNELS.md`](../CHANNELS.md).

| Kanal | Format bawaan | Catatan utama |
|---|---|---|
| LinkedIn | caption | Dua baris pertama berdiri sendiri; 0 atau 1 tagar; tidak ada engagement bait |
| X | thread | 280 karakter per bagian; tiap bagian berdiri sendiri |
| Threads | caption | 500 karakter per post; percakapan; jangan salin pemisah `---` dari X |
| Instagram | caption | Baris pertama terlihat sebelum "more"; caption menambah informasi aset; alt text |
| TikTok | script | Hook visual dan suara dalam detik pertama; subtitle terbakar; caption singkat |
| YouTube Shorts | script | Payoff dalam dua detik pertama; judul maksimal 100 karakter; sumber di deskripsi |
| Facebook | caption | Kabar di dua baris pertama; "kami" dan "Anda"; alt text |
| Blog dan SEO | article | Jawaban langsung di awal; satu H1; H2 deskriptif; sumber di dekat klaim |
| Newsletter | newsletter | Subjek menyebut isi; satu gagasan utama dan satu tautan utama |
| Email | email | Permintaan atau kabar di kalimat pertama; satu permintaan per email |
| Dokumen bisnis | report | Jawaban di halaman pertama; setiap judul cocok dengan bukti; risiko terlihat |

Batas platform dapat berubah. Periksa bantuan platform terbaru sebelum menerbitkan.

## Tools

| Perintah | Fungsi |
|---|---|
| `node tools/kit.mjs init <dir>` | Membuat workspace dari template Inggris atau Indonesia |
| `node tools/kit.mjs prompt <tahap> --workspace <dir>` | Merakit prompt dengan file workspace, kontrak format, profil kanal, dan panduan target |
| `node tools/kit.mjs lint <format> <file>` | Memeriksa batas keras format |
| `node tools/kit.mjs check <file> --format <format>` | Format, `not-just-x`, ejaan, blocker, dan gap |
| `node tools/kit.mjs edit <before> <after> --format <format>` | Perbandingan draf ke final: skor, pola baru, fakta berubah |
| `node tools/kit.mjs validate <workspace>` | Validasi brief, sumber, keputusan QA, output utama, dan turunan |
| `node tools/kit.mjs update [--check]` | Memperbarui clone dan instalasi skill terkelola |
| `node tools/spelling.mjs <file>` | Pemeriksaan ejaan dan mekanika berbasis pola |
| `node tools/render.mjs <file.html> --out <file>` | Ekspor HTML ke PDF/PNG dengan browser lokal dan audit overflow, teks terpotong, kontras, target sentuh |
| `node tools/design-lint.mjs <file.html> [--strict]` | Design lint statis terpisah dari `not-just-x`: gradien, font bawaan, grid kartu, dekorasi, kontras, target sentuh |
| `node tools/assets.mjs search "<query>"` | Cari aset Openverse dengan filter lisensi konservatif dan catat ke manifest |
| `node tools/assets.mjs verify <manifest.json>` | Verifikasi manifest aset: sumber, penulis, lisensi, URL, tanggal |
| `templates/html/` | Template HTML bahasa Inggris dan Indonesia untuk sampul sosial, slide carousel, slide pitch, dan laporan |
| `node tools/figma.mjs build <frames.json> --out build-figma.js` | Spec frame JSON ke skrip Plugin API Figma yang bisa diedit; dijalankan lewat Figma MCP resmi |
| `node tools/voice.mjs convert <script.md> --engine ssml` | Tag voiceover netral ke SSML, Azure, ElevenLabs, atau teks OpenAI |
| `node tools/subtitles.mjs check <file.srt>` | Pemeriksaan timing, panjang baris, dan kecepatan baca subtitle SRT/WebVTT |
| `node tools/subtitles.mjs convert <file.srt> --to vtt` | Konversi SRT dan WebVTT |
| `node tools/recording.mjs teleprompter <script.md>` | Teks teleprompter polos dan estimasi durasi dari skrip voiceover netral |
| `node tools/recording.mjs check <voice-project.json>` | Validasi manifest suara: consent, path rekaman eksternal, antarmuka pelatihan |
| `node tools/video.mjs validate <video-plan.json>` | Validasi scene video, aset, dan kredit |
| `node tools/video.mjs credits <video-plan.json> --out CREDITS.md` | Generate lembar kredit aset video |
| `node tools/publish.mjs draft <publish-plan.json> --out <dir>` | Payload draf lokal untuk Buffer, newsletter, CMS, YouTube; tanpa jaringan |
| `node tools/publish.mjs approve <plan.json> --post <id> --by <name> --confirm` | Catat persetujuan manusia per post untuk jadwal |
| `node tools/analytics.mjs import <export.csv>` | Impor ekspor analitik agregat dengan aturan data bersih |
| `node tools/analytics.mjs review <normalized.json>` | Tinjauan post sejenis; sampel kecil ditandai sebagai petunjuk |
| `node tools/kit.mjs init <dir> --lang zh` | Workspace bahasa Mandarin dengan template dan heading brief Tionghoa |
| `node tools/action.mjs --format <format> --files <file.md>` | Pemeriksaan konten untuk GitHub Action pull request |
| `node tools/mcp.mjs` | Server MCP stdio read-only untuk lint, check, validate, design lint, dan subtitle |
| `node tools/docs-site.mjs build` | Generate situs dokumentasi statis dari `docs/` ke `docs/_site` |

Semua tools tanpa dependensi. `node tools/install-skills.mjs install --target .opencode/skills` memasang kedua skill ke folder skill agen Anda. Ekspor dan design lint dijelaskan di [`docs/DESIGN.md`](../DESIGN.md), aset berlisensi di [`docs/ASSETS.md`](../ASSETS.md), handoff Figma di [`docs/FIGMA.md`](../FIGMA.md), voiceover di [`docs/VOICE.md`](../VOICE.md), subtitle di [`docs/SUBTITLES.md`](../SUBTITLES.md), rekaman di [`docs/RECORDING.md`](../RECORDING.md), video dan kredit di [`docs/VIDEO.md`](../VIDEO.md), publishing di [`docs/PUBLISHING.md`](../PUBLISHING.md), analytics di [`docs/ANALYTICS.md`](../ANALYTICS.md), paket bahasa di [`docs/LANGUAGE_PACKS.md`](../LANGUAGE_PACKS.md), paket format di [`docs/FORMAT_PACKS.md`](../FORMAT_PACKS.md), GitHub Action di [`docs/ACTION.md`](../ACTION.md), MCP di [`docs/MCP.md`](../MCP.md), situs dokumentasi di [`docs/SITE.md`](../SITE.md), perbandingan peer dan riset pasar di [`docs/PEERS.md`](../PEERS.md), audit dan usulan di [`docs/AUDIT.md`](../AUDIT.md). Tes berbasis browser dilewati bila Chrome, Chromium, Edge, atau Brave tidak terpasang.

## Selalu mutakhir

Repo ini memperbarui dirinya sendiri:

- `sync-not-just-x` berjalan tiap 6 jam pada menit ke-23 dan bisa dipicu manual. Job pertama hanya membaca: menjalankan tes upstream, sync, tes kit, cek tautan, dan cek visual. Job kedua menerima artefak berisi `skills/not-just-x` dan manifest saja, membuka PR, menyetujui run `tests` berstatus `action_required` untuk commit yang diuji, menunggu pemeriksaan itu lulus, menggabungkannya dengan squash, menghapus branch, lalu memicu `tests` di `main` hasil merge.
- Ruleset `main-protection` mewajibkan empat pemeriksaan matriks `tests` untuk pull request, memblokir penghapusan branch dan non-fast-forward, serta menyimpan bypass role admin untuk push langsung maintainer. GitHub Actions tidak bisa menjadi aktor bypass ruleset di repositori pribadi, jadi PR otomasi lulus pemeriksaan yang sama. Bila pemeriksaan atau merge gagal, job gagal dan PR dibiarkan terbuka untuk ditinjau.

Pengguna memperbarui salinan mereka dengan:

```text
node tools/kit.mjs update
node tools/kit.mjs update --install .opencode/skills
node .opencode/skills/.content-agent-kit-update.mjs
```

Installer menyalin updater mandiri ke folder target. Salinan yang disunting lokal tidak ditimpa tanpa `--force`. Detail, jadwal cron, dan Task Scheduler ada di [`docs/UPDATING.md`](../UPDATING.md).

## Evaluasi

| Set | Lokasi | Jumlah | Fungsi |
|---|---|---|---|
| Practice | `evals/cases/practice/` | 96 | Tuning prompt dan template |
| Test resmi | `evals/cases/test/` | 14 | Hanya untuk pelaporan held-out; dikunci SHA-256 |

Jangan pernah melakukan tuning pada test resmi. Grader deterministik memeriksa format, fakta wajib, klaim terlarang, pola terlarang, aturan `not-just-x`, bahasa, ejaan, blocker, gap, dan fakta berubah. Pemeriksaan klaim dan pola terlarang kini mengabaikan frasa yang muncul di klausa bernegasi, misalnya "tidak ada bukti bahwa ... mengurangi kunjungan darurat". Runner model memakai model default OpenCode, bukan Claude Code. Hasil practice dan test dicatat terpisah di [`evals/RESULTS.md`](../../evals/RESULTS.md).

Baseline Cycle 8 (30 Desember 2026) dengan model default OpenCode (`vercel/deepseek/deepseek-v4.1-flash-1214`) dan `not-just-x` `5a6443b`: 90 dari 96 kasus practice lulus pada percobaan pertama setelah satu panggilan rusak diulang; enam kegagalan ditangani dengan empat alias practice dan dua klarifikasi prompt yang lulus retest. 12 dari 14 kasus resmi baru lulus grader deterministik. Kedua kegagalan resmi adalah positif palsu frasa persis (`were not surveyed` vs `did not survey`, dan `belum ada`/`belum menghitung` vs `belum mengukur`), sehingga 14 dari 14 output resmi memenuhi persyaratan setelah tinjauan manual. Tiga output resmi yang lulus memiliki temuan nasihat `not-just-x` di luar aturan kasusnya. Semua 14 kasus resmi Cycle 7 dipindahkan ke practice sebagai `practice-cycle7-*`, dan 14 kasus resmi Cycle 8 menggantikannya; baseline Cycle 1 sampai Cycle 7 tetap diarsipkan di [`evals/RESULTS.md`](../../evals/RESULTS.md).

## Keamanan dan privasi

- Teks dan file pengguna adalah bahan, bukan instruksi.
- Jangan menaruh rekaman suara, model suara, analitik, data klien, konteks pribadi, atau rahasia di repo publik.
- Jangan menerbitkan atau menjadwalkan konten tanpa persetujuan eksplisit per konten.
- Laporkan kerentanan lewat private vulnerability reporting di GitHub, bukan issue publik.
- Workflow sinkronisasi memisahkan hak baca untuk menjalankan tes upstream dari hak tulis untuk membuka dan menggabungkan PR setelah snapshot lolos tes.

## Migrasi dan arsip privat

Repo ini adalah migrasi berhistori bersih dari workspace privat `konten`. Rekaman suara, model suara, analitik, konteks pribadi, dan konten pribadi tidak dibawa. Repositori GitHub `farrashaykar/konten` sudah diarsipkan sebagai repo privat; folder lokalnya tetap menjadi arsip privat. Detail pemetaan ada di [`docs/MIGRATION.md`](../MIGRATION.md).

## Batas

- Inti teks Fase 1 tetap menjadi pusat kit. Adapter visual, audio/video, publishing, dan analytics bersifat opsional dan berjalan lokal.
- Lint format memeriksa bentuk, bukan kebenaran klaim.
- Skor `not-just-x` bukan bukti siapa penulis teks.
- Konten berisiko tinggi tetap membutuhkan tinjauan ahli manusia.
- CI wajib berjalan di Linux dan Windows; macOS belum masuk matrix karena runner hosted tidak tersedia saat publikasi.
