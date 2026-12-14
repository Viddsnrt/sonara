import { useEffect } from 'react';
import { Icon, Logo } from '../components/Icon';
import { Button, NavButton } from '../components/ui';
import { useStore } from '../lib/store';
import { hasAnyData } from '../lib/scoring';
import { go } from '../lib/router';
import { tour } from '../lib/tour';
import '../styles/landing-tur.css';

const FACTS = [
  {
    stat: '43,4%',
    text: 'pengguna internet Indonesia online 4–6 jam sehari, dan 18,8% lainnya 7 jam atau lebih. Jam layar yang panjang sering menggeser jam tidur.',
    source: 'Survei APJII 2026',
    href: 'https://databoks.katadata.co.id/en/technology-telecommunications/statistics/6a0fb8fa2b785/how-long-do-indonesians-spend-online-in-a-day-heres-the-survey',
  },
  {
    stat: '69,2%',
    text: 'mahasiswa tingkat akhir dalam data yang dirangkum sebuah kajian mengalami stres sedang, dan 11,7% stres berat. Burnout tumbuh dari stres yang dibiarkan menumpuk.',
    source: 'Kajian burnout mahasiswa tingkat akhir, Jurnal Universitas Pahlawan',
    href: 'https://journal.universitaspahlawan.ac.id/index.php/jkt/article/download/56040/34249/204412',
  },
  {
    stat: '119 ext 8',
    text: 'layanan konseling Healing119 Kemenkes kebanjiran pengakses, sempat sampai 2 ribu kunjungan sehari, hingga fitur chat-nya perlu diperbaiki. Deteksi dini membantu masalah tertangani sebelum menjadi krisis.',
    source: 'detikHealth, 7 Oktober 2026',
    href: 'https://health.detik.com/berita-detikhealth/d-8696859/kemenkes-fitur-chat-healing-119-lagi-perbaikan-antrean-layanan-kesehatan-mental-melonjak',
  },
];

const STEPS = [
  { title: 'Pindai awal', time: '± 2 menit', text: '12 pertanyaan dari Copenhagen Burnout Inventory versi mahasiswa untuk mengukur burnout pribadi dan burnout karena kuliah.' },
  { title: 'Check-in harian', time: '± 30 detik', text: 'Energi, suasana hati, jam tidur, waktu layar, beban kuliah, obrolan bermakna, dan gerak badan.' },
  { title: 'Radar membaca sinyal', time: 'otomatis', text: 'Kedalamanmu, radar 6 dimensi, dan peringatan dini seperti kurang tidur beruntun atau deadline yang menumpuk di hari yang sama.' },
  { title: 'Naik ke permukaan', time: 'tiap hari', text: 'Tiga langkah kecil yang disusun untuk kondisimu, latihan napas terpandu, dan jalur bantuan bila kamu butuh orang lain.' },
];

function DepthColumn() {
  return (
    <svg className="depth-column" viewBox="0 0 380 600" role="img" aria-label="Ilustrasi kolom laut: makin dalam, makin berat tanda burnout-nya">
      <defs>
        <linearGradient id="col-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CDEFE7" />
          <stop offset="22%" stopColor="#7DBFCB" />
          <stop offset="48%" stopColor="#2D6390" />
          <stop offset="74%" stopColor="#14295A" />
          <stop offset="100%" stopColor="#060D22" />
        </linearGradient>
        <radialGradient id="col-lure" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFD08A" stopOpacity=".95" />
          <stop offset="100%" stopColor="#FFB84D" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="380" height="600" rx="28" fill="url(#col-water)" />
      {/* cahaya dari permukaan */}
      <path d="M40 0 L95 210 L120 210 L90 0 Z M170 0 L205 170 L222 170 L210 0 Z M270 0 L300 230 L318 230 L305 0 Z" fill="#fff" opacity=".12" />
      {/* salju laut */}
      {[
        [60, 330], [300, 300], [210, 380], [90, 440], [330, 470], [150, 520], [260, 560], [40, 560], [190, 470], [320, 400], [120, 360], [250, 330],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.2} fill="#CFE8FF" opacity={0.35 + (i % 4) * 0.1} />
      ))}
      {/* penggaris kedalaman */}
      {[0, 150, 300, 450, 600].map((y, i) => (
        <g key={y}>
          {i > 0 && i < 4 && <line x1="0" x2="380" y1={y} y2={y} stroke="#fff" strokeOpacity=".18" strokeDasharray="3 6" />}
        </g>
      ))}
      {[
        { y: 22, t: '0 m', c: '#16404A' },
        { y: 166, t: '200 m', c: '#103348' },
        { y: 316, t: '1.000 m', c: '#DDEBF6' },
        { y: 466, t: '4.000 m', c: '#C9D6EE' },
        { y: 584, t: '11.000 m', c: '#AEBBD6' },
      ].map((l) => (
        <text key={l.t} x="18" y={l.y} className="col-ruler" fill={l.c}>
          {l.t}
        </text>
      ))}
      {[
        { y: 22, t: 'Permukaan', c: '#16404A' },
        { y: 166, t: 'Zona senja', c: '#0F3046' },
        { y: 316, t: 'Zona gelap', c: '#DDEBF6' },
        { y: 466, t: 'Palung', c: '#C9D6EE' },
      ].map((l) => (
        <text key={l.t} x="362" y={l.y} textAnchor="end" className="col-zone" fill={l.c}>
          {l.t}
        </text>
      ))}
      {/* catatan perjalanan */}
      {[
        { y: 92, t: 'Masih sempat nongkrong', c: '#103A44' },
        { y: 236, t: 'Tidur 5 jam, tiga malam berturut-turut', c: '#F2F8FB' },
        { y: 386, t: 'Tugas menumpuk, semangat menghilang', c: '#E3ECF8' },
        { y: 532, t: '“Aku sudah tidak sanggup lagi.”', c: '#FFD08A' },
      ].map((l) => (
        <g key={l.t}>
          <line x1="168" x2="190" y1={l.y - 5} y2={l.y - 5} stroke={l.c} strokeOpacity=".6" />
          <text x="198" y={l.y} className="col-note" fill={l.c}>
            {l.t.length > 22 ? (
              <>
                <tspan x="198" dy="-0.55em">{l.t.slice(0, l.t.lastIndexOf(' ', 20))}</tspan>
                <tspan x="198" dy="1.25em">{l.t.slice(l.t.lastIndexOf(' ', 20) + 1)}</tspan>
              </>
            ) : (
              l.t
            )}
          </text>
        </g>
      ))}
      {/* garis selam & penyelam */}
      <path d="M150 30 C 150 120, 140 200, 150 260 S 160 360, 150 400" stroke="#FFFFFF" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="2 6" fill="none" />
      <g className="col-diver">
        <circle cx="150" cy="0" r="30" fill="url(#col-lure)" />
        <circle cx="150" cy="0" r="7" fill="#FFB84D" />
        <circle cx="150" cy="0" r="16" fill="none" stroke="#FFD08A" strokeWidth="1.5" className="col-ping" />
      </g>
    </svg>
  );
}

export function Landing() {
  const { state, loadDemo, toast } = useStore();
  const returning = state.profile.onboarded || hasAnyData(state);

  // Kembali ke beranda di tengah tur berarti tur selesai, supaya tidak muncul lagi saat membuka halaman lain.
  useEffect(() => tour.end(), []);

  const startTour = () => {
    const hadReal = !state.demo && hasAnyData(state);
    loadDemo();
    tour.start();
    go('/radar');
    if (hadReal) toast('Tur memakai data contoh. Datamu sendiri disimpan dan kembali saat kamu keluar.');
  };

  const openDemo = () => {
    const hadReal = !state.demo && hasAnyData(state);
    loadDemo();
    go('/radar');
    toast(hadReal ? 'Data contoh dimuat. Datamu sendiri disimpan dan kembali saat kamu keluar.' : 'Data contoh dimuat');
  };

  return (
    <div className="landing">
      <header className="l-top">
        <a className="brand" href="#/beranda" aria-label="Sonara">
          <Logo size={34} />
          <span className="brand-name">Sonara</span>
        </a>
        <nav className="l-top-nav" aria-label="Tautan">
          <a href="#/metodologi">Metodologi</a>
          <a href="#/pelampung">Bantuan</a>
          {returning ? (
            <NavButton to="/radar" size="sm">
              Buka radarku
            </NavButton>
          ) : (
            <NavButton to="/mulai" size="sm">
              Mulai
            </NavButton>
          )}
        </nav>
      </header>

      <main id="konten" tabIndex={-1}>
        <section className="l-hero">
          <div className="l-hero-text">
            <h1 className="l-title" tabIndex={-1} data-autofocus>
              <span className="l-line l-line-1">Burnout jarang</span>
              <span className="l-line l-line-2">datang tiba-tiba.</span>
              <span className="l-line l-line-3">Ia menenggelamkan</span>
              <span className="l-line l-line-4">pelan-pelan.</span>
            </h1>
            <p className="l-lead">
              Sonara adalah radar dini burnout untuk mahasiswa. Check-in 30 detik sehari membantumu melihat seberapa dalam tekanan kuliah sudah menarikmu, lalu memberi langkah kecil untuk naik kembali ke permukaan.
            </p>
            <div className="l-cta">
              {returning ? (
                <NavButton to="/radar" size="lg" icon="radar">
                  Buka radarku
                </NavButton>
              ) : (
                <NavButton to="/mulai" size="lg" icon="radar">
                  Ukur kedalamanku
                </NavButton>
              )}
              <Button variant="secondary" size="lg" icon="putar" onClick={startTour}>
                Tur 60 detik
              </Button>
            </div>
            <button type="button" className="l-demo-link" onClick={openDemo}>
              atau jelajahi sendiri dengan data contoh
            </button>
            <p className="l-note">
              <Icon name="kunci" size={16} />
              Tanpa akun. Datamu tersimpan di perangkatmu sendiri.
            </p>
          </div>
          <div className="l-hero-art">
            <DepthColumn />
          </div>
        </section>

        <section className="l-section l-why" aria-labelledby="why-title">
          <h2 id="why-title" className="l-h2">
            Tekanan kuliah bekerja diam‑diam
          </h2>
          <ul className="facts">
            {FACTS.map((f) => (
              <li key={f.stat} className="fact">
                <p className="fact-stat">{f.stat}</p>
                <p className="fact-text">{f.text}</p>
                <a className="fact-source" href={f.href} target="_blank" rel="noopener noreferrer">
                  {f.source}
                  <Icon name="keluar" size={13} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="l-section l-how" aria-labelledby="how-title">
          <div className="l-how-intro">
            <h2 id="how-title" className="l-h2">
              Cara Sonara bekerja
            </h2>
            <p className="l-how-text">Empat langkah, dari mengukur seberapa dalam kamu sekarang sampai naik kembali ke permukaan. Semuanya berjalan di browser, tanpa perlu mendaftar.</p>
          </div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step-num" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <p className="step-title">
                    {s.title} <span className="step-time">{s.time}</span>
                  </p>
                  <p className="step-text">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="l-section l-privacy" aria-labelledby="privacy-title">
          <div className="l-privacy-inner">
            <h2 id="privacy-title" className="l-h2">
              Isi hatimu tidak perlu meninggalkan perangkatmu
            </h2>
            <ul className="privacy-list">
              <li>
                <Icon name="kunci" />
                <span>
                  <strong>Tanpa akun dan tanpa database server.</strong> Semua check-in, catatan, dan tugas disimpan di browser perangkatmu.
                </span>
              </li>
              <li>
                <Icon name="kilau" />
                <span>
                  <strong>AI hanya menerima angka.</strong> Kalau kamu mengizinkan, AI menerima ringkasan skor dan kode sinyal untuk menyusun rencana. Catatan pribadimu tidak pernah dikirim.
                </span>
              </li>
              <li>
                <Icon name="unduh" />
                <span>
                  <strong>Datamu, kendalimu.</strong> Ekspor sebagai file atau hapus semuanya kapan saja dari halaman Data & privasi.
                </span>
              </li>
            </ul>
          </div>
        </section>

        <section className="l-section l-end">
          <h2 className="l-h2">Kamu sedang di kedalaman berapa?</h2>
          <p className="l-end-text">Butuh sekitar dua menit untuk tahu, dan tidak perlu mendaftar.</p>
          <NavButton to={returning ? '/radar' : '/mulai'} size="lg" icon="radar">
            {returning ? 'Buka radarku' : 'Ukur kedalamanku'}
          </NavButton>
        </section>
      </main>

      <footer className="l-footer">
        <p>
          Sonara bukan alat diagnosis dan tidak menggantikan psikolog atau dokter. Jika kamu dalam bahaya atau terpikir menyakiti diri, hubungi Healing119 di <a href="tel:119">119 ext 8</a>.
        </p>
        <p>Dibuat untuk Web Application Competition Techcomfest 2027, Sub-Tema 3: Smart Lifestyle & Digital Wellbeing (SDG 3).</p>
      </footer>
    </div>
  );
}
