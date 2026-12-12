import { Component, useEffect, useRef, type ErrorInfo, type ReactNode } from 'react';
import { Shell } from './components/Shell';
import { Empty, NavButton } from './components/ui';
import { useRoute } from './lib/router';
import { useStore } from './lib/store';
import { computeStatus, hasAnyData } from './lib/scoring';
import { STORAGE_KEY } from './lib/storage';
import { Landing } from './pages/Landing';
import { Onboarding } from './pages/Onboarding';
import { Dashboard } from './pages/Dashboard';
import { CheckIn } from './pages/CheckIn';
import { Arus } from './pages/Arus';
import { Naik } from './pages/Naik';
import { Napas } from './pages/Napas';
import { Pelampung } from './pages/Pelampung';
import { DataPrivasi } from './pages/DataPrivasi';
import { Metodologi } from './pages/Metodologi';
import type { Zone } from './lib/types';

const TITLES: Record<string, string> = {
  '/beranda': 'Sonara: radar dini burnout mahasiswa',
  '/mulai': 'Pindai burnout | Sonara',
  '/radar': 'Radar | Sonara',
  '/checkin': 'Check-in | Sonara',
  '/arus': 'Peta arus | Sonara',
  '/naik': 'Rencana naik | Sonara',
  '/napas': 'Napas | Sonara',
  '/pelampung': 'Bantuan | Sonara',
  '/data': 'Data & privasi | Sonara',
  '/metodologi': 'Metodologi | Sonara',
};

const THEME_COLOR: Record<Zone, string> = {
  permukaan: '#E6F4F0',
  senja: '#D6E4EE',
  gelap: '#14294A',
  palung: '#0B1630',
};

const IN_SHELL: Record<string, () => ReactNode> = {
  '/radar': () => <Dashboard />,
  '/checkin': () => <CheckIn />,
  '/arus': () => <Arus />,
  '/naik': () => <Naik />,
  '/napas': () => <Napas />,
  '/pelampung': () => <Pelampung />,
  '/data': () => <DataPrivasi />,
  '/metodologi': () => <Metodologi />,
};

export function App() {
  const route = useRoute();
  const { state, today } = useStore();
  const returning = state.profile.onboarded || hasAnyData(state);
  const status = computeStatus(state, today);
  const firstRender = useRef(true);

  const isLanding = route === '/beranda' || (route === '/' && !returning);
  const isOnboarding = route === '/mulai';
  const zone: Zone = isLanding || isOnboarding || !state.profile.depthTheme ? 'permukaan' : status.zone;

  useEffect(() => {
    document.body.dataset.zone = zone;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[zone]);
  }, [zone]);

  useEffect(() => {
    document.title = TITLES[route] ?? (returning ? 'Radar | Sonara' : TITLES['/beranda']);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    document.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [route, returning]);

  let page: ReactNode;
  if (isLanding) page = <Landing />;
  else if (isOnboarding) page = <Onboarding />;
  else if (route === '/') page = <Shell route="/radar">{<Dashboard />}</Shell>;
  else if (IN_SHELL[route]) page = <Shell route={route}>{IN_SHELL[route]()}</Shell>;
  else
    page = (
      <Shell route={route}>
        <div className="page">
          <Empty icon="radar" title="Halaman tidak ditemukan" action={<NavButton to="/radar">Kembali ke radar</NavButton>}>
            Alamat ini tidak ada di Sonara.
          </Empty>
        </div>
      </Shell>
    );

  return <ErrorBoundary>{page}</ErrorBoundary>;
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Sonara error:', error, info.componentStack);
  }

  private rescue = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? '{}';
      const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sonara-data-darurat.json';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      /* abaikan */
    }
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash">
        <h1>Ada yang tidak beres di halaman ini</h1>
        <p>Datamu tetap aman di perangkat ini. Coba muat ulang halaman. Kalau masih terjadi, unduh salinan datamu dulu.</p>
        <div className="row">
          <button type="button" className="btn btn-primary btn-md" onClick={() => { window.location.hash = '/radar'; window.location.reload(); }}>
            <span>Muat ulang</span>
          </button>
          <button type="button" className="btn btn-secondary btn-md" onClick={this.rescue}>
            <span>Unduh salinan data</span>
          </button>
        </div>
      </div>
    );
  }
}
