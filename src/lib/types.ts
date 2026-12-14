export type Zone = 'permukaan' | 'senja' | 'gelap' | 'palung';

export type DimKey = 'energi' | 'emosi' | 'tidur' | 'beban' | 'layar' | 'koneksi';

export type Social = 'ya' | 'sebentar' | 'tidak';

export interface Profile {
  nama: string;
  prodi: string;
  semester: number | null;
  onboarded: boolean;
  /** Pengguna mengizinkan ringkasan angka dikirim ke AI. Default: tidak. */
  aiConsent: boolean;
  /** Warna latar mengikuti zona kedalaman. */
  depthTheme: boolean;
  createdAt: string;
}

/** Hasil satu kali pindai Copenhagen Burnout Inventory – versi mahasiswa (12 butir). */
export interface Assessment {
  id: string;
  date: string; // YYYY-MM-DD
  answers: number[]; // 12 nilai, 0..4
  personal: number; // 0..100
  study: number; // 0..100
  total: number; // 0..100
}

export interface CheckIn {
  id: string;
  date: string; // YYYY-MM-DD, satu check-in per hari
  energy: number; // 1..5
  mood: number; // 1..5
  sleep: number; // jam, 0..14
  screen: number; // jam layar non-belajar, 0..16
  load: number; // beban terasa 1..5
  social: Social;
  moved: boolean; // bergerak >= 20 menit
  note: string;
  /** Risiko beban dari peta tugas saat check-in dibuat (null jika belum ada tugas). */
  taskRisk: number | null;
  /** Indeks tekanan harian 0..100 (disimpan agar riwayat tidak berubah). */
  pressure: number;
}

export interface Task {
  id: string;
  title: string;
  course: string;
  due: string; // YYYY-MM-DD
  hours: number; // estimasi jam kerja
  done: boolean;
  createdAt: string;
}

export interface PlanAction {
  id: string;
  title: string;
  detail: string;
  minutes: number;
  dim: DimKey;
  done: boolean;
}

export interface Plan {
  date: string;
  source: 'ai' | 'lokal';
  summary: string;
  triggers: string[];
  actions: PlanAction[];
  message: string;
}

export interface BreathLog {
  date: string;
  seconds: number;
}

export interface LifelineContact {
  name: string;
  /** Nomor WhatsApp (opsional). */
  phone: string;
}

/**
 * Pelampung pribadi: pegangan yang ditulis pengguna sendiri saat kondisinya masih baik,
 * lalu ditampilkan kembali saat zonanya turun ke Zona Gelap atau Palung.
 */
export interface Lifeline {
  /** Maksimal 3 hal yang biasanya membantu. */
  helps: string[];
  /** Maksimal 2 orang yang bisa dihubungi. */
  contacts: LifelineContact[];
  /** Pesan untuk diri sendiri saat sedang berat. */
  message: string;
  updatedAt: string; // YYYY-MM-DD
}

export interface AppState {
  version: 1;
  demo: boolean;
  profile: Profile;
  assessments: Assessment[];
  checkins: CheckIn[];
  tasks: Task[];
  plan: Plan | null;
  breaths: BreathLog[];
  lifeline: Lifeline | null;
}
