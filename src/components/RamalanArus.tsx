import { useMemo, useState, type CSSProperties } from 'react';
import { Icon } from './Icon';
import { SleepStrip, useWidth } from './charts';
import { useStore } from '../lib/store';
import { forecast, NO_SCENARIO, type ForecastPoint, type Scenario } from '../lib/forecast';
import { depthMeters, ZONES, ZONE_ORDER, zoneOf, type TrendPoint } from '../lib/scoring';
import { formatDayMonth, formatNumber, formatShort } from '../lib/date';
import '../styles/ramalan.css';

/* ------------------------------------------------------------------ */
/* Grafik: profil selam 14 hari + perkiraan 7 hari (garis putus-putus)  */
/* ------------------------------------------------------------------ */

function DiveForecastChart({ points, future }: { points: TrendPoint[]; future: ForecastPoint[] }) {
  const [ref, W] = useWidth<HTMLElement>(640);
  const H = W < 520 ? 210 : 250;
  const pad = { l: 30, r: 12, t: 22, b: 28 };
  const total = points.length + future.length;
  const todayIdx = points.length - 1;
  const step = W < 420 ? 4 : W < 720 ? 3 : 2;
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (i / Math.max(1, total - 1)) * pw;
  const y = (v: number) => pad.t + (v / 100) * ph;

  const segments: string[] = [];
  let cur = '';
  points.forEach((p, i) => {
    if (p.pressure == null) {
      if (cur) segments.push(cur);
      cur = '';
      return;
    }
    cur += `${cur ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.pressure).toFixed(1)}`;
  });
  if (cur) segments.push(cur);

  // Garis perkiraan dimulai dari check-in terakhir yang ada.
  let lastIdx = -1;
  points.forEach((p, i) => {
    if (p.pressure != null) lastIdx = i;
  });
  const start = lastIdx >= 0 ? `M${x(lastIdx).toFixed(1)},${y(points[lastIdx].pressure as number).toFixed(1)}` : '';
  const futurePath = future.reduce(
    (d, p, k) => `${d}${d ? 'L' : 'M'}${x(points.length + k).toFixed(1)},${y(p.pressure).toFixed(1)}`,
    start,
  );
  const peak = future.reduce((m, p) => (p.pressure > m.pressure ? p : m), future[0]);
  const peakIdx = points.length + future.indexOf(peak);
  const futureX = x(todayIdx) + (x(todayIdx + 1) - x(todayIdx)) / 2;
  const bandColors = ['var(--band-1)', 'var(--band-2)', 'var(--band-3)', 'var(--band-4)'];
  const labelAt = (i: number) => (i - todayIdx) % step === 0;

  return (
    <figure className="chart dive" ref={ref}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Profil tekanan 14 hari terakhir dan perkiraan 7 hari ke depan. Puncak perkiraan ${peak.pressure} pada ${formatShort(peak.date)}. Makin ke bawah makin tinggi tekanannya.`}
      >
        {ZONE_ORDER.map((z, i) => (
          <rect key={z} x={pad.l} y={y(i * 25)} width={pw} height={ph / 4} fill={bandColors[i]} />
        ))}
        <rect x={futureX} y={pad.t} width={W - pad.r - futureX} height={ph} className="dive-future-bg" />
        <text x={futureX + 6} y={pad.t - 7} className="dive-future-label">
          Perkiraan 7 hari
        </text>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="dive-grid" />
            <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" className="dive-axis">
              {v}
            </text>
          </g>
        ))}
        {segments.map((d, i) => (
          <path key={i} d={d} className="dive-line" />
        ))}
        {futurePath && <path d={futurePath} className="dive-future" />}
        {points.map((p, i) =>
          p.pressure == null ? null : (
            <circle key={p.date} cx={x(i)} cy={y(p.pressure)} r={i === lastIdx ? 5 : 3.2} className={p.pressure >= 75 ? 'dive-dot is-high' : 'dive-dot'}>
              <title>{`${formatShort(p.date)}: tekanan ${p.pressure}`}</title>
            </circle>
          ),
        )}
        {future.map((p, k) => (
          <circle key={p.date} cx={x(points.length + k)} cy={y(p.pressure)} r={p === peak ? 6 : 3.4} className={p === peak ? 'dive-dot is-future is-peak' : 'dive-dot is-future'}>
            <title>{`${formatShort(p.date)}: perkiraan tekanan ${p.pressure}`}</title>
          </circle>
        ))}
        <text x={x(peakIdx)} y={y(peak.pressure) + (peak.pressure > 80 ? -12 : 20)} textAnchor="middle" className="dive-peak-label">
          {peak.pressure}
        </text>
        {Array.from({ length: total }, (_, i) => {
          if (!labelAt(i)) return null;
          const date = i < points.length ? points[i].date : future[i - points.length].date;
          const last = i === total - 1;
          return (
            <text key={date} x={x(i)} y={H - 8} textAnchor={last ? 'end' : 'middle'} className={i === todayIdx ? 'dive-axis is-today' : 'dive-axis'}>
              {i === todayIdx ? 'Hari ini' : formatDayMonth(date)}
            </text>
          );
        })}
      </svg>
      <figcaption className="sr-only">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Tekanan</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.date}>
                <td>{formatShort(p.date)}</td>
                <td>{p.pressure ?? 'tidak ada check-in'}</td>
              </tr>
            ))}
            {future.map((p) => (
              <tr key={p.date}>
                <td>{formatShort(p.date)} (perkiraan)</td>
                <td>{p.pressure}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Panel ramalan + skenario "bagaimana jika"                            */
/* ------------------------------------------------------------------ */

function Slider({
  id,
  label,
  value,
  max,
  unit,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="range-field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="range-row">
        <input
          id={id}
          type="range"
          min={0}
          max={max}
          step={0.5}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-valuetext={`${formatNumber(value, 1)} ${unit}`}
          style={{ '--fill': `${pct}%` } as CSSProperties}
        />
        <output htmlFor={id} className="range-out">
          {value > 0 ? '+' : ''}
          {formatNumber(value, 1)} {unit}
        </output>
      </div>
    </div>
  );
}

export function RamalanArus({ points }: { points: TrendPoint[] }) {
  const { state, today } = useStore();
  const [sc, setSc] = useState<Scenario>(NO_SCENARIO);
  const base = useMemo(() => forecast(state, today, NO_SCENARIO), [state, today]);
  const fc = useMemo(() => forecast(state, today, sc), [state, today, sc]);
  const changed = sc.sleepPlus > 0 || sc.screenMinus > 0 || sc.workToday > 0;

  if (!base || !fc) {
    return (
      <div className="ramalan">
        <p className="strip-label">Jam tidur</p>
        <SleepStrip points={points} />
        <p className="ramalan-empty">
          <Icon name="info" size={16} /> Check-in minimal sekali dalam 7 hari terakhir untuk melihat ramalan arus 7 hari ke depan.
        </p>
      </div>
    );
  }

  const baseZone = ZONES[base.zone];
  const fcZone = ZONES[fc.zone];
  const deep = base.zone === 'gelap' || base.zone === 'palung';
  const delta = fc.peak.pressure - base.peak.pressure;
  const reasons = [
    base.peak.hours >= 1 ? `${formatNumber(base.peak.hours, 1)} jam tugas di hari itu` : '',
    base.sleep < 6 ? `tidur rata-rata ${formatNumber(base.sleep, 1)} jam` : '',
  ].filter(Boolean);

  return (
    <div className="ramalan">
      <DiveForecastChart points={points} future={fc.points} />
      <p className="strip-label">Jam tidur 14 hari terakhir</p>
      <SleepStrip points={points} />

      <div className={`ramalan-box${deep ? ' is-deep' : ''}`}>
        <p className="ramalan-headline">
          <Icon name={deep ? 'peringatan' : 'radar'} size={20} />
          <span>
            Kalau ritmemu seperti {base.basis > 1 ? `${base.basis} check-in terakhir` : 'check-in terakhir'}, tekananmu diperkirakan memuncak di{' '}
            <strong>
              {base.peak.pressure} ({baseZone.name})
            </strong>{' '}
            pada <strong>{formatShort(base.peak.date)}</strong>, sekitar {formatNumber(depthMeters(base.peak.pressure))} m
            {reasons.length ? `, terutama karena ${reasons.join(' dan ')}` : ''}.
          </span>
        </p>

        <p className="ramalan-sub">Coba geser skenario di bawah: apa yang berubah kalau kamu mengubah satu kebiasaan mulai hari ini?</p>
        <div className="ramalan-sliders">
          <Slider id="sc-tidur" label="Tidur lebih lama tiap malam" value={sc.sleepPlus} max={3} unit="jam" onChange={(v) => setSc({ ...sc, sleepPlus: v })} />
          <Slider id="sc-layar" label="Kurangi layar hiburan tiap hari" value={sc.screenMinus} max={4} unit="jam" onChange={(v) => setSc({ ...sc, screenMinus: v })} />
          <Slider
            id="sc-cicil"
            label={base.openHours > 0 ? 'Cicil tugas terdekat hari ini' : 'Cicil tugas hari ini (belum ada tugas di Peta arus)'}
            value={sc.workToday}
            max={Math.min(8, Math.floor(base.openHours * 2) / 2)}
            unit="jam"
            disabled={base.openHours <= 0}
            onChange={(v) => setSc({ ...sc, workToday: v })}
          />
        </div>

        <div className={`ramalan-result${changed ? (delta < 0 ? ' is-better' : delta > 0 ? ' is-worse' : '') : ''}`} aria-live="polite">
          {changed ? (
            <>
              <span className="ramalan-result-num">
                {base.peak.pressure} → {fc.peak.pressure}
              </span>
              <span>
                {delta < 0
                  ? `Puncak tekanan turun ${-delta} poin, ${fc.zone === base.zone ? `tetap di ${fcZone.name}` : `naik ke ${fcZone.name}`} (sekitar ${formatNumber(depthMeters(fc.peak.pressure))} m).`
                  : delta > 0
                    ? `Puncak tekanan naik ${delta} poin ke ${fcZone.name}.`
                    : 'Belum mengubah puncak tekanan. Coba kombinasikan dengan skenario lain.'}
              </span>
              <button type="button" className="ramalan-reset" onClick={() => setSc(NO_SCENARIO)}>
                Atur ulang
              </button>
            </>
          ) : (
            <span>Belum ada skenario. Garis putus-putus di grafik menunjukkan perkiraan kalau tidak ada yang berubah.</span>
          )}
        </div>

        <p className="ramalan-note">
          Perkiraan sederhana dari pola check-in dan tenggat di Peta arus, bukan kepastian. Cara hitungnya ada di halaman <a href="#/metodologi">Metodologi</a>.
          {zoneOf(fc.peak.pressure) === 'palung' ? ' Kalau terasa terlalu berat, kamu bisa menghubungi Healing119 di 119 ext 8.' : ''}
        </p>
      </div>
    </div>
  );
}
