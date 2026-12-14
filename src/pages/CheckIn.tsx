import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { Icon, MoodFace } from '../components/Icon';
import { Button, HelpBanner, PageHeader, Segmented, Toggle } from '../components/ui';
import { useStore } from '../lib/store';
import { pressureOf, taskLoad, ZONES, zoneOf } from '../lib/scoring';
import { detectCrisis } from '../lib/safety';
import { formatLong, formatNumber, uid } from '../lib/date';
import { go } from '../lib/router';
import type { Social } from '../lib/types';

const ENERGY = [
  { value: 1, label: 'Habis' },
  { value: 2, label: 'Lemas' },
  { value: 3, label: 'Cukup' },
  { value: 4, label: 'Segar' },
  { value: 5, label: 'Penuh' },
];
const MOOD_LABEL = ['Sangat berat', 'Kurang baik', 'Biasa', 'Baik', 'Sangat baik'];
const LOAD = [
  { value: 1, label: 'Ringan' },
  { value: 2, label: 'Santai' },
  { value: 3, label: 'Sedang' },
  { value: 4, label: 'Berat' },
  { value: 5, label: 'Kewa\u00adlahan' },
];
const SOCIAL: { value: Social; label: string }[] = [
  { value: 'ya', label: 'Ya, ada' },
  { value: 'sebentar', label: 'Sebentar' },
  { value: 'tidak', label: 'Tidak sama sekali' },
];

export function CheckIn() {
  const { state, dispatch, today, toast } = useStore();
  const existing = state.checkins.find((c) => c.date === today);

  const [energy, setEnergy] = useState<number | null>(existing?.energy ?? null);
  const [mood, setMood] = useState<number | null>(existing?.mood ?? null);
  const [sleep, setSleep] = useState<number>(existing?.sleep ?? 7);
  const [screen, setScreen] = useState<number>(existing?.screen ?? 3);
  const [load, setLoad] = useState<number | null>(existing?.load ?? null);
  const [social, setSocial] = useState<Social | null>(existing?.social ?? null);
  const [moved, setMoved] = useState<boolean>(existing?.moved ?? false);
  const [note, setNote] = useState<string>(existing?.note ?? '');

  const taskRisk = useMemo(() => taskLoad(state.tasks, today).risk, [state.tasks, today]);
  const complete = energy != null && mood != null && load != null && social != null;
  const preview = complete ? pressureOf({ energy, mood, sleep, screen, load, social, moved }, taskRisk) : null;
  const crisis = detectCrisis(note);
  const missing = [energy == null && 'energi', mood == null && 'suasana hati', load == null && 'beban kuliah', social == null && 'koneksi sosial'].filter(Boolean) as string[];

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (energy == null || mood == null || load == null || social == null) return;
    const input = { energy, mood, sleep, screen, load, social, moved };
    dispatch({
      type: 'checkin/save',
      checkin: { id: existing?.id ?? uid(), date: today, ...input, note: note.trim().slice(0, 280), taskRisk, pressure: pressureOf(input, taskRisk) },
    });
    toast(existing ? 'Check-in diperbarui' : 'Check-in tersimpan');
    go('/radar');
  };

  return (
    <div className="page page-narrow">
      <PageHeader title={existing ? 'Ubah check-in hari ini' : 'Check-in hari ini'} lead={`${formatLong(today)}. Jawab sesuai yang kamu rasakan, tidak ada jawaban yang salah.`} />

      <form className="checkin" onSubmit={save}>
        <Segmented label="Seberapa bertenaga kamu hari ini?" name="energy" value={energy} onChange={setEnergy} options={ENERGY} columns={5} />

        <Segmented
          label="Bagaimana suasana hatimu?"
          name="mood"
          value={mood}
          onChange={setMood}
          columns={5}
          options={[1, 2, 3, 4, 5].map((v) => ({
            value: v,
            aria: MOOD_LABEL[v - 1],
            label: (
              <span className="mood-opt">
                <MoodFace value={v} />
                <span className="mood-label">{MOOD_LABEL[v - 1]}</span>
              </span>
            ),
          }))}
        />

        <div className="range-field">
          <label className="field-label" htmlFor="sleep">
            Berapa jam kamu tidur semalam?
          </label>
          <div className="range-row">
            <input
              id="sleep"
              type="range"
              min={0}
              max={12}
              step={0.5}
              value={sleep}
              onChange={(e) => setSleep(Number(e.target.value))}
              aria-valuetext={`${formatNumber(sleep, 1)} jam`}
              style={{ '--fill': `${(sleep / 12) * 100}%` } as CSSProperties}
            />
            <output htmlFor="sleep" className={`range-out${sleep < 6 ? ' is-warn' : ''}`}>
              {formatNumber(sleep, 1)} jam
            </output>
          </div>
          <p className="field-hint">Orang dewasa muda umumnya butuh tidur 7–9 jam.</p>
        </div>

        <div className="range-field">
          <label className="field-label" htmlFor="screen">
            Waktu layar untuk hiburan dan medsos hari ini
          </label>
          <div className="range-row">
            <input
              id="screen"
              type="range"
              min={0}
              max={12}
              step={0.5}
              value={screen}
              onChange={(e) => setScreen(Number(e.target.value))}
              aria-valuetext={`${formatNumber(screen, 1)} jam`}
              style={{ '--fill': `${(screen / 12) * 100}%` } as CSSProperties}
            />
            <output htmlFor="screen" className={`range-out${screen >= 6 ? ' is-warn' : ''}`}>
              {formatNumber(screen, 1)} jam
            </output>
          </div>
          <p className="field-hint">Di luar belajar dan kerja. Lihat angka “Waktu layar” di pengaturan HP-mu kalau ragu.</p>
        </div>

        <Segmented
          label="Seberapa berat beban kuliah hari ini?"
          name="load"
          value={load}
          onChange={setLoad}
          options={LOAD}
          columns={5}
          describe={taskRisk != null ? 'Radar juga memperhitungkan kepadatan deadline dari Peta arus.' : undefined}
        />

        <Segmented label="Ada obrolan yang bermakna dengan seseorang hari ini?" name="social" value={social} onChange={setSocial} options={SOCIAL} columns={3} />

        <Toggle checked={moved} onChange={setMoved} label="Aku bergerak minimal 20 menit hari ini" hint="Jalan kaki, olahraga, bersepeda, atau aktivitas fisik lain." />

        <label className="field">
          <span className="field-label">Catatan singkat (opsional)</span>
          <textarea className="input textarea" value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} rows={3} placeholder="Apa yang paling terasa hari ini?" />
          <span className="field-hint">
            <Icon name="kunci" size={14} /> Catatan hanya disimpan di perangkat ini dan tidak pernah dikirim ke AI. {note.length}/280
          </span>
        </label>

        {crisis && (
          <div role="alert">
            <HelpBanner />
          </div>
        )}

        <div className="checkin-footer">
          <div className="checkin-preview" aria-live="polite">
            {preview != null ? (
              <>
                <span className="checkin-preview-label">Perkiraan tekanan hari ini</span>
                <span className="checkin-preview-value">
                  {preview}
                  <small>/100, {ZONES[zoneOf(preview)].name}</small>
                </span>
              </>
            ) : (
              <span className="checkin-preview-label">Lengkapi: {missing.join(', ')}</span>
            )}
          </div>
          <Button type="submit" size="lg" icon="cek" disabled={!complete}>
            {existing ? 'Simpan perubahan' : 'Simpan check-in'}
          </Button>
        </div>
      </form>
    </div>
  );
}
