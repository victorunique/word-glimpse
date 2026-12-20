import { useEffect, type ReactElement, type ReactNode } from 'react';
import { usePreferencesStore } from './store/preferences-store';

interface ThemeProviderProps {
  readonly children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps): ReactElement {
  const syncSystemMedia = usePreferencesStore((s) => s.syncSystemMedia);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (): void => {
      syncSystemMedia(motionMq.matches);
    };
    motionMq.addEventListener('change', onChange);
    return () => {
      motionMq.removeEventListener('change', onChange);
    };
  }, [syncSystemMedia]);

  return <>{children}</>;
}
