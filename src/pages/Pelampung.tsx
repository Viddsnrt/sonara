import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Button, PageHeader, Segmented } from '../components/ui';
import { useStore } from '../lib/store';
import { HOTLINE } from '../lib/safety';
import { LifelineSection } from '../components/Lifeline';

type Who = 'teman' | 'dosen' | 'konselor';

function templates(nama: string, prodi: string): Record<Who, string> {
  const n = nama || '[nama]';
  const p = prodi || '[program studi]';
  return {
    teman: 'Hai, beberapa hari ini aku capek banget dan rasanya butuh teman ngobrol. Kamu ada waktu sebentar hari ini atau besok? Nggak harus bahas yang berat kok.',
    dosen: `Selamat siang, Bapak/Ibu. Saya ${n}, mahasiswa ${p} bimbingan Bapak/Ibu. Beberapa minggu ini saya merasa sangat kewalahan dengan beban kuliah dan mulai berdampak pada kesehatan saya. Apakah saya boleh meminta waktu untuk berdiskusi? Terima kasih, Bapak/Ibu.`,
    konselor: `Halo, saya ${n}, mahasiswa ${p}. Saya ingin membuat janji konseling karena belakangan ini saya merasa sangat lelah dan kewalahan. Kapan jadwal yang tersedia? Terima kasih.`,
  };
}

const GROUNDING = [
  { n: 5, text: 'hal yang bisa kamu lihat di sekitarmu' },
  { n: 4, text: 'hal yang bisa kamu sentuh, rasakan teksturnya' },
  { n: 3, text: 'suara yang bisa kamu dengar' },
  { n: 2, text: 'aroma yang bisa kamu cium' },
  { n: 1, text: 'rasa yang bisa kamu kecap, atau satu hal baik tentang dirimu' },
];

export function Pelampung() {
  const { state, toast } = useStore();
  const [who, setWho] = useState<Who>('teman');
  const [drafts, setDrafts] = useState(() => templates(state.demo ? '' : state.profile.nama, state.demo ? '' : state.profile.prodi));
  const [ground, setGround] = useState<boolean[]>(() => GROUNDING.map(() => false));

  const text = drafts[who];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Pesan disalin');
    } catch {
      toast('Tidak bisa menyalin otomatis. Blok teksnya lalu salin manual.');
    }
  };

  return (
    <div className="page page-narrow">
      <PageHeader title="Pelampung" lead="Burnout bukan tanda kamu lemah, dan kamu tidak harus naik sendirian. Halaman ini bisa dibuka kapan saja, bahkan tanpa mengisi apa pun." />

      <section className="sos" aria-labelledby="sos-title">
        <h2 className="sos-title" id="sos-title">
          Kalau kamu sedang dalam bahaya atau terpikir menyakiti diri
        </h2>
        <ul className="sos-list">
          <li>
            <a className="sos-action" href={HOTLINE.tel}>
              <Icon name="telepon" size={22} />
              <span>
                <strong>Telepon {HOTLINE.phoneLabel}</strong>
                <span>{HOTLINE.name}. Gratis, 24 jam. Tekan 119, lalu ikuti petunjuk ke ekstensi 8.</span>
              </span>
            </a>
          </li>
          <li>
            <a className="sos-action" href={HOTLINE.web} target="_blank" rel="noopener noreferrer">
              <Icon name="pesan" size={22} />
              <span>
                <strong>Buka {HOTLINE.webLabel}</strong>
                <span>Pertolongan pertama psikologis dari Kemenkes, lewat panggilan suara atau chat WhatsApp di situsnya. Tidak perlu mendaftar.</span>
              </span>
            </a>
          </li>
          <li>
            <div className="sos-action is-static">
              <Icon name="peringatan" size={22} />
              <span>
                <strong>Datang ke IGD rumah sakit atau Puskesmas terdekat</strong>
                <span>Ajak seseorang menemanimu bila memungkinkan.</span>
              </span>
            </div>
          </li>
        </ul>
        <p className="sos-note">
          Belum tersambung? Antreannya mungkin sedang penuh. Coba lagi sebentar atau pilih jalur lain di situsnya. Kalau keadaannya darurat, jangan menunggu: langsung ke IGD atau fasilitas kesehatan terdekat.
        </p>
      </section>

      <LifelineSection />

      <section className="panel" aria-labelledby="talk-title">
        <h2 className="panel-title" id="talk-title">
          Mulai bicara dengan seseorang
        </h2>
        <p className="muted">Kalimat pertama sering yang paling sulit. Pilih tujuanmu, ubah pesannya sesukamu, lalu kirim.</p>
        <Segmented
          label="Kirim ke"
          name="who"
          value={who}
          onChange={setWho}
          columns={3}
          options={[
            { value: 'teman', label: 'Teman' },
            { value: 'dosen', label: 'Dosen wali' },
            { value: 'konselor', label: 'Konselor kampus' },
          ]}
        />
        <label className="field">
          <span className="sr-only">Isi pesan</span>
          <textarea className="input textarea" rows={5} value={text} onChange={(e) => setDrafts({ ...drafts, [who]: e.target.value })} />
        </label>
        <div className="row">
          <a className="btn btn-primary btn-md" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
            <Icon name="pesan" size={18} />
            <span>Kirim lewat WhatsApp</span>
          </a>
          <Button variant="secondary" icon="salin" onClick={copy}>
            Salin pesan
          </Button>
        </div>
        {who === 'konselor' && (
          <p className="field-hint">Sebagian besar kampus punya unit layanan konseling atau bimbingan konseling. Cari kontaknya di situs kampus atau tanyakan ke bagian kemahasiswaan.</p>
        )}
      </section>

      <section className="panel" aria-labelledby="ground-title">
        <h2 className="panel-title" id="ground-title">
          Grounding 5-4-3-2-1
        </h2>
        <p className="muted">Saat pikiran terasa berputar terlalu cepat, kembalikan perhatian ke sekitarmu. Sebutkan dalam hati, lalu centang.</p>
        <ol className="grounding">
          {GROUNDING.map((g, i) => (
            <li key={g.n}>
              <label className={`ground-item${ground[i] ? ' is-done' : ''}`}>
                <input
                  type="checkbox"
                  checked={ground[i]}
                  onChange={() => setGround(ground.map((v, j) => (j === i ? !v : v)))}
                />
                <span className="ground-n" aria-hidden="true">
                  {g.n}
                </span>
                <span>
                  <span className="sr-only">{g.n} </span>
                  {g.text.charAt(0).toUpperCase() + g.text.slice(1)}
                </span>
              </label>
            </li>
          ))}
        </ol>
        {ground.every(Boolean) && <p className="plan-message">Bagus. Tarik napas sekali lagi. Kamu ada di sini, sekarang.</p>}
      </section>

      <section className="panel" aria-labelledby="friend-title">
        <h2 className="panel-title" id="friend-title">
          Kalau temanmu yang sedang tenggelam
        </h2>
        <ul className="tips">
          <li>Dengarkan dulu tanpa buru-buru memberi solusi atau membandingkan dengan masalahmu.</li>
          <li>Tanyakan dengan jelas dan tenang bagaimana keadaannya. Bertanya tidak akan memperburuk keadaan.</li>
          <li>Tawarkan untuk menemaninya menghubungi 119 ext 8 atau konselor kampus.</li>
          <li>Kalau dia dalam bahaya, jangan tinggalkan dia sendirian dan segera cari bantuan.</li>
        </ul>
      </section>
    </div>
  );
}
