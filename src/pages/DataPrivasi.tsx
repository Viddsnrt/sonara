import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { Button, ConfirmDialog, PageHeader, Toggle } from '../components/ui';
import { useStore } from '../lib/store';
import { BACKUP_KEY, sanitizeState } from '../lib/storage';
import type { AppState } from '../lib/types';
import { go } from '../lib/router';

export function DataPrivasi() {
  const { state, dispatch, today, toast, storageOk, loadDemo, exitDemo } = useStore();
  const [nama, setNama] = useState(state.profile.nama);
  const [prodi, setProdi] = useState(state.profile.prodi);
  const [semester, setSemester] = useState(state.profile.semester ? String(state.profile.semester) : '');
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<AppState | null>(null);
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    dispatch({ type: 'profile', patch: { nama: nama.trim().slice(0, 40), prodi: prodi.trim().slice(0, 80), semester: semester ? Number(semester) : null } });
    toast('Profil disimpan');
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sonara-data-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('File data diunduh');
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setImportError('');
    if (!file) return;
    if (file.size > 2_000_000) return setImportError('File terlalu besar. Pilih file ekspor Sonara (format .json).');
    try {
      const parsed = sanitizeState(JSON.parse(await file.text()));
      if (!parsed) return setImportError('File ini bukan ekspor data Sonara yang valid.');
      setPendingImport(parsed);
    } catch {
      setImportError('File tidak bisa dibaca. Pastikan formatnya .json hasil ekspor Sonara.');
    }
  };

  const counts = [
    { label: 'pindai burnout', n: state.assessments.length },
    { label: 'check-in', n: state.checkins.length },
    { label: 'tugas', n: state.tasks.length },
    { label: 'sesi napas', n: state.breaths.length },
    { label: 'pelampung pribadi', n: state.lifeline ? 1 : 0 },
  ];

  return (
    <div className="page page-narrow">
      <PageHeader title="Data & privasi" lead="Sonara tidak punya akun dan tidak punya database server. Semua yang kamu isi disimpan di penyimpanan browser perangkat ini." />

      {!storageOk && (
        <p className="notice is-warn" role="alert">
          <Icon name="peringatan" size={18} />
          Browser menolak menyimpan data (mungkin mode penyamaran atau penyimpanan penuh). Data akan hilang saat tab ditutup. Ekspor datamu agar aman.
        </p>
      )}

      <section className="panel" aria-labelledby="stored-title">
        <h2 className="panel-title" id="stored-title">
          Yang tersimpan di perangkat ini
        </h2>
        <ul className="counts">
          {counts.map((c) => (
            <li key={c.label}>
              <strong>{c.n}</strong> {c.label}
            </li>
          ))}
        </ul>
        <div className="row">
          <Button variant="secondary" icon="unduh" onClick={exportData}>
            Ekspor data (.json)
          </Button>
          <Button variant="secondary" icon="unggah" onClick={() => fileRef.current?.click()}>
            Impor data
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={onFile} tabIndex={-1} aria-hidden="true" />
        </div>
        {importError && (
          <p className="form-error" role="alert">
            {importError}
          </p>
        )}
        <p className="field-hint">Ekspor berguna untuk memindahkan data ke perangkat lain. Simpan file-nya baik-baik karena berisi catatan pribadimu dan kontak di pelampung pribadi.</p>
      </section>

      <section className="panel" aria-labelledby="profile-title">
        <h2 className="panel-title" id="profile-title">
          Profil
        </h2>
        <form className="form-grid" onSubmit={saveProfile}>
          <label className="field">
            <span className="field-label">Nama panggilan</span>
            <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} maxLength={40} />
          </label>
          <label className="field">
            <span className="field-label">Program studi</span>
            <input className="input" value={prodi} onChange={(e) => setProdi(e.target.value)} maxLength={80} />
          </label>
          <label className="field">
            <span className="field-label">Semester</span>
            <select className="input" value={semester} onChange={(e) => setSemester(e.target.value)}>
              <option value="">Tidak diisi</option>
              {Array.from({ length: 14 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  Semester {i + 1}
                </option>
              ))}
            </select>
          </label>
          <div>
            <Button type="submit" variant="secondary">
              Simpan profil
            </Button>
          </div>
        </form>
      </section>

      <section className="panel" aria-labelledby="pref-title">
        <h2 className="panel-title" id="pref-title">
          Preferensi
        </h2>
        <div className="stack">
          <Toggle
            checked={state.profile.depthTheme}
            onChange={(v) => dispatch({ type: 'profile', patch: { depthTheme: v } })}
            label="Warna latar mengikuti kedalaman"
            hint="Makin dalam zonamu, makin gelap warna aplikasi. Matikan bila kamu lebih nyaman dengan tampilan terang."
          />
          <Toggle
            checked={state.profile.aiConsent}
            onChange={(v) => dispatch({ type: 'profile', patch: { aiConsent: v } })}
            label="Izinkan AI menyusun rencana naik"
            hint="Yang dikirim hanya angka ringkasan dan kode sinyal. Nama, catatan, dan judul tugas tidak pernah dikirim."
          />
        </div>
      </section>

      <section className="panel" aria-labelledby="demo-title">
        <h2 className="panel-title" id="demo-title">
          Data contoh
        </h2>
        <p className="muted">
          {state.demo
            ? 'Kamu sedang melihat data contoh fiktif. Keluar untuk kembali ke datamu sendiri.'
            : 'Muat 3 minggu data fiktif untuk melihat semua fitur Sonara. Datamu sendiri disimpan dulu dan kembali saat kamu keluar dari data contoh.'}
        </p>
        <Button
          variant="secondary"
          icon={state.demo ? 'keluar' : 'radar'}
          onClick={() => {
            if (state.demo) {
              exitDemo();
              toast('Kembali ke datamu sendiri');
            } else {
              loadDemo();
              toast('Data contoh dimuat');
              go('/radar');
            }
          }}
        >
          {state.demo ? 'Keluar dari data contoh' : 'Muat data contoh'}
        </Button>
      </section>

      <section className="panel danger-zone" aria-labelledby="del-title">
        <h2 className="panel-title" id="del-title">
          Hapus semua data
        </h2>
        <p className="muted">Menghapus semua pindai, check-in, catatan, tugas, rencana, dan pelampung pribadi dari perangkat ini. Tidak bisa dibatalkan.</p>
        <Button variant="danger" icon="hapus" onClick={() => setConfirmReset(true)}>
          Hapus semua data
        </Button>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Hapus semua data Sonara?"
        body={<p>Semua data di perangkat ini akan dihapus permanen. Ekspor dulu kalau kamu ingin menyimpannya.</p>}
        confirmLabel="Hapus permanen"
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          try {
            localStorage.removeItem(BACKUP_KEY);
          } catch {
            /* abaikan */
          }
          dispatch({ type: 'reset' });
          setConfirmReset(false);
          toast('Semua data dihapus');
          go('/beranda');
        }}
      />

      <ConfirmDialog
        open={pendingImport !== null}
        title="Ganti data dengan file ini?"
        body={
          pendingImport && (
            <p>
              File berisi {pendingImport.assessments.length} pindai, {pendingImport.checkins.length} check-in, dan {pendingImport.tasks.length} tugas. Data yang ada sekarang akan diganti.
            </p>
          )
        }
        confirmLabel="Ganti data"
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) dispatch({ type: 'replace', state: { ...pendingImport, demo: false } });
          setPendingImport(null);
          toast('Data berhasil diimpor');
        }}
      />
    </div>
  );
}
