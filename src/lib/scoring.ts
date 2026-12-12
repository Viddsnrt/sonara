import type { AppState, Assessment, CheckIn, DimKey, Social, Task, Zone } from './types';
import { addDays, diffDays, formatShort, formatNumber } from './date';
import { CBI_CANT_GO_ON_INDEX } from './cbi';

/* ------------------------------------------------------------------ */
/* Zona kedalaman                                                       */
/* ------------------------------------------------------------------ */

export interface ZoneInfo {
  key: Zone;
  name: string;
  range: [number, number]; // rentang skor 0..100
  meters: [number, number]; // rentang kedalaman laut sebenarnya
  ocean: string;
  meaning: string;
}

/**
 * Skor risiko (0..100) dipetakan ke zona laut sungguhan:
 * zona cahaya (0–200 m), zona senja (200–1.000 m), zona tengah malam (1.000–4.000 m),
 * dan zona abisal–hadal / palung (4.000–11.000 m).
 */
export const ZONES: Record<Zone, ZoneInfo> = {
  permukaan: {
    key: 'permukaan',
    name: 'Permukaan',
    range: [0, 25],
    meters: [0, 200],
    ocean: 'Zona cahaya, 0–200\u00a0m',
    meaning: 'Tekananmu masih terkelola. Pertahankan ritme yang sedang berjalan.',
  },
  senja: {
    key: 'senja',
    name: 'Zona Senja',
    range: [25, 50],
    meters: [200, 1000],
    ocean: 'Zona senja, 200–1.000\u00a0m',
    meaning: 'Rasa lelah mulai menumpuk. Ini saat yang tepat untuk menyesuaikan ritme sebelum makin dalam.',
  },
  gelap: {
    key: 'gelap',
    name: 'Zona Gelap',
    range: [50, 75],
    meters: [1000, 4000],
    ocean: 'Zona tengah malam, 1.000–4.000\u00a0m',
    meaning: 'Kelelahan karena kuliah sudah sering terasa. Kamu butuh langkah pemulihan yang nyata minggu ini.',
  },
  palung: {
    key: 'palung',
    name: 'Palung',
    range: [75, 100],
    meters: [4000, 11000],
    ocean: 'Zona abisal hingga palung, 4.000–11.000\u00a0m',
    meaning: 'Tanda burnout tinggi. Jangan ditanggung sendiri: bicarakan dengan orang yang kamu percaya atau konselor.',
  },
};

export const ZONE_ORDER: Zone[] = ['permukaan', 'senja', 'gelap', 'palung'];

export function zoneOf(score: number): Zone {
  if (score < 25) return 'permukaan';
  if (score < 50) return 'senja';
  if (score < 75) return 'gelap';
  return 'palung';
}

export function depthMeters(score: number): number {
  const s = clamp(score, 0, 100);
  const z = ZONES[zoneOf(s)];
  const within = (s - z.range[0]) / (z.range[1] - z.range[0]);
  const m = z.meters[0] + within * (z.meters[1] - z.meters[0]);
  return Math.round(m / 10) * 10;
}

/* ------------------------------------------------------------------ */
/* Dimensi harian                                                       */
/* ------------------------------------------------------------------ */

export const DIMS: { key: DimKey; label: string; short: string; hint: string }[] = [
  { key: 'energi', label: 'Energi', short: 'Energi', hint: 'Seberapa bertenaga kamu hari ini' },
  { key: 'emosi', label: 'Suasana hati', short: 'Emosi', hint: 'Perasaan umum sepanjang hari' },
  { key: 'tidur', label: 'Tidur', short: 'Tidur', hint: 'Durasi tidur semalam (ideal 7–9 jam)' },
  { key: 'beban', label: 'Beban kuliah', short: 'Beban', hint: 'Beban yang terasa + kepadatan deadline' },
  { key: 'layar', label: 'Waktu layar', short: 'Layar', hint: 'Layar untuk hiburan/medsos, di luar belajar' },
  { key: 'koneksi', label: 'Koneksi sosial', short: 'Koneksi', hint: 'Obrolan yang bermakna dengan orang lain' },
];

export const DIM_LABEL: Record<DimKey, string> = Object.fromEntries(DIMS.map((d) => [d.key, d.label])) as Record<DimKey, string>;

export function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function sleepRisk(h: number): number {
  if (h >= 7 && h <= 9.5) return 0;
  if (h > 9.5) return 25;
  if (h >= 6) return 35;
  if (h >= 5) return 65;
  return 100;
}

export function screenRisk(h: number): number {
  if (h <= 2) return 0;
  if (h <= 4) return 30;
  if (h <= 6) return 60;
  if (h <= 8) return 85;
  return 100;
}

export const SOCIAL_RISK: Record<Social, number> = { ya: 0, sebentar: 40, tidak: 80 };

type CheckInInput = Pick<CheckIn, 'energy' | 'mood' | 'sleep' | 'screen' | 'load' | 'social' | 'moved'>;

/** Risiko per dimensi (0 = aman, 100 = paling berat). */
export function checkinRisks(c: CheckInInput, taskRisk: number | null): Record<DimKey, number> {
  const perceived = ((clamp(c.load, 1, 5) - 1) / 4) * 100;
  return {
    energi: Math.round(((5 - clamp(c.energy, 1, 5)) / 4) * 100),
    emosi: Math.round(((5 - clamp(c.mood, 1, 5)) / 4) * 100),
    tidur: sleepRisk(c.sleep),
    beban: Math.round(taskRisk == null ? perceived : 0.6 * perceived + 0.4 * taskRisk),
    layar: screenRisk(c.screen),
    koneksi: SOCIAL_RISK[c.social],
  };
}

/**
 * Indeks tekanan harian 0..100.
 * Bobot: energi 20%, suasana hati 20%, tidur 20%, beban 20%, layar 10%, koneksi 10%,
 * ditambah 5 poin bila tidak bergerak fisik >= 20 menit.
 */
export function pressureOf(c: CheckInInput, taskRisk: number | null): number {
  const r = checkinRisks(c, taskRisk);
  const p = 0.2 * r.energi + 0.2 * r.emosi + 0.2 * r.tidur + 0.2 * r.beban + 0.1 * r.layar + 0.1 * r.koneksi;
  return Math.round(clamp(p + (c.moved ? 0 : 5), 0, 100));
}

/** Nilai “kesehatan” per dimensi (0..100, makin besar makin baik) dari rata-rata check-in terbaru. */
export function currentDims(checkins: CheckIn[], today: string, n = 3): Record<DimKey, number> | null {
  const recent = recentCheckins(checkins, today, 7).slice(0, n);
  if (!recent.length) return null;
  const out = {} as Record<DimKey, number>;
  for (const d of DIMS) {
    out[d.key] = Math.round(mean(recent.map((c) => 100 - checkinRisks(c, c.taskRisk)[d.key])));
  }
  return out;
}

/** Check-in dalam `days` hari terakhir, terbaru lebih dulu. */
export function recentCheckins(checkins: CheckIn[], today: string, days: number): CheckIn[] {
  const from = addDays(today, -(days - 1));
  return checkins
    .filter((c) => c.date >= from && c.date <= today)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* ------------------------------------------------------------------ */
/* Peta arus tugas                                                      */
/* ------------------------------------------------------------------ */

export interface DayLoad {
  date: string;
  hours: number;
  tasks: string[];
}

export interface TaskLoad {
  days: DayLoad[];
  next7Hours: number;
  maxDaily: number;
  peak: DayLoad | null;
  dueIn3: number;
  overdue: number;
  open: number;
  /** null jika belum ada tugas terbuka. */
  risk: number | null;
}

export const DAILY_LIMIT_HOURS = 5;

/**
 * Menyebar estimasi jam tiap tugas secara merata dari hari ini sampai tenggatnya,
 * untuk melihat hari mana yang “arusnya” paling deras.
 */
export function taskLoad(tasks: Task[], today: string, horizon = 14): TaskLoad {
  const days: DayLoad[] = Array.from({ length: horizon }, (_, i) => ({ date: addDays(today, i), hours: 0, tasks: [] }));
  const open = tasks.filter((t) => !t.done);
  let overdue = 0;
  let dueIn3 = 0;

  for (const t of open) {
    const span = diffDays(today, t.due);
    if (span < 0) {
      overdue += 1;
      dueIn3 += 1;
      days[0].hours += t.hours;
      days[0].tasks.push(t.title);
      continue;
    }
    if (span <= 3) dueIn3 += 1;
    const n = span + 1;
    const per = t.hours / n;
    for (let i = 0; i < Math.min(n, horizon); i++) {
      days[i].hours += per;
      days[i].tasks.push(t.title);
    }
  }

  for (const d of days) d.hours = Math.round(d.hours * 10) / 10;
  const next7 = days.slice(0, 7);
  const maxDaily = next7.reduce((m, d) => Math.max(m, d.hours), 0);
  const peak = maxDaily > 0 ? next7.find((d) => d.hours === maxDaily) ?? null : null;
  const next7Hours = Math.round(next7.reduce((s, d) => s + d.hours, 0) * 10) / 10;

  const risk = open.length
    ? Math.round(clamp(((maxDaily - 2) / 6) * 100 + (dueIn3 >= 3 ? 15 : 0) + overdue * 10, 0, 100))
    : null;

  return { days, next7Hours, maxDaily, peak, dueIn3, overdue, open: open.length, risk };
}

/* ------------------------------------------------------------------ */
/* Status gabungan (kedalaman)                                          */
/* ------------------------------------------------------------------ */

export interface Status {
  score: number | null;
  zone: Zone;
  meters: number;
  cbi: Assessment | null;
  cbiAgeDays: number | null;
  pressure7: number | null;
  checkins7: number;
  basis: string;
}

export function latestAssessment(state: AppState): Assessment | null {
  if (!state.assessments.length) return null;
  return [...state.assessments].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
}

/**
 * Kedalaman = 50% skor CBI terbaru (bila <= 30 hari) + 50% rata-rata indeks tekanan 7 hari.
 * Bila salah satu belum ada, dipakai yang tersedia.
 */
export function computeStatus(state: AppState, today: string): Status {
  const recent = recentCheckins(state.checkins, today, 7);
  const pressure7 = recent.length ? Math.round(mean(recent.map((c) => c.pressure))) : null;
  const last = latestAssessment(state);
  const age = last ? diffDays(last.date, today) : null;
  const cbiValid = last && age != null && age <= 30 ? last : null;

  let score: number | null = null;
  let basis = 'Belum ada data. Mulai dengan pindai awal atau check-in pertama.';
  if (cbiValid && pressure7 != null) {
    score = Math.round(0.5 * cbiValid.total + 0.5 * pressure7);
    basis = `Gabungan pindai burnout (${age === 0 ? 'hari ini' : `${age} hari lalu`}) dan ${recent.length} check-in dalam 7 hari terakhir.`;
  } else if (cbiValid) {
    score = cbiValid.total;
    basis = `Dari pindai burnout ${age === 0 ? 'hari ini' : `${age} hari lalu`}. Check-in harian akan membuatnya lebih akurat.`;
  } else if (pressure7 != null) {
    score = pressure7;
    basis = `Dari ${recent.length} check-in dalam 7 hari terakhir. Lakukan pindai burnout untuk gambaran yang lebih lengkap.`;
  }

  const zone = score == null ? 'permukaan' : zoneOf(score);
  return {
    score,
    zone,
    meters: score == null ? 0 : depthMeters(score),
    cbi: last,
    cbiAgeDays: age,
    pressure7,
    checkins7: recent.length,
    basis,
  };
}

/* ------------------------------------------------------------------ */
/* Sinyal sonar (peringatan dini)                                       */
/* ------------------------------------------------------------------ */

export type SignalLevel = 'perhatian' | 'waspada' | 'tinggi';

export type SignalId =
  | 'cbi_tak_sanggup'
  | 'cbi_tinggi'
  | 'tekanan_tinggi'
  | 'tekanan_naik'
  | 'tidur_kurang'
  | 'mood_turun'
  | 'deadline_padat'
  | 'isolasi'
  | 'layar_tinggi'
  | 'pindai_ulang';

export interface Signal {
  id: SignalId;
  level: SignalLevel;
  title: string;
  detail: string;
  cta: string;
  route: string;
}

const LEVEL_RANK: Record<SignalLevel, number> = { tinggi: 0, waspada: 1, perhatian: 2 };

export function detectSignals(state: AppState, today: string): Signal[] {
  const out: Signal[] = [];
  const recent = recentCheckins(state.checkins, today, 10); // terbaru dulu
  const last4 = recent.slice(0, 4);
  const last = latestAssessment(state);
  const load = taskLoad(state.tasks, today);

  if (last && last.answers[CBI_CANT_GO_ON_INDEX] >= 3 && diffDays(last.date, today) <= 30) {
    out.push({
      id: 'cbi_tak_sanggup',
      level: 'tinggi',
      title: 'Kamu sering merasa “sudah tidak sanggup”',
      detail: 'Perasaan ini penting untuk dibicarakan. Kamu tidak harus menghadapinya sendirian.',
      cta: 'Lihat bantuan',
      route: '/pelampung',
    });
  }

  if (last && diffDays(last.date, today) <= 30 && last.total >= 50) {
    out.push({
      id: 'cbi_tinggi',
      level: last.total >= 75 ? 'tinggi' : 'waspada',
      title: `Skor burnout ${last.total}/100`,
      detail: `Burnout pribadi ${last.personal}, burnout karena kuliah ${last.study}. Skor 50 ke atas umumnya dianggap tinggi pada penelitian CBI.`,
      cta: 'Susun rencana naik',
      route: '/naik',
    });
  }

  const latest = recent[0];
  if (latest && latest.date === today && latest.pressure >= 75) {
    out.push({
      id: 'tekanan_tinggi',
      level: 'tinggi',
      title: 'Tekanan hari ini sangat tinggi',
      detail: `Indeks tekananmu ${latest.pressure}/100. Kurangi target hari ini dan ambil jeda dulu.`,
      cta: 'Napas 1 menit',
      route: '/napas',
    });
  }

  if (recent.length >= 4) {
    const a = recent.slice(0, 3);
    const b = recent.slice(3, 7);
    const diff = mean(a.map((c) => c.pressure)) - mean(b.map((c) => c.pressure));
    if (diff >= 12) {
      out.push({
        id: 'tekanan_naik',
        level: 'waspada',
        title: 'Tekanan naik dibanding hari-hari sebelumnya',
        detail: `Rata-rata 3 check-in terakhir naik ${Math.round(diff)} poin dari sebelumnya. Arus sedang menarikmu lebih dalam.`,
        cta: 'Lihat tren',
        route: '/radar',
      });
    }

    const moodDrop = mean(b.map((c) => c.mood)) - mean(a.map((c) => c.mood));
    if (moodDrop >= 1) {
      out.push({
        id: 'mood_turun',
        level: 'waspada',
        title: 'Suasana hati menurun',
        detail: `Skor suasana hati turun rata-rata ${formatNumber(moodDrop, 1)} poin dibanding sebelumnya.`,
        cta: 'Cerita ke seseorang',
        route: '/pelampung',
      });
    }
  }

  const shortSleep = last4.filter((c) => c.sleep < 6).length;
  if (last4.length >= 3 && shortSleep >= 3) {
    out.push({
      id: 'tidur_kurang',
      level: 'waspada',
      title: 'Kurang tidur beruntun',
      detail: `Tidurmu kurang dari 6 jam pada ${shortSleep} dari ${last4.length} check-in terakhir. Kurang tidur mempercepat burnout.`,
      cta: 'Susun rencana naik',
      route: '/naik',
    });
  }

  if (load.open && (load.maxDaily >= DAILY_LIMIT_HOURS || load.dueIn3 >= 3)) {
    const peakText = load.peak ? `${formatShort(load.peak.date)} butuh sekitar ${formatNumber(load.maxDaily, 1)} jam kerja` : '';
    out.push({
      id: 'deadline_padat',
      level: load.maxDaily >= 8 ? 'tinggi' : 'waspada',
      title: 'Arus deadline deras',
      detail: [peakText, load.dueIn3 >= 3 ? `${load.dueIn3} tugas jatuh tempo dalam 3 hari` : ''].filter(Boolean).join('; ') + '.',
      cta: 'Atur peta arus',
      route: '/arus',
    });
  }

  const last3 = recent.slice(0, 3);
  if (last3.length === 3 && last3.every((c) => c.social === 'tidak')) {
    out.push({
      id: 'isolasi',
      level: 'waspada',
      title: 'Tiga hari tanpa obrolan bermakna',
      detail: 'Menarik diri sering muncul saat burnout. Satu pesan singkat ke teman sudah merupakan langkah.',
      cta: 'Kirim pesan',
      route: '/pelampung',
    });
  }

  const heavyScreen = last4.filter((c) => c.screen >= 6).length;
  if (last4.length >= 3 && heavyScreen >= 3) {
    out.push({
      id: 'layar_tinggi',
      level: 'perhatian',
      title: 'Waktu layar hiburan tinggi',
      detail: `${heavyScreen} dari ${last4.length} check-in terakhir mencatat 6 jam lebih. Scroll panjang sering menggeser jam tidur.`,
      cta: 'Susun rencana naik',
      route: '/naik',
    });
  }

  if (last && diffDays(last.date, today) > 14) {
    out.push({
      id: 'pindai_ulang',
      level: 'perhatian',
      title: 'Saatnya pindai ulang',
      detail: `Pindai burnout terakhir ${diffDays(last.date, today)} hari lalu. Ulangi tiap 2 minggu agar radar tetap akurat.`,
      cta: 'Pindai ulang',
      route: '/mulai',
    });
  }

  return out.sort((x, y) => LEVEL_RANK[x.level] - LEVEL_RANK[y.level]);
}

/* ------------------------------------------------------------------ */
/* Tren                                                                 */
/* ------------------------------------------------------------------ */

export interface TrendPoint {
  date: string;
  pressure: number | null;
  sleep: number | null;
  mood: number | null;
}

export function trend(checkins: CheckIn[], today: string, days = 14): TrendPoint[] {
  const byDate = new Map(checkins.map((c) => [c.date, c]));
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    const c = byDate.get(date);
    return { date, pressure: c ? c.pressure : null, sleep: c ? c.sleep : null, mood: c ? c.mood : null };
  });
}

export function trendDirection(checkins: CheckIn[], today: string): 'naik' | 'turun' | 'stabil' | 'belum' {
  const recent = recentCheckins(checkins, today, 10);
  if (recent.length < 4) return 'belum';
  const diff = mean(recent.slice(0, 3).map((c) => c.pressure)) - mean(recent.slice(3, 7).map((c) => c.pressure));
  if (diff >= 8) return 'naik';
  if (diff <= -8) return 'turun';
  return 'stabil';
}

export function hasAnyData(state: AppState): boolean {
  return state.assessments.length > 0 || state.checkins.length > 0 || state.tasks.length > 0;
}
