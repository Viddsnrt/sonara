import type { AppState, Social, Task, Zone } from './types';
import { clamp, pressureOf, recentCheckins, SOCIAL_RISK, taskLoad, zoneOf } from './scoring';
import { addDays } from './date';

/**
 * Ramalan arus: perkiraan indeks tekanan 7 hari ke depan.
 *
 * Model sengaja dibuat sederhana dan bisa dijelaskan:
 *  1. Titik awal = rata-rata 3 check-in terakhir (maks. 7 hari ke belakang).
 *  2. Beban tiap hari = 50% rata-rata beban terasa + 50% beban dari jam tugas
 *     di Peta arus pada hari itu (jam disebar merata sampai tenggat).
 *  3. Kelelahan menumpuk: bila tidur < 6 jam, energi turun 0,2 poin per hari
 *     (suasana hati 0,1); bila tidur >= 7 jam, keduanya pulih dengan laju yang sama.
 *  4. Indeks tekanan tiap hari dihitung dengan rumus yang sama seperti check-in (pressureOf).
 * Skenario "bagaimana jika" mengubah jam tidur, jam layar, dan jam tugas yang dicicil hari ini.
 */

export interface Scenario {
  /** Tambahan jam tidur per malam. */
  sleepPlus: number;
  /** Pengurangan jam layar hiburan per hari. */
  screenMinus: number;
  /** Jam tugas yang dicicil hari ini (mulai dari tenggat terdekat). */
  workToday: number;
}

export const NO_SCENARIO: Scenario = { sleepPlus: 0, screenMinus: 0, workToday: 0 };

export interface ForecastPoint {
  date: string;
  pressure: number;
  hours: number;
}

export interface Forecast {
  points: ForecastPoint[];
  peak: ForecastPoint;
  zone: Zone;
  /** Rata-rata jam tidur yang dipakai (setelah skenario). */
  sleep: number;
  /** Jumlah check-in yang menjadi titik awal. */
  basis: number;
  /** Total jam tugas terbuka (untuk batas slider cicil). */
  openHours: number;
}

export const FORECAST_DAYS = 7;

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Beban terasa (1–5) yang diperkirakan dari jam kerja tugas pada satu hari. */
export function loadFromHours(h: number): number {
  if (h <= 0.5) return 1;
  if (h <= 2) return 2;
  if (h <= 4) return 3;
  if (h <= 6) return 4;
  return 5;
}

/** Risiko beban (0–100) dari jam kerja pada satu hari, selaras dengan rumus Peta arus. */
export function riskFromHours(h: number): number {
  return Math.round(clamp(((h - 2) / 6) * 100, 0, 100));
}

/** Kurangi jam tugas terbuka sebanyak `hours`, mulai dari tenggat paling dekat. */
export function applyWorkToday(tasks: Task[], hours: number): Task[] {
  let left = Math.max(0, hours);
  const order = tasks
    .filter((t) => !t.done)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
    .map((t) => t.id);
  const used = new Map<string, number>();
  for (const id of order) {
    if (left <= 0) break;
    const t = tasks.find((x) => x.id === id);
    if (!t) continue;
    const take = Math.min(t.hours, left);
    used.set(id, take);
    left -= take;
  }
  return tasks.map((t) => {
    const take = used.get(t.id);
    if (!take) return t;
    const rest = Math.round((t.hours - take) * 10) / 10;
    return rest <= 0 ? { ...t, hours: 0, done: true } : { ...t, hours: rest };
  });
}

function socialFromRisk(r: number): Social {
  if (r <= 20) return 'ya';
  if (r <= 60) return 'sebentar';
  return 'tidak';
}

/** Mengembalikan null bila belum ada check-in dalam 7 hari terakhir. */
export function forecast(state: AppState, today: string, scenario: Scenario = NO_SCENARIO): Forecast | null {
  const base = recentCheckins(state.checkins, today, 7).slice(0, 3);
  if (!base.length) return null;

  const openHours = Math.round(state.tasks.filter((t) => !t.done).reduce((s, t) => s + t.hours, 0) * 10) / 10;
  const tasks = applyWorkToday(state.tasks, Math.min(scenario.workToday, openHours));
  const hasTasks = tasks.some((t) => !t.done);
  const load = taskLoad(tasks, today, FORECAST_DAYS + 1);

  const sleep = clamp(mean(base.map((c) => c.sleep)) + scenario.sleepPlus, 0, 12);
  const screen = clamp(mean(base.map((c) => c.screen)) - scenario.screenMinus, 0, 16);
  const energy0 = mean(base.map((c) => c.energy));
  const mood0 = mean(base.map((c) => c.mood));
  const perceived = mean(base.map((c) => c.load));
  const social = socialFromRisk(mean(base.map((c) => SOCIAL_RISK[c.social])));
  const moved = mean(base.map((c) => (c.moved ? 1 : 0))) >= 0.5;
  const drift = sleep < 6 ? -0.2 : sleep >= 7 ? 0.2 : 0;

  const points: ForecastPoint[] = [];
  for (let i = 1; i <= FORECAST_DAYS; i++) {
    const hours = load.days[i]?.hours ?? 0;
    const input = {
      energy: clamp(energy0 + drift * i, 1, 5),
      mood: clamp(mood0 + (drift / 2) * i, 1, 5),
      sleep,
      screen,
      load: clamp(0.5 * perceived + 0.5 * loadFromHours(hours), 1, 5),
      social,
      moved,
    };
    points.push({ date: addDays(today, i), pressure: pressureOf(input, hasTasks ? riskFromHours(hours) : null), hours });
  }

  const peak = points.reduce((m, p) => (p.pressure > m.pressure ? p : m), points[0]);
  return { points, peak, zone: zoneOf(peak.pressure), sleep, basis: base.length, openHours };
}
