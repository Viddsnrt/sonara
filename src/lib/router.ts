import { useEffect, useState } from 'react';

/**
 * Router berbasis hash (#/radar). Dipilih karena bekerja di hosting statis mana pun
 * tanpa konfigurasi rewrite, dan tidak butuh dependensi tambahan.
 */
function readHash(): string {
  const h = window.location.hash.replace(/^#/, '');
  if (!h.startsWith('/')) return '/';
  return h.split('?')[0] || '/';
}

export function useRoute(): string {
  const [path, setPath] = useState(readHash);
  useEffect(() => {
    const on = () => setPath(readHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}

export function go(path: string) {
  if (readHash() === path) {
    window.scrollTo({ top: 0 });
    return;
  }
  window.location.hash = path;
}
