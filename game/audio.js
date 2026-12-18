// Tiny WebAudio synth for Cinder, Tide & Thorn: flips, hits and jingles, no audio files.
"use strict";

const Sound = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, gain) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain || 0.12, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(start, dur, gain) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + start;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const amp = ctx.createGain(); amp.gain.value = gain || 0.08;
    const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = 1400;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggle() { muted = !muted; return muted; },
    isMuted() { return muted; },
    flip() { noise(0, 0.14, 0.07); tone(660, 0.02, 0.1, "triangle", 0.05); },
    select() { tone(520, 0, 0.08, "triangle", 0.07); },
    clashWin() { tone(392, 0, 0.16, "triangle", 0.13); tone(587, 0.09, 0.2, "triangle", 0.13); noise(0, 0.12, 0.05); },
    clashLose() { tone(220, 0, 0.22, "sawtooth", 0.06); tone(165, 0.12, 0.28, "sawtooth", 0.06); },
    tie() { tone(330, 0, 0.18, "square", 0.05); },
    burn() { noise(0, 0.3, 0.1); tone(180, 0, 0.3, "sawtooth", 0.05); },
    heal() { tone(523, 0, 0.18, "sine", 0.1); tone(784, 0.1, 0.24, "sine", 0.1); },
    shield() { tone(440, 0, 0.14, "triangle", 0.1); tone(440, 0.14, 0.2, "triangle", 0.08); },
    victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.16, 0.42, "triangle", 0.14)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.2, 0.46, "triangle", 0.12)); },
  };
})();
