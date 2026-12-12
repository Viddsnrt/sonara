import type { AppState, DimKey, Plan } from './types';
import { computeStatus, currentDims, detectSignals, taskLoad, trendDirection } from './scoring';
import { uid } from './date';

/**
 * Ringkasan yang dikirim ke server AI. Hanya angka & kode sinyal:
 * tanpa nama, tanpa catatan pribadi, tanpa judul tugas.
 */
export interface AiPayload {
  zona: string;
  skor: number | null;
  kedalamanMeter: number;
  cbi: { pribadi: number; studi: number } | null;
  tekanan7Hari: number | null;
  dimensi: Record<DimKey, number> | null;
  sinyal: string[];
  tugas: { jam7Hari: number; maksJamHarian: number; jatuhTempo3Hari: number };
  tren: 'naik' | 'turun' | 'stabil' | 'belum';
}

export function buildAiPayload(state: AppState, today: string): AiPayload {
  const status = computeStatus(state, today);
  const load = taskLoad(state.tasks, today);
  return {
    zona: status.zone,
    skor: status.score,
    kedalamanMeter: status.meters,
    cbi: status.cbi ? { pribadi: status.cbi.personal, studi: status.cbi.study } : null,
    tekanan7Hari: status.pressure7,
    dimensi: currentDims(state.checkins, today),
    sinyal: detectSignals(state, today).map((s) => s.id),
    tugas: { jam7Hari: load.next7Hours, maksJamHarian: load.maxDaily, jatuhTempo3Hari: load.dueIn3 },
    tren: trendDirection(state.checkins, today),
  };
}

export type AiAvailability = 'cek' | 'tersedia' | 'tidak';

export async function checkAi(): Promise<AiAvailability> {
  try {
    const res = await fetch('/api/refleksi', { method: 'GET', headers: { accept: 'application/json' } });
    if (!res.ok) return 'tidak';
    const data: unknown = await res.json();
    return typeof data === 'object' && data !== null && (data as { aiTersedia?: unknown }).aiTersedia === true ? 'tersedia' : 'tidak';
  } catch {
    return 'tidak';
  }
}

interface AiResponse {
  ringkasan: string;
  pemicu: string[];
  aksi: { judul: string; detail: string; menit: number; dimensi: DimKey }[];
  pesan: string;
}

function isAiResponse(v: unknown): v is AiResponse {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  return typeof r.ringkasan === 'string' && Array.isArray(r.pemicu) && Array.isArray(r.aksi) && r.aksi.length > 0 && typeof r.pesan === 'string';
}

/** Meminta rencana ke AI. Melempar error bila gagal agar pemanggil memakai rencana lokal. */
export async function requestAiPlan(payload: AiPayload, today: string): Promise<Plan> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 25_000);
  try {
    const res = await fetch('/api/refleksi', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`AI ${res.status}`);
    const data: unknown = await res.json();
    if (!isAiResponse(data)) throw new Error('Format AI tidak valid');
    return {
      date: today,
      source: 'ai',
      summary: data.ringkasan,
      triggers: data.pemicu.slice(0, 3),
      actions: data.aksi.slice(0, 3).map((a) => ({
        id: uid(),
        title: a.judul,
        detail: a.detail,
        minutes: a.menit,
        dim: a.dimensi,
        done: false,
      })),
      message: data.pesan,
    };
  } finally {
    window.clearTimeout(timer);
  }
}
