import type { ReactNode } from 'react';
import { Icon, Logo, type IconName } from './Icon';
import { useStore } from '../lib/store';
import { computeStatus, ZONES } from '../lib/scoring';
import { formatNumber } from '../lib/date';
import { go } from '../lib/router';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  mobile: boolean;
}

const NAV: NavItem[] = [
  { to: '/radar', label: 'Radar', icon: 'radar', mobile: true },
  { to: '/checkin', label: 'Check-in', icon: 'pulse', mobile: true },
  { to: '/arus', label: 'Peta arus', icon: 'arus', mobile: true },
  { to: '/naik', label: 'Rencana naik', icon: 'naik', mobile: true },
  { to: '/napas', label: 'Napas', icon: 'napas', mobile: false },
  { to: '/pelampung', label: 'Bantuan', icon: 'pelampung', mobile: true },
];

const SECONDARY: NavItem[] = [
  { to: '/data', label: 'Data & privasi', icon: 'kunci', mobile: false },
  { to: '/metodologi', label: 'Metodologi', icon: 'buku', mobile: false },
];

function isActive(route: string, to: string) {
  return route === to || (to === '/radar' && route === '/');
}

export function Shell({ route, children }: { route: string; children: ReactNode }) {
  const { state, today, toasts, exitDemo } = useStore();
  const status = computeStatus(state, today);
  const zone = ZONES[status.zone];

  return (
    <div className="shell">
      <a className="skip-link" href="#konten" onClick={(e) => { e.preventDefault(); document.getElementById('konten')?.focus(); }}>
        Langsung ke konten
      </a>

      <aside className="rail" aria-label="Navigasi utama">
        <a className="brand" href="#/beranda" aria-label="Sonara, ke halaman beranda">
          <Logo size={34} />
          <span className="brand-name">Sonara</span>
        </a>

        <button type="button" className="rail-depth" onClick={() => go('/radar')} aria-label={status.score == null ? 'Kedalaman belum diukur' : `Kedalaman ${formatNumber(status.meters)} meter, ${zone.name}`}>
          <span className="rail-depth-ruler" aria-hidden="true">
            <span className="rail-depth-dot" style={{ top: `${status.score ?? 0}%` }} />
          </span>
          <span className="rail-depth-text">
            <span className="rail-depth-m">{status.score == null ? '—' : `${formatNumber(status.meters)} m`}</span>
            <span className="rail-depth-z">{status.score == null ? 'Belum diukur' : zone.name}</span>
          </span>
        </button>

        <nav className="rail-nav">
          {NAV.map((n) => (
            <a key={n.to} href={`#${n.to}`} className={`rail-link${isActive(route, n.to) ? ' is-active' : ''}`} aria-current={isActive(route, n.to) ? 'page' : undefined}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </a>
          ))}
        </nav>
        <nav className="rail-nav rail-nav-secondary" aria-label="Lainnya">
          {SECONDARY.map((n) => (
            <a key={n.to} href={`#${n.to}`} className={`rail-link${isActive(route, n.to) ? ' is-active' : ''}`} aria-current={isActive(route, n.to) ? 'page' : undefined}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </a>
          ))}
        </nav>
        <p className="rail-foot">Bukan alat diagnosis. Darurat: 119 ext 8.</p>
      </aside>

      <header className="topbar">
        <a className="brand" href="#/beranda" aria-label="Sonara, ke halaman beranda">
          <Logo size={30} />
          <span className="brand-name">Sonara</span>
        </a>
        <div className="topbar-right">
          <span className="topbar-depth" aria-label={status.score == null ? 'Kedalaman belum diukur' : `Kedalaman ${formatNumber(status.meters)} meter`}>
            {status.score == null ? 'Belum diukur' : `${formatNumber(status.meters)} m`}
          </span>
          <a className="icon-btn" href="#/data" aria-label="Data & privasi">
            <Icon name="kunci" />
          </a>
          <a className="icon-btn" href="#/metodologi" aria-label="Metodologi">
            <Icon name="buku" />
          </a>
        </div>
      </header>

      <main id="konten" className="main" tabIndex={-1}>
        {state.demo && (
          <div className="demo-bar" role="status">
            <span>Kamu sedang melihat <strong>data contoh</strong> (fiktif) milik “Raka”.</span>
            <button type="button" className="demo-bar-btn" onClick={exitDemo}>
              Keluar dari data contoh
            </button>
          </div>
        )}
        {children}
      </main>

      <nav className="tabbar" aria-label="Navigasi utama">
        {NAV.filter((n) => n.mobile).map((n) => (
          <a key={n.to} href={`#${n.to}`} className={`tab${isActive(route, n.to) ? ' is-active' : ''}`} aria-current={isActive(route, n.to) ? 'page' : undefined}>
            <Icon name={n.icon} size={22} />
            <span>{n.label === 'Rencana naik' ? 'Naik' : n.label === 'Peta arus' ? 'Arus' : n.label}</span>
          </a>
        ))}
      </nav>

      <div className="toasts" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <Icon name="cek" size={18} />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
