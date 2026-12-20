import { formatSpoilerFreeResultText, type ResultShareInput } from '../domain/share/result-share';

interface CardPalette {
  readonly bg: string;
  readonly card: string;
  readonly primary: string;
  readonly muted: string;
  readonly accent: string;
}

function resolvePalette(): CardPalette {
  const styles = typeof window !== 'undefined' ? window.getComputedStyle(document.documentElement) : null;
  const pick = (name: string, fallback: string): string => styles?.getPropertyValue(name).trim() || fallback;
  return {
    bg: pick('--surface-page', '#FFFBF2'),
    card: pick('--surface-card', '#FFFFFF'),
    primary: pick('--text-primary', '#1E1B4B'),
    muted: pick('--text-muted', '#5B567D'),
    accent: pick('--action-bg', '#5B4BFF'),
  };
}

function drawResultLines(ctx: CanvasRenderingContext2D, p: CardPalette, lines: readonly string[], fallbackTheme: string): void {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, 720, 420);
  ctx.fillStyle = p.card;
  ctx.fillRect(36, 36, 648, 348);
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 648, 348);
  ctx.fillStyle = p.accent;
  ctx.font = 'bold 28px Outfit, system-ui, sans-serif';
  ctx.fillText(lines[0] ?? 'WordGlimpse', 68, 102);
  ctx.fillStyle = p.primary;
  ctx.font = 'bold 34px Outfit, system-ui, sans-serif';
  ctx.fillText(lines[1] ?? fallbackTheme, 68, 162);
  ctx.fillStyle = p.muted;
  ctx.font = 'bold 22px system-ui, sans-serif';
  lines.slice(2).forEach((line, idx) => { ctx.fillText(line, 68, 224 + idx * 38); });
}

export async function renderResultCardPng(input: ResultShareInput): Promise<Blob | null> {
  if (typeof document === 'undefined') { return null; }
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) { return null; }
  drawResultLines(ctx, resolvePalette(), formatSpoilerFreeResultText(input).split('\n'), input.themeLabel);
  return new Promise((resolve) => { canvas.toBlob((blob) => { resolve(blob); }, 'image/png'); });
}
