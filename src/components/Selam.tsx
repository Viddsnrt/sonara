import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { depthMeters, ZONES, zoneOf } from '../lib/scoring';
import { formatNumber } from '../lib/date';
import '../styles/selam.css';

/** Pengguna yang meminta gerak dikurangi langsung melihat hasil, tanpa momen menyelam. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Lama turun: makin dalam hasilnya, makin lama turunnya (1,8–4 detik). */
export function diveDuration(score: number): number {
  return 1800 + (Math.min(100, Math.max(0, score)) / 100) * 2200;
}

const BUBBLES = [8, 19, 31, 44, 57, 68, 79, 90];

/**
 * Momen menyelam: sebelum hasil pindai muncul, layar turun dari permukaan
 * ke kedalaman hasil, melewati zona-zona laut. Bisa dilewati kapan saja.
 */
export function DiveDescent({ score, onDone }: { score: number; onDone: () => void }) {
  const [p, setP] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const total = diveDuration(score);
    let start = 0;
    let raf = 0;
    let hold = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / total);
      setP(easeInOut(t));
      if (t < 1) raf = requestAnimationFrame(tick);
      else hold = window.setTimeout(() => doneRef.current(), 650);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(hold);
    };
  }, [score]);

  useEffect(() => {
    skipRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') doneRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const now = score * p;
  const zone = ZONES[zoneOf(now)];
  const meters = depthMeters(now);
  // Air makin gelap mengikuti skor (0 = permukaan, 100 = palung).
  const style = { '--selam': `${(now / 100) * 100}%` } as CSSProperties;
  const gelap = now >= 30;

  return (
    <div className={`selam${gelap ? ' is-gelap' : ''}`} style={style}>
      <div className="selam-air" aria-hidden="true" />
      <div className="selam-gelembung" aria-hidden="true">
        {BUBBLES.map((x, i) => (
          <span key={x} style={{ left: `${x}%`, animationDelay: `${(i * 0.37) % 1.6}s` } as CSSProperties} />
        ))}
      </div>
      <div className="selam-isi">
        <p className="selam-kicker">Menyelam ke kedalamanmu</p>
        <p className="selam-meter" aria-hidden="true">
          {formatNumber(meters)}
          <span> m</span>
        </p>
        <p className="selam-zona" aria-hidden="true">
          {zone.name}
        </p>
        <p className="sr-only" role="status">
          Menghitung kedalamanmu.
        </p>
      </div>
      <button ref={skipRef} type="button" className="selam-lewati" onClick={() => doneRef.current()}>
        Lewati
      </button>
    </div>
  );
}
