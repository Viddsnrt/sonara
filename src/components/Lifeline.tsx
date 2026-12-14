import { useState, type FormEvent } from 'react';
import { Icon } from './Icon';
import { Button, ConfirmDialog } from './ui';
import { useStore } from '../lib/store';
import { computeStatus, detectSignals } from '../lib/scoring';
import { REACH_OUT_TEXT, waLink } from '../lib/lifeline';
import { relativeDay } from '../lib/date';
import type { Lifeline, LifelineContact } from '../lib/types';
import '../styles/lifeline.css';

/* ------------------------------------------------------------------ */
/* Kartu "pesan dari dirimu sendiri"                                    */
/* ------------------------------------------------------------------ */

function ContactButtons({ contacts }: { contacts: LifelineContact[] }) {
  if (!contacts.length) return null;
  return (
    <ul className="lifeline-contacts" aria-label="Orang yang bisa kamu hubungi">
      {contacts.map((c, i) => {
        const link = waLink(c.phone, REACH_OUT_TEXT);
        return (
          <li key={`${c.name}-${i}`}>
            {link ? (
              <a className="btn btn-secondary btn-sm" href={link} target="_blank" rel="noopener noreferrer">
                <Icon name="pesan" size={16} />
                <span>Hubungi {c.name}</span>
              </a>
            ) : (
              <span className="lifeline-person">
                <Icon name="orang" size={16} />
                {c.name}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function LifelineCard({ lifeline, today, showEdit = true }: { lifeline: Lifeline; today: string; showEdit?: boolean }) {
  return (
    <aside className="lifeline-card" aria-labelledby="lifeline-title">
      <p className="lifeline-kicker" id="lifeline-title">
        <Icon name="pelampung" size={18} />
        Pesan dari dirimu sendiri, ditulis {relativeDay(lifeline.updatedAt, today)}
      </p>
      {lifeline.message && <blockquote className="lifeline-message">{lifeline.message}</blockquote>}
      {lifeline.helps.length > 0 && (
        <div className="lifeline-helps">
          <p className="lifeline-label">Yang biasanya membantumu</p>
          <ul className="chips">
            {lifeline.helps.map((h) => (
              <li key={h} className="chip">
                {h}
              </li>
            ))}
          </ul>
        </div>
      )}
      <ContactButtons contacts={lifeline.contacts} />
      {showEdit && (
        <a className="lifeline-edit" href="#/pelampung">
          Lihat atau ubah pelampung pribadi
        </a>
      )}
    </aside>
  );
}

/**
 * Ditaruh di Radar. Saat zona dalam (Gelap/Palung) atau ada sinyal risiko tinggi,
 * tampilkan pesan pengguna. Saat masih di permukaan dan belum punya pelampung, ajak menyiapkannya.
 */
export function LifelineSlot() {
  const { state, today } = useStore();
  const status = computeStatus(state, today);
  if (status.score == null) return null;
  const deep = status.zone === 'gelap' || status.zone === 'palung' || detectSignals(state, today).some((s) => s.level === 'tinggi');

  if (state.lifeline && deep) return <LifelineCard lifeline={state.lifeline} today={today} />;
  if (!state.lifeline && !deep) {
    return (
      <aside className="lifeline-prompt">
        <Icon name="pelampung" size={20} />
        <p>
          <strong>Selagi masih dekat permukaan, siapkan pelampung pribadimu.</strong> Tulis pesan untuk dirimu sendiri dan siapa yang bisa kamu hubungi. Sonara akan menampilkannya saat kamu sedang di kedalaman.
        </p>
        <a className="btn btn-secondary btn-sm" href="#/pelampung">
          <span>Siapkan sekarang</span>
        </a>
      </aside>
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Formulir di halaman Bantuan                                          */
/* ------------------------------------------------------------------ */

const HELP_PLACEHOLDERS = ['Misalnya: jalan sore keliling kampus', 'Misalnya: telepon orang rumah', 'Misalnya: dengar lagu favorit 15 menit'];

/** Formulir dibuat ulang saat masuk/keluar data contoh, supaya isian milik Raka tidak terbawa ke data asli. */
export function LifelineSection() {
  const { state } = useStore();
  return <LifelineForm key={state.demo ? 'contoh' : 'asli'} />;
}

const helpsOf = (l: Lifeline | null) => [0, 1, 2].map((i) => l?.helps[i] ?? '');
const contactsOf = (l: Lifeline | null): LifelineContact[] => [0, 1].map((i) => l?.contacts[i] ?? { name: '', phone: '' });

function LifelineForm() {
  const { state, dispatch, today, toast } = useStore();
  const saved = state.lifeline;
  const [editing, setEditing] = useState(!saved);
  const [helps, setHelps] = useState(() => helpsOf(saved));
  const [contacts, setContacts] = useState(() => contactsOf(saved));
  const [message, setMessage] = useState(saved?.message ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  /** Isi ulang formulir dari data tersimpan (atau kosong), misalnya setelah batal mengubah. */
  const fill = (l: Lifeline | null) => {
    setHelps(helpsOf(l));
    setContacts(contactsOf(l));
    setMessage(l?.message ?? '');
    setError('');
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (contacts.some((c) => !c.name.trim() && c.phone.trim())) {
      setError('Ada nomor tanpa nama. Isi namanya dulu supaya kontak itu ikut tersimpan.');
      return;
    }
    if (contacts.some((c) => c.phone.trim() && !waLink(c.phone, ''))) {
      setError('Ada nomor WhatsApp yang belum lengkap. Periksa lagi, atau kosongkan karena nomor boleh tidak diisi.');
      return;
    }
    const clean: Lifeline = {
      helps: helps.map((h) => h.trim().slice(0, 80)).filter(Boolean),
      contacts: contacts
        .map((c) => ({ name: c.name.trim().slice(0, 40), phone: c.phone.replace(/[^\d+]/g, '').slice(0, 20) }))
        .filter((c) => c.name),
      message: message.trim().slice(0, 280),
      updatedAt: today,
    };
    if (!clean.message) {
      setError('Tulis pesan untuk dirimu sendiri dulu. Bagian ini yang paling penting.');
      return;
    }
    dispatch({ type: 'lifeline/save', lifeline: clean });
    setError('');
    setEditing(false);
    toast('Pelampung pribadi disimpan');
  };

  return (
    <section className="panel lifeline-section" aria-labelledby="lifeline-form-title">
      <div className="panel-head">
        <h2 className="panel-title" id="lifeline-form-title">
          Pelampung pribadimu
        </h2>
        <span className="panel-meta">
          <Icon name="kunci" size={14} /> Hanya di perangkat ini
        </span>
      </div>
      <p className="muted">
        Saat sedang berat, kita sering lupa apa yang biasanya membantu. Tulis pegangan ini selagi kondisimu cukup baik. Sonara akan menampilkannya di Radar saat zonamu turun ke Zona Gelap atau Palung.
      </p>

      {saved && !editing ? (
        <>
          <LifelineCard lifeline={saved} today={today} showEdit={false} />
          <div className="row">
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Ubah
            </Button>
            <Button variant="quiet" icon="hapus" onClick={() => setConfirmDelete(true)}>
              Hapus
            </Button>
          </div>
        </>
      ) : (
        <form className="lifeline-form" onSubmit={save} noValidate>
          <label className="field">
            <span className="field-label">Pesan untuk dirimu saat sedang berat</span>
            <textarea
              className="input textarea"
              rows={4}
              maxLength={280}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Misalnya: Kamu pernah melewati minggu seberat ini dan berhasil. Pelan-pelan, satu tugas dulu."
            />
            <span className="field-hint">{message.length}/280</span>
          </label>

          <fieldset className="lifeline-fieldset">
            <legend className="field-label">Tiga hal yang biasanya membantumu</legend>
            {helps.map((h, i) => (
              <input
                key={i}
                className="input"
                value={h}
                maxLength={80}
                aria-label={`Hal yang membantu ${i + 1}`}
                placeholder={HELP_PLACEHOLDERS[i]}
                onChange={(e) => setHelps(helps.map((x, j) => (j === i ? e.target.value : x)))}
              />
            ))}
          </fieldset>

          <fieldset className="lifeline-fieldset">
            <legend className="field-label">Dua orang yang bisa kamu hubungi</legend>
            {contacts.map((c, i) => (
              <div key={i} className="form-2">
                <input
                  className="input"
                  value={c.name}
                  maxLength={40}
                  aria-label={`Nama orang ke-${i + 1}`}
                  placeholder={i === 0 ? 'Nama, misalnya: Dimas' : 'Nama, misalnya: Kak Rina'}
                  onChange={(e) => setContacts(contacts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                />
                <input
                  className="input"
                  value={c.phone}
                  maxLength={20}
                  inputMode="tel"
                  aria-label={`Nomor WhatsApp orang ke-${i + 1} (opsional)`}
                  placeholder="No. WhatsApp (opsional)"
                  onChange={(e) => setContacts(contacts.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))}
                />
              </div>
            ))}
            <p className="field-hint">Kalau nomor diisi, kamu bisa langsung mengirim pesan WhatsApp dari Radar.</p>
          </fieldset>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="row">
            <Button type="submit" icon="cek">
              Simpan pelampung
            </Button>
            {saved && (
              <Button
                variant="quiet"
                onClick={() => {
                  fill(saved);
                  setEditing(false);
                }}
              >
                Batal
              </Button>
            )}
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Hapus pelampung pribadi?"
        body={<p>Pesan, daftar hal yang membantu, dan kontak di pelampung ini akan dihapus dari perangkat ini.</p>}
        confirmLabel="Hapus"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          dispatch({ type: 'lifeline/save', lifeline: null });
          fill(null);
          setConfirmDelete(false);
          setEditing(true);
          toast('Pelampung pribadi dihapus');
        }}
      />
    </section>
  );
}
