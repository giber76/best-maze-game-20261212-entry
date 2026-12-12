// Synthesised sound only: no files, no network, and nothing plays until the
// player has pressed or clicked something.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const Factory = window.AudioContext || window.webkitAudioContext;
      if (Factory) context = new Factory();
    }
    if (context && context.state === "suspended") context.resume();
    return context;
  }

  function tone(freq, seconds, type = "sine", gain = 0.05, slide = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + seconds);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    step() { tone(180 + Math.random() * 40, 0.05, "triangle", 0.012); },
    shard() { tone(880, 0.16, "sine", 0.06, 440); setTimeout(() => tone(1320, 0.18, "sine", 0.045), 70); },
    gem() { tone(1175, 0.09, "triangle", 0.035, 180); },
    dash() { tone(320, 0.14, "sawtooth", 0.025, 420); },
    ping() { tone(660, 0.34, "sine", 0.04, -220); },
    hurt() { tone(190, 0.24, "square", 0.05, -110); },
    gate() { tone(523, 0.22, "triangle", 0.06); setTimeout(() => tone(784, 0.3, "triangle", 0.06), 130); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.06), i * 120)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.055), i * 140)); },
  };
}
