const pad = (n: number) => String(n).padStart(2, '0');

/** Kunci tanggal lokal format YYYY-MM-DD (zona waktu perangkat pengguna). */
export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(): string {
  return toKey(new Date());
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isDateKey(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parseKey(v).getTime());
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Selisih hari dari `from` ke `to` (positif jika `to` setelah `from`). */
export function diffDays(from: string, to: string): number {
  return Math.round((parseKey(to).getTime() - parseKey(from).getTime()) / 86_400_000);
}

const fmtShort = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtDayMonth = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
const fmtLong = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtWeekday = new Intl.DateTimeFormat('id-ID', { weekday: 'narrow' });

export const formatShort = (key: string) => fmtShort.format(parseKey(key));
export const formatDayMonth = (key: string) => fmtDayMonth.format(parseKey(key));
export const formatLong = (key: string) => fmtLong.format(parseKey(key));
export const formatWeekdayNarrow = (key: string) => fmtWeekday.format(parseKey(key));

export function relativeDay(key: string, today: string = todayKey()): string {
  const n = diffDays(today, key);
  if (n === 0) return 'hari ini';
  if (n === 1) return 'besok';
  if (n === -1) return 'kemarin';
  if (n > 1) return `${n} hari lagi`;
  return `${-n} hari lalu`;
}

export function uid(): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${rand}${Date.now().toString(36).slice(-4)}`;
}

/** Format angka gaya Indonesia: 4.620 dan 7,5 */
export function formatNumber(n: number, digits = 0): string {
  return n.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: digits });
}
