/**
 * Suara ombak untuk latihan napas, dibuat langsung di browser dengan Web Audio API.
 * Tidak ada file suara, jadi tidak ada unduhan tambahan dan tidak ada masalah lisensi.
 *
 * Rangkaiannya: derau putih (angka acak) -> filter low-pass -> volume -> speaker.
 *  - Filter membuang nada tinggi, sehingga desis berubah menjadi gemuruh laut.
 *  - Ada dua lapis: "dalam" yang selalu pelan, dan "ombak" yang naik-turun mengikuti napas.
 */

export interface Laut {
  /** Ombak mendekat (tarik napas) atau menjauh (embuskan) selama `detik`. */
  ikutiNapas: (mendekat: boolean, detik: number) => void;
  /** Mengecilkan suara pelan-pelan, lalu menutup AudioContext. */
  berhenti: () => void;
}

const VOLUME = 0.8;
const FADE_DETIK = 0.4;

export function bisaBersuara(): boolean {
  return typeof window !== 'undefined' && 'AudioContext' in window;
}

/** Derau putih 4 detik yang diputar berulang. */
function buatDerau(ctx: AudioContext): AudioBufferSourceNode {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

function lapis(ctx: AudioContext, derau: AudioNode, tujuan: AudioNode, frekuensi: number, volume: number) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = frekuensi;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  derau.connect(filter).connect(gain).connect(tujuan);
  return { filter, gain };
}

/** Harus dipanggil setelah pengguna menekan tombol, karena browser melarang suara yang berputar sendiri. */
export function mulaiLaut(): Laut | null {
  if (!bisaBersuara()) return null;
  let ctx: AudioContext;
  try {
    ctx = new AudioContext();
  } catch {
    return null; // perangkat tanpa keluaran suara: latihan tetap jalan tanpa suara
  }
  void ctx.resume().catch(() => undefined);

  const utama = ctx.createGain();
  utama.gain.value = 0;
  utama.gain.setTargetAtTime(VOLUME, ctx.currentTime, FADE_DETIK);
  utama.connect(ctx.destination);

  const derau = buatDerau(ctx);
  lapis(ctx, derau, utama, 220, 0.3);
  const ombak = lapis(ctx, derau, utama, 350, 0.05);
  derau.start();

  return {
    ikutiNapas(mendekat, detik) {
      // setTargetAtTime bergerak halus dari nilai sekarang; sepertiga durasi = hampir sampai di akhir fase.
      const laju = detik / 3;
      ombak.gain.gain.setTargetAtTime(mendekat ? 0.9 : 0.05, ctx.currentTime, laju);
      ombak.filter.frequency.setTargetAtTime(mendekat ? 1100 : 350, ctx.currentTime, laju);
    },
    berhenti() {
      utama.gain.cancelScheduledValues(ctx.currentTime);
      utama.gain.setTargetAtTime(0, ctx.currentTime, FADE_DETIK / 3);
      window.setTimeout(() => void ctx.close().catch(() => undefined), FADE_DETIK * 2000);
    },
  };
}
