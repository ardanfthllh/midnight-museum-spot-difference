// audio.js — tiny synthesized sound effects for The Midnight Museum.
// No audio files, no network: every sound is a few WebAudio oscillators.
// The context is created lazily on the first user gesture (browser rule),
// and everything is a no-op until then, so screenshots stay silent.
'use strict';

const MuseumAudio = (() => {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  // One soft note: oscillator + gain envelope.
  function tone(freq, startIn, dur, type, peak) {
    if (muted || !ensureContext()) return;
    const t0 = ctx.currentTime + startIn;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak || 0.16, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A little pitch slide, for whooshes and sad trombones.
  function slide(from, to, startIn, dur, type, peak) {
    if (muted || !ensureContext()) return;
    const t0 = ctx.currentTime + startIn;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak || 0.14, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },

    // Found one! A bright two-note chime that climbs with the combo.
    found(combo) {
      const base = 660 * Math.pow(1.059, Math.min(combo, 8));
      tone(base, 0, 0.16, 'sine', 0.18);
      tone(base * 1.5, 0.07, 0.22, 'sine', 0.18);
      tone(base * 2, 0.14, 0.26, 'triangle', 0.10);
    },
    // Wrong click: low buzz, combo broken.
    wrong() {
      slide(220, 110, 0, 0.28, 'sawtooth', 0.07);
      tone(98, 0.02, 0.3, 'square', 0.05);
    },
    // Hint lantern: a soft magical shimmer.
    hint() {
      tone(880, 0, 0.3, 'sine', 0.10);
      tone(1174, 0.09, 0.3, 'sine', 0.10);
      tone(1568, 0.18, 0.4, 'sine', 0.08);
    },
    // Clicking an already-found ring: gentle "already got it" blip.
    already() { tone(440, 0, 0.1, 'triangle', 0.08); },
    // Gallery cleared: a small fanfare arpeggio.
    galleryClear() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.16));
      tone(1318, 0.46, 0.5, 'sine', 0.14);
    },
    // Whole museum restored: the big finish.
    museumClear() {
      [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.45, 'triangle', 0.16));
      tone(1568, 0.82, 0.8, 'sine', 0.15);
      tone(784, 0.82, 0.8, 'sine', 0.08);
    },
    // Time ran out on a gallery.
    timeUp() {
      slide(392, 196, 0, 0.5, 'triangle', 0.13);
      slide(330, 165, 0.35, 0.6, 'triangle', 0.11);
    },
    // UI buttons.
    click() { tone(740, 0, 0.07, 'triangle', 0.07); },
  };
})();

window.MuseumAudio = MuseumAudio;
