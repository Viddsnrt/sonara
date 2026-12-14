import { useEffect, useRef, useState } from 'react';
import type { DimKey } from '../lib/types';
import { DIMS, ZONES, ZONE_ORDER, DAILY_LIMIT_HOURS, type DayLoad, type TrendPoint } from '../lib/scoring';
import { formatDayMonth, formatNumber, formatShort, formatWeekdayNarrow, parseKey } from '../lib/date';

/** Lebar elemen sebenarnya, supaya teks grafik tetap berukuran asli di HP maupun laptop. */
export function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(Math.max(260, Math.round(el.getBoundingClientRect().width)));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/* ------------------------------------------------------------------ */
/* Radar 6 dimensi (gaya layar sonar)                                   */
/* ------------------------------------------------------------------ */

export function RadarChart({ values }: { values: Record<DimKey, number> }) {
  const W = 360;
  const H = 330;
  const cx = W / 2;
  const cy = H / 2 + 4;
  const R = 112;
  const n = DIMS.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, v: number) => {
    const r = (Math.max(4, v) / 100) * R;
    return [cx + r * Math.cos(angle(i)), cy + r * Math.sin(angle(i))] as const;
  };
  const poly = DIMS.map((d, i) => pt(i, values[d.key]).join(',')).join(' ');
  const summary = DIMS.map((d) => `${d.label} ${values[d.key]}`).join(', ');

  return (
    <figure className="chart radar">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Radar kondisi, skala 0 sampai 100 (makin besar makin baik): ${summary}`}>
        <defs>
          <radialGradient id="radar-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--radar-core)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--radar-core)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--glow)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--glow)" stopOpacity="0.32" />
          </linearGradient>
        </defs>
        <circle cx={cx} cy={cy} r={R} fill="url(#radar-bg)" />
        {[25, 50, 75, 100].map((r) => (
          <circle key={r} cx={cx} cy={cy} r={(r / 100) * R} className="radar-ring" />
        ))}
        {DIMS.map((_, i) => {
          const [x, y] = pt(i, 100);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} className="radar-spoke" />;
        })}
        <g className="radar-sweep" style={{ transformOrigin: `${cx}px ${cy}px` }}>
          <path d={`M${cx},${cy} L${cx + R},${cy} A${R},${R} 0 0,0 ${cx + R * Math.cos(-0.7)},${cy + R * Math.sin(-0.7)} Z`} fill="url(#sweep)" />
        </g>
        <polygon points={poly} className="radar-shape" />
        {DIMS.map((d, i) => {
          const [x, y] = pt(i, values[d.key]);
          const low = values[d.key] < 45;
          return <circle key={d.key} cx={x} cy={y} r={low ? 5 : 4} className={low ? 'radar-dot is-low' : 'radar-dot'} />;
        })}
        {DIMS.map((d, i) => {
          const a = angle(i);
          const lx = cx + (R + 30) * Math.cos(a);
          const ly = cy + (R + 26) * Math.sin(a);
          const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
          return (
            <text key={d.key} x={lx} y={ly} textAnchor={anchor} className="radar-label">
              <tspan x={lx} dy="-0.2em">
                {d.short}
              </tspan>
              <tspan x={lx} dy="1.25em" className={values[d.key] < 45 ? 'radar-value is-low' : 'radar-value'}>
                {values[d.key]}
              </tspan>
            </text>
          );
        })}
      </svg>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Pengukur kedalaman (kolom laut)                                      */
/* ------------------------------------------------------------------ */

export function DepthGauge({ score }: { score: number | null }) {
  const H = 300;
  const top = 14;
  const x0 = 64;
  const w = 46;
  const target = score == null ? 0 : (score / 100) * H;
  const [y, setY] = useState(0);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setY(target));
    return () => window.cancelAnimationFrame(id);
  }, [target]);

  const bandH = H / 4;
  const labels = ['0 m', '200 m', '1.000 m', '4.000 m', '11.000 m'];

  return (
    <svg className="depth-gauge" viewBox={`0 0 150 ${H + top * 2}`} role="img" aria-label={score == null ? 'Kedalaman belum diukur' : `Penanda kedalaman pada skor ${score} dari 100`}>
      <defs>
        <linearGradient id="gauge-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BDEBE1" />
          <stop offset="25%" stopColor="#6FB3C6" />
          <stop offset="50%" stopColor="#2C5F8A" />
          <stop offset="75%" stopColor="#152C58" />
          <stop offset="100%" stopColor="#070F26" />
        </linearGradient>
      </defs>
      <rect x={x0} y={top} width={w} height={H} rx="10" fill="url(#gauge-water)" />
      {ZONE_ORDER.map((z, i) => (
        <line key={z} x1={x0} x2={x0 + w} y1={top + i * bandH} y2={top + i * bandH} className="gauge-band-line" />
      ))}
      {labels.map((l, i) => (
        <text key={l} x={x0 - 8} y={top + i * bandH + 4} textAnchor="end" className="gauge-label">
          {l}
        </text>
      ))}
      {score != null && (
        <g className="gauge-marker" style={{ transform: `translateY(${y}px)` }}>
          <line x1={x0 - 4} x2={x0 + w + 8} y1={top} y2={top} className="gauge-marker-line" />
          <circle cx={x0 + w / 2} cy={top} r="7" className="gauge-marker-dot" />
          <circle cx={x0 + w / 2} cy={top} r="13" className="gauge-marker-halo" />
        </g>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Profil selam 14 hari: tekanan digambar ke bawah seperti grafik dive */
/* ------------------------------------------------------------------ */

export function DiveProfile({ points }: { points: TrendPoint[] }) {
  const [ref, W] = useWidth<HTMLElement>(640);
  const H = W < 520 ? 200 : 240;
  const pad = { l: 30, r: 10, t: 12, b: 28 };
  const labelStep = W < 420 ? 4 : W < 720 ? 3 : 2;
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length === 1 ? pw / 2 : (i / (points.length - 1)) * pw);
  const y = (v: number) => pad.t + (v / 100) * ph; // 0 di atas (permukaan), 100 di bawah (palung)

  // Garis terputus di hari tanpa check-in.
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

  const filled = points.filter((p) => p.pressure != null).length;
  const bandColors = ['var(--band-1)', 'var(--band-2)', 'var(--band-3)', 'var(--band-4)'];

  return (
    <figure className="chart dive" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Profil tekanan 14 hari terakhir, ${filled} hari tercatat. Makin ke bawah makin tinggi tekanannya.`}>
        {ZONE_ORDER.map((z, i) => (
          <rect key={z} x={pad.l} y={y(i * 25)} width={pw} height={ph / 4} fill={bandColors[i]} />
        ))}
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
        {points.map((p, i) =>
          p.pressure == null ? null : (
            <circle key={p.date} cx={x(i)} cy={y(p.pressure)} r={i === points.length - 1 ? 5 : 3.2} className={p.pressure >= 75 ? 'dive-dot is-high' : 'dive-dot'}>
              <title>{`${formatShort(p.date)}: tekanan ${p.pressure}`}</title>
            </circle>
          ),
        )}
        {points.map((p, i) =>
          (points.length - 1 - i) % labelStep === 0 ? (
            <text key={p.date} x={x(i)} y={H - 8} textAnchor={i === points.length - 1 ? 'end' : 'middle'} className="dive-axis">
              {i === points.length - 1 ? 'Hari ini' : formatDayMonth(p.date)}
            </text>
          ) : null,
        )}
      </svg>
      <figcaption className="sr-only">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Tekanan</th>
              <th>Tidur</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.date}>
                <td>{formatShort(p.date)}</td>
                <td>{p.pressure ?? 'tidak ada check-in'}</td>
                <td>{p.sleep == null ? '-' : `${p.sleep} jam`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

/** Strip jam tidur per hari di bawah profil selam. */
export function SleepStrip({ points }: { points: TrendPoint[] }) {
  return (
    <ol className="sleep-strip" aria-label="Jam tidur 14 hari terakhir">
      {points.map((p) => (
        <li key={p.date} className={p.sleep == null ? 'is-empty' : p.sleep < 6 ? 'is-short' : ''} title={`${formatShort(p.date)}: ${p.sleep == null ? 'tidak ada data' : `${formatNumber(p.sleep, 1)} jam`}`}>
          <span className="sleep-val">{p.sleep == null ? '·' : formatNumber(p.sleep, 1)}</span>
          <span className="sleep-day">{formatWeekdayNarrow(p.date)}</span>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Peta arus tugas: jam kerja per hari                                  */
/* ------------------------------------------------------------------ */

export function ArusChart({ days }: { days: DayLoad[] }) {
  const [ref, W] = useWidth<HTMLElement>(640);
  const H = W < 520 ? 200 : 230;
  const pad = { l: 30, r: 10, t: 22, b: 36 };
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;
  const maxH = Math.max(8, ...days.map((d) => d.hours));
  const bw = pw / days.length;
  const y = (h: number) => pad.t + ph - (h / maxH) * ph;
  const limitY = y(DAILY_LIMIT_HOURS);

  return (
    <figure className="chart arus-chart" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Perkiraan jam kerja tugas per hari untuk ${days.length} hari ke depan`}>
        {[0, 2, 4, 6, 8].filter((v) => v <= maxH).map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="dive-grid" />
            <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" className="dive-axis">
              {v}
            </text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={limitY} y2={limitY} className="arus-limit" />
        <text x={W - pad.r} y={limitY - 6} textAnchor="end" className="arus-limit-label">
          Batas sehat {DAILY_LIMIT_HOURS} jam
        </text>
        {days.map((d, i) => {
          const bx = pad.l + i * bw + bw * 0.18;
          const w = bw * 0.64;
          const h = Math.max(0, pad.t + ph - y(d.hours));
          const cls = d.hours > DAILY_LIMIT_HOURS ? 'arus-bar is-over' : d.hours > 3 ? 'arus-bar is-mid' : 'arus-bar';
          const date = parseKey(d.date);
          return (
            <g key={d.date}>
              {d.hours > 0 && <rect x={bx} y={y(d.hours)} width={w} height={h} rx="4" className={cls} />}
              {d.hours > 0 && (d.hours >= 1 || W >= 520) && (
                <text x={bx + w / 2} y={y(d.hours) - 5} textAnchor="middle" className="arus-val">
                  {formatNumber(d.hours, 1)}
                </text>
              )}
              <text x={bx + w / 2} y={H - 20} textAnchor="middle" className="dive-axis">
                {formatWeekdayNarrow(d.date)}
              </text>
              <text x={bx + w / 2} y={H - 6} textAnchor="middle" className={i === 0 ? 'dive-axis is-today' : 'dive-axis'}>
                {date.getDate()}
              </text>
              <title>{`${formatShort(d.date)}: ${formatNumber(d.hours, 1)} jam${d.tasks.length ? ` (${d.tasks.join(', ')})` : ''}`}</title>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function ZoneLegend() {
  return (
    <ul className="zone-legend">
      {ZONE_ORDER.map((z) => (
        <li key={z} data-zone-swatch={z}>
          <span className="zone-swatch" />
          <span>
            <strong>{ZONES[z].name}</strong> {ZONES[z].range[0]}–{ZONES[z].range[1] === 100 ? 100 : ZONES[z].range[1] - 1}
          </span>
        </li>
      ))}
    </ul>
  );
}
