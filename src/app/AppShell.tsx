import type { ReactElement, ReactNode } from 'react';
import { usePreferencesStore } from './store/preferences-store';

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
      className="min-h-[44px] rounded-xl px-3 py-2 text-sm font-bold transition-colors"
      style={{
        backgroundColor: active ? 'var(--surface-tint)' : 'transparent',
        color: 'var(--text-primary)',
      }}
    >
      {label}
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
  const effectiveTheme = usePreferencesStore((s) => s.effectiveTheme);
  const toggleQuickTheme = usePreferencesStore((s) => s.toggleQuickTheme);
  const label = effectiveTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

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
      <button type="button" onClick={toggleQuickTheme} aria-label={label} className="wg-btn-secondary px-3 text-sm">
        {effectiveTheme === 'dark' ? 'Light' : 'Dark'}
      </button>
    </nav>
  );
}

export function AppShell({ route, onNavigate, children }: AppShellProps): ReactElement {
  return (
    <div className="min-h-dvh flex flex-col">
      <header
        className="sticky top-0 z-20 border-b px-3 sm:px-6"
        style={{ backgroundColor: 'var(--surface-page)', borderColor: 'var(--divider)' }}
      >
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-2 py-2.5">
          <button
            type="button"
            onClick={() => { onNavigate('home'); }}
            className="min-h-[44px] text-left font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}
          >
            WordGlimpse
          </button>
          <ShellNav route={route} onNavigate={onNavigate} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  );
}
