import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Button, HelpBanner, NavButton, PageHeader, Toggle } from '../components/ui';
import { useStore } from '../lib/store';
import { buildLocalPlan } from '../lib/plan';
import { buildAiPayload, checkAi, requestAiPlan, type AiAvailability } from '../lib/ai';
import { computeStatus, detectSignals, DIM_LABEL } from '../lib/scoring';
import { TemuanTeratas } from '../components/Temuan';

export function Naik() {
  const { state, dispatch, today, toast } = useStore();
  const [ai, setAi] = useState<AiAvailability>('cek');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let alive = true;
    checkAi().then((r) => alive && setAi(r));
    return () => {
      alive = false;
    };
  }, []);

  const plan = state.plan && state.plan.date === today ? state.plan : null;
  const payload = useMemo(() => buildAiPayload(state, today), [state, today]);
  const status = computeStatus(state, today);
  const signals = detectSignals(state, today);
  const showHelp = status.zone === 'palung' || signals.some((s) => s.id === 'cbi_tak_sanggup');
  const useAi = state.profile.aiConsent && ai === 'tersedia';
  const doneCount = plan ? plan.actions.filter((a) => a.done).length : 0;

  const compose = async () => {
    setBusy(true);
    setNotice('');
    try {
      if (useAi) {
        try {
          const p = await requestAiPlan(payload, today);
          dispatch({ type: 'plan/set', plan: p });
          toast('Rencana disusun dengan AI');
          return;
        } catch {
          setNotice('AI sedang tidak bisa dihubungi, jadi rencana disusun dengan aturan Sonara. Kamu tetap bisa memakainya seperti biasa.');
        }
      }
      dispatch({ type: 'plan/set', plan: buildLocalPlan(state, today) });
      if (!useAi) toast('Rencana hari ini siap');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page page-narrow">
      <PageHeader title="Rencana naik" lead="Tiga langkah kecil untuk hari ini, disusun dari kondisi radarmu. Kecil itu disengaja: langkah yang ringan lebih mungkin benar-benar dilakukan." />

      {showHelp && <HelpBanner compact />}

      <section className="panel ai-panel" aria-label="Pengaturan AI">
        <Toggle
          checked={state.profile.aiConsent}
          onChange={(v) => dispatch({ type: 'profile', patch: { aiConsent: v } })}
          disabled={ai === 'tidak'}
          label="Susun dengan AI (Gemini)"
          hint={
            ai === 'tidak'
              ? 'AI belum aktif di server ini. Rencana tetap disusun dengan aturan Sonara.'
              : ai === 'cek'
                ? 'Memeriksa ketersediaan AI…'
                : 'Hanya angka ringkasan dan kode sinyal yang dikirim. Nama, catatan, dan judul tugasmu tidak pernah dikirim.'
          }
        />
        <details className="payload">
          <summary>Lihat persis data yang akan dikirim ke AI</summary>
          <pre>{JSON.stringify(payload, null, 2)}</pre>
        </details>
      </section>

      <div className="row">
        <Button size="lg" icon={useAi ? 'kilau' : 'naik'} onClick={compose} disabled={busy} aria-busy={busy}>
          {busy ? 'Menyusun rencana…' : plan ? 'Susun ulang rencana' : 'Susun rencana hari ini'}
        </Button>
        <NavButton to="/napas" variant="secondary" size="lg" icon="napas">
          Napas 1 menit
        </NavButton>
      </div>

      {notice && (
        <p className="notice" role="status">
          <Icon name="info" size={18} />
          {notice}
        </p>
      )}

      {plan ? (
        <section className="plan" aria-labelledby="plan-title" aria-busy={busy}>
          <div className="plan-head">
            <h2 className="panel-title" id="plan-title">
              Rencana hari ini
            </h2>
            <span className={`source-badge is-${plan.source}`}>
              <Icon name={plan.source === 'ai' ? 'kilau' : 'radar'} size={14} />
              {plan.source === 'ai' ? 'Disusun AI dari angka radarmu' : 'Disusun dari aturan Sonara'}
            </span>
          </div>
          <p className="plan-summary">{plan.summary}</p>
          <TemuanTeratas plan={plan} />
          {plan.triggers.length > 0 && (
            <ul className="chips" aria-label="Yang terdeteksi radar">
              {plan.triggers.map((t) => (
                <li key={t} className="chip">
                  {t}
                </li>
              ))}
            </ul>
          )}
          <ol className="actions">
            {plan.actions.map((a) => (
              <li key={a.id} className={`action${a.done ? ' is-done' : ''}`}>
                <label className="action-label">
                  <input type="checkbox" checked={a.done} onChange={() => dispatch({ type: 'plan/toggle', id: a.id })} />
                  <span className="action-box" aria-hidden="true">
                    <Icon name="cek" size={16} />
                  </span>
                  <span className="action-text">
                    <span className="action-title">{a.title}</span>
                    <span className="action-detail">{a.detail}</span>
                    <span className="action-meta">
                      {DIM_LABEL[a.dim]}, sekitar {a.minutes} menit
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ol>
          <p className="plan-message">
            {doneCount === plan.actions.length ? 'Semua langkah selesai. Hari ini kamu naik sedikit lebih dekat ke permukaan.' : plan.message}
          </p>
        </section>
      ) : (
        <p className="muted plan-empty">
          Belum ada rencana untuk hari ini. {state.checkins.some((c) => c.date === today) ? '' : 'Check-in dulu supaya rencananya sesuai kondisimu hari ini. '}
        </p>
      )}
    </div>
  );
}
