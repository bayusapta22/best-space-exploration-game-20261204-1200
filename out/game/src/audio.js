// Starfall Survey — every sound is synthesized in code (WebAudio, no audio files):
// a scan ping that answers, a discovery chime, a soft thud for a hard impact.
// The context is created lazily on the first real input, so a silent page never errors.
export function makeAudio() {
  return { ctx: null, master: null, enabled: true };
}

function ensure(audio) {
  if (!audio.enabled) return null;
  try {
    if (!audio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        audio.enabled = false;
        return null;
      }
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.16;
      audio.master.connect(audio.ctx.destination);
    }
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    audio.enabled = false;
    return null;
  }
}

function tone(audio, freq, dur, type, when, slideTo) {
  const ctx = ensure(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + when);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + when + dur);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.05);
  } catch {
    // Sound is garnish: a failed note never stops the game.
  }
}

/** The scan ping: a short blip that answers with a lower echo. */
export function playPing(audio) {
  tone(audio, 880, 0.18, 'sine', 0);
  tone(audio, 587, 0.3, 'sine', 0.12);
}

/** A discovery lands: three rising notes. */
export function playChime(audio) {
  tone(audio, 523, 0.22, 'triangle', 0);
  tone(audio, 659, 0.22, 'triangle', 0.09);
  tone(audio, 784, 0.4, 'triangle', 0.18);
}

/** A hard impact: a low thud. */
export function playThud(audio) {
  tone(audio, 140, 0.22, 'sawtooth', 0, 55);
}

/** A soft click for setting a nav target. */
export function playBlip(audio) {
  tone(audio, 660, 0.08, 'square', 0);
}
