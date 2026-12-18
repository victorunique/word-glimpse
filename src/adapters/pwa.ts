export type OfflineStatus = 'preparing' | 'ready' | 'incomplete' | 'updateAvailable' | 'unsupported';

export interface PwaController {
  readonly getStatus: () => OfflineStatus;
  readonly subscribe: (listener: (status: OfflineStatus) => void) => () => void;
  readonly register: () => Promise<void>;
  readonly retryPrecache: () => Promise<void>;
  readonly applyUpdate: () => void;
}

function watchRegistration(
  reg: ServiceWorkerRegistration,
  onWaiting: (worker: ServiceWorker) => void,
): void {
  if (reg.waiting) { onWaiting(reg.waiting); }
  reg.addEventListener('updatefound', () => {
    const installing = reg.installing;
    if (!installing) { return; }
    installing.addEventListener('statechange', () => {
      if (installing.state === 'installed' && navigator.serviceWorker.controller) {
        onWaiting(installing);
      }
    });
  });
}

function attachSwMessageListener(setStatus: (next: OfflineStatus) => void): void {
  navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
    const data = event.data as { type?: string; status?: OfflineStatus } | undefined;
    if (data?.type === 'OFFLINE_STATUS' && data.status) { setStatus(data.status); }
  });
}

export function createPwaController(): PwaController {
  let status: OfflineStatus = typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? 'preparing' : 'unsupported';
  let waitingWorker: ServiceWorker | null = null;
  const listeners = new Set<(s: OfflineStatus) => void>();
  const setStatus = (next: OfflineStatus): void => { status = next; listeners.forEach((fn) => { fn(next); }); };
  const onWaiting = (worker: ServiceWorker): void => { waitingWorker = worker; setStatus('updateAvailable'); };

  const register = async (): Promise<void> => {
    if (status === 'unsupported') { return; }
    attachSwMessageListener(setStatus);
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      watchRegistration(reg, onWaiting);
      navigator.serviceWorker.controller?.postMessage({ type: 'VERIFY_OFFLINE' });
    } catch { setStatus('incomplete'); }
  };

  return {
    getStatus: () => status,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    register,
    retryPrecache: async () => { if (status !== 'unsupported') { setStatus('preparing'); await register(); } },
    applyUpdate: () => { if (waitingWorker) { waitingWorker.postMessage({ type: 'APPLY_UPDATE' }); window.location.reload(); } },
  };
}

export const pwaController = createPwaController();
