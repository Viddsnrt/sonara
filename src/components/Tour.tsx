import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { useStore } from '../lib/store';
import { tour, useTourStep } from '../lib/tour';
import { go } from '../lib/router';
import '../styles/tour.css';

interface Step {
  route: string;
  selector: string;
  title: string;
  text: string;
}

/**
 * Langkah tur. Bila elemen sebuah langkah tidak ditemukan (misalnya fitur belum ada),
 * langkah itu dilewati otomatis, jadi daftar ini aman ditambah atau dikurangi.
 */
export const TOUR_STEPS: Step[] = [
  {
    route: '/radar',
    selector: '.depth-panel',
    title: 'Kedalamanmu',
    text: 'Skor pindai burnout dan check-in harian digabung, lalu dipetakan ke zona laut sungguhan. Makin dalam, makin gelap warna aplikasinya.',
  },
  {
    route: '/radar',
    selector: 'section[aria-labelledby="signals-title"]',
    title: 'Sinyal sonar',
    text: 'Peringatan dini dari pola yang sering tidak disadari: kurang tidur beruntun, tekanan naik, deadline menumpuk.',
  },
  {
    route: '/radar',
    selector: '.ramalan',
    title: 'Ramalan arus 7 hari',
    text: 'Garis putus-putus memperkirakan tekanan minggu depan. Geser skenario untuk melihat yang berubah kalau kamu tidur lebih lama atau mencicil tugas hari ini.',
  },
  {
    route: '/radar',
    selector: '.lifeline-card',
    title: 'Pesan dari dirimu sendiri',
    text: 'Saat zonamu turun, Sonara menampilkan pesan yang kamu tulis sendiri ketika sedang baik-baik saja, beserta orang yang bisa dihubungi.',
  },
  {
    route: '/naik',
    selector: '.ai-panel',
    title: 'Rencana naik',
    text: 'Tiga langkah kecil per hari, disusun AI hanya dari angka. Kamu bisa melihat persis data yang dikirim, dan aturan lokal mengambil alih bila AI tidak tersedia.',
  },
  {
    route: '/pelampung',
    selector: '.sos',
    title: 'Jalur bantuan',
    text: 'Saat ada tanda bahaya, Sonara mengarahkan ke Healing119 (119 ext 8) dan membantu mengirim pesan pertama ke orang terdekat.',
  },
  {
    route: '/data',
    selector: 'section[aria-labelledby="stored-title"]',
    title: 'Datamu tetap milikmu',
    text: 'Tanpa akun dan tanpa database server. Semua tersimpan di perangkat ini dan bisa diekspor atau dihapus kapan saja.',
  },
];

const STEP_MS = 8500;
const FIND_TIMEOUT_MS = 2500;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function TourOverlay() {
  const step = useTourStep();
  const { toast } = useStore();
  const [box, setBox] = useState<Box | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const elRef = useRef<Element | null>(null);

  const finish = useCallback(
    (message = 'Tur selesai. Data contoh tetap terbuka untuk kamu jelajahi.') => {
      tour.end();
      go('/radar');
      toast(message);
    },
    [toast],
  );

  const next = useCallback(() => {
    if (step == null) return;
    if (step >= TOUR_STEPS.length - 1) finish();
    else tour.goTo(step + 1);
  }, [step, finish]);

  const prev = useCallback(() => {
    if (step != null && step > 0) tour.goTo(step - 1);
  }, [step]);

  // Pindah halaman, tunggu elemen muncul, gulir ke sana. Lewati bila tidak ditemukan.
  useEffect(() => {
    if (step == null) return;
    const s = TOUR_STEPS[step];
    setReady(false);
    setBox(null);
    elRef.current = null;
    go(s.route);
    const started = Date.now();
    let cancelled = false;
    const find = () => {
      if (cancelled) return;
      const el = document.querySelector(s.selector);
      if (el) {
        elRef.current = el;
        // Taruh elemen tepat di bawah bilah atas, supaya judulnya terlihat dan kartu tur (di bawah layar) tidak menutupinya.
        const topbar = document.querySelector('.topbar')?.getBoundingClientRect().height ?? 0;
        window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - topbar - 20, behavior: reducedMotion() ? 'auto' : 'smooth' });
        setReady(true);
        return;
      }
      if (Date.now() - started > FIND_TIMEOUT_MS) {
        if (step >= TOUR_STEPS.length - 1) finish();
        else tour.goTo(step + 1);
        return;
      }
      window.setTimeout(find, 120);
    };
    const t = window.setTimeout(find, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [step, finish]);

  // Ikuti posisi elemen selama langkah berjalan (gulir, ubah ukuran, animasi).
  useEffect(() => {
    if (step == null || !ready) return;
    let raf = 0;
    const measure = () => {
      const el = elRef.current;
      if (!el || !el.isConnected) {
        const again = document.querySelector(TOUR_STEPS[step].selector);
        if (again) elRef.current = again;
        else return setBox(null);
      }
      const r = (elRef.current as Element).getBoundingClientRect();
      setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const loop = () => {
      measure();
      raf = window.requestAnimationFrame(loop);
    };
    loop();
    nextRef.current?.focus({ preventScroll: true });
    return () => window.cancelAnimationFrame(raf);
  }, [step, ready]);

  // Lanjut otomatis.
  useEffect(() => {
    if (step == null || !ready || paused) return;
    const t = window.setTimeout(next, STEP_MS);
    return () => window.clearTimeout(t);
  }, [step, ready, paused, next]);

  // Keyboard: Esc keluar, panah untuk pindah langkah.
  useEffect(() => {
    if (step == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish('Tur dihentikan');
      // Panah di dalam isian (misalnya penggeser skenario) dibiarkan untuk isian itu sendiri.
      if (e.target instanceof Element && e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, next, prev, finish]);

  if (step == null) return null;
  const s = TOUR_STEPS[step];
  const pad = 8;
  const top = box ? Math.max(4, box.top - pad) : 0;
  const bottom = box ? Math.min(window.innerHeight - 4, box.top + box.height + pad) : 0;

  return (
    <div className="tour" data-paused={paused || undefined}>
      {box && ready && (
        <div
          className="tour-spot"
          aria-hidden="true"
          style={{
            top,
            left: Math.max(4, box.left - pad),
            width: Math.min(window.innerWidth - 8, box.width + pad * 2),
            height: Math.max(0, bottom - top),
          }}
        />
      )}
      {!box && <div className="tour-dim" aria-hidden="true" />}
      <div className="tour-card" role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-text">
        <div className="tour-head">
          <p className="tour-count">
            Tur 60 detik, langkah {step + 1} dari {TOUR_STEPS.length}
          </p>
          <button type="button" className="icon-btn tour-close" onClick={() => finish('Tur dihentikan')} aria-label="Tutup tur">
            <Icon name="silang" size={18} />
          </button>
        </div>
        {/* aria-live: pembaca layar ikut membacakan langkah baru saat tur lanjut otomatis. */}
        <div className="tour-body" aria-live="polite">
          <h2 className="tour-title" id="tour-title">
            {s.title}
          </h2>
          <p className="tour-text" id="tour-text">
            {s.text}
          </p>
        </div>
        <div className="tour-progress" aria-hidden="true">
          <span key={`${step}-${ready}`} className={ready ? 'is-running' : ''} style={{ animationDuration: `${STEP_MS}ms` }} />
        </div>
        <div className="tour-actions">
          <button type="button" className="btn btn-quiet btn-sm" onClick={prev} disabled={step === 0}>
            <Icon name="kiri" size={16} />
            <span>Sebelumnya</span>
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setPaused(!paused)} aria-pressed={paused}>
            <Icon name={paused ? 'putar' : 'jeda'} size={16} />
            <span>{paused ? 'Lanjutkan' : 'Jeda'}</span>
          </button>
          <button ref={nextRef} type="button" className="btn btn-primary btn-sm" onClick={next}>
            <span>{step >= TOUR_STEPS.length - 1 ? 'Selesai' : 'Lanjut'}</span>
            <Icon name="kanan" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
