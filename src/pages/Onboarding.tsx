import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon, Logo } from '../components/Icon';
import { Button, HelpBanner, NavButton } from '../components/ui';
import { DepthGauge } from '../components/charts';
import { DiveDescent, prefersReducedMotion } from '../components/Selam';
import { useStore } from '../lib/store';
import { CBI_CANT_GO_ON_INDEX, CBI_ITEMS, CBI_OPTIONS, scoreCbi } from '../lib/cbi';
import { depthMeters, ZONES, zoneOf } from '../lib/scoring';
import { formatNumber, uid } from '../lib/date';
import type { Assessment } from '../lib/types';

type Step = 'intro' | 'quiz' | 'hasil';

export function Onboarding() {
  const { state, dispatch, today, exitDemo } = useStore();
  const rescan = state.profile.onboarded && !state.demo;
  const [step, setStep] = useState<Step>(rescan ? 'quiz' : 'intro');
  const [nama, setNama] = useState(state.demo ? '' : state.profile.nama);
  const [prodi, setProdi] = useState(state.demo ? '' : state.profile.prodi);
  const [semester, setSemester] = useState<string>(state.profile.semester && !state.demo ? String(state.profile.semester) : '');
  const [agree, setAgree] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(() => Array(CBI_ITEMS.length).fill(null));
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Assessment | null>(null);
  const [diving, setDiving] = useState(false);
  const finishing = useRef(false);

  const startQuiz = (e: FormEvent) => {
    e.preventDefault();
    if (!agree) return;
    setStep('quiz');
  };

  const finish = useCallback(
    (final: number[]) => {
      const scores = scoreCbi(final);
      const a: Assessment = { id: uid(), date: today, answers: final, ...scores };
      if (state.demo) {
        // Mulai data sendiri: tinggalkan data contoh (data asli dipulihkan bila ada).
        exitDemo();
      }
      dispatch({
        type: 'profile',
        patch: rescan
          ? { onboarded: true }
          : {
              nama: nama.trim().slice(0, 40),
              prodi: prodi.trim().slice(0, 80),
              semester: semester ? Number(semester) : null,
              onboarded: true,
            },
      });
      dispatch({ type: 'assessment/add', assessment: a });
      setResult(a);
      setDiving(!prefersReducedMotion());
      setStep('hasil');
    },
    [dispatch, exitDemo, nama, prodi, rescan, semester, state.demo, today],
  );

  const choose = useCallback(
    (value: number) => {
      if (finishing.current) return;
      const next = [...answers];
      next[index] = value;
      setAnswers(next);
      if (index === CBI_ITEMS.length - 1) finishing.current = true;
      window.setTimeout(() => {
        if (index < CBI_ITEMS.length - 1) setIndex(index + 1);
        else finish(next.map((v) => v ?? 0));
      }, 160);
    },
    [answers, index, finish],
  );

  useEffect(() => {
    if (step !== 'quiz') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 5) choose(n - 1);
      if (e.key === 'ArrowLeft' && index > 0) setIndex(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, choose, index]);

  useEffect(() => {
    document.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [step, index, diving]);

  return (
    <div className="onboard">
      <header className="onboard-top">
        <a className="brand" href="#/beranda" aria-label="Sonara">
          <Logo size={30} />
          <span className="brand-name">Sonara</span>
        </a>
        {step !== 'hasil' && (
          <a className="onboard-exit" href={state.profile.onboarded ? '#/radar' : '#/beranda'}>
            Batal
          </a>
        )}
      </header>

      <main id="konten" className="onboard-main" tabIndex={-1}>
        {step === 'intro' && (
          <form className="onboard-card" onSubmit={startQuiz}>
            <h1 className="page-title" tabIndex={-1} data-autofocus>
              Sebelum menyelam
            </h1>
            <p className="page-lead">
              Pindai awal berisi 12 pertanyaan tentang rasa lelah yang kamu alami belakangan ini. Hasilnya menjadi titik awal radarmu.
            </p>

            <div className="form-grid">
              <label className="field">
                <span className="field-label">Nama panggilan (opsional)</span>
                <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} maxLength={40} autoComplete="nickname" placeholder="Misalnya: Dita" />
              </label>
              <label className="field">
                <span className="field-label">Program studi (opsional)</span>
                <input className="input" value={prodi} onChange={(e) => setProdi(e.target.value)} maxLength={80} placeholder="Misalnya: Sistem Informasi" />
              </label>
              <label className="field">
                <span className="field-label">Semester (opsional)</span>
                <select className="input" value={semester} onChange={(e) => setSemester(e.target.value)}>
                  <option value="">Pilih semester</option>
                  {Array.from({ length: 14 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      Semester {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="consent">
              <label className="check">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>
                  Aku paham Sonara membantu memantau tanda burnout, <strong>bukan alat diagnosis</strong>, dan tidak menggantikan psikolog atau dokter.
                </span>
              </label>
              <p className="field-hint">
                <Icon name="kunci" size={14} /> Jawabanmu hanya disimpan di perangkat ini.
              </p>
            </div>

            <Button type="submit" size="lg" icon="radar" disabled={!agree}>
              Mulai pindai
            </Button>
          </form>
        )}

        {step === 'quiz' && (
          <div className="onboard-card quiz">
            <div className="quiz-progress" role="progressbar" aria-valuemin={1} aria-valuemax={CBI_ITEMS.length} aria-valuenow={index + 1} aria-label="Kemajuan pindai">
              <span style={{ width: `${((index + 1) / CBI_ITEMS.length) * 100}%` }} />
            </div>
            <p className="quiz-meta">
              Pertanyaan {index + 1} dari {CBI_ITEMS.length}, tentang {CBI_ITEMS[index].dim === 'personal' ? 'rasa lelah secara umum' : 'rasa lelah karena kuliah'} dalam beberapa minggu terakhir
            </p>
            <h1 className="quiz-question" tabIndex={-1} data-autofocus key={CBI_ITEMS[index].id}>
              {CBI_ITEMS[index].text}
            </h1>
            <div className="quiz-options" role="group" aria-label="Pilihan jawaban">
              {CBI_OPTIONS.map((o, i) => (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={answers[index] === o.value}
                  className={`quiz-option${answers[index] === o.value ? ' is-on' : ''}`}
                  onClick={() => choose(o.value)}
                >
                  <span className="quiz-key" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span>{o.label}</span>
                </button>
              ))}
            </div>
            <div className="quiz-nav">
              <Button variant="quiet" icon="kiri" size="sm" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}>
                Sebelumnya
              </Button>
              <span className="quiz-hint">Tekan angka 1–5 di keyboard untuk menjawab cepat</span>
            </div>
          </div>
        )}

        {step === 'hasil' && result && (diving ? <DiveDescent score={result.total} onDone={() => setDiving(false)} /> : <Result result={result} arrived />)}
      </main>
    </div>
  );
}

function Result({ result, arrived = false }: { result: Assessment; arrived?: boolean }) {
  const zone = ZONES[zoneOf(result.total)];
  const meters = depthMeters(result.total);
  const needsHelp = result.answers[CBI_CANT_GO_ON_INDEX] >= 3 || result.total >= 75;

  return (
    <div className={`onboard-card result${arrived ? ' is-tiba' : ''}`}>
      <div className="result-grid">
        <DepthGauge score={result.total} />
        <div>
          <p className="result-kicker">Hasil pindai burnout</p>
          <h1 className="result-depth" tabIndex={-1} data-autofocus>
            {formatNumber(meters)} m
          </h1>
          <p className="result-zone">
            {zone.name}, skor {result.total}/100
          </p>
          <p className="result-meaning">{zone.meaning}</p>
          <dl className="result-sub">
            <div>
              <dt>Burnout pribadi</dt>
              <dd>
                <span className="meter">
                  <span style={{ width: `${result.personal}%` }} />
                </span>
                {result.personal}
              </dd>
            </div>
            <div>
              <dt>Burnout karena kuliah</dt>
              <dd>
                <span className="meter">
                  <span style={{ width: `${result.study}%` }} />
                </span>
                {result.study}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {needsHelp && <HelpBanner />}

      <div className="result-next">
        <p className="result-next-title">Langkah berikutnya</p>
        <p className="page-lead">Skor ini adalah titik awal. Check-in harian 30 detik akan membuat radarmu bergerak mengikuti hari-harimu.</p>
        <div className="row">
          <NavButton to="/checkin" size="lg" icon="pulse">
            Check-in pertama
          </NavButton>
          <NavButton to="/radar" size="lg" variant="secondary" icon="radar">
            Lihat radar
          </NavButton>
        </div>
      </div>
    </div>
  );
}
