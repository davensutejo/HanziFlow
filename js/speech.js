/* Mandarin Speech Synthesis & Audio Status Controller */
(function (HF) {
  'use strict';

  const LS_SPEECH = 'hanziflow_speech_v1';
  let prefs = { voiceURI: '', rate: 0.9, autoPlay: true };
  try {
    const saved = JSON.parse(localStorage.getItem(LS_SPEECH));
    if (saved && typeof saved === 'object') prefs = Object.assign(prefs, saved);
  } catch (e) { /* ignore */ }

  function save() {
    try { localStorage.setItem(LS_SPEECH, JSON.stringify(prefs)); } catch (e) { /* ignore */ }
  }

  let zhVoices = [];
  let activeEl = null;
  let listeners = [];

  function loadVoices() {
    if (!('speechSynthesis' in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    zhVoices = all.filter((v) => /^zh|cmn/i.test(v.lang) || /chinese|mandarin|普通话|國語/i.test(v.name));
    // Prefer zh-CN Mainland Mandarin first, then zh-TW
    zhVoices.sort((a, b) => {
      const aCN = /zh[-_]CN/i.test(a.lang) ? 0 : 1;
      const bCN = /zh[-_]CN/i.test(b.lang) ? 0 : 1;
      return aCN - bCN;
    });
    if (prefs.voiceURI && !zhVoices.some((v) => v.voiceURI === prefs.voiceURI)) {
      prefs.voiceURI = '';
    }
    listeners.forEach((fn) => fn(zhVoices));
    return zhVoices;
  }

  if ('speechSynthesis' in window) {
    loadVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function clearSpeaking() {
    if (activeEl) {
      activeEl.classList.remove('is-speaking');
      activeEl = null;
    }
  }

  function speak(text, opts = {}) {
    if (!text) return false;
    clearSpeaking();
    const el = opts.el || null;
    const rate = opts.rate || prefs.rate;

    if (!('speechSynthesis' in window)) {
      if (opts.tones && HF.sfx) HF.sfx.playToneContour(opts.tones);
      return false;
    }

    const voices = zhVoices.length ? zhVoices : loadVoices();
    if (!voices.length) {
      // Graceful fallback: play synthesized tone contour so user still gets immediate acoustic feedback
      if (opts.tones && HF.sfx) HF.sfx.playToneContour(opts.tones);
      if (el) {
        el.classList.add('is-speaking');
        setTimeout(() => el.classList.remove('is-speaking'), 650);
      }
      if (opts.onNoVoice) opts.onNoVoice();
      return false;
    }

    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      const chosen = voices.find((v) => v.voiceURI === prefs.voiceURI) || voices[0];
      utt.voice = chosen;
      utt.lang = chosen.lang || 'zh-CN';
      utt.rate = rate;
      utt.pitch = 1.0;

      if (el) {
        activeEl = el;
        el.classList.add('is-speaking');
      }
      if (opts.onStart) opts.onStart();

      utt.onend = () => {
        clearSpeaking();
        if (opts.onEnd) opts.onEnd();
      };
      utt.onerror = () => {
        clearSpeaking();
        if (opts.onEnd) opts.onEnd();
      };

      window.speechSynthesis.speak(utt);
      return true;
    } catch (e) {
      clearSpeaking();
      return false;
    }
  }

  function stop() {
    clearSpeaking();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    }
  }

  HF.speech = {
    speak,
    stop,
    getVoices: () => (zhVoices.length ? zhVoices : loadVoices()),
    onVoicesChange: (fn) => listeners.push(fn),
    getPrefs: () => Object.assign({}, prefs),
    setVoice(uri) { prefs.voiceURI = uri || ''; save(); },
    setRate(r) { prefs.rate = Number(r) || 0.9; save(); },
    setAutoPlay(v) { prefs.autoPlay = Boolean(v); save(); },
  };
})(window.HF = window.HF || {});
