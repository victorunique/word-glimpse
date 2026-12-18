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
    const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (): void => {
      syncSystemMedia(darkMq.matches, motionMq.matches);
    };
    darkMq.addEventListener('change', onChange);
    motionMq.addEventListener('change', onChange);
    return () => {
      darkMq.removeEventListener('change', onChange);
      motionMq.removeEventListener('change', onChange);
    };
  }, [syncSystemMedia]);

  return <>{children}</>;
}
