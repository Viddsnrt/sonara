import { PageHeader } from '../components/ui';
import { ZONES, ZONE_ORDER, DAILY_LIMIT_HOURS } from '../lib/scoring';
import { CBI_ITEMS } from '../lib/cbi';

const SOURCES = [
  {
    label: 'Kristensen, T. S., Borritz, M., Villadsen, E., & Christensen, K. B. (2005). The Copenhagen Burnout Inventory: A new tool for the assessment of burnout. Work & Stress, 19(3), 192–207.',
  },
  {
    label: 'Campos, J. A. D. B., Carlotto, M. S., & Marôco, J. (2013). Copenhagen Burnout Inventory – Student Version: Adaptation and transcultural validation for Portugal and Brazil. Psicologia: Reflexão e Crítica, 26(1), 87–97.',
    href: 'https://www.redalyc.org/pdf/188/18826165010.pdf',
  },
  {
    label: 'Kementerian Kesehatan RI. FAQ layanan Healing119.id (119 ext 8).',
    href: 'https://kesprimkom.kemkes.go.id/assets/uploads/contents/others/FAQ_Cegah_Bunuh_Diri%2C_Dukung_Kesehatan_Jiwa__Kenali_Layanan_Healing119.id.pdf',
  },
  {
    label: 'Survei APJII 2026 tentang durasi akses internet harian (via Databoks Katadata).',
    href: 'https://databoks.katadata.co.id/en/technology-telecommunications/statistics/6a0fb8fa2b785/how-long-do-indonesians-spend-online-in-a-day-heres-the-survey',
  },
  {
    label: 'detikHealth (7 Oktober 2026). Kemenkes: fitur chat Healing 119 lagi perbaikan, antrean layanan kesehatan mental melonjak.',
    href: 'https://health.detik.com/berita-detikhealth/d-8696859/kemenkes-fitur-chat-healing-119-lagi-perbaikan-antrean-layanan-kesehatan-mental-melonjak',
  },
];

const WEIGHTS = [
  ['Energi', '20%', 'Skala 1–5, dibalik menjadi risiko 0–100'],
  ['Suasana hati', '20%', 'Skala 1–5, dibalik menjadi risiko 0–100'],
  ['Tidur', '20%', '7–9,5 jam = 0; 6–7 jam = 35; 5–6 jam = 65; < 5 jam = 100'],
  ['Beban kuliah', '20%', '60% beban yang terasa + 40% kepadatan deadline dari Peta arus'],
  ['Waktu layar hiburan', '10%', '≤ 2 jam = 0; ≤ 4 = 30; ≤ 6 = 60; ≤ 8 = 85; > 8 = 100'],
  ['Koneksi sosial', '10%', 'Ada = 0; sebentar = 40; tidak ada = 80'],
  ['Tidak bergerak ≥ 20 menit', '+5 poin', 'Ditambahkan ke indeks'],
];

export function Metodologi() {
  return (
    <div className="page page-narrow prose">
      <PageHeader title="Metodologi" lead="Bagaimana Sonara menghitung kedalaman, sinyal, dan rencana. Ditulis terbuka supaya bisa diperiksa siapa saja." />

      <section>
        <h2>Tujuan dan batasan</h2>
        <p>
          Sonara adalah alat <strong>pemantauan mandiri</strong> untuk mengenali tanda burnout akademik sejak dini. Sonara tidak mendiagnosis gangguan apa pun, tidak menggantikan psikolog atau dokter, dan tidak dirancang untuk keadaan darurat. Saat terdeteksi tanda risiko tinggi, Sonara selalu mengarahkan ke bantuan manusia (Healing119, 119 ext 8).
        </p>
      </section>

      <section>
        <h2>Pindai burnout</h2>
        <p>
          Pindai awal memakai <strong>Copenhagen Burnout Inventory versi mahasiswa</strong> (CBI-S). Sonara menggunakan dua subskala: burnout pribadi (6 butir) dan burnout terkait studi (6 butir). Satu butir subskala studi tidak dipakai mengikuti hasil validasi Campos dkk. (2013) karena bobot faktornya rendah. Butir diterjemahkan dan diadaptasi ke Bahasa Indonesia oleh tim dan belum divalidasi secara psikometrik untuk populasi Indonesia.
        </p>
        <p>
          Jawaban “Tidak pernah, Jarang, Kadang-kadang, Sering, Selalu” dinilai 0, 25, 50, 75, 100, lalu dirata-rata per subskala. Skor total adalah rata-rata ke-{CBI_ITEMS.length} butir. Dalam berbagai penelitian CBI, skor 50 ke atas umumnya dianggap burnout tinggi.
        </p>
      </section>

      <section>
        <h2>Zona kedalaman</h2>
        <p>Skor risiko 0–100 dipetakan ke zona laut sungguhan, supaya angka yang abstrak terasa nyata.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Skor</th>
                <th>Zona Sonara</th>
                <th>Zona laut</th>
              </tr>
            </thead>
            <tbody>
              {ZONE_ORDER.map((z) => (
                <tr key={z}>
                  <td>
                    {ZONES[z].range[0]}–{z === 'palung' ? 100 : ZONES[z].range[1] - 1}
                  </td>
                  <td>{ZONES[z].name}</td>
                  <td>{ZONES[z].ocean}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>Kedalaman gabungan</strong> = 50% skor CBI terbaru (bila tidak lebih dari 30 hari) + 50% rata-rata indeks tekanan 7 hari terakhir. Bila salah satunya belum ada, dipakai yang tersedia.
        </p>
      </section>

      <section>
        <h2>Indeks tekanan harian</h2>
        <p>Setiap check-in menghasilkan indeks tekanan 0–100 dari tujuh komponen berbobot.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Komponen</th>
                <th>Bobot</th>
                <th>Cara menilai</th>
              </tr>
            </thead>
            <tbody>
              {WEIGHTS.map(([a, b, c]) => (
                <tr key={a}>
                  <td>{a}</td>
                  <td>{b}</td>
                  <td>{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Bobot ini adalah heuristik tim berdasarkan faktor risiko burnout yang umum dibahas dalam literatur (kelelahan, emosi, kurang tidur, beban akademik, penggunaan gawai, dan dukungan sosial). Bobot belum dikalibrasi dengan data lapangan dan terbuka untuk disempurnakan.</p>
      </section>

      <section>
        <h2>Sinyal sonar</h2>
        <ul>
          <li>Kurang tidur beruntun: tidur kurang dari 6 jam pada minimal 3 dari 4 check-in terakhir.</li>
          <li>Tekanan naik: rata-rata 3 check-in terakhir naik 12 poin atau lebih dibanding 4 check-in sebelumnya.</li>
          <li>Suasana hati menurun: rata-rata turun 1 poin atau lebih pada periode yang sama.</li>
          <li>Arus deadline deras: ada hari dengan beban lebih dari {DAILY_LIMIT_HOURS} jam, atau 3 tugas jatuh tempo dalam 3 hari.</li>
          <li>Tiga hari tanpa obrolan bermakna, dan waktu layar hiburan 6 jam lebih pada 3 dari 4 check-in terakhir.</li>
          <li>Skor CBI 50 ke atas, serta jawaban “Sering” atau “Selalu” pada butir “Aku sudah tidak sanggup lagi”, yang langsung memunculkan jalur bantuan.</li>
        </ul>
      </section>

      <section>
        <h2>Peta arus</h2>
        <p>Perkiraan jam tiap tugas disebar merata dari hari ini sampai tenggatnya. Tugas yang lewat tenggat dihitung di hari ini. Risiko beban naik saat jam kerja harian melewati 2 jam dan mencapai maksimum di 8 jam per hari.</p>
      </section>

      <section>
        <h2>Ramalan arus 7 hari</h2>
        <p>
          Ramalan dimulai dari rata-rata 3 check-in terakhir (maksimal 7 hari ke belakang). Untuk setiap hari ke depan, beban kuliah dihitung dari 50% rata-rata beban yang terasa dan 50% jam tugas di Peta arus pada hari itu. Kelelahan dianggap menumpuk: bila rata-rata tidur kurang dari 6 jam, energi turun 0,2 poin per hari dan suasana hati 0,1 poin; bila tidur 7 jam atau lebih, keduanya pulih dengan laju yang sama. Indeks tekanan tiap hari lalu dihitung dengan rumus check-in yang sama.
        </p>
        <p>
          Skenario “bagaimana jika” mengubah jam tidur, jam layar hiburan, dan jam tugas yang dicicil hari ini (dikurangkan dari tugas dengan tenggat paling dekat). Ramalan ini perkiraan sederhana untuk membantu mengambil keputusan, bukan kepastian.
        </p>
      </section>

      <section>
        <h2>Temuan dari kedalamanmu</h2>
        <p>
          Sonara mencari kebiasaan yang paling terasa membantu tiap pengguna dari check-in 60 hari terakhir. Ada lima kebiasaan yang diperiksa: tidur 7 jam atau lebih, layar hiburan paling lama 3 jam, ngobrol dengan orang lain, bergerak minimal 20 menit, dan latihan napas minimal 1 menit. Untuk setiap kebiasaan, hari check-in dibagi dua (hari kebiasaan itu terjadi dan hari tidak terjadi), lalu rata-rata energi dan suasana hati kedua kelompok dibandingkan pada skala 0–100.
        </p>
        <p>
          Yang dibandingkan sengaja energi dan suasana hati, bukan indeks tekanan. Tidur, layar, koneksi, dan gerak sudah ikut dihitung di indeks tekanan, sehingga hasilnya akan berputar: tidur cukup pasti membuat indeks turun. Temuan baru ditampilkan setelah ada minimal 10 check-in, tiap kelompok minimal 4 hari, dan selisihnya minimal 8 poin. Paling banyak tiga temuan ditampilkan. Kebiasaan dengan selisih terbesar ditaruh paling atas di Rencana naik yang disusun aturan Sonara.
        </p>
        <p>Ini pola dari data pribadi, bukan bukti sebab-akibat: hari tidur cukup bisa saja juga hari dengan tugas yang lebih ringan. Semua dihitung di perangkat dan tidak dikirim ke AI.</p>
      </section>

      <section>
        <h2>AI dan privasi</h2>
        <p>
          Rencana naik bisa disusun oleh model Gemini melalui fungsi server. Kunci API hanya ada di server. AI <strong>hanya</strong> menerima zona, skor, nilai 6 dimensi, kode sinyal, dan ringkasan jam tugas. Nama, catatan, dan judul tugas tidak pernah dikirim. Fitur ini hanya aktif bila pengguna mengizinkan, dan pengguna dapat melihat persis data yang dikirim.
        </p>
        <p>Jawaban AI divalidasi di server: format dicek, panjang teks dibatasi, dan informasi Healing119 ditambahkan otomatis bila risiko tinggi. Bila AI gagal atau tidak tersedia, Sonara memakai aturan lokal sehingga aplikasi tetap berfungsi penuh.</p>
        <p>Catatan check-in diperiksa di perangkat untuk kata-kata yang mengarah ke krisis. Bila terdeteksi, informasi bantuan langsung ditampilkan.</p>
      </section>

      <section>
        <h2>Pelampung pribadi</h2>
        <p>
          Terinspirasi dari praktik kartu koping (<em>coping card</em>) dan rencana keselamatan dalam psikologi: pegangan disiapkan saat kondisi masih baik, karena saat tertekan seseorang sering sulit mengingat apa yang biasanya membantu dan siapa yang bisa dihubungi. Pengguna menulis pesan untuk dirinya sendiri, tiga hal yang membantu, dan dua orang yang bisa dihubungi. Sonara menampilkannya di Radar saat zona turun ke Zona Gelap atau Palung, atau saat ada sinyal risiko tinggi. Isinya hanya tersimpan di perangkat dan tidak pernah dikirim ke server atau AI.
        </p>
      </section>

      <section>
        <h2>Sumber</h2>
        <ol className="sources">
          {SOURCES.map((s) => (
            <li key={s.label}>
              {s.href ? (
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ) : (
                s.label
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
