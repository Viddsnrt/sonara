import type { AppState, Assessment, CheckIn, Social, Task } from './types';
import { addDays } from './date';
import { pressureOf } from './scoring';
import { scoreCbi } from './cbi';
import { emptyProfile } from './storage';

/**
 * Data contoh (fiktif) untuk juri & demo: 3 minggu perjalanan seorang mahasiswa
 * menjelang UAS — awalnya stabil, lalu tidur berkurang dan deadline menumpuk.
 */
interface Day {
  ago: number;
  energy: number;
  mood: number;
  sleep: number;
  screen: number;
  load: number;
  social: Social;
  moved: boolean;
  taskRisk: number | null;
  note?: string;
}

const DAYS: Day[] = [
  { ago: 20, energy: 4, mood: 4, sleep: 7.5, screen: 3, load: 2, social: 'ya', moved: true, taskRisk: null },
  { ago: 19, energy: 4, mood: 4, sleep: 7, screen: 3.5, load: 2, social: 'ya', moved: true, taskRisk: null },
  { ago: 18, energy: 4, mood: 5, sleep: 8, screen: 2.5, load: 2, social: 'ya', moved: false, taskRisk: null },
  { ago: 17, energy: 3, mood: 4, sleep: 7, screen: 4, load: 3, social: 'sebentar', moved: true, taskRisk: null },
  { ago: 16, energy: 4, mood: 4, sleep: 7, screen: 3, load: 3, social: 'ya', moved: true, taskRisk: 20 },
  { ago: 14, energy: 3, mood: 4, sleep: 6.5, screen: 4, load: 3, social: 'ya', moved: false, taskRisk: 25 },
  { ago: 13, energy: 3, mood: 3, sleep: 6.5, screen: 5, load: 3, social: 'sebentar', moved: true, taskRisk: 30 },
  { ago: 12, energy: 3, mood: 3, sleep: 6, screen: 4.5, load: 3, social: 'ya', moved: false, taskRisk: 30 },
  { ago: 11, energy: 3, mood: 4, sleep: 7, screen: 3.5, load: 3, social: 'ya', moved: true, taskRisk: 35 },
  { ago: 10, energy: 3, mood: 3, sleep: 6, screen: 5, load: 4, social: 'sebentar', moved: false, taskRisk: 40 },
  { ago: 9, energy: 2, mood: 3, sleep: 5.5, screen: 5.5, load: 4, social: 'sebentar', moved: false, taskRisk: 45, note: 'Kuis mendadak, belum sempat belajar.' },
  { ago: 8, energy: 3, mood: 3, sleep: 6, screen: 4, load: 4, social: 'ya', moved: true, taskRisk: 45 },
  { ago: 6, energy: 2, mood: 3, sleep: 5.5, screen: 6, load: 4, social: 'sebentar', moved: false, taskRisk: 50 },
  { ago: 5, energy: 3, mood: 3, sleep: 6, screen: 5, load: 4, social: 'ya', moved: false, taskRisk: 55 },
  { ago: 4, energy: 2, mood: 3, sleep: 5.5, screen: 6.5, load: 4, social: 'sebentar', moved: false, taskRisk: 55 },
  { ago: 3, energy: 2, mood: 2, sleep: 5, screen: 6.5, load: 5, social: 'ya', moved: true, taskRisk: 60, note: 'Begadang ngerjain laporan, tapi sempat makan bareng teman.' },
  { ago: 2, energy: 2, mood: 3, sleep: 4.5, screen: 4, load: 5, social: 'ya', moved: false, taskRisk: 65 },
  { ago: 1, energy: 2, mood: 2, sleep: 5, screen: 6, load: 5, social: 'sebentar', moved: false, taskRisk: 70, note: 'Capek banget, rasanya semua deadline barengan.' },
];

function assessment(today: string, ago: number, answers: number[], id: string): Assessment {
  return { id, date: addDays(today, -ago), answers, ...scoreCbi(answers) };
}

export function buildDemoState(today: string): AppState {
  const checkins: CheckIn[] = DAYS.map((d, i) => {
    const input = { energy: d.energy, mood: d.mood, sleep: d.sleep, screen: d.screen, load: d.load, social: d.social, moved: d.moved };
    return {
      id: `demo-c${i}`,
      date: addDays(today, -d.ago),
      ...input,
      note: d.note ?? '',
      taskRisk: d.taskRisk,
      pressure: pressureOf(input, d.taskRisk),
    };
  });

  const tasks: Task[] = [
    { id: 'demo-t1', title: 'Laporan praktikum Basis Data', course: 'Basis Data', due: addDays(today, 1), hours: 4, done: false, createdAt: addDays(today, -6) },
    { id: 'demo-t2', title: 'Proposal PKM', course: 'Kewirausahaan', due: addDays(today, 2), hours: 6, done: false, createdAt: addDays(today, -10) },
    { id: 'demo-t3', title: 'Belajar kuis Statistika', course: 'Statistika', due: addDays(today, 3), hours: 3, done: false, createdAt: addDays(today, -4) },
    { id: 'demo-t4', title: 'Tugas besar Pemrograman Web', course: 'Pemrograman Web', due: addDays(today, 6), hours: 12, done: false, createdAt: addDays(today, -14) },
    { id: 'demo-t5', title: 'Review jurnal', course: 'Metodologi Penelitian', due: addDays(today, 10), hours: 3, done: false, createdAt: addDays(today, -3) },
    { id: 'demo-t6', title: 'Resume bab 4', course: 'Statistika', due: addDays(today, -2), hours: 2, done: true, createdAt: addDays(today, -8) },
  ];

  return {
    version: 1,
    demo: true,
    profile: { ...emptyProfile(), nama: 'Raka', prodi: 'Informatika', semester: 5, onboarded: true },
    assessments: [
      assessment(today, 16, [2, 2, 1, 1, 2, 1, 2, 2, 1, 2, 2, 1], 'demo-a1'),
      assessment(today, 2, [3, 3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3], 'demo-a2'),
    ],
    checkins,
    tasks,
    plan: null,
    breaths: [
      { date: addDays(today, -9), seconds: 60 },
      { date: addDays(today, -4), seconds: 120 },
    ],
    lifeline: {
      helps: ['Jalan sore keliling kampus', 'Telepon Mama sebentar', 'Main gitar 15 menit'],
      contacts: [
        { name: 'Dimas (teman sekamar)', phone: '' },
        { name: 'Kak Rina (kakak)', phone: '' },
      ],
      message: 'Raka, kamu pernah lewat UAS semester 3 waktu rasanya mustahil. Pelan-pelan, satu tugas dulu. Tidur itu bukan buang waktu, dan kamu tidak harus menanggung ini sendirian.',
      updatedAt: addDays(today, -18),
    },
  };
}
