/** Utilitas pelampung pribadi. Semua data tetap di perangkat pengguna. */

/** Ubah nomor lokal (0812…, 812…, +62812…) menjadi format internasional tanpa tanda plus (62812…). */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

/** Tautan WhatsApp dengan pesan pembuka. Mengembalikan null bila nomor tidak valid. */
export function waLink(phone: string, text: string): string | null {
  const n = normalizePhone(phone);
  if (n.length < 9) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export const REACH_OUT_TEXT = 'Hai, aku lagi butuh teman ngobrol sebentar. Kamu ada waktu hari ini?';
