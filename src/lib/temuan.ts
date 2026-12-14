import type { AppState, CheckIn, DimKey } from './types';
import { addDays } from './date';

/**
 * Temuan dari kedalamanmu: pola pribadi dari check-in pengguna sendiri.
 *
 * Untuk setiap kebiasaan (tidur cukup, layar hiburan sedikit, bergerak, ngobrol, latihan napas),
 * hari-hari check-in dibagi dua: hari kebiasaan itu terjadi dan hari tidak terjadi.
 * Lalu dibandingkan rata-rata "rasa": energi + suasana hati, diubah ke skala 0..100.
 *
 * Kenapa bukan skor tekanan? Tidur, layar, koneksi, dan gerak sudah ikut dihitung di skor tekanan,
 * jadi perbandingannya akan berputar (tidur cukup → skor tidur bagus → tekanan pasti turun).
 * Energi dan suasana hati diisi sendiri oleh pengguna dan tidak memuat kebiasaan tadi.
 *
 * Ini pola, bukan bukti sebab-akibat. Semua dihitung di perangkat, tanpa AI.
 */

export const TEMUAN_WINDOW_DAYS = 60;
export const MIN_CHECKINS = 10;
export const MIN_GROUP = 4;
/** Selisih minimal (poin 0..100) supaya pola dianggap cukup terlihat. */
export const MIN_DIFF = 8;
export const MAX_TEMUAN = 3;

export interface Temuan {
  key: string;
  /** Untuk kalimat: "Di hari kamu {kondisi}, ..." */
  kondisi: string;
  /** Label singkat kelompok pembanding, mis. "Tidur < 7 jam". */
  labelYa: string;
  labelTidak: string;
  /** Rata-rata rasa (0..100) pada hari dengan dan tanpa kebiasaan. */
  rasaYa: number;
  rasaTidak: number;
  selisih: number;
  nYa: number;
  nTidak: number;
  /** Dimensi rencana naik yang paling dekat dengan kebiasaan ini. */
  dim: DimKey;
}

export interface HasilTemuan {
  /** Jumlah check-in dalam jendela 60 hari. */
  jumlah: number;
  /** true bila check-in sudah cukup untuk dicari polanya. */
  cukup: boolean;
  temuan: Temuan[];
}

interface Faktor {
  key: string;
  kondisi: string;
  labelYa: string;
  labelTidak: string;
  dim: DimKey;
  /** null = hari itu tidak bisa dinilai untuk faktor ini. */
  cek: (c: CheckIn, napasHari: Set<string>) => boolean | null;
}

const FAKTOR: Faktor[] = [
  { key: 'tidur', kondisi: 'tidur 7 jam atau lebih', labelYa: 'Tidur ≥ 7 jam', labelTidak: 'Tidur < 7 jam', dim: 'tidur', cek: (c) => c.sleep >= 7 },
  { key: 'layar', kondisi: 'main HP untuk hiburan paling lama 3 jam', labelYa: 'Layar ≤ 3 jam', labelTidak: 'Layar > 3 jam', dim: 'layar', cek: (c) => c.screen <= 3 },
  { key: 'koneksi', kondisi: 'sempat ngobrol sungguhan dengan orang lain', labelYa: 'Ngobrol', labelTidak: 'Hanya sebentar / tidak', dim: 'koneksi', cek: (c) => c.social === 'ya' },
  { key: 'gerak', kondisi: 'bergerak minimal 20 menit', labelYa: 'Bergerak', labelTidak: 'Tidak bergerak', dim: 'energi', cek: (c) => c.moved },
  { key: 'napas', kondisi: 'latihan napas minimal 1 menit', labelYa: 'Latihan napas', labelTidak: 'Tanpa latihan', dim: 'emosi', cek: (c, napas) => napas.has(c.date) },
];

/** Energi + suasana hati (masing-masing 1..5) menjadi 0..100. Makin besar makin baik. */
export function rasaOf(c: Pick<CheckIn, 'energy' | 'mood'>): number {
  return ((c.energy - 1 + (c.mood - 1)) / 8) * 100;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function temukanPola(state: Pick<AppState, 'checkins' | 'breaths'>, today: string): HasilTemuan {
  const from = addDays(today, -(TEMUAN_WINDOW_DAYS - 1));
  const checkins = state.checkins.filter((c) => c.date >= from && c.date <= today);
  const cukup = checkins.length >= MIN_CHECKINS;
  if (!cukup) return { jumlah: checkins.length, cukup, temuan: [] };

  const napasPerHari = new Map<string, number>();
  for (const b of state.breaths) napasPerHari.set(b.date, (napasPerHari.get(b.date) ?? 0) + b.seconds);
  const napasHari = new Set([...napasPerHari].filter(([, s]) => s >= 60).map(([d]) => d));

  const temuan: Temuan[] = [];
  for (const f of FAKTOR) {
    const ya: number[] = [];
    const tidak: number[] = [];
    for (const c of checkins) {
      const hasil = f.cek(c, napasHari);
      if (hasil == null) continue;
      (hasil ? ya : tidak).push(rasaOf(c));
    }
    if (ya.length < MIN_GROUP || tidak.length < MIN_GROUP) continue;
    const rasaYa = Math.round(mean(ya));
    const rasaTidak = Math.round(mean(tidak));
    const selisih = rasaYa - rasaTidak;
    // Hanya pola yang searah dengan kebiasaan sehat dan cukup besar yang ditampilkan.
    if (selisih < MIN_DIFF) continue;
    temuan.push({ key: f.key, kondisi: f.kondisi, labelYa: f.labelYa, labelTidak: f.labelTidak, rasaYa, rasaTidak, selisih, nYa: ya.length, nTidak: tidak.length, dim: f.dim });
  }

  temuan.sort((a, b) => b.selisih - a.selisih);
  return { jumlah: checkins.length, cukup, temuan: temuan.slice(0, MAX_TEMUAN) };
}
