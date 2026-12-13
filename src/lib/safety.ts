/**
 * Deteksi kata kunci krisis di catatan pengguna. Berjalan sepenuhnya di perangkat.
 * Jika terdeteksi, Sonara langsung menampilkan informasi bantuan. Catatan tidak pernah
 * dikirim ke server atau AI.
 */
const PATTERNS: RegExp[] = [
  /bunuh\s*diri/i,
  /\bbundir\b/i,
  /(meng)?akhiri\s+hidup/i,
  /\b(ingin|pengen|pingin|mau|rasanya)\s+mati\b/i,
  /\b(tidak|gak|ga|nggak|ngga|enggak)\s+(mau|ingin|pengen)\s+hidup/i,
  /(menyakiti|melukai|nyakitin)\s+diri/i,
  /self[\s-]?harm/i,
  /\bsuicid/i,
  /kill\s+myself/i,
];

export function detectCrisis(text: string): boolean {
  if (!text) return false;
  return PATTERNS.some((p) => p.test(text));
}

/**
 * Sumber: FAQ Layanan Hotline Healing119.id, Kementerian Kesehatan RI (dicek 13 Desember 2026).
 * 119 ext 8, gratis, 24 jam, tanpa pendaftaran. Jangan diubah tanpa sumber resmi.
 * https://kesprimkom.kemkes.go.id/assets/uploads/contents/others/FAQ_Cegah_Bunuh_Diri%2C_Dukung_Kesehatan_Jiwa__Kenali_Layanan_Healing119.id.pdf
 */
export const HOTLINE = {
  name: 'Healing119 (Kementerian Kesehatan RI)',
  phoneLabel: '119 ext 8',
  tel: 'tel:119',
  web: 'https://www.healing119.id',
  webLabel: 'healing119.id',
};
