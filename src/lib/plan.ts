import type { AppState, DimKey, Plan, PlanAction } from './types';
import { computeStatus, currentDims, detectSignals, DIM_LABEL } from './scoring';
import { diffDays, uid } from './date';
import { temukanPola, type Temuan } from './temuan';

interface Template {
  title: string;
  detail: string;
  minutes: number;
  /** Kunci temuan yang didukung langsung oleh langkah ini (lihat temuan.ts). */
  mendukung?: string;
}

/** Pustaka langkah kecil per dimensi (dipakai saat AI tidak aktif / tidak tersedia). */
const LIBRARY: Record<DimKey, Template[]> = {
  energi: [
    { title: 'Isi ulang tenaga dulu', detail: 'Makan berat dan minum segelas air sebelum lanjut belajar. Otak yang lapar lebih cepat lelah.', minutes: 20 },
    { title: 'Tidur siang singkat', detail: 'Rebahan 20 menit dengan alarm. Lebih dari 30 menit justru bikin pusing.', minutes: 20 },
    { title: 'Jalan kaki keluar ruangan', detail: 'Sepuluh menit di bawah langit terbuka membantu memulihkan fokus.', minutes: 10, mendukung: 'gerak' },
  ],
  emosi: [
    { title: 'Turunkan beban di kepala ke kertas', detail: 'Tulis 3 hal yang terasa berat hari ini, lalu lingkari satu yang masih bisa kamu kendalikan.', minutes: 5 },
    { title: 'Napas kotak 2 menit', detail: 'Tarik 4 hitungan, tahan 4, buang 4, tahan 4. Ulangi sampai bahu terasa turun.', minutes: 2, mendukung: 'napas' },
    { title: 'Lakukan satu hal kecil yang kamu suka', detail: 'Satu lagu favorit, secangkir teh, atau 10 menit hobi tanpa rasa bersalah.', minutes: 10 },
  ],
  tidur: [
    { title: 'Tetapkan jam tidur malam ini', detail: 'Pilih jam paling lambat 23.30 dan pasang pengingat 30 menit sebelumnya.', minutes: 1 },
    { title: 'Jauhkan HP sebelum tidur', detail: 'Taruh HP di luar jangkauan tangan 30 menit sebelum tidur. Pakai alarm jam atau mode tidur.', minutes: 30 },
    { title: 'Stop kafein setelah jam 3 sore', detail: 'Ganti kopi sore dengan air putih atau teh tanpa kafein supaya tidur lebih dalam.', minutes: 1 },
  ],
  beban: [
    { title: 'Pecah tugas terdekat jadi 3 langkah', detail: 'Tulis tiga langkah kecil untuk tugas dengan tenggat paling dekat, lalu kerjakan langkah pertama saja.', minutes: 10 },
    { title: 'Satu sesi fokus 25 menit', detail: 'Matikan notifikasi, kerjakan tugas terdekat 25 menit, lalu istirahat 5 menit.', minutes: 30 },
    { title: 'Minta kejelasan lebih awal', detail: 'Kalau instruksi tugas belum jelas atau waktunya tidak masuk akal, kirim pesan sopan ke dosen atau asisten hari ini.', minutes: 10 },
  ],
  layar: [
    { title: 'Bisukan medsos 2 jam', detail: 'Aktifkan mode fokus atau matikan notifikasi aplikasi yang paling sering kamu buka.', minutes: 1 },
    { title: 'Pasang batas waktu aplikasi', detail: 'Atur batas harian di aplikasi yang paling menyita waktumu, misalnya 45 menit.', minutes: 3 },
    { title: 'Tukar 15 menit scroll dengan gerak', detail: 'Saat ingin membuka medsos, coba peregangan atau jalan sebentar dulu.', minutes: 15 },
  ],
  koneksi: [
    { title: 'Kirim satu pesan ke teman', detail: 'Tidak harus curhat panjang. “Lagi apa? Makan bareng yuk” sudah cukup.', minutes: 5 },
    { title: 'Belajar bareng, bukan sendirian', detail: 'Ajak satu teman sekelas mengerjakan tugas bersama di perpustakaan atau kantin.', minutes: 60 },
    { title: 'Telepon keluarga sebentar', detail: 'Sepuluh menit mengobrol dengan orang rumah sering lebih menenangkan dari yang dikira.', minutes: 10 },
  ],
};

const TALK_ACTION: Template = {
  title: 'Bicara dengan orang yang kamu percaya',
  detail: 'Ceritakan yang kamu rasakan ke teman, keluarga, dosen wali, atau konselor kampus. Template pesannya ada di halaman Bantuan.',
  minutes: 15,
};

function dayIndex(today: string): number {
  return Math.abs(diffDays('2026-01-01', today));
}

/** Langkah yang khusus untuk kebiasaan di temuan, mis. jalan kaki untuk temuan "bergerak". */
function langkahKhusus(t: Temuan): Template | undefined {
  return LIBRARY[t.dim].find((x) => x.mendukung === t.key);
}

/** true bila langkah pertama rencana memang mendukung kebiasaan di temuan. */
export function rencanaIkutTemuan(plan: Plan, t: Temuan): boolean {
  const first = plan.actions[0];
  if (plan.source !== 'lokal' || first?.dim !== t.dim) return false;
  const khusus = langkahKhusus(t);
  return !khusus || first.title === khusus.title;
}

export function buildLocalPlan(state: AppState, today: string): Plan {
  const status = computeStatus(state, today);
  const signals = detectSignals(state, today);
  const dims = currentDims(state.checkins, today);

  // Urutkan dimensi dari yang paling lemah. Tanpa check-in, pakai skor CBI sebagai perkiraan.
  let ranked: DimKey[];
  if (dims) {
    ranked = (Object.keys(dims) as DimKey[]).sort((a, b) => dims[a] - dims[b]);
  } else if (status.cbi) {
    ranked = status.cbi.study >= status.cbi.personal ? ['beban', 'energi', 'tidur', 'emosi', 'koneksi', 'layar'] : ['energi', 'emosi', 'tidur', 'beban', 'koneksi', 'layar'];
  } else {
    ranked = ['tidur', 'beban', 'energi', 'emosi', 'koneksi', 'layar'];
  }

  // Kebiasaan yang paling terasa membantu menurut data pengguna sendiri naik ke urutan pertama.
  // Nama titik terlemah diambil sebelum urutan diubah, supaya ringkasannya tetap benar.
  const names = ranked.slice(0, 3).map((d) => DIM_LABEL[d].toLowerCase());
  const terbukti = temukanPola(state, today).temuan[0];
  if (terbukti) ranked = [terbukti.dim, ...ranked.filter((d) => d !== terbukti.dim)];

  const picks = ranked.slice(0, 3);
  const idx = dayIndex(today);
  const actions: PlanAction[] = picks.map((dim, i) => {
    const lib = LIBRARY[dim];
    const khusus = i === 0 && terbukti ? langkahKhusus(terbukti) : undefined;
    const t = khusus ?? lib[(idx + i) % lib.length];
    return { id: uid(), title: t.title, detail: t.detail, minutes: t.minutes, dim, done: false };
  });

  const needsTalk = status.zone === 'palung' || signals.some((s) => s.id === 'cbi_tak_sanggup' || s.id === 'isolasi');
  if (needsTalk) {
    actions[2] = { id: uid(), ...TALK_ACTION, dim: 'koneksi', done: false };
  }

  const summary = dims
    ? `Titik terlemahmu saat ini ada di ${names[0]}, ${names[1]}, dan ${names[2]}. Fokus ke tiga langkah kecil ini dulu, bukan semuanya sekaligus.`
    : 'Belum ada check-in terbaru, jadi rencana ini disusun dari pola umum. Lakukan check-in agar rencananya lebih tepat.';

  const messages: Record<typeof status.zone, string> = {
    permukaan: 'Ritmemu sudah baik. Langkah kecil ini menjaga supaya kamu tetap di permukaan.',
    senja: 'Lelah yang kamu rasakan wajar dan bisa dipulihkan. Mulai dari langkah yang paling ringan.',
    gelap: 'Kamu sudah menanggung banyak. Tidak apa-apa menurunkan target hari ini demi pulih.',
    palung: 'Kamu tidak harus naik sendirian. Kalau terasa terlalu berat, hubungi Healing119 di 119 ext 8.',
  };

  return {
    date: today,
    source: 'lokal',
    summary,
    triggers: signals.slice(0, 3).map((s) => s.title),
    actions,
    message: messages[status.zone],
  };
}
