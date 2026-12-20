import type { ReactElement, ReactNode } from 'react';

export type ShellRoute = 'home' | 'daily' | 'setup' | 'lists' | 'vocab' | 'game' | 'stats' | 'settings' | 'help';

interface AppShellProps {
  readonly route: ShellRoute;
  readonly onNavigate: (route: ShellRoute) => void;
  readonly children: ReactNode;
}

const NAV_ITEMS: readonly { id: ShellRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'daily', label: 'Daily' },
  { id: 'setup', label: 'Themes' },
  { id: 'lists', label: 'My Lists' },
  { id: 'vocab', label: 'Vocab' },
  { id: 'game', label: 'Play' },
  { id: 'stats', label: 'Stats' },
  { id: 'settings', label: 'Settings' },
];

function NavButton({
  active,
  label,
  onClick,
}: {
  readonly active: boolean;
  readonly label: string;
  readonly onClick: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className="min-h-[40px] rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors"
      style={{
        backgroundColor: active ? 'var(--surface-tint)' : 'transparent',
        color: active ? 'var(--action-bg)' : 'var(--text-primary)',
      }}
    >
      {label}
    </button>
  );
}

function BrandButton({ onClick }: { readonly onClick: () => void }): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[44px] items-center gap-2.5 text-left font-extrabold tracking-tight"
      style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--text-primary)' }}
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 items-center justify-center rounded-xl text-lg font-extrabold text-white"
        style={{ backgroundColor: 'var(--action-bg)', boxShadow: '0 3px 0 var(--action-shadow)' }}
      >
        W
      </span>
      <span>WordGlimpse</span>
    </button>
  );
}

function ShellNav({
  route,
  onNavigate,
}: {
  readonly route: ShellRoute;
  readonly onNavigate: (route: ShellRoute) => void;
}): ReactElement {
  return (
    <nav aria-label="Primary" className="flex flex-wrap items-center gap-1">
      {NAV_ITEMS.map((item) => (
        <NavButton
          key={item.id}
          active={route === item.id}
          label={item.label}
          onClick={() => { onNavigate(item.id); }}
        />
      ))}
    </nav>
  );
}

export function AppShell({ route, onNavigate, children }: AppShellProps): ReactElement {
  return (
    <div className="min-h-dvh flex flex-col">
      <header
        className="sticky top-0 z-20 border-b px-3 sm:px-6"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.92)', backdropFilter: 'blur(10px)', borderColor: 'var(--divider)' }}
      >
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-2 py-2.5">
          <BrandButton onClick={() => { onNavigate('home'); }} />
          <ShellNav route={route} onNavigate={onNavigate} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {children}
      </main>
    </div>
  );
}
