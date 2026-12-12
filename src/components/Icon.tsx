import type { ReactNode } from 'react';

/** Set ikon garis buatan tim Sonara (24×24, mengikuti currentColor). */
const PATHS = {
  radar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 12l6.2-6.2" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  pulse: <path d="M3 12h3.5l2.2-5.5 4.2 11 2.4-5.5H21" />,
  arus: (
    <>
      <path d="M3 7.5c2 0 2.2-2 4.5-2s2.5 2 4.5 2 2.3-2 4.5-2 2.5 2 4.5 2" />
      <path d="M3 12.5c2 0 2.2-2 4.5-2s2.5 2 4.5 2 2.3-2 4.5-2 2.5 2 4.5 2" />
      <path d="M3 17.5c2 0 2.2-2 4.5-2s2.5 2 4.5 2 2.3-2 4.5-2 2.5 2 4.5 2" />
    </>
  ),
  naik: (
    <>
      <path d="M12 20V6.5" />
      <path d="M7 11.2L12 6l5 5.2" />
      <circle cx="5.5" cy="18.5" r="1.3" />
      <circle cx="18.5" cy="16" r="1.8" />
    </>
  ),
  pelampung: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6" />
    </>
  ),
  napas: (
    <>
      <path d="M3 9h11a3 3 0 1 0-3-3" />
      <path d="M3 15h14a3 3 0 1 1-3 3" />
      <path d="M3 12h7" />
    </>
  ),
  kunci: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  buku: (
    <>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19" />
      <path d="M9 7.5h6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  cek: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  silang: <path d="M6 6l12 12M18 6L6 18" />,
  hapus: (
    <>
      <path d="M4 7h16" />
      <path d="M9.5 7V4.5h5V7" />
      <path d="M6.2 7l.9 13h9.8l.9-13" />
    </>
  ),
  unduh: (
    <>
      <path d="M12 4v11" />
      <path d="M7 10l5 5 5-5" />
      <path d="M5 20h14" />
    </>
  ),
  unggah: (
    <>
      <path d="M12 16V5" />
      <path d="M7 10l5-5 5 5" />
      <path d="M5 20h14" />
    </>
  ),
  kilau: <path d="M12 3.5l1.9 5.3 5.3 1.9-5.3 1.9L12 18l-1.9-5.4-5.3-1.9 5.3-1.9z" />,
  telepon: <path d="M5.5 4h3.3l1.8 4.6-2.3 1.4a11.5 11.5 0 0 0 5.7 5.7l1.4-2.3 4.6 1.8v3.3A1.5 1.5 0 0 1 18.5 20 15 15 0 0 1 4 5.5 1.5 1.5 0 0 1 5.5 4z" />,
  pesan: <path d="M4 5h16v11H9.5L4 20z" />,
  salin: (
    <>
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" />
      <path d="M15.5 8.5V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9.5a1 1 0 0 0 1 1h3.5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  bulan: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  petir: <path d="M13 3L5.5 13.5H11L10 21l8-11h-6z" />,
  wajah: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5c1 1.2 2.1 1.8 3.5 1.8s2.5-.6 3.5-1.8" />
      <path d="M9 9.6h.01M15 9.6h.01" strokeWidth="2.4" />
    </>
  ),
  layar: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.2" />
      <path d="M11 17.5h2" />
    </>
  ),
  orang: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0" />
      <path d="M16 4.9a3.2 3.2 0 0 1 0 6.2M21 20a6 6 0 0 0-3.8-5.6" />
    </>
  ),
  peringatan: (
    <>
      <path d="M12 3.5l9.5 16.5h-19z" />
      <path d="M12 10v4.5M12 17.2h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8h.01" />
    </>
  ),
  jam: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  putar: <path d="M8 5.5v13l10.5-6.5z" />,
  jeda: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  berhenti: <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />,
  keluar: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4l-8.5 8.5" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </>
  ),
  ulang: (
    <>
      <path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L20 9.5" />
      <path d="M20 4.5v5h-5" />
      <path d="M19.5 12a7.5 7.5 0 0 1-13 5.1L4 14.5" />
      <path d="M4 19.5v-5h5" />
    </>
  ),
  kiri: <path d="M14.5 6l-6 6 6 6" />,
  kanan: <path d="M9.5 6l6 6-6 6" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, className, label }: { name: IconName; size?: number; className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? 'img' : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="#12354F" />
      <path d="M4.5 12a16 16 0 0 1 23 0" fill="none" stroke="#9FE7D6" strokeOpacity=".38" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 15.4a11 11 0 0 1 16 0" fill="none" stroke="#9FE7D6" strokeOpacity=".68" strokeWidth="2" strokeLinecap="round" />
      <path d="M11.6 18.7a6 6 0 0 1 8.8 0" fill="none" stroke="#9FE7D6" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="23" r="2.6" fill="#FFB84D" />
    </svg>
  );
}

/** Wajah suasana hati 1..5 untuk check-in. */
export function MoodFace({ value, size = 34 }: { value: number; size?: number }) {
  const curve = (value - 3) * 2.2; // negatif = sedih, positif = senang
  const mouthY = 21 - curve * 0.35;
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true" focusable="false">
      <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="13" cy="15" r="1.6" fill="currentColor" />
      <circle cx="23" cy="15" r="1.6" fill="currentColor" />
      <path
        d={`M11.5 ${mouthY} Q18 ${mouthY + curve} 24.5 ${mouthY}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
