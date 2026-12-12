/**
 * Copenhagen Burnout Inventory – Student Version (CBI-S).
 *
 * Instrumen asli: Kristensen, Borritz, Villadsen & Christensen (2005), Work & Stress 19(3).
 * Versi mahasiswa: Campos, Carlotto & Marôco (2013), Psicologia: Reflexão e Crítica 26(1).
 *
 * Sonara memakai dua subskala yang paling relevan untuk deteksi dini:
 *  - Burnout pribadi (6 butir)
 *  - Burnout terkait studi (6 butir; butir energi-untuk-keluarga dihapus mengikuti
 *    hasil validasi Campos dkk. karena bobot faktornya rendah)
 * Butir diterjemahkan & diadaptasi ke Bahasa Indonesia oleh tim, belum divalidasi
 * secara psikometrik untuk populasi Indonesia. Hasil bukan diagnosis.
 */
export type CbiDim = 'personal' | 'study';

export interface CbiItem {
  id: string;
  dim: CbiDim;
  text: string;
}

export const CBI_ITEMS: CbiItem[] = [
  { id: 'p1', dim: 'personal', text: 'Seberapa sering kamu merasa lelah?' },
  { id: 'p2', dim: 'personal', text: 'Seberapa sering kamu merasa lelah secara fisik?' },
  { id: 'p3', dim: 'personal', text: 'Seberapa sering kamu merasa lelah secara emosional?' },
  { id: 'p4', dim: 'personal', text: 'Seberapa sering kamu berpikir, “Aku sudah tidak sanggup lagi”?' },
  { id: 'p5', dim: 'personal', text: 'Seberapa sering kamu merasa terkuras habis?' },
  { id: 'p6', dim: 'personal', text: 'Seberapa sering kamu merasa lemah dan mudah sakit?' },
  { id: 's1', dim: 'study', text: 'Seberapa sering kamu merasa terkuras di akhir hari kuliah?' },
  { id: 's2', dim: 'study', text: 'Seberapa sering kamu sudah lelah di pagi hari saat memikirkan hari kuliah berikutnya?' },
  { id: 's3', dim: 'study', text: 'Seberapa sering setiap jam belajar terasa melelahkan bagimu?' },
  { id: 's4', dim: 'study', text: 'Seberapa sering kuliah menguras emosimu?' },
  { id: 's5', dim: 'study', text: 'Seberapa sering kuliah membuatmu frustrasi?' },
  { id: 's6', dim: 'study', text: 'Seberapa sering kamu merasa burnout karena kuliah?' },
];

export const CBI_OPTIONS = [
  { value: 0, label: 'Tidak pernah' },
  { value: 1, label: 'Jarang' },
  { value: 2, label: 'Kadang-kadang' },
  { value: 3, label: 'Sering' },
  { value: 4, label: 'Selalu' },
] as const;

/** Indeks butir “Aku sudah tidak sanggup lagi” — dipakai sebagai sinyal keselamatan. */
export const CBI_CANT_GO_ON_INDEX = 3;

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Skoring CBI: tiap jawaban 0..4 dikonversi ke 0, 25, 50, 75, 100 lalu dirata-rata. */
export function scoreCbi(answers: number[]) {
  const pct = answers.map((a) => Math.max(0, Math.min(4, a)) * 25);
  const personal = Math.round(mean(pct.slice(0, 6)));
  const study = Math.round(mean(pct.slice(6, 12)));
  const total = Math.round(mean(pct));
  return { personal, study, total };
}
