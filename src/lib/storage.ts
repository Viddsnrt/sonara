import type { AppState, Assessment, BreathLog, CheckIn, Lifeline, Plan, PlanAction, Profile, Social, Task, DimKey } from './types';
import { isDateKey } from './date';

export const STORAGE_KEY = 'sonara:v1';
export const BACKUP_KEY = 'sonara:backup-sebelum-contoh';

export function emptyProfile(): Profile {
  return {
    nama: '',
    prodi: '',
    semester: null,
    onboarded: false,
    aiConsent: false,
    depthTheme: true,
    createdAt: new Date().toISOString(),
  };
}

export function emptyState(): AppState {
  return { version: 1, demo: false, profile: emptyProfile(), assessments: [], checkins: [], tasks: [], plan: null, breaths: [], lifeline: null };
}

/* ---------------- validasi ringan agar data rusak/impor asing tidak membuat aplikasi crash ---------------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown, lo: number, hi: number, fallback: number): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};
const SOCIALS: Social[] = ['ya', 'sebentar', 'tidak'];
const DIMKEYS: DimKey[] = ['energi', 'emosi', 'tidur', 'beban', 'layar', 'koneksi'];

function cleanProfile(v: unknown): Profile {
  const base = emptyProfile();
  if (!isObj(v)) return base;
  return {
    nama: str(v.nama, 40),
    prodi: str(v.prodi, 80),
    semester: v.semester == null || v.semester === '' ? null : num(v.semester, 1, 14, 1),
    onboarded: v.onboarded === true,
    aiConsent: v.aiConsent === true,
    depthTheme: v.depthTheme !== false,
    createdAt: str(v.createdAt, 40) || base.createdAt,
  };
}

function cleanAssessment(v: unknown): Assessment | null {
  if (!isObj(v) || !isDateKey(v.date) || !Array.isArray(v.answers) || v.answers.length !== 12) return null;
  const answers = v.answers.map((a) => Math.round(num(a, 0, 4, 0)));
  return {
    id: str(v.id, 40) || Math.random().toString(36).slice(2),
    date: v.date,
    answers,
    personal: num(v.personal, 0, 100, 0),
    study: num(v.study, 0, 100, 0),
    total: num(v.total, 0, 100, 0),
  };
}

function cleanCheckIn(v: unknown): CheckIn | null {
  if (!isObj(v) || !isDateKey(v.date)) return null;
  return {
    id: str(v.id, 40) || Math.random().toString(36).slice(2),
    date: v.date,
    energy: num(v.energy, 1, 5, 3),
    mood: num(v.mood, 1, 5, 3),
    sleep: num(v.sleep, 0, 14, 7),
    screen: num(v.screen, 0, 16, 3),
    load: num(v.load, 1, 5, 3),
    social: SOCIALS.includes(v.social as Social) ? (v.social as Social) : 'sebentar',
    moved: v.moved === true,
    note: str(v.note, 280),
    taskRisk: v.taskRisk == null ? null : num(v.taskRisk, 0, 100, 0),
    pressure: num(v.pressure, 0, 100, 0),
  };
}

function cleanTask(v: unknown): Task | null {
  if (!isObj(v) || !isDateKey(v.due) || !str(v.title)) return null;
  return {
    id: str(v.id, 40) || Math.random().toString(36).slice(2),
    title: str(v.title, 80),
    course: str(v.course, 60),
    due: v.due,
    hours: num(v.hours, 0.5, 100, 1),
    done: v.done === true,
    createdAt: str(v.createdAt, 40),
  };
}

function cleanAction(v: unknown): PlanAction | null {
  if (!isObj(v) || !str(v.title)) return null;
  return {
    id: str(v.id, 40) || Math.random().toString(36).slice(2),
    title: str(v.title, 80),
    detail: str(v.detail, 240),
    minutes: num(v.minutes, 1, 120, 5),
    dim: DIMKEYS.includes(v.dim as DimKey) ? (v.dim as DimKey) : 'emosi',
    done: v.done === true,
  };
}

function cleanPlan(v: unknown): Plan | null {
  if (!isObj(v) || !isDateKey(v.date) || !Array.isArray(v.actions)) return null;
  return {
    date: v.date,
    source: v.source === 'ai' ? 'ai' : 'lokal',
    summary: str(v.summary, 400),
    triggers: Array.isArray(v.triggers) ? v.triggers.map((t) => str(t, 120)).filter(Boolean).slice(0, 5) : [],
    actions: v.actions.map(cleanAction).filter((a): a is PlanAction => a !== null).slice(0, 5),
    message: str(v.message, 300),
  };
}

function cleanBreath(v: unknown): BreathLog | null {
  if (!isObj(v) || !isDateKey(v.date)) return null;
  return { date: v.date, seconds: num(v.seconds, 0, 3600, 0) };
}

function cleanLifeline(v: unknown): Lifeline | null {
  if (!isObj(v)) return null;
  const helps = Array.isArray(v.helps) ? v.helps.map((h) => str(h, 80).trim()).filter(Boolean).slice(0, 3) : [];
  const contacts = Array.isArray(v.contacts)
    ? v.contacts
        .map((c) => (isObj(c) ? { name: str(c.name, 40).trim(), phone: str(c.phone, 20).replace(/[^\d+]/g, '') } : null))
        .filter((c): c is { name: string; phone: string } => c !== null && c.name !== '')
        .slice(0, 2)
    : [];
  const message = str(v.message, 280).trim();
  if (!message && !helps.length && !contacts.length) return null;
  return { helps, contacts, message, updatedAt: isDateKey(v.updatedAt) ? v.updatedAt : '2026-01-01' };
}

function list<T>(v: unknown, fn: (x: unknown) => T | null, max = 2000): T[] {
  if (!Array.isArray(v)) return [];
  return v.map(fn).filter((x): x is T => x !== null).slice(-max);
}

export function sanitizeState(raw: unknown): AppState | null {
  if (!isObj(raw) || raw.version !== 1) return null;
  const checkins = list(raw.checkins, cleanCheckIn);
  // Satu check-in per tanggal.
  const byDate = new Map<string, CheckIn>();
  for (const c of checkins) byDate.set(c.date, c);
  return {
    version: 1,
    demo: raw.demo === true,
    profile: cleanProfile(raw.profile),
    assessments: list(raw.assessments, cleanAssessment, 200),
    checkins: [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1)),
    tasks: list(raw.tasks, cleanTask, 300),
    plan: cleanPlan(raw.plan),
    breaths: list(raw.breaths, cleanBreath, 1000),
    lifeline: cleanLifeline(raw.lifeline),
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return sanitizeState(JSON.parse(raw)) ?? emptyState();
  } catch {
    return emptyState();
  }
}

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function saveBackup(state: AppState) {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify(state));
  } catch {
    /* penyimpanan penuh / diblokir: abaikan */
  }
}

export function takeBackup(): AppState | null {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    localStorage.removeItem(BACKUP_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
