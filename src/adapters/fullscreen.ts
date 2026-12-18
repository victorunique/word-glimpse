export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined' || !document.fullscreenEnabled) {
    return false;
  }
  return typeof document.documentElement.requestFullscreen === 'function';
}

export function isCurrentlyFullscreen(): boolean {
  return typeof document !== 'undefined' && Boolean(document.fullscreenElement);
}

export async function toggleFullscreen(): Promise<boolean> {
  if (!isFullscreenSupported()) {
    return false;
  }
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return false;
    }
    await document.documentElement.requestFullscreen();
    return true;
  } catch {
    return isCurrentlyFullscreen();
  }
}
