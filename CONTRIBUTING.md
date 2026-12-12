# Cara kerja tim Sonara

Repo ini dikerjakan oleh dua anggota tim. Supaya kita tidak saling menimpa pekerjaan dan aplikasi di `main` selalu siap dinilai juri, ikuti alur di bawah.

## Prinsip

1. **`main` selalu bisa di-deploy.** Vercel memakai `main` sebagai situs produksi yang dinilai juri. Jangan push langsung ke `main`: semua perubahan lewat pull request.
2. **Satu perubahan, satu branch, satu PR.** PR kecil lebih cepat direview dan lebih jarang konflik.
3. **Setiap PR direview anggota lain** dan harus lolos cek otomatis `build` sebelum di-merge.
4. **Setiap anggota harus bisa menjelaskan kode yang di-merge.** Di babak final, juri boleh meminta kita menunjukkan dan menjelaskan kode sumber.

## Persiapan sekali saja

```bash
git clone https://github.com/PEMILIK/sonara.git
cd sonara
git config user.name "Nama GitHub-mu"
git config user.email "email-yang-terdaftar-di-github@contoh.com"
npm install
npm run dev
```

Email di `git config` harus sama dengan email akun GitHub-mu, supaya commit tercatat atas namamu di halaman Contributors.

## Alur harian

```bash
git switch main
git pull                              # ambil perubahan terbaru
git switch -c feat/nama-singkat       # buat branch baru dari main

# ...ubah kode, cek di npm run dev...

npm run build                         # pastikan tidak error
git add .
git commit -m "feat: deskripsi singkat dalam bahasa Indonesia"
git push -u origin feat/nama-singkat
```

Lalu buka GitHub → **Compare & pull request** → isi template PR → minta review ke anggota lain.

### Nama branch dan pesan commit

| Awalan | Dipakai untuk | Contoh branch | Contoh commit |
|---|---|---|---|
| `feat` | fitur baru | `feat/riwayat-pindai` | `feat: grafik riwayat skor burnout` |
| `fix` | perbaikan bug | `fix/tanggal-checkin` | `fix: check-in tersimpan di tanggal yang salah` |
| `style` | tampilan/CSS | `style/landing-mobile` | `style: rapikan hero di layar 360px` |
| `docs` | README/dokumen | `docs/readme-tautan` | `docs: tambah link Vercel dan video` |
| `refactor` | merapikan kode tanpa mengubah perilaku | `refactor/scoring` | `refactor: pisahkan fungsi sinyal` |
| `chore` | konfigurasi, dependensi | `chore/ci` | `chore: perbarui workflow CI` |

### Saat mereview PR anggota lain

- Buka **link preview Vercel** yang muncul di PR, coba fiturnya di tampilan HP dan laptop.
- Pastikan cek `build` berwarna hijau.
- Pastikan ceklis aturan lomba di template PR sudah dicentang dengan jujur.
- Kalau ada yang perlu diubah, pakai **Request changes** dan jelaskan alasannya.
- Merge dengan **Squash and merge**, lalu hapus branch-nya.

### Kalau terjadi konflik

```bash
git switch feat/nama-branchmu
git fetch origin
git merge origin/main        # Git akan menandai file yang konflik
# buka file tersebut, pilih bagian yang benar, hapus penanda <<<<<<< ======= >>>>>>>
npm run build
git add .
git commit -m "chore: selesaikan konflik dengan main"
git push
```

Untuk mengurangi konflik, bagi pekerjaan per area file (lihat tabel pembagian di bawah) dan jangan mengubah file yang sama di dua branch sekaligus tanpa saling mengabari.

## Pembagian area

| Area | File utama | Penanggung jawab |
|---|---|---|
| Logika skor, sinyal, rencana, fungsi AI | `src/lib/`, `api/`, `tests/` | ISI NAMA |
| Tampilan, halaman, aksesibilitas | `src/pages/`, `src/components/`, `src/styles/` | ISI NAMA |
| README, video demo, slide final | `README.md`, materi di luar repo | Berdua |

Pembagian ini bukan larangan: siapa pun boleh mengubah area lain, asal lewat PR dan saling mengabari.

## Aturan Techcomfest 2027 yang wajib dijaga

- Karya orisinal buatan tim, belum pernah dipublikasikan atau diikutkan lomba lain.
- Boleh memakai framework apa pun. **Dilarang website builder** (Wix, WordPress) dan **dilarang memakai template** situs jadi.
- Ikon, logo, font, dan aset disediakan sendiri oleh tim. Catat sumber aset berlisensi bebas di PR.
- Tidak boleh ada unsur promosi/merek, SARA, atau konten yang melanggar norma.
- AI boleh dipakai sebagai alat bantu, tetapi kita wajib memahami dan bisa menjelaskan kodenya, serta bertanggung jawab atas keamanan data pengguna.
- Frontend dan backend tetap dalam satu repo ini (monorepo).
- Jangan pernah commit kunci API atau file `.env`. Kunci Gemini hanya disimpan di Environment Variables Vercel.

## Perubahan yang perlu ekstra hati-hati

- **Teks keselamatan** (`src/lib/safety.ts`, halaman Pelampung, `HelpBanner`): jangan ubah nomor layanan tanpa mengecek sumber resminya.
- **Data yang dikirim ke AI** (`src/lib/ai.ts`, `api/refleksi.js`): tetap hanya angka dan kode sinyal. Jangan menambahkan catatan, nama, atau judul tugas.
- **Rumus skor** (`src/lib/scoring.ts`, `src/lib/cbi.ts`): perbarui juga halaman Metodologi dan README bila rumus berubah.
