import { useSyncExternalStore } from 'react';

/**
 * Status tur 60 detik, disimpan di luar state aplikasi supaya tidak ikut tersimpan
 * ke localStorage dan tetap bertahan saat halaman berganti.
 * null = tur tidak berjalan; angka = indeks langkah.
 */
let step: number | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export const tour = {
  start() {
    step = 0;
    emit();
  },
  goTo(n: number) {
    step = n;
    emit();
  },
  end() {
    step = null;
    emit();
  },
};

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useTourStep(): number | null {
  return useSyncExternalStore(subscribe, () => step, () => step);
}
