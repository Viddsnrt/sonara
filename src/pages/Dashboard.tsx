import { Icon } from '../components/Icon';
import { Button, Empty, HelpBanner, NavButton, PageHeader } from '../components/ui';
import { DepthGauge, RadarChart } from '../components/charts';
import { RamalanArus } from '../components/RamalanArus';
import { useStore } from '../lib/store';
import { computeStatus, currentDims, detectSignals, hasAnyData, trend, ZONES, type SignalLevel } from '../lib/scoring';
import { formatLong, formatNumber, relativeDay } from '../lib/date';
import { go } from '../lib/router';
import { LifelineSlot } from '../components/Lifeline';
import { TemuanPanel } from '../components/Temuan';

const LEVEL_LABEL: Record<SignalLevel, string> = { tinggi: 'Tinggi', waspada: 'Waspada', perhatian: 'Perhatian' };

export function Dashboard() {
  const { state, today, loadDemo, toast } = useStore();
  const name = state.profile.nama.trim();

  if (!hasAnyData(state)) {
    return (
      <div className="page">
        <PageHeader title={name ? `Halo, ${name}` : 'Radarmu'} lead={formatLong(today)} />
        <Empty icon="radar" title="Radar masih kosong" action={
          <div className="row">
            <NavButton to="/mulai" icon="radar">Mulai pindai awal</NavButton>
            <NavButton to="/checkin" variant="secondary" icon="pulse">Check-in hari ini</NavButton>
            <Button variant="quiet" onClick={() => { loadDemo(); toast('Data contoh dimuat'); }}>Lihat data contoh</Button>
          </div>
        }>
          Mulai dengan pindai awal 2 menit atau check-in 30 detik. Radarmu akan terisi dari situ.
        </Empty>
      </div>
    );
  }

  const status = computeStatus(state, today);
  const zone = ZONES[status.zone];
  const signals = detectSignals(state, today);
  const dims = currentDims(state.checkins, today);
  const points = trend(state.checkins, today, 14);
  const todays = state.checkins.find((c) => c.date === today);
  const plan = state.plan && state.plan.date === today ? state.plan : null;
  const planDone = plan ? plan.actions.filter((a) => a.done).length : 0;
  const showHelp = signals.some((s) => s.id === 'cbi_tak_sanggup') || status.zone === 'palung';

  return (
    <div className="page">
      <PageHeader title={name ? `Halo, ${name}` : 'Radarmu'} lead={formatLong(today)} />

      <section className="depth-panel" aria-labelledby="depth-title">
        <div className="depth-gauge-wrap">
          <DepthGauge score={status.score} />
        </div>
        <div className="depth-head">
          <p className="depth-kicker" id="depth-title">Kedalamanmu sekarang</p>
          <p className="depth-meters">{status.score == null ? '—' : `${formatNumber(status.meters)} m`}</p>
          <p className="depth-zone">
            {status.score == null ? 'Belum diukur' : `${zone.name}, skor ${status.score}/100`}
            <span className="depth-ocean">{status.score == null ? '' : zone.ocean}</span>
          </p>
        </div>
        <div className="depth-detail">
          <p className="depth-meaning">{status.score == null ? status.basis : zone.meaning}</p>
          <p className="depth-basis">
            <Icon name="info" size={14} /> {status.basis}
          </p>
          <dl className="depth-stats">
            <div>
              <dt>Tekanan 7 hari</dt>
              <dd>{status.pressure7 ?? '—'}</dd>
            </div>
            <div>
              <dt>Skor burnout</dt>
              <dd>{status.cbi ? status.cbi.total : '—'}</dd>
            </div>
            <div>
              <dt>Check-in 7 hari</dt>
              <dd>{status.checkins7}/7</dd>
            </div>
          </dl>
        </div>

        <div className="today">
          <button type="button" className={`today-item${todays ? ' is-done' : ''}`} onClick={() => go('/checkin')}>
            <Icon name={todays ? 'cek' : 'pulse'} />
            <span>
              <strong>{todays ? 'Check-in hari ini selesai' : 'Belum check-in hari ini'}</strong>
              <span>{todays ? `Tekanan ${todays.pressure}/100. Ketuk untuk mengubah.` : '30 detik untuk memperbarui radar'}</span>
            </span>
          </button>
          <button type="button" className={`today-item${plan && planDone === plan.actions.length ? ' is-done' : ''}`} onClick={() => go('/naik')}>
            <Icon name="naik" />
            <span>
              <strong>{plan ? `Rencana naik ${planDone}/${plan.actions.length}` : 'Rencana naik hari ini'}</strong>
              <span>{plan ? 'Langkah kecil hari ini' : 'Susun 3 langkah kecil untuk hari ini'}</span>
            </span>
          </button>
          <button type="button" className="today-item" onClick={() => go('/napas')}>
            <Icon name="napas" />
            <span>
              <strong>Napas 1 menit</strong>
              <span>Turunkan tekanan sebelum lanjut</span>
            </span>
          </button>
        </div>
      </section>

      {showHelp && <HelpBanner />}
      <LifelineSlot />

      <div className="dash-grid">
        <section className="panel" aria-labelledby="signals-title">
          <div className="panel-head">
            <h2 className="panel-title" id="signals-title">Sinyal sonar</h2>
            <span className="panel-meta">{signals.length ? `${signals.length} terdeteksi` : 'Tenang'}</span>
          </div>
          {signals.length === 0 ? (
            <p className="muted">Tidak ada sinyal peringatan saat ini. Ritmemu sedang terjaga, pertahankan.</p>
          ) : (
            <ul className="signals">
              {signals.map((s) => (
                <li key={s.id} className={`signal is-${s.level}`}>
                  <span className="signal-level">{LEVEL_LABEL[s.level]}</span>
                  <p className="signal-title">{s.title}</p>
                  <p className="signal-detail">{s.detail}</p>
                  <a className="signal-cta" href={`#${s.route}`}>
                    {s.cta}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="radar-title">
          <div className="panel-head">
            <h2 className="panel-title" id="radar-title">Radar 6 dimensi</h2>
            <span className="panel-meta">Rata-rata 3 check-in terakhir</span>
          </div>
          {dims ? (
            <>
              <RadarChart values={dims} />
              <p className="caption">Skala 0–100, makin jauh dari pusat makin baik. Titik jingga menandai dimensi yang paling butuh perhatian.</p>
            </>
          ) : (
            <Empty icon="pulse" title="Belum ada check-in minggu ini" action={<NavButton to="/checkin" icon="pulse">Check-in sekarang</NavButton>}>
              Radar 6 dimensi dibentuk dari check-in harianmu.
            </Empty>
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="dive-title">
        <div className="panel-head">
          <h2 className="panel-title" id="dive-title">Profil selam & ramalan arus</h2>
          <span className="panel-meta">Makin ke bawah, makin tinggi tekanannya</span>
        </div>
        <RamalanArus points={points} />
        {status.cbi && (
          <p className="caption">
            Pindai burnout terakhir {relativeDay(status.cbi.date, today)}.{' '}
            <a href="#/mulai">Pindai ulang</a> tiap 2 minggu agar radar tetap akurat.
          </p>
        )}
      </section>

      <TemuanPanel />
    </div>
  );
}
