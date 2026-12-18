export type SoundCue = 'found' | 'complete' | 'miss';

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const ctor = win.AudioContext ?? win.webkitAudioContext;
  if (typeof ctor !== 'function') {
    return null;
  }
  try {
    return new ctor();
  } catch {
    return null;
  }
}

function playTone(ctx: AudioContext, freq: number, startOffset: number, duration: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.06, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration);
}

export function playSoundCue(cue: SoundCue, enabled: boolean): void {
  if (!enabled) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  if (cue === 'found') {
    playTone(ctx, 523.25, 0, 0.14);
    playTone(ctx, 659.25, 0.08, 0.18);
  } else if (cue === 'complete') {
    playTone(ctx, 523.25, 0, 0.14);
    playTone(ctx, 659.25, 0.1, 0.14);
    playTone(ctx, 783.99, 0.2, 0.28);
  } else {
    playTone(ctx, 220, 0, 0.1);
  }
}
