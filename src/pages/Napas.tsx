import { useEffect, useRef, useState } from 'react';
import { Button, NavButton, PageHeader, Segmented, Toggle } from '../components/ui';
import { useStore } from '../lib/store';
import { bisaBersuara, mulaiLaut, type Laut } from '../lib/laut';

type PatternKey = 'kotak' | 'panjang';

interface Phase {
  label: string;
  sec: number;
  scale: number; // ukuran lingkaran di akhir fase
}

const PATTERNS: Record<PatternKey, { name: string; desc: string; phases: Phase[] }> = {
  kotak: {
    name: 'Napas kotak 4-4-4-4',
    desc: 'Tarik, tahan, embuskan, tahan, masing-masing 4 hitungan. Membantu fokus kembali saat panik menjelang deadline.',
    phases: [
      { label: 'Tarik napas', sec: 4, scale: 1 },
      { label: 'Tahan', sec: 4, scale: 1 },
      { label: 'Embuskan', sec: 4, scale: 0.55 },
      { label: 'Tahan', sec: 4, scale: 0.55 },
    ],
  },
  panjang: {
    name: 'Embus panjang 4-6',
    desc: 'Tarik 4 hitungan, embuskan pelan 6 hitungan. Embusan yang lebih panjang membantu tubuh beralih ke mode tenang.',
    phases: [
      { label: 'Tarik napas', sec: 4, scale: 1 },
      { label: 'Embuskan', sec: 6, scale: 0.55 },
    ],
  },
};

const DURATIONS = [
  { value: 60, label: '1 menit' },
  { value: 120, label: '2 menit' },
  { value: 180, label: '3 menit' },
];

export function Napas() {
  const { dispatch, today, toast } = useStore();
  const [pattern, setPattern] = useState<PatternKey>('kotak');
  const [duration, setDuration] = useState(60);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // ms
  const [finished, setFinished] = useState(false);
  const [sound, setSound] = useState(false);
  const logged = useRef(false);
  const laut = useRef<Laut | null>(null);

  const phases = PATTERNS[pattern].phases;
  const cycle = phases.reduce((s, p) => s + p.sec, 0) * 1000;
  const inCycle = elapsed % cycle;
  let acc = 0;
  let phaseIdx = 0;
  for (let i = 0; i < phases.length; i++) {
    if (inCycle < acc + phases[i].sec * 1000) {
      phaseIdx = i;
      break;
    }
    acc += phases[i].sec * 1000;
  }
  const phase = phases[phaseIdx];
  const phaseLeft = Math.ceil((acc + phase.sec * 1000 - inCycle) / 1000);
  const remaining = Math.max(0, Math.ceil((duration * 1000 - elapsed) / 1000));
  const started = elapsed > 0;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsed((e) => e + 100), 100);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && elapsed >= duration * 1000) {
      setRunning(false);
      setFinished(true);
      if (!logged.current) {
        logged.current = true;
        dispatch({ type: 'breath/log', log: { date: today, seconds: duration } });
        toast('Sesi napas selesai');
      }
    }
  }, [elapsed, duration, running, dispatch, today, toast]);

  // Suara hanya hidup selama latihan berjalan; jeda, selesai, atau pindah halaman mematikannya.
  useEffect(() => {
    if (!running || !sound) return;
    laut.current = mulaiLaut();
    return () => {
      laut.current?.berhenti();
      laut.current = null;
    };
  }, [running, sound]);

  // Ombak mendekat saat lingkaran membesar, menjauh saat mengecil.
  useEffect(() => {
    if (running && sound) laut.current?.ikutiNapas(phase.scale === 1, phase.sec);
  }, [running, sound, phase]);

  const reset = () => {
    setRunning(false);
    setElapsed(0);
    setFinished(false);
    logged.current = false;
  };

  const scale = !started ? 0.55 : phase.scale;
  const mm = Math.floor(remaining / 60);
  const ss = String(remaining % 60).padStart(2, '0');

  return (
    <div className="page page-narrow">
      <PageHeader title="Naik ke permukaan" lead="Latihan napas singkat untuk menurunkan tekanan sebelum lanjut belajar. Ikuti lingkaran: membesar saat menarik napas, mengecil saat mengembuskan." />

      {!started && (
        <div className="breath-setup">
          <Segmented
            label="Pola napas"
            name="pattern"
            value={pattern}
            onChange={(v) => setPattern(v)}
            columns={2}
            options={(Object.keys(PATTERNS) as PatternKey[]).map((k) => ({ value: k, label: PATTERNS[k].name }))}
            describe={PATTERNS[pattern].desc}
          />
          <Segmented label="Durasi" name="duration" value={duration} onChange={setDuration} options={DURATIONS} columns={3} />
        </div>
      )}

      {bisaBersuara() && !finished && (
        <Toggle checked={sound} onChange={setSound} label="Suara ombak" hint="Ombak mendekat saat kamu menarik napas dan menjauh saat mengembuskan. Dibuat langsung di perangkatmu." />
      )}

      <div className={`breath-stage${running ? ' is-running' : ''}`}>
        <div className="breath-bubbles" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} style={{ left: `${8 + i * 10.5}%`, animationDelay: `${(i * 0.9) % 5}s` }} />
          ))}
        </div>
        <div
          className="breath-circle"
          style={{ transform: `scale(${scale})`, transitionDuration: running ? `${phase.sec}s` : '0.6s' }}
          aria-hidden="true"
        />
        <div className="breath-text" aria-live="polite">
          {finished ? (
            <>
              <span className="breath-phase">Selesai</span>
              <span className="breath-count">Kamu sudah di permukaan</span>
            </>
          ) : started ? (
            <>
              <span className="breath-phase">{phase.label}</span>
              {/* Hitungan tidak dibacakan tiap detik supaya pembaca layar hanya menyebut pergantian fase. */}
              <span className="breath-count" aria-hidden="true">
                {phaseLeft}
              </span>
            </>
          ) : (
            <>
              <span className="breath-phase">Siap?</span>
              <span className="breath-count">Duduk nyaman, bahu turun</span>
            </>
          )}
        </div>
      </div>

      <p className="breath-timer" aria-label={`Sisa waktu ${mm} menit ${ss} detik`}>
        {mm}:{ss}
      </p>

      <div className="row row-center">
        {finished ? (
          <>
            <Button icon="ulang" onClick={reset}>
              Ulangi
            </Button>
            <NavButton to="/radar" variant="secondary" icon="radar">
              Kembali ke radar
            </NavButton>
          </>
        ) : running ? (
          <>
            <Button variant="secondary" icon="jeda" onClick={() => setRunning(false)}>
              Jeda
            </Button>
            <Button variant="quiet" icon="berhenti" onClick={reset}>
              Berhenti
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" icon="putar" onClick={() => setRunning(true)}>
              {started ? 'Lanjutkan' : 'Mulai'}
            </Button>
            {started && (
              <Button variant="quiet" icon="berhenti" onClick={reset}>
                Berhenti
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
