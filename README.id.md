<p align="center">
  <img src="docs/assets/banner.svg" alt="content-agent-kit: dari brief ke semua kanal, tanpa slop" width="100%">
</p>

<p align="center">
  <a href="https://github.com/farrashaykar/content-agent-kit/actions/workflows/test.yml"><img src="https://github.com/farrashaykar/content-agent-kit/actions/workflows/test.yml/badge.svg" alt="tes"></a>
  <a href="package.json"><img src="https://img.shields.io/github/package-json/v/farrashaykar/content-agent-kit?label=version&color=0f172a" alt="versi package.json"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="Lisensi: MIT"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%E2%89%A520-339933.svg" alt="Node.js 20 atau lebih baru"></a>
  <img src="https://img.shields.io/badge/dependencies-0-blue.svg" alt="Tanpa dependensi">
  <img src="https://img.shields.io/badge/languages-EN%20%7C%20ID-7c3aed.svg" alt="Inggris dan Indonesia">
</p>

<p align="center">
  <a href="https://farrashaykar.github.io/content-agent-kit/"><img src="https://img.shields.io/badge/docs-site-0f172a.svg" alt="Situs dokumentasi"></a>
  <a href="https://clawhub.ai/farrashaykar/skills/content-agent-kit"><img src="https://img.shields.io/badge/ClawHub-listed-ff6a3d.svg" alt="ClawHub"></a>
  <a href="https://toolindex.org/tools/content-agent-kit/"><img src="https://toolindex.org/badges/content-agent-kit.svg" alt="Listed in ToolIndex" height="20" width="156"></a>
  <a href="https://skills.sh/farrashaykar/content-agent-kit"><img src="https://skills.sh/b/farrashaykar/content-agent-kit" alt="skills.sh installs" height="20"></a>
</p>

<p align="center">
  <a href="README.md">English</a> &middot; <strong>Bahasa Indonesia</strong>
</p>

# content-agent-kit

Content Agent Kit EN/ID adalah kit alur kerja konten untuk agen AI. Kit ini membawa satu gagasan dari brief dan riset ke outline, draf, humanize, fact-check, QA, dan repurpose ke format sosial, long-form, email, serta dokumen bisnis dalam bahasa Inggris dan Indonesia, dengan paket bahasa workspace Mandarin Sederhana.

Ini playbook dua bahasa dengan lapisan kualitas yang bisa dijalankan: satu folder skill mandiri, CLI tanpa dependensi, gerbang bukti dan QA, serta harness evaluasi.

Mesin anti-slop, humanizer, voice, dan penjaga fakta adalah skill [`not-just-x`](https://github.com/farrashaykar/not-just-x) berlisensi MIT, disalin apa adanya tanpa mengubah logikanya dan diperbarui otomatis oleh workflow sinkronisasi. Kit ini menambahkan alur kerja, ledger sumber, kontrak format, profil kanal, prompt, template, contoh, dan harness evaluasi di sekelilingnya. Panduan lengkap berbahasa Indonesia ada di [`docs/id/README.md`](docs/id/README.md).

## Lihat pada suntingan nyata

<img src="docs/assets/demo.svg" alt="Keluaran terminal asli kit edit yang membandingkan draft.md dan final.md: format article ok, ejaan ok, skor slop 98 menjadi 0, kata 330 menjadi 419, tanpa pola baru, fakta 0 berubah dan 1 perlu dicek, Result PASS." width="100%">

Keluaran di atas adalah hasil nyata dari [`examples/en/community-repair`](examples/en/community-repair/final.md), disimpan di [`docs/assets/demo.txt`](docs/assets/demo.txt). Draf memuat semua fakta dan beberapa kebiasaan tulisan mesin. Versi final mempertahankan setiap fakta dan angka, dan `not-just-x` menurunkan skor dari 98 menjadi 0. Workspace yang sama tersedia dalam bahasa Indonesia di [`examples/id/balai-perbaikan`](examples/id/balai-perbaikan/final.md).

## Isi kit

| Tahap | Agen | Keluaran | Gerbang |
|---|---|---|---|
| Brief | `content-director` | `brief.md` | Satu audiens, satu gagasan utama, bukti yang tersedia diketahui |
| Riset | `research-analyst` | `sources.json`, `research.md` | Tiap klaim terverifikasi atau diberikan pengguna, tidak ada sumber yang dikutip tanpa dibuka |
| Outline | `outline-architect` | `outline.md` | Tiap bagian dipetakan ke id klaim atau catatan tangan pertama |
| Draf | `draft-writer` | `draft.md` | Kontrak format lulus, celah ditandai, tidak ada fakta karangan |
| Sunting | `humanizer-editor` | `final.md` | Pemeriksaan edit `not-just-x` lulus, fakta yang berubah dijelaskan atau dikembalikan |
| QA | `qa-editor` | `qa.md` | Keputusan independen: PASS, REVISE, atau BLOCKED |
| Repurpose | `repurposer` | `repurpose/<format>.md` | Tiap karya berdiri sendiri dan lulus pemeriksaan formatnya |

Kit juga menyertakan lima panduan workflow di [`skills/content-agent-kit/workflows/`](skills/content-agent-kit/workflows/full-pipeline.md), tujuh prompt tahap di [`skills/content-agent-kit/prompts/01-brief.md`](skills/content-agent-kit/prompts/01-brief.md), tujuh peran agen di [`skills/content-agent-kit/agents/content-director.md`](skills/content-agent-kit/agents/content-director.md), dan template dua bahasa di [`templates/`](templates/en/brief.md).

## Format

| Kelompok | Format | Yang diperiksa linter |
|---|---|---|
| Sosial | caption, thread, carousel | Batas karakter, batas bagian, batas tagar, panjang slide pertama, tanpa judul Markdown di caption |
| Audio dan video | script | Bagian hook, body, dan CTA, jumlah kata terucap, catatan visual tidak dihitung |
| Long-form | article, newsletter | Struktur H1 dan bagian, rentang kata, batas subjek dan pratinjau, judul wajib |
| Langsung | email | Baris subjek, rentang kata isi, tanpa judul Markdown |
| Bisnis | report, pitch deck, one-pager, proposal, policy brief | Bagian yang menjawab di depan, jumlah dan batas kata slide, bagian risiko dan sumber, rentang kata |
| Produk dan dukungan | landing page, product page, documentation, support reply | Bagian konversi, bagian produk dan harga, langkah dan batas dokumentasi, jawaban dan langkah dukungan |

Setiap format punya kontrak yang bisa dibaca mesin di [`skills/content-agent-kit/config/formats.json`](skills/content-agent-kit/config/formats.json), panduan di [`docs/FORMATS.md`](docs/FORMATS.md), serta template Inggris dan Indonesia. Pemeriksaan keras ada di [`tools/lib/formats.mjs`](tools/lib/formats.mjs) dan diuji tanpa model.

## Kanal

| Kanal | Format bawaan | Juga mendukung |
|---|---|---|
| LinkedIn | caption | thread, carousel, article, report, pitch deck, script, landing page, product page |
| X | thread | caption |
| Threads | caption | thread |
| Instagram | caption | carousel, script |
| TikTok | script | caption |
| YouTube Shorts | script | caption |
| Facebook | caption | carousel, script |
| Blog dan SEO | article | report, one-pager, policy brief, landing page, product page, docs, support reply |
| Newsletter | newsletter | article |
| Email | email | one-pager, support reply |
| Dokumen bisnis | report | pitch deck, one-pager, proposal, policy brief, article, landing page, product page, docs, support reply |

Profil kanal ada di [`skills/content-agent-kit/config/channels.json`](skills/content-agent-kit/config/channels.json) dan [`docs/CHANNELS.md`](docs/CHANNELS.md). Isinya batas, checklist, dan jebakan seperti dua baris pertama sebelum "see more", bagian thread yang berdiri sendiri, catatan alt text, dan larangan engagement bait. Batas platform bisa berubah, jadi periksa bantuan platform sebelum menerbitkan.

## Perbandingan dengan proyek lain

Proyek open source lain bersinggungan dengan sebagian alur kit ini, bukan seluruhnya. Ini perbandingan cakupan per 29 Desember 2026, bukan peringkat kualitas. Snapshot metrik, peer framework evaluasi (promptfoo dan Inspect AI), sumber, dan catatan pasar ada di [`docs/PEERS.md`](docs/PEERS.md).

| Proyek | Fokus utama | Lisensi | Perbedaan Content Agent Kit |
|---|---|---|---|
| [blader/humanizer](https://github.com/blader/humanizer) | Skill agen yang menulis ulang prosa Inggris untuk menghapus pola tulisan AI | MIT | Menambahkan alur kerja di sekitar teks: ledger sumber, 16 kontrak format, 11 profil kanal, gate QA, CLI, dan harness evaluasi practice/test. Mesin anti-slop-nya di-vendor dari `not-just-x`. |
| [conorbronsdon/avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing) | Skill audit dan tulis ulang dengan CLI detektor deterministik, GitHub Action, dan MCP pendamping | MIT | Berfokus pada membersihkan pola AI dari prosa. Content Agent Kit menghubungkan penyuntingan anti-slop dengan brief, riset, kontrak format, cek perubahan fakta, repurpose, dan evaluasi, dengan bahasa Inggris, Indonesia, dan paket workspace Mandarin. |
| [Aboudjem/humanizer-skill](https://github.com/Aboudjem/humanizer-skill) | Skill 55 pola dengan CLI skor dan cek fakta | MIT | Alat tulis ulang dan skor. Content Agent Kit adalah workspace produksi multi-format dengan profil kanal, grader deterministik, test case terkunci, dan raw run terbitan. |
| [danielmiessler/Fabric](https://github.com/danielmiessler/Fabric) | Pustaka pola prompt crowdsourced dan CLI Go untuk tugas umum | MIT | Framework prompt yang luas. Content Agent Kit menyediakan kontrak khusus konten, gate bukti dan QA, workspace dwibahasa, serta tools verifikasi offline. |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | Pustaka skill marketing besar untuk copywriting, CRO, SEO, dan growth | MIT | Saran marketing yang lebih luas. Content Agent Kit berfokus pada kualitas produksi konten dengan format yang bisa dibaca mesin, lint deterministik, cek sumber, dan evaluasi. |

Belum ada benchmark kualitas head-to-head melawan proyek tersebut. Jumlah bintang dan cakupan peer bisa berubah; periksa [`docs/PEERS.md`](docs/PEERS.md) sebelum mengutip tabelnya.

## Mulai cepat

Tanpa langkah instalasi dan tanpa dependensi. Butuh Node 20 atau lebih baru untuk tools, atau pakai referensi dan template Markdown dengan agen apa pun.

```text
node tools/kit.mjs init ./kampanye-saya --lang id --format article --channel blog --title "Kampanye saya"
```

Isi `brief.md` dan `notes.md` di workspace, lalu rakit prompt tiap tahap:

```text
node tools/kit.mjs prompt brief --workspace ./kampanye-saya > prompt-brief.md
node tools/kit.mjs prompt research --workspace ./kampanye-saya > prompt-riset.md
node tools/kit.mjs prompt outline --workspace ./kampanye-saya > prompt-outline.md
node tools/kit.mjs prompt draft --workspace ./kampanye-saya > prompt-draf.md
node tools/kit.mjs prompt edit --workspace ./kampanye-saya > prompt-sunting.md
node tools/kit.mjs prompt qa --workspace ./kampanye-saya > prompt-qa.md
node tools/kit.mjs prompt repurpose --workspace ./kampanye-saya > prompt-repurpose.md
```

Tempel prompt yang sudah dirakit ke agen Anda, atau biarkan agen dengan file tools menjalankannya. Prompt sudah memuat file workspace, kontrak format, profil kanal, aturan workflow, dan skill `not-just-x`. Periksa dan validasi sepanjang jalan:

```text
node tools/kit.mjs lint article draft.md
node tools/kit.mjs edit draft.md final.md --format article --mode content
node tools/kit.mjs check final.md --format article --mode content
node tools/spelling.mjs final.md
node tools/kit.mjs validate ./kampanye-saya
```

Untuk memeriksa contoh:

```text
node tools/kit.mjs validate examples/en/community-repair
node tools/kit.mjs validate examples/id/balai-perbaikan
```

## Paket bahasa dan format

Paket bahasa `zh` menambahkan template workspace, heading brief, dan label prompt berbahasa Mandarin Sederhana: `node tools/kit.mjs init ./kampanye --lang zh --format article --channel blog --title "社区维修日"`. Empat format tambahan memperluas linter, kanal, dan template yang sama: landing page, product page, documentation (`docs`), dan support reply. Template format Inggris dan Indonesia tersedia. Baca [`docs/LANGUAGE_PACKS.md`](docs/LANGUAGE_PACKS.md) dan [`docs/FORMAT_PACKS.md`](docs/FORMAT_PACKS.md).

Untuk pull request, [`action.yml`](action.yml) di root adalah GitHub Action composite yang memeriksa file konten Markdown yang berubah atau file eksplisit dengan pemeriksaan format dan gaya yang sama. Tidak butuh izin tulis. Metadata action siap untuk GitHub Marketplace, tetapi pencantuman di Marketplace mengharuskan maintainer membuat rilis di UI web GitHub dan mencentang kotak Marketplace; repositori ini tidak mengklaim sudah tercantum sampai halaman listingnya aktif. Baca [`docs/ACTION.md`](docs/ACTION.md).

## Ekspor visual dan design lint

Saat kampanye butuh PDF atau gambar sosial, `tools/render.mjs` mengekspor HTML dengan Chrome, Chromium, Edge, atau Brave yang terpasang di komputer dalam mode headless. Proses yang sama memeriksa halaman dari overflow horizontal atau vertikal, teks terpotong, kontras rendah, dan target sentuh di bawah 44 piksel. `tools/design-lint.mjs` adalah design lint statis yang terpisah dari `not-just-x`; ia menandai gradien, font bawaan, grid kartu default, dekorasi berlebihan, pasangan warna berkontras rendah, dan kontrol kecil.

```text
node tools/render.mjs card.html --out card.png --width 1080 --height 1350
node tools/render.mjs page.html --out page.pdf
node tools/render.mjs card.html --check --json
node tools/design-lint.mjs page.html --strict
```

Kedua tools tidak memakai paket npm. Tes berbasis browser dilewati bila browser tidak terpasang. Template siap edit berbahasa Inggris dan Indonesia untuk sampul sosial, slide carousel, slide pitch, dan laporan ada di [`templates/html/`](templates/html/README.md). Baca [`docs/DESIGN.md`](docs/DESIGN.md) untuk pemeriksaan, ambang, opsi, dan batasnya.

Untuk handoff Figma yang bisa diedit, `tools/figma.mjs` memvalidasi spec frame JSON dan menghasilkan skrip Plugin API yang membuat frame, layer teks, dan persegi bernama. Jalankan skrip lewat server resmi Figma MCP dengan akun Anda sendiri; CLI tidak menyimpan kredensial dan tidak melakukan panggilan jaringan.

```text
node tools/figma.mjs validate templates/figma/example-frames.json
node tools/figma.mjs build templates/figma/example-frames.json --out build-figma.js
```

Baca [`docs/FIGMA.md`](docs/FIGMA.md) untuk spec frame dan alur MCP.

## Aset berlisensi

`tools/assets.mjs` mencari di katalog gambar publik Openverse, menerapkan daftar izin lisensi yang konservatif, dan mencatat aset terpilih beserta sumber, penulis, lisensi, URL, dan tanggal. Daftar izin bawaan adalah CC0, Public Domain Mark, dan CC BY; CC BY-SA perlu `--allow-share-alike`, sedangkan lisensi non-komersial, tanpa turunan, dan tidak dikenal selalu ditolak.

```text
node tools/assets.mjs search "community garden" --limit 5
node tools/assets.mjs search "community garden" --record assets.json --pick 1
node tools/assets.mjs verify assets.json
```

Pencarian membutuhkan jaringan; verifikasi manifest bekerja offline. Baca [`docs/ASSETS.md`](docs/ASSETS.md) untuk field, aturan lisensi, dan batasnya.

## Voiceover dan subtitle

`tools/voice.mjs` memeriksa tag voiceover netral seperti `[pause 0.5s]`, `[emphasis]`, `[spell]`, dan `[lang id]`, lalu mengonversi skrip ke SSML generik, SSML Azure Speech dengan voice milik pengguna, teks ElevenLabs dengan tag break, atau teks polos OpenAI. Tidak ada model suara, rekaman, atau kredensial yang dibundel. `tools/subtitles.mjs` memeriksa subtitle SRT dan WebVTT untuk timing, batas baris, dan kecepatan baca, serta mengonversi keduanya.

```text
node tools/voice.mjs check templates/voiceover/example-script.md
node tools/voice.mjs convert templates/voiceover/example-script.md --engine ssml --out script.ssml.xml
node tools/subtitles.mjs check captions.srt --strict
node tools/subtitles.mjs convert captions.srt --to vtt --out captions.vtt
```

Baca [`docs/VOICE.md`](docs/VOICE.md) dan [`docs/SUBTITLES.md`](docs/SUBTITLES.md) untuk tag, mesin, ambang, dan batasnya.

## Rekaman dan video

`tools/recording.mjs` mengubah skrip voiceover netral menjadi teks teleprompter dengan estimasi durasi dan memvalidasi manifest proyek suara untuk consent, path rekaman eksternal, dan pengaturan pelatihan. `tools/video.mjs` memvalidasi rencana scene video, mewajibkan kredit untuk setiap aset yang dipakai di scene, dan menghasilkan lembar kredit markdown atau teks. Template timeline HTML opsional di `templates/video/html-timeline/` menyediakan scene 1280 x 720 deterministik untuk HyperFrames atau alur capture HTML apa pun. Tidak ada rekaman, model, atau file video yang dibundel.

```text
node tools/recording.mjs teleprompter templates/voiceover/example-script.md --wpm 145
node tools/recording.mjs check templates/voiceover/voice-project.json
node tools/video.mjs validate templates/video/video-plan.json
node tools/video.mjs credits templates/video/video-plan.json --out CREDITS.md
```

Baca [`docs/RECORDING.md`](docs/RECORDING.md) dan [`docs/VIDEO.md`](docs/VIDEO.md) untuk field manifest, aturan privasi, dan batasnya.

## Publishing dan analytics

`tools/publish.mjs` membuat payload draf lokal untuk Buffer, platform newsletter, CMS, dan YouTube tanpa memanggil platform apa pun. Tool ini tidak pernah mengirim atau menjadwalkan apa pun, dan setiap post berstatus jadwal diblokir kecuali memiliki persetujuan manusia per post yang SHA-256-nya cocok dengan file konten persis. `tools/analytics.mjs` mengimpor ekspor analitik agregat lokal, menolak kolom data pribadi, meninjau post sejenis berdasarkan platform dan format, serta menandai sampel kecil sebagai petunjuk. Template tinjauan performa dan checklist kebijakan kanal dwibahasa ada di `templates/en/` dan `templates/id/`.

```text
node tools/publish.mjs validate templates/publishing/publish-plan.json
node tools/publish.mjs draft templates/publishing/publish-plan.json --out drafts/
node tools/analytics.mjs import export.csv --out normalized.json
node tools/analytics.mjs review normalized.json --out review.md
```

Baca [`docs/PUBLISHING.md`](docs/PUBLISHING.md) dan [`docs/ANALYTICS.md`](docs/ANALYTICS.md) untuk rencana, aturan persetujuan, aturan data bersih, dan batasnya.

## Pakai agen apa pun

[`AGENTS.md`](AGENTS.md) adalah pintu masuk portabel. File ini bisa dibaca agen yang memahami instruksi repositori, seperti OpenCode, Claude Code, Codex, dan Cursor. Skill inti bersifat mandiri di `skills/content-agent-kit/`: referensi, agen, workflow, prompt, dan konfigurasi format ikut di dalamnya. Pasang kedua skill ke folder skill proyek dengan:

```text
node tools/install-skills.mjs install --target .opencode/skills
```

Gunakan `.claude/skills` atau `.agents/skills` bila host Anda memerlukan folder itu. Anda juga bisa mengarahkan agen langsung ke `AGENTS.md` dan `skills/`. Kit ini tidak mengubah konfigurasi global agen, tidak menambah routing model atau agen, dan tidak memanggil Claude Code. Gunakan model default yang sudah dikonfigurasi di host Anda.

Untuk pemasangan khusus skill lewat Skills CLI:

```text
npx skills add farrashaykar/content-agent-kit --skill content-agent-kit --skill not-just-x --agent opencode --copy
```

Ganti `opencode` dengan id host Anda, atau hilangkan flag agen untuk memilih secara interaktif. Perintah ini menyalin dua folder skill beserta referensi dan agen Markdown-nya; CLI, template workspace, dan updater mandiri tetap ada di clone atau paket ClawHub. Detailnya ada di [`docs/UPDATING.md`](docs/UPDATING.md).

Server MCP stdio read-only opsional tersedia lewat `node tools/mcp.mjs`; tambahkan sendiri ke konfigurasi MCP host Anda dan baca [`docs/MCP.md`](docs/MCP.md). Situs dokumentasi tersedia di [farrashaykar.github.io/content-agent-kit](https://farrashaykar.github.io/content-agent-kit/); pratinjau lokal dengan `node tools/docs-site.mjs build` dan baca [`docs/SITE.md`](docs/SITE.md).

## Selalu mutakhir

Repo ini memperbarui dirinya sendiri, dan pengguna memperbarui clone atau salinan skill dengan satu perintah.

| Tindakan | Perintah atau workflow |
|---|---|
| Repo memperbarui `not-just-x` vendored | GitHub Actions `sync-not-just-x`, tiap 6 jam dan dispatch manual; menggabungkan snapshot yang sudah diuji lewat PR secara otomatis |
| Perbarui clone yang bersih | `node tools/kit.mjs update` |
| Periksa clone atau salinan terpasang tanpa mengubah apa pun | `node tools/kit.mjs update --check` atau `node tools/kit.mjs update --install <skills-dir> --check` |
| Perbarui clone sekaligus salinan skill | `node tools/kit.mjs update --install .opencode/skills` |
| Perbarui salinan skill tanpa clone | `node .opencode/skills/.content-agent-kit-update.mjs` |
| Segarkan manual dari checkout upstream bersebelahan | `npm run sync:skill` dan `npm run sync:check` |

`skills/not-just-x/` adalah salinan vendored dari `skills/not-just-x/` upstream beserta lisensi MIT-nya. [`tools/vendor-manifest.json`](tools/vendor-manifest.json) mencatat commit upstream, status kotor, jumlah file, hash pohon, dan SHA-256 tiap file. Workflow sync menjalankan tes upstream dan pemeriksaan kit di job read-only, lalu job tulis terpisah menyalin hanya `skills/not-just-x` dan `tools/vendor-manifest.json` dari artefak, membuka PR, menyetujui run `tests` berstatus `action_required` di PR otomasi itu agar pemeriksaan matriks wajib muncul, menunggu pemeriksaan itu, menggabungkan dengan squash, menghapus branch, dan memicu `tests` di `main` hasil merge. Ruleset `main-protection` mewajibkan empat pemeriksaan tes Linux dan Windows untuk pull request serta memblokir penghapusan branch dan force push; admin repositori tetap punya bypass untuk push langsung maintainer. GitHub Actions tidak bisa dijadikan aktor bypass ruleset di repositori pribadi, jadi PR otomasi lulus pemeriksaan wajib yang sama, bukan melewatinya. Pengaturan repo **Allow GitHub Actions to create and approve pull requests** wajib agar PR bisa dibuka. **Allow auto-merge** opsional dan tidak dipakai workflow. Dependabot menjaga Actions yang di-pin tetap mutakhir.

Installer menulis manifest berisi SHA-256 dan menyalin updater mandiri di samping skill. Suntingan lokal di dalam folder skill terkelola tidak ditimpa tanpa `--force`. Jangan menyunting `skills/not-just-x/` di repo ini secara manual; perbaikan dikirim ke upstream. Jadwal, aturan keamanan, dan detailnya ada di [`docs/UPDATING.md`](docs/UPDATING.md).

## Evaluasi

| Set | Fungsi | Kebijakan |
|---|---|---|
| [`evals/cases/practice`](evals/cases/practice) | 96 kasus latihan untuk menyetel prompt dan template, mencakup 16 format plus satu artikel Mandarin | Bebas dipakai untuk tuning |
| [`evals/cases/test`](evals/cases/test) | 14 kasus resmi held-out yang mencakup 12 format inti dan 11 kanal | Dikunci dengan SHA-256 di [`evals/test-lock.json`](evals/test-lock.json); tidak pernah dipakai untuk tuning |

Grader deterministik memeriksa kontrak format, fakta wajib, klaim karangan yang dilarang, pola terlarang, aturan `not-just-x` terlarang, bahasa, ejaan, blocker, gap, dan fakta yang berubah pada tugas edit. Tes tanpa model menguji grader dengan fixture. Runner opsional memanggil model default yang dikonfigurasi di OpenCode, bukan Claude Code:

```text
node evals/run.mjs --split practice --dry-run
node evals/run.mjs --split practice
node evals/run.mjs --split test --official
node evals/score.mjs practice-en-caption-edit evals/fixtures/practice-en-caption-edit.good.md
```

Hasil practice dipakai untuk menyetel kit. Hasil test dilaporkan dan tidak pernah dipakai untuk tuning. Pada baseline Cycle 8 terbaru (30 Desember 2026) dengan model default OpenCode (`vercel/deepseek/deepseek-v4.1-flash-1214`) dan `not-just-x` `5a6443b` vendored, 90 dari 96 kasus practice lulus pada percobaan pertama setelah satu panggilan rusak diulang; keenam kegagalan ditangani di practice lewat empat alias frasa dan dua klarifikasi prompt yang keduanya lulus retest terarah. 12 dari 14 kasus resmi baru lulus grader deterministik. Kedua kegagalan resmi adalah positif palsu frasa persis (`were not surveyed` vs `did not survey`, dan `belum ada`/`belum menghitung` vs `belum mengukur`), sehingga 14 dari 14 output resmi memenuhi persyaratan setelah tinjauan manual. Tiga output resmi yang lulus memiliki temuan nasihat `not-just-x` di luar aturan kasusnya. Siklus sebelumnya, raw run, biaya, analisis kegagalan, dan batasnya dicatat di [`evals/RESULTS.md`](evals/RESULTS.md). Baca file itu, [`evals/README.md`](evals/README.md), dan [`evals/rubric.md`](evals/rubric.md) sebelum mengubah kasus atau prompt.

Perbandingan practice ilustratif pada 29 Desember 2026 menjalankan model yang sama dengan dan tanpa kit pada empat kasus. Dengan kit lulus 4 dari 4, tanpa kit lulus 3 dari 4: kasus newsletter gagal memenuhi bagian format wajib tanpa kit, sedangkan tiga kasus lain lulus di kedua kondisi. Biaya dengan kit sekitar 3x sampai 14x lebih tinggi karena prompt lebih besar. Output mentah, detail grader, dan catatannya ada di [`examples/comparison/`](examples/comparison/README.md) dan [`evals/RESULTS.md`](evals/RESULTS.md).

## Batas

| Batas | Artinya |
|---|---|
| Fase 1 adalah inti teks | Fase 2 menambahkan ekspor HTML, design lint statis, pencarian aset berlisensi dengan verifikasi manifest, template visual bersama, dan handoff Figma. Fase 3 menambahkan tag voiceover, pemeriksaan subtitle, antarmuka teleprompter dan manifest pelatihan, rencana video dan kredit, serta template timeline video HTML. Fase 4 menambahkan payload draf publish dengan gate persetujuan, impor analitik data bersih, tinjauan post sejenis, template tinjauan performa, dan checklist kebijakan kanal. Fase 5 menambahkan paket bahasa Mandarin, empat paket format, GitHub Action composite, wrapper MCP read-only opsional, dan generator situs dokumentasi statis. Pustaka referensi marketing tetap di luar kit publik. |
| Lint format memeriksa bentuk | Lint yang lulus tidak membuat klaim jadi benar atau tulisan jadi bagus. QA dan tinjauan manusia tetap diperlukan. |
| Skor anti-slop bukan bukti penulis | Orang juga menulis dengan kebiasaan ini. Gunakan temuan sebagai pertanyaan tinjauan, bukan untuk menuduh penulis. |
| Batas platform berubah | Periksa bantuan platform terbaru sebelum menjadwalkan konten. |
| Konten berisiko tinggi butuh ahli manusia | Materi hukum, medis, keuangan, keselamatan, dan reputasi membutuhkan tinjauan manusia yang kompeten. |
| Tanpa data pribadi di kit publik | Rekaman suara, model suara, analitik, konteks privat, dan aturan merek pribadi bukan bagian dari repositori ini. Lihat [`docs/MIGRATION.md`](docs/MIGRATION.md). |

## Tanya jawab

### Apakah Content Agent Kit adalah detektor AI?

Bukan. Skor dan temuan gaya `not-just-x` adalah sinyal kebiasaan menulis, bukan bukti siapa penulisnya. Orang juga menulis dengan kebiasaan ini. Gunakan temuan sebagai pertanyaan tinjauan, bukan untuk menuduh penulis atau menjanjikan lolos detektor.

### Apakah saya perlu Claude Code atau agen tertentu?

Tidak. Kit ini berisi Markdown, template, dan tools Node 20+ tanpa dependensi. Gunakan agen apa pun yang bisa membaca file, atau jalankan CLI langsung. Kit tidak mengubah konfigurasi global agen, tidak menambah routing model, dan tidak memanggil Claude Code. Runner evaluasi opsional memanggil model default yang sudah dikonfigurasi di OpenCode.

### Apakah kit menerbitkan, menjadwalkan, atau menyalin akun?

Tidak. Tools publishing hanya membuat payload draf lokal. Penjadwalan diblokir tanpa persetujuan manusia per post yang SHA-256-nya cocok dengan konten persis. Tools analytics hanya mengimpor ekspor agregat lokal dan menolak kolom data pribadi. Tidak ada yang login, menyalin halaman, atau mengirim tanpa integrasi terpisah yang disetujui manusia.

### Bahasa dan format apa yang didukung?

Bahasa inti adalah Inggris dan Indonesia, dengan paket workspace Mandarin Sederhana (`--lang zh`). Ada 16 kontrak format (12 inti ditambah 4 format paket), 11 profil kanal, dan template Inggris/Indonesia untuk setiap format. Lihat [`docs/LANGUAGE_PACKS.md`](docs/LANGUAGE_PACKS.md) dan [`docs/FORMAT_PACKS.md`](docs/FORMAT_PACKS.md).

### Apa bedanya dengan skill humanizer biasa?

Skill humanizer menyunting prosa. Content Agent Kit membungkus engine `not-just-x` yang di-vendor dalam alur kerja: brief, ledger sumber, outline, draf, kontrak format, QA independen, repurpose, pemeriksaan deterministik, dan set evaluasi practice/test. Perbandingan cakupan dengan peer open source ada di [`docs/PEERS.md`](docs/PEERS.md). Tidak ada klaim benchmark kualitas head-to-head.

### Bagaimana cara memasang atau memperbarui?

Clone repositori lalu jalankan `node tools/kit.mjs update`, atau pasang kedua skill ke folder skill agen dengan `node tools/install-skills.mjs install --target .opencode/skills`. Salinan terpasang mendapat updater mandiri. Untuk pemasangan khusus skill lewat Skills CLI, jalankan `npx skills add farrashaykar/content-agent-kit --skill content-agent-kit --skill not-just-x --agent opencode --copy`. Repositori menyinkronkan skill `not-just-x` vendored secara otomatis lewat GitHub Actions. Detail ada di [`docs/UPDATING.md`](docs/UPDATING.md).

### Bagaimana cara memeriksa konten atau menjalankan evaluasi?

Jalankan `node tools/kit.mjs check <file> --format <format>` untuk satu file atau `node tools/kit.mjs validate <workspace>` untuk workspace lengkap. Evaluasi model opsional memakai model default OpenCode dan tidak pernah masuk CI. Baseline terbitan, raw run, dan catatannya ada di [`evals/RESULTS.md`](evals/RESULTS.md), sedangkan contoh practice dengan dan tanpa kit ada di [`examples/comparison/`](examples/comparison/README.md).

### Apakah bisa offline, dan apakah butuh API key?

Sebagian besar tools bekerja offline dengan Node 20+ tanpa dependensi npm. Pencarian aset berlisensi butuh jaringan ke API publik Openverse dan tidak butuh key. Render HTML butuh Chrome, Chromium, Edge, atau Brave yang terpasang lokal. Publishing, analytics, validasi, MCP, dan generator situs docs tidak memanggil jaringan dan tidak menyimpan kredensial. Handoff Figma memakai server resmi Figma MCP dengan akun Anda sendiri.

### Apakah boleh dipakai komersial?

Kit ini berlisensi MIT. Anda bertanggung jawab atas lisensi aset dan konten pihak ketiga yang ditambahkan; gunakan `tools/assets.mjs` dan simpan atribusinya. Ini bukan nasihat hukum. Lihat [`LICENSE`](LICENSE) dan [`docs/ASSETS.md`](docs/ASSETS.md).

## Di repositori ini

| Path | Isi |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Instruksi kanonik untuk agen apa pun |
| [`skills/content-agent-kit/`](skills/content-agent-kit/SKILL.md) | Skill inti mandiri: referensi, agen, workflow, prompt, konfigurasi format dan kanal |
| [`skills/not-just-x/`](skills/not-just-x/SKILL.md) | Skill anti-slop dan humanizer vendored |
| [`templates/`](templates/en/brief.md) | Brief dan 16 template format Inggris serta Indonesia, template workspace Mandarin, plus template HTML, Figma, voiceover, video, dan publishing |
| [`tools/`](tools/kit.mjs) | CLI tanpa dependensi, installer dan updater, lint, ejaan, design lint, ekspor HTML, pencarian aset berlisensi, handoff Figma, tag voiceover, subtitle, rekaman, kredit video, draf publishing, analytics, helper action, server MCP, generator situs docs, sync, links, visuals |
| [`examples/`](examples/README.md) | Dua kampanye fiktif yang tervalidasi |
| [`evals/`](evals/README.md) | Kasus practice dan test terkunci, grader, runner, hasil baseline |
| [`tests/`](tests/kit.test.mjs) | Tes tanpa model dengan `node --test` |
| [`docs/`](docs/README.md) | Indeks dokumentasi Inggris dan [panduan Indonesia](docs/id/README.md) |

## Berkontribusi

Jalankan `npm run lint`, `npm test`, `node tools/links.mjs`, dan `node tools/visuals.mjs --check` sebelum membuka pull request. Jangan menyunting file `not-just-x` vendored secara manual. Jangan melakukan tuning pada test set resmi. Baca [`CONTRIBUTING.md`](CONTRIBUTING.md) dulu. Laporan keamanan mengikuti [`SECURITY.md`](SECURITY.md), dan standar komunitas mengikuti [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## Lisensi dan kredit

Kode, instruksi, template, contoh, dan kasus evaluasi memakai [lisensi MIT](LICENSE). Skill `not-just-x` vendored mempertahankan lisensi MIT dan hak ciptanya di [`skills/not-just-x/LICENSE`](skills/not-just-x/LICENSE) dan dikreditkan kepada Farras Haykar di [`CREDITS.md`](CREDITS.md). Metadata sitasi ada di [`CITATION.cff`](CITATION.cff), dan perubahan dicatat di [`CHANGELOG.md`](CHANGELOG.md).
