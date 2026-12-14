import type { CSSProperties } from 'react';
import { NavButton } from './ui';
import { useStore } from '../lib/store';
import { rencanaIkutTemuan } from '../lib/plan';
import { MIN_CHECKINS, temukanPola, type Temuan } from '../lib/temuan';
import type { Plan } from '../lib/types';
import '../styles/temuan.css';

function Batang({ label, n, nilai, utama }: { label: string; n: number; nilai: number; utama?: boolean }) {
  return (
    <div className={`temuan-bar${utama ? ' is-utama' : ''}`}>
      <span className="temuan-bar-label">
        {label} <span className="temuan-bar-n">({n} hari)</span>
      </span>
      <span className="temuan-bar-track" aria-hidden="true">
        <span style={{ '--isi': `${nilai}%` } as CSSProperties} />
      </span>
      <span className="temuan-bar-nilai">{nilai}</span>
    </div>
  );
}

function ItemTemuan({ t }: { t: Temuan }) {
  return (
    <li className="temuan-item">
      <p className="temuan-kalimat">
        Di hari kamu <strong>{t.kondisi}</strong>, energi dan suasana hatimu rata-rata <strong>{t.selisih} poin lebih baik</strong>.
      </p>
      <Batang label={t.labelYa} n={t.nYa} nilai={t.rasaYa} utama />
      <Batang label={t.labelTidak} n={t.nTidak} nilai={t.rasaTidak} />
    </li>
  );
}

/** Kartu "Temuan dari kedalamanmu" di Radar. */
export function TemuanPanel() {
  const { state, today } = useStore();
  const hasil = temukanPola(state, today);
  const sudahCheckin = state.checkins.some((c) => c.date === today);

  return (
    <section className="panel temuan" aria-labelledby="temuan-title">
      <div className="panel-head">
        <h2 className="panel-title" id="temuan-title">
          Temuan dari kedalamanmu
        </h2>
        <span className="panel-meta">Pola dari check-in milikmu sendiri</span>
      </div>

      {!hasil.cukup ? (
        <div className="temuan-kosong">
          <p className="muted">
            Sonara akan mencari kebiasaan apa yang paling terasa membantumu, misalnya tidur cukup atau ngobrol dengan teman. Polanya mulai dicari setelah {MIN_CHECKINS} check-in.
          </p>
          <div className="temuan-progres">
            <span className="temuan-bar-track" role="progressbar" aria-valuemin={0} aria-valuemax={MIN_CHECKINS} aria-valuenow={hasil.jumlah} aria-label="Check-in terkumpul">
              <span style={{ '--isi': `${(hasil.jumlah / MIN_CHECKINS) * 100}%` } as CSSProperties} />
            </span>
            <span className="temuan-bar-nilai">
              {hasil.jumlah}/{MIN_CHECKINS}
            </span>
          </div>
          {!sudahCheckin && (
            <NavButton to="/checkin" icon="pulse" variant="secondary">
              Check-in hari ini
            </NavButton>
          )}
        </div>
      ) : hasil.temuan.length === 0 ? (
        <p className="muted">
          Dari {hasil.jumlah} check-in, belum ada kebiasaan yang bedanya cukup jelas. Teruskan check-in, karena pola biasanya mulai terlihat setelah 2–3 minggu.
        </p>
      ) : (
        <>
          <ol className="temuan-list">
            {hasil.temuan.map((t) => (
              <ItemTemuan key={t.key} t={t} />
            ))}
          </ol>
          <p className="caption">
            Skala 0–100 dari energi dan suasana hati yang kamu isi. Ini pola dari {hasil.jumlah} check-in di perangkatmu, bukan bukti sebab-akibat.{' '}
            <a href="#/metodologi">Cara menghitungnya</a>
          </p>
        </>
      )}
    </section>
  );
}

/** Satu baris di Rencana naik: kebiasaan yang paling terasa membantu menurut data pengguna. */
export function TemuanTeratas({ plan }: { plan: Plan }) {
  const { state, today } = useStore();
  const top = temukanPola(state, today).temuan[0];
  if (!top) return null;
  return (
    <p className="temuan-teratas">
      <strong>Dari datamu sendiri:</strong> di hari kamu {top.kondisi}, energi dan suasana hatimu rata-rata {top.selisih} poin lebih baik.
      {rencanaIkutTemuan(plan, top) ? ' Langkah yang mendukung kebiasaan itu ditaruh paling atas.' : ' Coba sisipkan kebiasaan itu di sela langkah hari ini.'}
    </p>
  );
}
