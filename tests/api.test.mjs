// Tes fungsi server AI (api/refleksi.js) tanpa memanggil Gemini sungguhan.
// Jalankan: npm test
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { GET, POST, sanitizePayload, extractJson } from '../api/refleksi.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;
});

const payload = {
  zona: 'palung',
  skor: 80,
  kedalamanMeter: 5400,
  cbi: { pribadi: 80, studi: 75 },
  tekanan7Hari: 70,
  dimensi: { energi: 20, emosi: 30, tidur: 10, beban: 25, layar: 40, koneksi: 50 },
  sinyal: ['tidur_kurang', 'kode-asing<script>', 'cbi_tak_sanggup'],
  tugas: { jam7Hari: 30, maksJamHarian: 7, jatuhTempo3Hari: 3 },
  tren: 'naik',
  nama: 'Tidak boleh terkirim',
};

const req = (body, ip) =>
  new Request('http://localhost/api/refleksi', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const aiReply = (obj) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '```json\n' + JSON.stringify(obj) + '\n```' }] } }] }), { status: 200 });

const goodPlan = {
  ringkasan: 'Tidurmu paling lemah minggu ini.',
  pemicu: ['Kurang tidur'],
  aksi: [
    { judul: 'Tidur lebih awal', detail: 'Jam 23.00 sudah di kasur.', menit: 5, dimensi: 'tidur' },
    { judul: 'Cicil laporan', detail: 'Satu sesi fokus 25 menit.', menit: 30, dimensi: 'beban' },
    { judul: 'Hubungi teman', detail: 'Ajak makan bareng.', menit: 5, dimensi: 'dimensi-asing' },
  ],
  pesan: 'Kamu tidak sendirian.',
};

test('tanpa kunci API: GET melapor AI tidak tersedia, POST mengembalikan 503', async () => {
  assert.equal((await (await GET()).json()).aiTersedia, false);
  assert.equal((await POST(req({}, '10.0.0.1'))).status, 503);
});

test('ringkasan dibersihkan: sinyal asing dan field tambahan dibuang', () => {
  const clean = sanitizePayload(payload);
  assert.deepEqual(clean.sinyal, ['tidur_kurang', 'cbi_tak_sanggup']);
  assert.equal('nama' in clean, false);
  assert.equal(sanitizePayload({ zona: 'mars' }), null);
});

test('model utama tidak ada → memakai model cadangan, keluaran divalidasi', async () => {
  process.env.GEMINI_API_KEY = 'kunci-tes';
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push(String(url));
    assert.equal(init.body.includes('Tidak boleh terkirim'), false, 'nama pengguna tidak boleh ikut terkirim');
    if (String(url).includes('gemini-3.5-flash-lite')) return new Response('not found', { status: 404 });
    return aiReply(goodPlan);
  };
  const res = await POST(req(payload, '10.0.0.2'));
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(calls.length, 2);
  assert.ok(calls[1].includes('gemini-flash-latest'));
  assert.equal(body.aksi.length, 3);
  assert.equal(body.aksi[2].dimensi, 'emosi');
  assert.ok(body.pesan.includes('119'), 'info Healing119 wajib ada saat risiko tinggi');
});

test('input tidak valid, body terlalu besar, dan keluaran AI rusak ditolak', async () => {
  process.env.GEMINI_API_KEY = 'kunci-tes';
  assert.equal((await POST(req({ zona: 'mars' }, '10.0.0.3'))).status, 400);
  assert.equal((await POST(req('x'.repeat(5000), '10.0.0.4'))).status, 413);
  globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'maaf' }] } }] }));
  assert.equal((await POST(req(payload, '10.0.0.5'))).status, 502);
});

test('pembatas laju menolak permintaan berlebihan dari IP yang sama', async () => {
  process.env.GEMINI_API_KEY = 'kunci-tes';
  let last;
  for (let i = 0; i < 10; i++) last = await POST(req({ zona: 'mars' }, '10.0.0.9'));
  assert.equal(last.status, 429);
});

test('extractJson menangani pagar kode dan teks rusak', () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.equal(extractJson('tidak ada json'), null);
});
