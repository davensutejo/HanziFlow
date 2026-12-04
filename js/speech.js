/* Mandarin Speech Synthesis & Studio Neural MP3 Controller */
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
  let manifestListeners = [];
  let playToken = 0;
  let pendingTimer = null;
  let safetyTimer = null;
  let activeUtterance = null;
  let manifest = null;
  let manifestLoaded = false;
  let audioPlayer = null;
  let audioUnlocked = false;

  function isCantonese(v) {
    return Boolean(v && /zh[-_]HK|yue|cantonese|sinji|tracy|danny/i.test(`${v.lang || ''} ${v.name || ''}`));
  }

  function isGoogleRemoteVoice(v) {
    return Boolean(v && !v.localService && /^google/i.test(v.name || ''));
  }

  function getSlowRate(baseRate, isAudio = false) {
    const base = Number(baseRate) || Number(prefs.rate) || 0.9;
    if (isAudio) {
      return Number(Math.max(0.55, Math.min(0.68, base * 0.65)).toFixed(2));
    }
    return Number(Math.max(0.35, Math.min(0.5, base * 0.5)).toFixed(2));
  }

  function getClipRate(baseRate, isSlow = false) {
    if (isSlow) return getSlowRate(baseRate, true);
    const base = Number(baseRate) || Number(prefs.rate) || 0.9;
    if (base <= 0.72) return 0.75;
    if (base <= 0.96) return 1.0;
    return 1.12;
  }

  function clearTimers() {
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  }

  function clearSpeaking() {
    if (activeEl) {
      activeEl.classList.remove('is-speaking');
      activeEl = null;
    }
  }

  function getPlayer() {
    if (!audioPlayer && typeof Audio !== 'undefined') {
      audioPlayer = new Audio();
      audioPlayer.preload = 'auto';
    }
    return audioPlayer;
  }

  function clearAudioHandlers(p) {
    if (!p) return;
    p.onended = null;
    p.onerror = null;
    p.onloadedmetadata = null;
    p.onplaying = null;
  }

  function stopAudioPlayer() {
    if (!audioPlayer) return;
    clearAudioHandlers(audioPlayer);
    try { audioPlayer.pause(); } catch (e) { /* ignore */ }
  }

  function unlock() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    const p = getPlayer();
    if (!p || (p.src && !p.paused)) return;
    try {
      p.muted = true;
      p.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const pr = p.play();
      if (pr && typeof pr.then === 'function') {
        pr.then(() => {
          p.pause();
          p.muted = false;
        }).catch(() => {
          p.muted = false;
        });
      } else {
        p.muted = false;
      }
    } catch (e) {
      p.muted = false;
    }
  }

  function lookupClip(text) {
    if (!manifest || !manifest.clips || !text) return null;
    const raw = String(text);
    const trimmed = raw.trim();
    const rel = manifest.clips[raw] || manifest.clips[trimmed];
    if (!rel) return null;
    return manifest.rev ? `audio/${rel}?v=${encodeURIComponent(manifest.rev)}` : `audio/${rel}`;
  }

  function getAudioInfo() {
    const count = (manifest && manifest.clips) ? Object.keys(manifest.clips).length : 0;
    return {
      mode: count > 0 ? 'studio' : 'browser',
      voice: (manifest && manifest.voice) || '',
      provider: (manifest && manifest.provider) || '',
      clipCount: count,
      loaded: manifestLoaded,
    };
  }

  function loadManifest() {
    if (typeof fetch !== 'function' || typeof window === 'undefined' || typeof document === 'undefined') {
      manifestLoaded = true;
      return Promise.resolve(null);
    }
    return fetch('audio/manifest.json', { cache: 'no-cache' })
      .then((res) => (res && res.ok ? res.json() : null))
      .then((data) => {
        manifestLoaded = true;
        if (data && data.clips && typeof data.clips === 'object') {
          manifest = data;
        } else {
          manifest = null;
        }
        const info = getAudioInfo();
        manifestListeners.forEach((fn) => {
          try { fn(info); } catch (e) { /* ignore */ }
        });
        return manifest;
      })
      .catch(() => {
        manifestLoaded = true;
        manifest = null;
        return null;
      });
  }

  function loadVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    const rawChinese = all.filter((v) => /^zh|cmn/i.test(v.lang) || /chinese|mandarin|普通话|國語/i.test(v.name));
    const mandarin = rawChinese.filter((v) => !isCantonese(v));
    zhVoices = (mandarin.length ? mandarin : rawChinese).slice();

    zhVoices.sort((a, b) => {
      const rankVoice = (v) => {
        if (isCantonese(v)) return 2;
        return /zh[-_]CN/i.test(v.lang) ? 0 : 1;
      };
      return rankVoice(a) - rankVoice(b);
    });

    if (zhVoices.length > 0 && prefs.voiceURI && !zhVoices.some((v) => v.voiceURI === prefs.voiceURI)) {
      prefs.voiceURI = '';
    }
    listeners.forEach((fn) => fn(zhVoices));
    return zhVoices;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    loadVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }
  loadManifest();

  function playSpeechSynth(text, el, token, isSlow, rate, opts) {
    if (token !== playToken) return false;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (opts.tones && HF.sfx) HF.sfx.playToneContour(opts.tones);
      clearSpeaking();
      return false;
    }

    const voices = zhVoices.length ? zhVoices : loadVoices();
    if (!voices.length) {
      // Graceful fallback: play synthesized tone contour so user still gets immediate acoustic feedback
      if (opts.tones && HF.sfx) HF.sfx.playToneContour(opts.tones);
      if (el) {
        activeEl = el;
        el.classList.add('is-speaking');
        setTimeout(() => { if (token === playToken) clearSpeaking(); }, 650);
      }
      if (opts.onNoVoice) opts.onNoVoice();
      return false;
    }

    let chosen = voices.find((v) => v.voiceURI === prefs.voiceURI) || voices[0];
    // Chrome remote Google Mandarin voices clamp low rate values; fall back to local Mandarin for Slow if installed
    if (isSlow && isGoogleRemoteVoice(chosen)) {
      const localZh = voices.find((v) => v.localService && !isCantonese(v));
      if (localZh) chosen = localZh;
    }

    const canPauseClauses = isSlow && isGoogleRemoteVoice(chosen) && /[，。！？；、]/.test(text);
    const chunks = canPauseClauses
      ? text.split(/(?<=[，。！？；、])/).map((s) => s.trim()).filter(Boolean)
      : [text];
    if (!chunks.length) chunks.push(text);

    const speakNow = () => {
      if (token !== playToken) return;

      const speakChunk = (idx) => {
        if (token !== playToken || idx >= chunks.length) return;
        const utt = new SpeechSynthesisUtterance(chunks[idx]);
        activeUtterance = utt;
        utt.voice = chosen;
        utt.lang = chosen.lang || 'zh-CN';
        utt.rate = rate;
        utt.pitch = 1.0;

        const finishUtterance = () => {
          if (token !== playToken) return;
          clearTimers();
          activeUtterance = null;
          if (idx + 1 < chunks.length) {
            pendingTimer = setTimeout(() => speakChunk(idx + 1), 320);
          } else {
            clearSpeaking();
            if (opts.onEnd) opts.onEnd();
          }
        };

        utt.onend = finishUtterance;
        utt.onerror = () => {
          if (token !== playToken) return;
          clearTimers();
          activeUtterance = null;
          clearSpeaking();
          if (opts.onEnd) opts.onEnd();
        };

        safetyTimer = setTimeout(() => {
          if (token !== playToken) return;
          activeUtterance = null;
          clearSpeaking();
        }, Math.max(4000, [...text].length * 900));

        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utt);
      };

      speakChunk(0);
    };

    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        pendingTimer = setTimeout(speakNow, 60);
      } else {
        speakNow();
      }
      return true;
    } catch (e) {
      clearTimers();
      clearSpeaking();
      activeUtterance = null;
      return false;
    }
  }

  function playStaticClip(url, text, targetRate, el, token, opts, fallbackFn) {
    const p = getPlayer();
    if (!p) {
      return fallbackFn();
    }

    stopAudioPlayer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch (e) { /* ignore */ }
    }

    const applyRate = () => {
      try {
        p.preservesPitch = true;
        p.mozPreservesPitch = true;
        p.webkitPreservesPitch = true;
        p.defaultPlaybackRate = targetRate;
        p.playbackRate = targetRate;
      } catch (e) { /* ignore */ }
    };

    applyRate();
    p.muted = false;
    p.onloadedmetadata = () => {
      if (token === playToken) applyRate();
    };
    p.onplaying = () => {
      if (token === playToken) applyRate();
    };
    p.onended = () => {
      if (token !== playToken) return;
      clearTimers();
      clearAudioHandlers(p);
      clearSpeaking();
      if (opts.onEnd) opts.onEnd();
    };
    p.onerror = () => {
      if (token !== playToken) return;
      clearTimers();
      clearAudioHandlers(p);
      fallbackFn();
    };

    safetyTimer = setTimeout(() => {
      if (token !== playToken) return;
      clearAudioHandlers(p);
      clearSpeaking();
    }, Math.max(6000, [...text].length * 1100));

    p.src = url;
    try {
      const pr = p.play();
      if (pr && typeof pr.catch === 'function') {
        pr.catch(() => {
          if (token !== playToken) return;
          clearTimers();
          clearAudioHandlers(p);
          fallbackFn();
        });
      }
      return true;
    } catch (e) {
      clearTimers();
      clearAudioHandlers(p);
      return fallbackFn();
    }
  }

  function speak(text, opts = {}) {
    if (!text) return false;
    const token = ++playToken;
    clearTimers();
    clearSpeaking();
    stopAudioPlayer();
    activeUtterance = null;

    const el = opts.el || null;
    const isSlow = Boolean(opts.slow);
    const clipUrl = lookupClip(text);
    const ttsRate = opts.rate || (isSlow ? getSlowRate(prefs.rate, false) : prefs.rate);
    const clipRate = opts.rate || getClipRate(prefs.rate, isSlow);

    if (el) {
      activeEl = el;
      el.classList.add('is-speaking');
    }
    if (opts.onStart) opts.onStart();

    if (clipUrl) {
      return playStaticClip(clipUrl, text, clipRate, el, token, opts, () =>
        playSpeechSynth(text, el, token, isSlow, ttsRate, opts)
      );
    }
    return playSpeechSynth(text, el, token, isSlow, ttsRate, opts);
  }

  function stop() {
    playToken++;
    clearTimers();
    activeUtterance = null;
    stopAudioPlayer();
    clearSpeaking();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    }
  }

  HF.speech = {
    speak,
    stop,
    unlock,
    loadVoices,
    loadManifest,
    getAudioInfo,
    onManifestChange: (fn) => manifestListeners.push(fn),
    getSlowRate,
    getClipRate,
    getVoices: () => (zhVoices.length ? zhVoices : loadVoices()),
    onVoicesChange: (fn) => listeners.push(fn),
    getPrefs: () => Object.assign({}, prefs),
    setVoice(uri) { prefs.voiceURI = uri || ''; save(); },
    setRate(r) { prefs.rate = Number(r) || 0.9; save(); },
    setAutoPlay(v) { prefs.autoPlay = Boolean(v); save(); },
  };
})(window.HF = window.HF || {});
