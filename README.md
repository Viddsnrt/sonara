# Sonara — radar dini burnout mahasiswa

> Burnout jarang datang tiba-tiba. Ia menenggelamkan pelan-pelan.

**Sonara** adalah aplikasi web yang membantu mahasiswa mengenali tanda burnout akademik sejak dini. Lewat pindai burnout 2 menit dan check-in harian 30 detik, Sonara memetakan seberapa “dalam” tekanan kuliah sudah menarik penggunanya, lalu memberi langkah kecil untuk naik kembali ke permukaan.

- 🌐 **Web:** [sonara-eosin-ten.vercel.app](https://sonara-eosin-ten.vercel.app)
- 🎬 **Video demo (4 menit):** [Google Drive: VideoDemoSONARA_CIPELIPAMPAM](https://drive.google.com/drive/folders/1r_Ax66rsd-cPpp2Pd6j_JHZpWuOlXU5x?usp=sharing)
- 💻 **Kode sumber:** [github.com/Viddsnrt/sonara](https://github.com/Viddsnrt/sonara)
- 🏆 Web Application Competition **Techcomfest 2027**: *Dive into the Ultimate Tech Core of Digital Innovation*
- 🎯 **Sub-Tema 3: Smart Lifestyle & Digital Wellbeing**, mendukung **SDG 3: Good Health and Well-being** (target 3.4: meningkatkan kesehatan mental dan kesejahteraan)

## Tampilan

Semua gambar diambil dari aplikasi Sonara sendiri dengan data contoh fiktif.

![Halaman landing Sonara dengan ilustrasi kolom laut dari permukaan sampai palung](docs/gambar/landing.png)

![Radar dengan data contoh di Zona Gelap: kedalaman 3.040 m, sinyal sonar, dan radar 6 dimensi](docs/gambar/radar.png)

| Check-in harian | Peta arus | Rencana naik |
|---|---|---|
| ![Check-in harian di HP dengan perkiraan tekanan langsung](docs/gambar/checkin.png) | ![Peta arus di HP dengan grafik jam kerja per hari](docs/gambar/arus.png) | ![Rencana naik di HP berisi tiga langkah kecil](docs/gambar/rencana-naik.png) |

---

## Masalah

- **43,4%** pengguna internet Indonesia online 4–6 jam sehari, dan **18,8%** 7 jam atau lebih (Survei APJII 2026). Jam layar yang panjang sering menggeser jam tidur mahasiswa.
- Pada mahasiswa tingkat akhir, sebuah kajian merangkum **69,2%** mengalami stres sedang dan **11,7%** stres berat. Burnout tumbuh dari stres yang dibiarkan menumpuk.
- Layanan konseling **Healing119** Kemenkes kebanjiran pengakses, sempat sampai 2 ribu kunjungan sehari (detikHealth, 7 Oktober 2026). Banyak orang baru mencari bantuan saat kondisinya sudah berat.

Masalah intinya: **burnout tidak terlihat sampai terlambat.** Mahasiswa jarang punya cara sederhana untuk melihat pola kurang tidur, deadline yang menumpuk, dan menurunnya suasana hati sebelum semuanya runtuh bersamaan.

## Solusi

Sonara bekerja seperti **sonar**: memancarkan sinyal kecil setiap hari dan membaca apa yang tidak terlihat di kedalaman. Tingkat burnout digambarkan sebagai **kedalaman laut** yang dipetakan ke zona laut sungguhan, dan **warna aplikasi ikut menggelap** saat pengguna makin dalam.

| Zona Sonara | Skor | Zona laut nyata |
|---|---|---|
| Permukaan | 0–24 | Zona cahaya, 0–200 m |
| Zona Senja | 25–49 | Zona senja, 200–1.000 m |
| Zona Gelap | 50–74 | Zona tengah malam, 1.000–4.000 m |
| Palung | 75–100 | Zona abisal hingga palung, 4.000–11.000 m |

### Fitur utama

| Fitur | Fungsi |
|---|---|
| **Tur 60 detik** | Tur terpandu dari landing yang menyorot fitur utama dengan data contoh. Bisa dijeda, dijalankan dengan keyboard, dan ditutup kapan saja. |
| **Pindai burnout** | 12 pertanyaan dari *Copenhagen Burnout Inventory – Student Version* (burnout pribadi & burnout karena kuliah). Hasilnya dibuka dengan *momen menyelam*: layar turun dari permukaan ke kedalaman hasil (bisa dilewati, dan otomatis nonaktif bila pengguna memilih kurangi gerak). |
| **Check-in harian** | 7 pertanyaan (energi, suasana hati, tidur, waktu layar hiburan, beban kuliah, koneksi sosial, gerak) dengan pratinjau indeks tekanan secara langsung. |
| **Radar** | Kedalaman gabungan, radar 6 dimensi, *profil selam* 14 hari (grafik tekanan yang digambar ke bawah seperti grafik penyelam), dan strip jam tidur. |
| **Ramalan arus** | Perkiraan tekanan 7 hari ke depan dari pola check-in dan tenggat di Peta arus, dengan slider skenario *bagaimana jika* (tidur lebih lama, layar lebih sedikit, tugas dicicil). |
| **Sinyal sonar** | Peringatan dini berbasis aturan: kurang tidur beruntun, tekanan naik, suasana hati turun, deadline menumpuk, isolasi sosial, waktu layar tinggi, skor burnout tinggi. |
| **Peta arus** | Daftar tugas + estimasi jam. Jam kerja disebar sampai tenggat untuk menunjukkan hari yang melewati batas sehat 5 jam. |
| **Rencana naik** | 3 langkah kecil per hari, disusun **AI (Gemini)** atau aturan lokal bila AI tidak tersedia. Pengguna bisa melihat persis data yang dikirim ke AI. |
| **Napas terpandu** | Napas kotak 4-4-4-4 dan embus panjang 4-6 dengan animasi lingkaran dan suara ombak opsional yang mengikuti irama napas (Web Audio, tanpa file suara). |
| **Pelampung** | Jalur bantuan: Healing119 (119 ext 8), template pesan ke teman / dosen wali / konselor kampus (salin atau kirim via WhatsApp), grounding 5-4-3-2-1. |
| **Jaring pengaman** | Deteksi kata kunci krisis di catatan (berjalan di perangkat) langsung menampilkan informasi bantuan. |
| **Data & privasi** | Tanpa akun. Ekspor/impor JSON, hapus semua data, mode data contoh yang tidak menimpa data asli. |
| **Pelampung pribadi** | Pesan dari diri sendiri, tiga hal yang membantu, dan dua orang yang bisa dihubungi. Ditulis saat kondisi masih baik, lalu muncul di Radar saat zona turun ke Zona Gelap atau Palung. Hanya tersimpan di perangkat. |
| **Temuan dari kedalamanmu** | Pola pribadi dari check-in sendiri: kebiasaan mana (tidur cukup, layar sedikit, ngobrol, bergerak, napas) yang paling terasa membantu energi dan suasana hati. Dihitung di perangkat, tanpa AI, dan ikut menentukan langkah pertama Rencana naik yang disusun aturan Sonara. |

## Privasi & keamanan

- **Tanpa akun dan tanpa database server.** Semua data disimpan di `localStorage` browser pengguna.
- **AI hanya menerima angka.** Fungsi server menerima zona, skor, nilai dimensi, kode sinyal dari daftar putih, dan ringkasan jam tugas. Nama, catatan, dan judul tugas **tidak pernah** dikirim. Fitur AI hanya aktif dengan izin pengguna (opt-in).
- **Kunci API hanya di server** (`GEMINI_API_KEY` di environment Vercel), tidak pernah ada di kode klien.
- Fungsi server memvalidasi input, membatasi ukuran body (4 KB), memakai pembatas laju per IP, batas waktu 18 detik, dan memvalidasi ulang keluaran AI. Bila risiko tinggi, informasi Healing119 ditambahkan otomatis.
- Header keamanan (Content-Security-Policy, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy) diatur di `vercel.json`.
- Sonara **bukan alat diagnosis** dan selalu mengarahkan ke bantuan manusia saat terdeteksi risiko tinggi.

## Teknologi

- **React 19 + TypeScript + Vite**: tanpa template dan tanpa UI kit. Semua komponen, ikon, logo, dan grafik (SVG) dibuat sendiri oleh tim.
- **Vercel Functions** (`api/refleksi.js`) untuk memanggil **Gemini API** dari server.
- Router berbasis hash buatan sendiri, state global dengan `useReducer` + Context, penyimpanan `localStorage` dengan validasi skema.
- Tipografi: *Plus Jakarta Sans* (lisensi SIL OFL 1.1), dirancang oleh Tokotype dari Indonesia. File font dibundel ke situs sendiri lewat paket Fontsource, tanpa permintaan ke Google Fonts.
- Hanya 2 pustaka JavaScript runtime (`react`, `react-dom`) ditambah satu paket font, agar halaman ringan dan cepat dimuat.

```
Browser (React SPA)                         Vercel
┌──────────────────────────────┐            ┌───────────────────────────┐
│ Pindai · Check-in · Peta arus│            │ GET  /api/refleksi        │
│        │                     │            │      → { aiTersedia }     │
│        ▼                     │  angka &   │ POST /api/refleksi        │
│ lib/scoring.ts  (kedalaman,  │  kode      │  validasi → Gemini API →  │
│  sinyal, tren, peta arus)    │──sinyal───▶│  validasi keluaran        │
│        │                     │            └───────────────────────────┘
│        ▼                     │   gagal / tidak diizinkan
│ lib/plan.ts (rencana lokal) ◀┼── (cadangan otomatis)
│ localStorage (data pengguna) │
└──────────────────────────────┘
```

### Peta kode

```
api/refleksi.js          Fungsi server AI: validasi, rate limit, prompt, panggil Gemini, validasi keluaran
src/main.tsx             Titik masuk aplikasi
src/App.tsx              Routing halaman, tema zona, error boundary
src/lib/cbi.ts           Butir & skoring Copenhagen Burnout Inventory (versi mahasiswa)
src/lib/scoring.ts       Zona & kedalaman, indeks tekanan, dimensi radar, peta arus, sinyal sonar, tren
src/lib/plan.ts          Penyusun rencana naik berbasis aturan (cadangan AI)
src/lib/ai.ts            Ringkasan untuk AI + pemanggilan /api/refleksi dari klien
src/lib/safety.ts        Deteksi kata kunci krisis & data hotline
src/lib/storage.ts       Simpan/muat/validasi data di localStorage
src/lib/store.tsx        State global (useReducer + Context), toast, mode data contoh
src/lib/demo.ts          Data contoh fiktif 3 minggu
src/lib/router.ts        Router hash sederhana
src/components/          Ikon & logo SVG, grafik (radar, pengukur kedalaman, profil selam, peta arus), Shell, komponen UI
src/pages/               Landing, Onboarding (pindai), Dashboard, CheckIn, Arus, Naik, Napas, Pelampung, DataPrivasi, Metodologi
src/styles/base.css      Token desain 4 zona kedalaman
src/styles/app.css       Tata letak & komponen (mobile-first)
```

## Menjalankan secara lokal

Butuh Node.js 20.19 atau lebih baru.

```bash
npm install
npm run dev          # http://localhost:5173 (fitur AI otomatis memakai cadangan lokal)
npm run build        # build produksi ke folder dist/
npm run typecheck    # pengecekan tipe TypeScript
npm test             # tes fungsi server AI (tanpa memanggil Gemini sungguhan)
```

Untuk mencoba fitur AI secara lokal, pakai Vercel CLI: salin `.env.example` menjadi `.env.local`, isi `GEMINI_API_KEY`, lalu jalankan `npx vercel dev`.

## Deploy ke Vercel

1. Import repository ini di Vercel (framework terdeteksi otomatis sebagai **Vite**, output `dist`).
2. Di **Settings → Environment Variables**, tambahkan `GEMINI_API_KEY` (dari Google AI Studio). Opsional: `GEMINI_MODEL`.
3. Deploy. Cek `https://<domain>/api/refleksi` harus menampilkan `{"aiTersedia":true}`.

## Metodologi singkat

- **Skor CBI**: jawaban 0–4 dikonversi ke 0, 25, 50, 75, 100 lalu dirata-rata. Skor 50 ke atas umumnya dianggap burnout tinggi pada penelitian CBI.
- **Indeks tekanan harian**: energi 20%, suasana hati 20%, tidur 20%, beban kuliah 20% (60% beban terasa + 40% kepadatan deadline), waktu layar 10%, koneksi sosial 10%, +5 poin bila tidak bergerak ≥ 20 menit.
- **Kedalaman gabungan**: 50% skor CBI terbaru (≤ 30 hari) + 50% rata-rata tekanan 7 hari.
- Rincian lengkap ada di halaman **Metodologi** di dalam aplikasi.

**Keterbatasan:** butir CBI diterjemahkan dan diadaptasi oleh tim dan belum divalidasi psikometrik untuk populasi Indonesia. Bobot indeks tekanan adalah heuristik yang terbuka untuk dikalibrasi dengan data lapangan.

## Referensi

1. Kristensen, T. S., Borritz, M., Villadsen, E., & Christensen, K. B. (2005). The Copenhagen Burnout Inventory: A new tool for the assessment of burnout. *Work & Stress, 19*(3), 192–207.
2. Campos, J. A. D. B., Carlotto, M. S., & Marôco, J. (2013). Copenhagen Burnout Inventory – Student Version: Adaptation and transcultural validation for Portugal and Brazil. *Psicologia: Reflexão e Crítica, 26*(1), 87–97.
3. Kementerian Kesehatan RI. Layanan Healing119.id (119 ext 8).
4. APJII (2026). Survei penetrasi & perilaku internet Indonesia.
5. detikHealth (7 Oktober 2026). Kemenkes: fitur chat Healing 119 lagi perbaikan, antrean layanan kesehatan mental melonjak.

## Pernyataan penggunaan AI

Sesuai ketentuan lomba, tim menyatakan bahwa AI dipakai sebagai alat bantu dalam proses pengembangan. Seluruh kode telah ditinjau, diuji, dan dapat dijelaskan oleh tim, termasuk bagian yang dibantu AI. Di dalam aplikasi, AI (Gemini) hanya dipakai untuk menyusun rencana naik dari data angka, dengan izin pengguna dan cadangan non-AI.

## Tim

| Nama | Peran |
|---|---|
| David Gian Filbert Sinurat ([Viddsnrt](https://github.com/Viddsnrt)) | Ketua tim: fondasi aplikasi, pindai & radar, ramalan arus, momen menyelam, deploy |
| Arjuna Melix Sihombing ([Arjunamelix](https://github.com/Arjunamelix)) | Anggota: aksesibilitas & kinerja, pelampung pribadi, tur 60 detik, suara ombak, temuan dari kedalamanmu |

Nama tim: **CIPELIPAMPAM**  
Institusi: **Institut Teknologi Del**, Program Studi Teknologi Rekayasa Perangkat Lunak

Alur kerja tim (branch, pull request, review, dan aturan lomba yang dijaga di setiap perubahan) ada di [CONTRIBUTING.md](CONTRIBUTING.md).
