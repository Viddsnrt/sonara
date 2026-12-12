/**
 * Sonara — fungsi server untuk menyusun "rencana naik" dengan Gemini.
 *
 * Endpoint (Vercel Functions, Node.js runtime):
 *   GET  /api/refleksi  → { aiTersedia: boolean }
 *   POST /api/refleksi  → { ringkasan, pemicu[], aksi[3], pesan }
 *
 * Prinsip keamanan & privasi:
 *  - Kunci API hanya dibaca dari environment variable GEMINI_API_KEY di server.
 *  - Input hanya berupa angka & kode sinyal dari daftar putih (tanpa teks bebas
 *    dari pengguna), sehingga tidak ada data pribadi dan tidak ada celah prompt injection.
 *  - Ukuran body dibatasi, ada pembatas laju sederhana per IP, dan batas waktu panggilan.
 *  - Keluaran AI divalidasi ulang; jika tidak valid, klien memakai rencana lokal.
 */

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-flash-latest';
const MAX_BODY = 4096;
const RATE_LIMIT = 8; // permintaan
const RATE_WINDOW_MS = 10 * 60 * 1000; // per 10 menit
const TIMEOUT_MS = 18_000;

const DIMS = ['energi', 'emosi', 'tidur', 'beban', 'layar', 'koneksi'];
const ZONES = ['permukaan', 'senja', 'gelap', 'palung'];
const TRENDS = ['naik', 'turun', 'stabil', 'belum'];

/** Kode sinyal yang dikenali → deskripsi yang dikirim ke model. */
const SIGNALS = {
  cbi_tak_sanggup: 'sering merasa "aku sudah tidak sanggup lagi"',
  cbi_tinggi: 'skor burnout CBI 50 atau lebih',
  tekanan_tinggi: 'indeks tekanan hari ini sangat tinggi (>= 75)',
  tekanan_naik: 'tekanan naik dibanding hari-hari sebelumnya',
  tidur_kurang: 'kurang tidur (< 6 jam) beberapa hari berturut-turut',
  mood_turun: 'suasana hati menurun',
  deadline_padat: 'deadline menumpuk / jam kerja harian melebihi batas sehat',
  isolasi: 'tiga hari tanpa obrolan bermakna dengan orang lain',
  layar_tinggi: 'waktu layar hiburan 6 jam lebih beberapa hari',
  pindai_ulang: 'pindai burnout terakhir sudah lebih dari 14 hari',
};

const HOTLINE_TEXT = 'Healing119 (119 ext 8)';

/** @type {Map<string, number[]>} */
const hits = new Map();

function env(name) {
  const p = /** @type {any} */ (globalThis).process;
  return p && p.env ? p.env[name] : undefined;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function clientIp(request) {
  const fwd = request.headers.get('x-forwarded-for') || '';
  return fwd.split(',')[0].trim() || request.headers.get('x-real-ip') || 'anon';
}

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear(); // cegah memori membengkak
  return list.length > RATE_LIMIT;
}

function num(v, lo, hi) {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.min(hi, Math.max(lo, Math.round(n * 10) / 10));
}

/** Validasi & normalisasi ringkasan dari klien. Mengembalikan null bila tidak valid. */
export function sanitizePayload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const zona = ZONES.includes(raw.zona) ? raw.zona : null;
  if (!zona) return null;

  let dimensi = null;
  if (raw.dimensi && typeof raw.dimensi === 'object') {
    dimensi = {};
    for (const d of DIMS) {
      const v = num(raw.dimensi[d], 0, 100);
      if (v === null) {
        dimensi = null;
        break;
      }
      dimensi[d] = v;
    }
  }

  const cbi =
    raw.cbi && typeof raw.cbi === 'object' && num(raw.cbi.pribadi, 0, 100) !== null && num(raw.cbi.studi, 0, 100) !== null
      ? { pribadi: num(raw.cbi.pribadi, 0, 100), studi: num(raw.cbi.studi, 0, 100) }
      : null;

  const sinyal = Array.isArray(raw.sinyal) ? [...new Set(raw.sinyal.filter((s) => typeof s === 'string' && s in SIGNALS))].slice(0, 10) : [];
  const tugas = raw.tugas && typeof raw.tugas === 'object' ? raw.tugas : {};

  return {
    zona,
    skor: num(raw.skor, 0, 100),
    kedalamanMeter: num(raw.kedalamanMeter, 0, 11000),
    cbi,
    tekanan7Hari: num(raw.tekanan7Hari, 0, 100),
    dimensi,
    sinyal,
    tugas: {
      jam7Hari: num(tugas.jam7Hari, 0, 500) ?? 0,
      maksJamHarian: num(tugas.maksJamHarian, 0, 100) ?? 0,
      jatuhTempo3Hari: num(tugas.jatuhTempo3Hari, 0, 100) ?? 0,
    },
    tren: TRENDS.includes(raw.tren) ? raw.tren : 'belum',
  };
}

export function isHighRisk(p) {
  return p.zona === 'palung' || p.sinyal.includes('cbi_tak_sanggup') || p.sinyal.includes('tekanan_tinggi');
}

const SYSTEM_PROMPT = `Kamu adalah "Sonara", pendamping kesejahteraan digital untuk mahasiswa Indonesia.
Tugasmu: dari ringkasan angka radar burnout, susun rencana pemulihan HARI INI yang kecil, konkret, dan realistis untuk mahasiswa.

Aturan wajib:
- Bahasa Indonesia yang hangat, santai, memakai "kamu". Jangan menggurui, jangan berlebihan.
- Kamu BUKAN tenaga kesehatan. Jangan mendiagnosis, jangan menyebut nama gangguan, jangan menyarankan obat atau suplemen.
- Tepat 3 aksi. Tiap aksi bisa dilakukan hari ini dalam 2–60 menit, spesifik untuk konteks kuliah, dan menyasar dimensi yang paling lemah.
- Gunakan hanya nilai "dimensi" dari daftar: energi, emosi, tidur, beban, layar, koneksi.
- Jika zona "palung" atau ada sinyal risiko tinggi, salah satu aksi harus mengajak bicara dengan orang yang dipercaya atau konselor kampus, dan "pesan" wajib menyebut Healing119 (119 ext 8).
- Skala dimensi: 0–100, makin besar makin baik. Skor/tekanan: 0–100, makin besar makin berat. Zona dari teringan: permukaan, senja, gelap, palung.

Jawab HANYA dengan JSON valid tanpa teks lain, dengan bentuk persis:
{"ringkasan": string (maks 260 karakter), "pemicu": [string, maks 3 item, masing-masing maks 80 karakter], "aksi": [{"judul": string maks 60 karakter, "detail": string maks 170 karakter, "menit": integer 2-60, "dimensi": string}], "pesan": string (maks 220 karakter, kalimat penyemangat yang tulus)}`;

function buildUserPrompt(p) {
  const lines = [
    `Zona: ${p.zona}; skor gabungan: ${p.skor ?? 'belum ada'}; kedalaman metafora: ${p.kedalamanMeter ?? 0} m.`,
    p.cbi ? `Skor CBI: burnout pribadi ${p.cbi.pribadi}, burnout karena kuliah ${p.cbi.studi}.` : 'Skor CBI: belum ada.',
    `Rata-rata tekanan 7 hari: ${p.tekanan7Hari ?? 'belum ada'}; tren: ${p.tren}.`,
    p.dimensi ? `Dimensi (0-100, makin besar makin baik): ${DIMS.map((d) => `${d} ${p.dimensi[d]}`).join(', ')}.` : 'Dimensi: belum ada check-in minggu ini.',
    `Tugas: ${p.tugas.jam7Hari} jam kerja dalam 7 hari, hari terberat ${p.tugas.maksJamHarian} jam, ${p.tugas.jatuhTempo3Hari} tugas jatuh tempo dalam 3 hari.`,
    p.sinyal.length ? `Sinyal terdeteksi: ${p.sinyal.map((s) => SIGNALS[s]).join('; ')}.` : 'Sinyal terdeteksi: tidak ada.',
  ];
  return lines.join('\n');
}

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Validasi keluaran model. Mengembalikan objek bersih atau null. */
export function sanitizeOutput(raw, payload) {
  if (!raw || typeof raw !== 'object') return null;
  const ringkasan = str(raw.ringkasan, 300);
  let pesan = str(raw.pesan, 260);
  const pemicu = Array.isArray(raw.pemicu) ? raw.pemicu.map((x) => str(x, 90)).filter(Boolean).slice(0, 3) : [];
  const aksi = Array.isArray(raw.aksi)
    ? raw.aksi
        .map((a) => ({
          judul: str(a && a.judul, 70),
          detail: str(a && a.detail, 200),
          menit: Math.min(60, Math.max(2, Math.round(Number(a && a.menit) || 10))),
          dimensi: DIMS.includes(a && a.dimensi) ? a.dimensi : 'emosi',
        }))
        .filter((a) => a.judul && a.detail)
        .slice(0, 3)
    : [];
  if (!ringkasan || !pesan || aksi.length < 3) return null;
  if (isHighRisk(payload) && !/119/.test(pesan)) {
    pesan = `${pesan} Kalau terasa terlalu berat, hubungi ${HOTLINE_TEXT}.`.slice(0, 300);
  }
  return { ringkasan, pemicu, aksi, pesan };
}

/** Ambil objek JSON pertama dari teks model (menangani pagar ```json). */
export function extractJson(text) {
  if (typeof text !== 'string') return null;
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function callGemini(model, key, payload) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: buildUserPrompt(payload) }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      return { ok: false, status: res.status };
    }
    const data = await res.json();
    const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    const text = Array.isArray(parts) ? parts.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('') : '';
    return { ok: true, text };
  } finally {
    clearTimeout(timer);
  }
}

export function GET() {
  return json(200, { aiTersedia: Boolean(env('GEMINI_API_KEY')) });
}

export async function POST(request) {
  const key = env('GEMINI_API_KEY');
  if (!key) return json(503, { error: 'AI_TIDAK_TERSEDIA' });

  if (rateLimited(clientIp(request))) {
    return json(429, { error: 'TERLALU_BANYAK_PERMINTAAN' });
  }

  let raw;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return json(413, { error: 'BODY_TERLALU_BESAR' });
    raw = JSON.parse(text);
  } catch {
    return json(400, { error: 'JSON_TIDAK_VALID' });
  }

  const payload = sanitizePayload(raw);
  if (!payload) return json(400, { error: 'RINGKASAN_TIDAK_VALID' });

  const primary = env('GEMINI_MODEL') || DEFAULT_MODEL;
  try {
    let result = await callGemini(primary, key, payload);
    // Model tidak ditemukan / sudah dipensiunkan → coba alias "latest".
    if (!result.ok && (result.status === 404 || result.status === 400) && primary !== FALLBACK_MODEL) {
      result = await callGemini(FALLBACK_MODEL, key, payload);
    }
    if (!result.ok) return json(502, { error: 'AI_GAGAL', status: result.status });

    const clean = sanitizeOutput(extractJson(result.text), payload);
    if (!clean) return json(502, { error: 'FORMAT_AI_TIDAK_VALID' });
    return json(200, clean);
  } catch {
    return json(504, { error: 'AI_TIMEOUT' });
  }
}
