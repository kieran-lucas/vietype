/**
 * Zero-dependency Web Audio API keystroke feedback synthesizer.
 * Disabled by default; AudioContext is lazily initialized only after explicit
 * user interaction when soundEnabled is true.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function playKeystrokeSound(volume: number, isError = false): void {
  const ctx = getAudioContext();
  if (!ctx || volume <= 0) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isError ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isError ? 220 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(isError ? 140 : 260, now + 0.025);

    const peak = Math.min(0.18, Math.max(0.01, volume * 0.16));
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // Ignore audio errors silently
  }
}
