/* Procedural Web Audio API Sound Studio for HanziFlow 1000.
   Zero external audio assets required — ultra-fast tactile feedback + pentatonic combo chimes + tone pitch synthesizer. */
(function (HF) {
  'use strict';

  const LS_SFX = 'hanziflow_sfx_v1';
  let settings = { enabled: true, volume: 0.72, theme: 'jade', hoverTick: false };
  try {
    const saved = JSON.parse(localStorage.getItem(LS_SFX));
    if (saved && typeof saved === 'object') settings = Object.assign(settings, saved);
  } catch (e) { /* ignore */ }

  function saveSettings() {
    try { localStorage.setItem(LS_SFX, JSON.stringify(settings)); } catch (e) { /* ignore */ }
  }

  let ctx = null;
  let master = null;
  let noiseBuf = null;

  // Chinese major pentatonic frequencies (C5 -> E6) for ascending combo chimes
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

  function ensureContext() {
    if (!settings.enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;

      master = ctx.createGain();
      master.gain.value = settings.volume;
      master.connect(comp);
      comp.connect(ctx.destination);

      // Reusable filtered noise buffer for paper/silk swoosh
      const len = Math.floor(ctx.sampleRate * 0.4);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.18) * 0.65;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (master) master.gain.setTargetAtTime(settings.volume, ctx.currentTime, 0.015);
    return ctx;
  }

  function toneBurst(freqStart, freqEnd, dur, type, gainPeak, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainPeak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function play(name, opts = {}) {
    if (!settings.enabled) return;
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime;
    const crisp = settings.theme === 'studio';

    switch (name) {
      case 'tap': {
        // Tactile bamboo/jade click
        const f0 = crisp ? 680 : 510;
        const f1 = crisp ? 340 : 250;
        toneBurst(f0, f1, 0.045, 'sine', 0.16);
        toneBurst(f0 * 2.1, f1 * 1.6, 0.024, 'triangle', 0.06);
        break;
      }

      case 'pop': {
        // Tile selection bubble pop
        toneBurst(340, 590, 0.065, 'sine', 0.15);
        break;
      }

      case 'flip': {
        // Silk/card swoosh using bandpass filtered noise + soft tick
        if (!noiseBuf) break;
        const src = c.createBufferSource();
        src.buffer = noiseBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.8;
        bp.frequency.setValueAtTime(520, t);
        bp.frequency.exponentialRampToValueAtTime(2200, t + 0.09);
        bp.frequency.exponentialRampToValueAtTime(760, t + 0.18);
        const g = c.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
        src.connect(bp);
        bp.connect(g);
        g.connect(master);
        src.start(t);
        src.stop(t + 0.2);
        toneBurst(420, 610, 0.05, 'triangle', 0.06);
        break;
      }

      case 'reveal': {
        // Gentle shimmer on revealing blind word
        toneBurst(587.33, 587.33, 0.24, 'sine', 0.12, 0);
        toneBurst(880.0, 880.0, 0.28, 'sine', 0.08, 0.04);
        break;
      }

      case 'correct': {
        // Ascending pentatonic chime tied to combo streak!
        const combo = Math.max(1, opts.combo || 1);
        const idx = Math.min(PENTATONIC.length - 1, combo - 1);
        const root = PENTATONIC[idx];
        const fifth = root * 1.498;
        toneBurst(root, root, 0.26, crisp ? 'triangle' : 'sine', 0.22, 0);
        toneBurst(root * 2, root * 2, 0.18, 'sine', 0.09, 0.015);
        if (combo >= 3) {
          toneBurst(fifth, fifth, 0.3, 'sine', 0.14, 0.06);
        }
        if (combo >= 5) {
          toneBurst(root * 2.5, root * 2.5, 0.28, 'sine', 0.08, 0.11);
        }
        break;
      }

      case 'wrong': {
        // Calm low woodblock double-tap (never harsh)
        toneBurst(220, 175, 0.09, 'triangle', 0.18, 0);
        toneBurst(175, 138, 0.14, 'sine', 0.16, 0.075);
        break;
      }

      case 'mastered': {
        // Warm 4-note guzheng-inspired arpeggio
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          toneBurst(f, f, 0.38, 'triangle', 0.16, i * 0.055);
          toneBurst(f * 2, f * 2, 0.25, 'sine', 0.06, i * 0.055);
        });
        break;
      }

      case 'complete': {
        // Full session celebration cascade
        [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          toneBurst(f, f, 0.52, 'sine', 0.16, i * 0.065);
          toneBurst(f * 0.5, f * 0.5, 0.45, 'triangle', 0.07, i * 0.065);
        });
        break;
      }

      case 'tick': {
        // Crisp arcade timer tick
        toneBurst(980, 740, 0.025, 'sine', 0.09);
        break;
      }

      case 'blitzStart': {
        [440, 587.33, 880].forEach((f, i) => toneBurst(f, f, 0.16, 'triangle', 0.17, i * 0.07));
        break;
      }

      case 'blitzEnd': {
        [783.99, 659.25, 523.25].forEach((f, i) => toneBurst(f, f, 0.22, 'sine', 0.15, i * 0.09));
        break;
      }
    }
  }

  /**
   * Synthesizes Mandarin tone pitch contour(s) as musical glides!
   * tones: array of 1..5
   */
  function playToneContour(tones) {
    if (!settings.enabled || !Array.isArray(tones) || !tones.length) return;
    const c = ensureContext();
    if (!c) return;
    const baseTime = c.currentTime + 0.02;
    const stepDur = 0.31;
    const gap = 0.06;

    tones.forEach((tone, idx) => {
      const t0 = baseTime + idx * (stepDur + gap);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';

      if (tone === 1) {
        osc.frequency.setValueAtTime(340, t0);
        osc.frequency.linearRampToValueAtTime(340, t0 + stepDur);
      } else if (tone === 2) {
        osc.frequency.setValueAtTime(215, t0);
        osc.frequency.exponentialRampToValueAtTime(345, t0 + stepDur);
      } else if (tone === 3) {
        osc.frequency.setValueAtTime(215, t0);
        osc.frequency.exponentialRampToValueAtTime(152, t0 + stepDur * 0.52);
        osc.frequency.exponentialRampToValueAtTime(275, t0 + stepDur);
      } else if (tone === 4) {
        osc.frequency.setValueAtTime(365, t0);
        osc.frequency.exponentialRampToValueAtTime(165, t0 + stepDur);
      } else {
        // Tone 5 neutral: light short tap
        osc.frequency.setValueAtTime(245, t0);
        osc.frequency.linearRampToValueAtTime(220, t0 + 0.13);
      }

      const dur = tone === 5 ? 0.14 : stepDur;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.18, t0 + 0.03);
      g.gain.setValueAtTime(0.16, t0 + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  HF.sfx = {
    play,
    playToneContour,
    unlock: ensureContext,
    getSettings: () => Object.assign({}, settings),
    setEnabled(val) {
      settings.enabled = Boolean(val);
      saveSettings();
      if (settings.enabled) play('pop');
    },
    setVolume(v) {
      settings.volume = Math.max(0, Math.min(1, Number(v) || 0));
      saveSettings();
      if (master && ctx) master.gain.setTargetAtTime(settings.volume, ctx.currentTime, 0.02);
    },
    setTheme(t) {
      settings.theme = t === 'studio' ? 'studio' : 'jade';
      saveSettings();
      play('correct', { combo: 2 });
    },
  };
})(window.HF = window.HF || {});
