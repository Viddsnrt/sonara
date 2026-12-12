import { useMemo, useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { Button, Empty, PageHeader } from '../components/ui';
import { ArusChart } from '../components/charts';
import { useStore } from '../lib/store';
import { DAILY_LIMIT_HOURS, taskLoad } from '../lib/scoring';
import { addDays, diffDays, formatNumber, formatShort, relativeDay, uid } from '../lib/date';

export function Arus() {
  const { state, dispatch, today, toast } = useStore();
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [due, setDue] = useState(() => addDays(today, 3));
  const [hours, setHours] = useState('3');
  const [error, setError] = useState('');

  const load = useMemo(() => taskLoad(state.tasks, today), [state.tasks, today]);
  const open = state.tasks.filter((t) => !t.done).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  const done = state.tasks.filter((t) => t.done).sort((a, b) => (a.due < b.due ? 1 : -1));

  const add = (e: FormEvent) => {
    e.preventDefault();
    const h = Number(hours.replace(',', '.'));
    if (!title.trim()) return setError('Isi nama tugasnya dulu.');
    if (!due) return setError('Pilih tanggal tenggatnya.');
    if (!Number.isFinite(h) || h <= 0 || h > 100) return setError('Estimasi jam harus antara 0,5 dan 100.');
    dispatch({
      type: 'task/add',
      task: { id: uid(), title: title.trim().slice(0, 80), course: course.trim().slice(0, 60), due, hours: Math.round(h * 2) / 2 || 0.5, done: false, createdAt: today },
    });
    setTitle('');
    setHours('3');
    setError('');
    toast('Tugas ditambahkan ke peta arus');
  };

  const nearest = open[0];
  const todayHours = load.days[0]?.hours ?? 0;

  return (
    <div className="page">
      <PageHeader
        title="Peta arus"
        lead="Masukkan tugas dan perkiraan waktunya. Sonara menyebar jam kerja sampai tenggat, supaya kamu melihat hari mana yang arusnya paling deras sebelum terseret."
      />

      <div className="arus-layout">
        <section className="panel" aria-labelledby="add-title">
          <h2 className="panel-title" id="add-title">
            Tambah tugas
          </h2>
          <form className="task-form" onSubmit={add} noValidate>
            <label className="field">
              <span className="field-label">Nama tugas</span>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Misalnya: Laporan praktikum 5" required />
            </label>
            <label className="field">
              <span className="field-label">Mata kuliah (opsional)</span>
              <input className="input" value={course} onChange={(e) => setCourse(e.target.value)} maxLength={60} placeholder="Misalnya: Basis Data" />
            </label>
            <div className="form-2">
              <label className="field">
                <span className="field-label">Tenggat</span>
                <input className="input" type="date" value={due} min={addDays(today, -30)} onChange={(e) => setDue(e.target.value)} required />
              </label>
              <label className="field">
                <span className="field-label">Perkiraan jam kerja</span>
                <input className="input" type="number" inputMode="decimal" min={0.5} max={100} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} required />
              </label>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" icon="plus">
              Tambah ke peta
            </Button>
          </form>
        </section>

        <section className="panel arus-summary" aria-labelledby="sum-title">
          <h2 className="panel-title" id="sum-title">
            Arus 7 hari ke depan
          </h2>
          {load.open === 0 ? (
            <p className="muted">Belum ada tugas terbuka. Arusmu tenang, atau tugasnya belum dicatat.</p>
          ) : (
            <>
              <dl className="arus-stats">
                <div>
                  <dt>Total jam kerja</dt>
                  <dd>{formatNumber(load.next7Hours, 1)} jam</dd>
                </div>
                <div>
                  <dt>Hari terberat</dt>
                  <dd className={load.maxDaily > DAILY_LIMIT_HOURS ? 'is-warn' : ''}>
                    {load.peak ? `${formatShort(load.peak.date)}, ${formatNumber(load.maxDaily, 1)} jam` : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Tenggat ≤ 3 hari</dt>
                  <dd className={load.dueIn3 >= 3 ? 'is-warn' : ''}>{load.dueIn3} tugas</dd>
                </div>
              </dl>
              <p className="arus-advice">
                <Icon name={load.maxDaily > DAILY_LIMIT_HOURS ? 'peringatan' : 'info'} size={18} />
                <span>
                  {load.maxDaily > DAILY_LIMIT_HOURS
                    ? `Arus melewati batas sehat ${DAILY_LIMIT_HOURS} jam per hari. Hari ini kamu butuh sekitar ${formatNumber(todayHours, 1)} jam untuk semua tugas, jadi mulai dari “${nearest?.title}” yang tenggatnya paling dekat. Kalau tenggatnya tidak masuk akal, minta kejelasan atau perpanjangan ke dosen sekarang, bukan di malam terakhir.`
                    : `Arus masih di bawah ${DAILY_LIMIT_HOURS} jam per hari. Pertahankan dengan mencicil sedikit setiap hari.`}
                </span>
              </p>
            </>
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="chart-title">
        <div className="panel-head">
          <h2 className="panel-title" id="chart-title">
            Jam kerja per hari, 14 hari
          </h2>
          <span className="panel-meta">Jam tugas disebar rata sampai tenggat</span>
        </div>
        <ArusChart days={load.days} />
      </section>

      <section className="panel" aria-labelledby="list-title">
        <div className="panel-head">
          <h2 className="panel-title" id="list-title">
            Tugas terbuka
          </h2>
          <span className="panel-meta">{open.length} tugas</span>
        </div>
        {open.length === 0 ? (
          <Empty icon="arus" title="Tidak ada tugas terbuka">
            Tambahkan tugas di atas untuk melihat peta arusmu.
          </Empty>
        ) : (
          <ul className="tasks">
            {open.map((t) => {
              const d = diffDays(today, t.due);
              return (
                <li key={t.id} className={`task${d < 0 ? ' is-overdue' : d <= 1 ? ' is-soon' : ''}`}>
                  <label className="task-check">
                    <input type="checkbox" checked={false} onChange={() => { dispatch({ type: 'task/toggle', id: t.id }); toast('Tugas ditandai selesai'); }} />
                    <span className="sr-only">Tandai “{t.title}” selesai</span>
                  </label>
                  <div className="task-body">
                    <p className="task-title">{t.title}</p>
                    <p className="task-meta">
                      {t.course && <span>{t.course}</span>}
                      <span>{d < 0 ? `lewat ${-d} hari` : relativeDay(t.due, today)}</span>
                      <span>{formatNumber(t.hours, 1)} jam</span>
                    </p>
                  </div>
                  <button type="button" className="icon-btn" aria-label={`Hapus “${t.title}”`} onClick={() => { dispatch({ type: 'task/remove', id: t.id }); toast('Tugas dihapus'); }}>
                    <Icon name="hapus" size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {done.length > 0 && (
          <details className="done-list">
            <summary>Selesai ({done.length})</summary>
            <ul className="tasks">
              {done.map((t) => (
                <li key={t.id} className="task is-done">
                  <label className="task-check">
                    <input type="checkbox" checked onChange={() => dispatch({ type: 'task/toggle', id: t.id })} />
                    <span className="sr-only">Batalkan selesai untuk “{t.title}”</span>
                  </label>
                  <div className="task-body">
                    <p className="task-title">{t.title}</p>
                    <p className="task-meta">{t.course && <span>{t.course}</span>}</p>
                  </div>
                  <button type="button" className="icon-btn" aria-label={`Hapus “${t.title}”`} onClick={() => dispatch({ type: 'task/remove', id: t.id })}>
                    <Icon name="hapus" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}
