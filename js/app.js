/* HanziFlow 1000: Interactive UI Controller, Card-Stock Animations, Flow Sessions, Atlas, Lab & Blitz Arcade */
(function (HF) {
  'use strict';

  const esc = (s) => HF.tones.escapeHtml(s);
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const ICONS = {
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    wave: '<path d="M2 12h3l2-6 4 12 4-10 3 6 2-2h2"/>',
    slow: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    spark: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    seed: '<path d="M12 22v-9"/><path d="M12 13c0-5 4-8 8-8 0 4-3 8-8 8z"/><path d="M12 13c0-4-3-7-7-7 0 4 3 7 7 7z"/>',
    gem: '<polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><line x1="2" y1="9" x2="22" y2="9"/>',
    puzzle: '<path d="M19 13v-2a2 2 0 0 0-2-2h-2V7a2 2 0 1 0-4 0v2H7a2 2 0 0 0-2 2v3h2a2 2 0 1 1 0 4H5v3a2 2 0 0 0 2 2h4v-2a2 2 0 1 1 4 0v2h4a2 2 0 0 0 2-2v-3h-2a2 2 0 1 1 0-4h2z"/>',
    flame: '<path d="M8.5 14.5A4.5 4.5 0 0 0 13 19a4.5 4.5 0 0 0 4.5-4.5c0-3-2.5-5-4-7.5-1.5 2-2 3.5-2 3.5s-1-1-1.5-2.5c-1.2 1.5-1.5 3.5-1.5 6.5z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    trophy: '<path d="M6 9H4a2 2 0 0 1-2-2V5h4"/><path d="M18 9h2a2 2 0 0 0 2-2V5h-4"/><path d="M6 5h12v6a6 6 0 0 1-12 0V5z"/><path d="M12 17v4"/><path d="M8 21h8"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z"/>',
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };

  function svg(name, size = 15, filled = false) {
    const body = ICONS[name] || ICONS.spark;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">${body}</svg>`;
  }

  let activeTab = 'flow';
  let flow = null;
  let grind = null;
  let grindTimer = null;
  let grindAutoTimer = null;
  let labPuzzle = null;
  let labPlaced = [];
  let labPool = [];
  let labSolved = false;
  let labStartedAt = 0;
  let labWrongAttempts = 0;
  let blitz = null;
  let blitzTimer = null;
  let deckState = null;

  const atlasState = {
    search: '',
    chapter: 'all',
    topic: 'all',
    status: 'all',
    blind: { hanzi: false, pinyin: false, meaning: false },
    revealed: new Set(),
    limit: 84,
    filtered: [],
  };

  let modalWordId = null;

  /* ---------- Visual Particles & Toasts ---------- */
  function spawnFloat(text, x, y, color = 'var(--color-mint-deep)') {
    const layer = $('#fx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'fx-float';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }

  function spawnBurst(x, y, colors = ['var(--color-mint)', 'var(--color-accent)', 'var(--color-accent-2)']) {
    const layer = $('#fx-layer');
    if (!layer) return;
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('div');
      p.className = 'fx-spark';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const dist = 36 + Math.random() * 44;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.backgroundColor = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      layer.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  }

  function elementCenter(el) {
    if (!el) return { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function showToast(msg, iconName = 'spark', tone = 'blue') {
    const c = $('#toast-container');
    if (!c) return;
    const borderCol = tone === 'error' ? 'var(--color-error)' : tone === 'amber' ? 'var(--color-accent-deep)' : 'var(--color-accent-2)';
    const el = document.createElement('div');
    el.className = 'toast-item modal-pop';
    el.style.borderColor = borderCol;
    el.innerHTML = `<span style="color:${borderCol};display:inline-flex">${svg(iconName, 14)}</span><span>${esc(msg)}</span>`;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity var(--dur-short) var(--ease-in)';
      setTimeout(() => el.remove(), 240);
    }, 3600);
  }

  /* ---------- Script Helper ---------- */
  function wText(w) {
    return HF.engine.getState().script === 'trad' ? w.trad : w.simp;
  }
  function altText(w) {
    return HF.engine.getState().script === 'trad' ? w.simp : w.trad;
  }
  function exText(ex) {
    return HF.engine.getState().script === 'trad' ? ex.tr : ex.zh;
  }
  function useText(u) {
    return HF.engine.getState().script === 'trad' ? (u.t || u.p) : u.p;
  }

  function speakWord(w, el, slow = false) {
    const tones = HF.tones.getTones(w.pinyin, [...w.simp].length);
    const rate = slow ? 0.62 : HF.speech.getPrefs().rate;
    HF.speech.speak(w.simp, {
      el,
      rate,
      tones,
      onNoVoice: () => showToast('Playing tone pitch synth (no Mandarin TTS voice found)', 'music', 'amber'),
    });
  }

  function speakSentence(text, el) {
    HF.speech.speak(text, {
      el,
      onNoVoice: () => showToast('Install a Chinese voice in OS settings for sentence audio', 'volume', 'amber'),
    });
  }

  function handleBadges(badges) {
    if (!badges || !badges.length) return;
    badges.forEach((b) => {
      HF.sfx.play('mastered');
      showToast(`Badge unlocked: ${b.name}`, b.icon, 'amber');
    });
  }

  /* ---------- Global Header & Audio Studio Wiring ---------- */
  function refreshHeader() {
    const st = HF.engine.getState();
    const lv = HF.engine.getLevel();
    const stats = HF.engine.getStats(HF.VOCAB);
    const sfx = HF.sfx.getSettings();

    $('#hdr-streak').textContent = `${st.streak.count || 0}d`;
    $('#hdr-xp').textContent = `${st.xp} XP`;
    $('#script-badge-char').textContent = st.script === 'trad' ? '繁' : '简';
    $('#script-badge-label').textContent = st.script === 'trad' ? 'Traditional' : 'Simplified';
    $('#sfx-icon').innerHTML = svg(sfx.enabled ? 'volume' : 'mute', 16);

    if ($('#hero-level-badge')) {
      $('#hero-level-badge').textContent = `Level ${lv.lv}, ${lv.name}`;
      $('#daily-count').textContent = st.today.reviews || 0;
      $('#daily-target').textContent = `/ ${st.dailyGoal}`;
      const ratio = Math.min(1, (st.today.reviews || 0) / st.dailyGoal);
      const circ = 207.3;
      $('#daily-ring').style.strokeDashoffset = (circ * (1 - ratio)).toFixed(1);
      $('#daily-msg').textContent =
        ratio >= 1
          ? 'Daily goal reached. Keep flowing anytime.'
          : st.today.reviews > 0
            ? `${st.dailyGoal - st.today.reviews} quick steps left today.`
            : 'One short session builds momentum.';

      $('#level-xp-bar').style.transform = `scaleX(${Math.max(0.02, lv.pct / 100)})`;
      $('#level-xp-label').textContent = lv.next
        ? `${st.xp} / ${lv.next.minXp} XP to Lv.${lv.next.lv}`
        : `${st.xp} XP, top rank`;

      $('#stat-familiar').textContent = stats.familiarPlus;
      $('#stat-mastered').textContent = stats.mastered;
      const cov = Math.min(75, Math.round(Math.pow(stats.familiarPlus / Math.max(1, stats.total), 0.58) * 75));
      $('#stat-coverage').textContent = `${cov}%`;

      $('#total-vocab-count').textContent = stats.total;
      $('#btn-flow-weak').classList.toggle('is-hidden', !HF.VOCAB.some((w) => {
        const r = HF.engine.getWordRecord(w.id);
        return r.wrong > 0 && r.box < 4;
      }));
      $('#btn-flow-starred').classList.toggle('is-hidden', stats.starred === 0);
      $('#smart-flow-hint').textContent = stats.due > 0 ? `${Math.min(3, stats.due)} due + new` : 'Frontier mix';
    }
  }

  function renderAudioPopover() {
    const sfx = HF.sfx.getSettings();
    const sp = HF.speech.getPrefs();

    const tSfx = $('#toggle-sfx');
    tSfx.textContent = sfx.enabled ? 'On' : 'Off';
    tSfx.classList.toggle('is-active-filter', sfx.enabled);

    $('#sfx-volume').value = Math.round(sfx.volume * 100);
    $('#sfx-vol-label').textContent = `${Math.round(sfx.volume * 100)}%`;

    $$('.sfx-theme-btn').forEach((b) => {
      b.classList.toggle('is-active-filter', b.dataset.sfxTheme === sfx.theme);
    });

    const tAuto = $('#toggle-autoplay');
    tAuto.textContent = sp.autoPlay ? 'On' : 'Off';
    tAuto.classList.toggle('is-active-filter', sp.autoPlay);

    $$('.rate-btn').forEach((b) => {
      b.classList.toggle('is-active-filter', Number(b.dataset.rate) === Number(sp.rate));
    });

    populateVoiceSelect();
  }

  function populateVoiceSelect() {
    const sel = $('#voice-select');
    if (!sel) return;
    const voices = HF.speech.getVoices();
    const cur = HF.speech.getPrefs().voiceURI;
    if (!voices.length) {
      sel.innerHTML = '<option value="">No Chinese voice detected (Tone synth active)</option>';
      return;
    }
    sel.innerHTML = voices
      .map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === cur ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)
      .join('');
  }

  /* ---------- Navigation ---------- */
  function switchTab(tab) {
    if (blitzTimer && tab !== 'arcade') stopBlitz(false);
    if (grind && tab !== 'roadmap') pauseGrindTimers();
    activeTab = tab;
    HF.sfx.play('tap');

    $$('.nav-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    ['flow', 'roadmap', 'atlas', 'lab', 'arcade', 'analytics'].forEach((t) => {
      const sec = $(`#view-${t}`);
      if (sec) sec.classList.toggle('is-hidden', t !== tab);
    });

    if (tab === 'flow' && !flow) {
      renderFlowDashboard();
    } else if (tab === 'roadmap') {
      if (grind) resumeGrindTimers();
      else renderRoadmapView();
    } else if (tab === 'atlas') {
      renderAtlas();
    } else if (tab === 'lab') {
      if (!labPuzzle) nextLabPuzzle();
      else renderLab();
    } else if (tab === 'arcade') {
      if (!blitz || !blitz.active) renderArcadeLobby();
    } else if (tab === 'analytics') {
      renderAnalyticsView();
    }
  }

  /* ---------- VIEW 1: FLOW DASHBOARD & CHAPTERS ---------- */
  function renderFlowDashboard() {
    refreshHeader();
    const vocab = HF.VOCAB || [];
    const grid = $('#chapters-grid');
    if (!grid) return;

    grid.innerHTML = HF.engine.CHAPTERS.map((ch) => {
      const slice = vocab.filter((w) => w.rank >= ch.range[0] && w.rank <= ch.range[1]);
      const fam = slice.filter((w) => {
        const s = HF.engine.getStatus(w.id);
        return s === 'familiar' || s === 'mastered';
      }).length;
      const pct = slice.length ? Math.round((fam / slice.length) * 100) : 0;
      const previewWords = slice.slice(0, 5).map((w) => wText(w)).join('  ');

      return `
        <article class="chapter-card">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:var(--space-sm)">
            <div>
              <div style="font-size:var(--text-xs);font-weight:600;color:var(--color-accent-2)">Chapter ${ch.id}, ranks ${ch.range[0]} to ${ch.range[1]}</div>
              <h3 style="margin-top:var(--space-3xs);font-size:var(--text-lg)">${esc(ch.label)}</h3>
              <p style="font-size:var(--text-xs);color:var(--color-muted);margin-top:var(--space-2xs)">${esc(ch.desc)}</p>
            </div>
            <span class="pill-badge ${pct >= 80 ? 'pill-badge--mint' : ''} mono">${pct}%</span>
          </div>

          <div class="chapter-preview hanzi">${esc(previewWords)}</div>

          <div class="stack-sm" style="gap:var(--space-xs)">
            <div class="meter-track">
              <div class="meter-fill" style="transform:scaleX(${Math.max(0.02, pct / 100)})"></div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
              <span class="mono" style="font-size:var(--text-xs);color:var(--color-muted)">${fam} / ${slice.length} learned</span>
              <div style="display:flex;gap:var(--space-xs)">
                <button type="button" data-browse-ch="${ch.id}" class="stock-btn stock-btn--compact">Explore</button>
                <button type="button" data-flow-ch="${ch.id}" class="stock-btn stock-btn--compact stock-btn--mint">Flow</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');

    const topicRow = $('#topic-pills-row');
    if (topicRow) {
      topicRow.innerHTML = HF.engine.TOPICS.map((t) => {
        const cnt = vocab.filter((w) => w.topic === t).length;
        return `<button type="button" data-flow-topic="${esc(t)}" class="stock-btn stock-btn--compact">
          <span>${esc(t)}</span>
          <span class="mono" style="font-size:var(--text-xs);color:var(--color-muted)">${cnt}</span>
        </button>`;
      }).join('');
    }
  }

  /* ---------- FLOW SESSION RUNNER ---------- */
  function startFlowSession(mode = 'smart', label = 'Smart flow') {
    const steps = HF.engine.buildFlowSession({ mode, count: 6 });
    if (!steps.length) {
      showToast('No matching words found for this filter yet.', 'compass', 'amber');
      return;
    }
    HF.sfx.play('flip');
    flow = {
      mode,
      label,
      steps,
      startedAt: Date.now(),
      idx: 0,
      combo: 0,
      maxCombo: 0,
      right: 0,
      wrong: 0,
      xpEarned: 0,
      answered: false,
      flipped: false,
      leveledWords: [],
    };
    $('#flow-dashboard').classList.add('is-hidden');
    $('#flow-session').classList.remove('is-hidden');
    $('#flow-mode-badge').textContent = label;
    renderFlowStep();
  }

  function exitFlowSession() {
    HF.speech.stop();
    HF.sfx.play('tap');
    flow = null;
    $('#flow-session').classList.add('is-hidden');
    $('#flow-dashboard').classList.remove('is-hidden');
    renderFlowDashboard();
  }

  function updateFlowHUD() {
    if (!flow) return;
    const ratio = (flow.idx + (flow.answered ? 1 : 0)) / Math.max(1, flow.steps.length);
    $('#flow-progress-label').textContent = `Step ${Math.min(flow.idx + 1, flow.steps.length)} / ${flow.steps.length}`;
    $('#flow-progress-bar').style.transform = `scaleX(${Math.max(0.06, Math.min(1, ratio))})`;
    const cp = $('#flow-combo-pill');
    cp.innerHTML = `${svg('flame', 13)}<span>${flow.combo}x</span>`;
    cp.className = `pill-badge mono ${
      flow.combo >= 5 ? 'pill-badge--pear' : flow.combo >= 2 ? 'pill-badge--mint' : ''
    }`;
  }

  function renderFlowStep() {
    if (!flow) return;
    if (flow.idx >= flow.steps.length) {
      renderFlowSummary();
      return;
    }
    flow.answered = false;
    flow.flipped = false;
    updateFlowHUD();

    const step = flow.steps[flow.idx];
    const w = step.word;
    const stage = $('#flow-card-stage');
    const autoPlay = HF.speech.getPrefs().autoPlay;

    if (step.kind === 'spark') {
      const ch = HF.engine.getChapterForRank(w.rank);
      const tones = HF.tones.getTones(w.pinyin, [...w.simp].length);
      stage.innerHTML = `
        <div class="paper-sheet stack-md modal-pop">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
            <div style="display:flex;align-items:center;gap:var(--space-xs)">
              <span class="pill-badge pill-badge--blue">${svg('spark', 13)}<span>New word spark</span></span>
              <span class="mono" style="font-size:var(--text-xs);color:var(--color-muted)">Rank #${w.rank}, Ch.${ch.id}</span>
            </div>
            <div style="display:flex;align-items:center;gap:var(--space-xs)">
              <span class="pill-badge">${esc(w.pos)}</span>
              <button type="button" id="spark-mark-known" class="stock-btn stock-btn--compact" title="Already know this word? Mark mastered">${svg('check', 14)}<span>Already know</span></button>
            </div>
          </div>

          <div class="paper-well" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-md)">
            <div class="stack-sm" style="gap:var(--space-2xs)">
              <div style="display:flex;align-items:baseline;gap:var(--space-sm)">
                <span class="hanzi" style="font-size:3.25rem;font-weight:700;line-height:1.05;color:var(--color-ink)">${esc(wText(w))}</span>
                ${w.simp !== w.trad ? `<span class="hanzi" style="font-size:var(--text-lg);color:var(--color-muted)">(${esc(altText(w))})</span>` : ''}
              </div>
              <div style="font-size:var(--text-lg)">${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</div>
              <div style="font-size:var(--text-md);font-weight:600;color:var(--color-mint-deep);padding-top:var(--space-2xs)">${esc(w.meaning)}</div>
            </div>

            <div class="stack-sm" style="align-items:center;gap:var(--space-xs)">
              ${HF.tones.renderToneContourSVG(w.pinyin, w.simp, flow.idx)}
              <div style="display:flex;align-items:center;gap:var(--space-xs)">
                <button type="button" id="spark-speak" class="stock-btn stock-btn--compact">
                  ${svg('volume', 14)}<span>Speak</span>
                  <span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>
                </button>
                <button type="button" id="spark-slow" class="stock-btn stock-btn--compact" title="Slow 0.62x">${svg('slow', 14)}<span>Slow</span></button>
                <button type="button" id="spark-synth" class="stock-btn stock-btn--compact" title="Play pure tone contour synth">${svg('wave', 14)}</button>
              </div>
            </div>
          </div>

          <div class="stack-sm">
            <div style="font-size:var(--text-sm);font-weight:600;color:var(--color-ink-2)">Ways to use it (tap to hear)</div>
            <div class="usage-grid">
              ${(w.usage || []).map((u) => `
                <button type="button" data-speak-text="${esc(u.p)}" class="speak-chip stock-btn" style="flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-sm) var(--space-md);white-space:normal;text-align:left;gap:var(--space-3xs)">
                  <div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:var(--space-xs)">
                    <span class="hanzi" style="font-size:var(--text-md);font-weight:700">${esc(useText(u))}</span>
                    <span style="color:var(--color-accent-2);display:inline-flex">${svg('volume', 14)}</span>
                  </div>
                  <div style="font-size:var(--text-xs);color:var(--color-accent-2)">${esc(u.py)}</div>
                  <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">${esc(u.m)}</div>
                </button>
              `).join('')}
            </div>
            ${w.note ? `<div class="tip-well" style="display:flex;align-items:flex-start;gap:var(--space-xs)">${svg('bulb', 15)}<span>${esc(w.note)}</span></div>` : ''}
          </div>

          ${w.ex && w.ex[0] ? `
            <button type="button" data-speak-text="${esc(w.ex[0].zh)}" class="speak-chip stock-btn" style="width:100%;flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-md);white-space:normal;text-align:left;gap:var(--space-3xs)">
              <div style="display:flex;align-items:center;justify-content:space-between;width:100%;font-size:var(--text-xs);font-weight:600;color:var(--color-mint-deep)">
                <span>Real conversation example</span>
                <span style="display:inline-flex;align-items:center;gap:var(--space-2xs)">${svg('volume', 14)}<span>Hear sentence</span></span>
              </div>
              <div class="hanzi" style="font-size:var(--text-lg);font-weight:700">${esc(exText(w.ex[0]))}</div>
              <div style="font-size:var(--text-xs);color:var(--color-accent-2)">${esc(w.ex[0].py)}</div>
              <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">${esc(w.ex[0].en)}</div>
            </button>
          ` : ''}

          <div style="display:flex;justify-content:flex-end">
            <button type="button" id="btn-spark-next" class="stock-btn stock-btn--primary">Continue to practice</button>
          </div>
        </div>
      `;

      const spkBtn = $('#spark-speak');
      spkBtn.addEventListener('click', () => speakWord(w, spkBtn, false));
      $('#spark-slow').addEventListener('click', () => speakWord(w, spkBtn, true));
      $('#spark-synth').addEventListener('click', () => HF.sfx.playToneContour(tones));
      $$('#flow-card-stage .speak-chip').forEach((b) => {
        b.addEventListener('click', () => speakSentence(b.dataset.speakText, b));
      });
      $('#spark-mark-known').addEventListener('click', (e) => {
        HF.engine.markKnown(w.id, true);
        HF.sfx.play('mastered');
        const c = elementCenter(e.currentTarget);
        spawnFloat('Mastered', c.x, c.y, 'var(--color-mint-deep)');
        spawnBurst(c.x, c.y);
        flow.idx++;
        renderFlowStep();
      });
      $('#btn-spark-next').addEventListener('click', () => {
        HF.sfx.play('flip');
        const rec = HF.engine.getWordRecord(w.id);
        if (rec.box === 0) HF.engine.recordReview(w.id, true, 5);
        flow.xpEarned += 5;
        flow.idx++;
        renderFlowStep();
      });

      if (autoPlay) setTimeout(() => speakWord(w, spkBtn, false), 180);
      return;
    }

    let promptHTML = '';
    let badgeText = '';
    let badgeIcon = 'bolt';
    if (step.kind === 'cloze') {
      badgeText = 'Context cloze';
      badgeIcon = 'puzzle';
      const sentence = exText(step.ex);
      const target = wText(w);
      const blanked = sentence.replace(target, `<span id="cloze-slot" class="cloze-blank">____</span>`);
      promptHTML = `
        <div style="text-align:center;padding:var(--space-sm) 0" class="stack-sm">
          <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:600">Complete the natural Mandarin sentence:</div>
          <div class="hanzi" style="font-size:var(--text-2xl);font-weight:700;line-height:1.5">${blanked}</div>
          <div style="font-size:var(--text-sm);color:var(--color-accent-2);font-weight:500">“${esc(step.ex.en)}”</div>
        </div>
      `;
    } else if (step.kind === 'ear') {
      badgeText = 'Listening ear';
      badgeIcon = 'headphones';
      promptHTML = `
        <div style="text-align:center;padding:var(--space-md) 0" class="stack-md">
          <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:600">Listen carefully and pick the matching word:</div>
          <div style="display:flex;align-items:center;justify-content:center;gap:var(--space-sm);flex-wrap:wrap">
            <button type="button" id="ear-play-btn" class="stock-btn stock-btn--primary">
              ${svg('volume', 18)}
              <span>Play audio</span>
              <span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>
            </button>
            <button type="button" id="ear-slow-btn" class="stock-btn">${svg('slow', 15)}<span>0.6x</span></button>
            <button type="button" id="ear-synth-btn" class="stock-btn">${svg('wave', 15)}<span>Tone pitch</span></button>
          </div>
          <div id="ear-contour-reveal" class="is-hidden" style="display:flex;justify-content:center">
            ${HF.tones.renderToneContourSVG(w.pinyin, w.simp, 'ear' + flow.idx)}
          </div>
        </div>
      `;
    } else if (step.kind === 'meaning2hanzi') {
      badgeText = 'Meaning to Hanzi';
      badgeIcon = 'compass';
      promptHTML = `
        <div style="text-align:center;padding:var(--space-md) 0" class="stack-sm">
          <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:600">Which Mandarin word means:</div>
          <div style="font-size:var(--text-2xl);font-weight:600;color:var(--color-ink)">${esc(w.meaning)}</div>
          <div style="display:flex;justify-content:center;gap:var(--space-xs);flex-wrap:wrap">
            <span class="pill-badge">${esc(w.pos)}</span>
            ${w.usage && w.usage[0] ? `<span class="pill-badge">Pattern: ${esc(w.usage[0].m)}</span>` : ''}
          </div>
        </div>
      `;
    } else {
      badgeText = 'Snap recall';
      badgeIcon = 'bolt';
      promptHTML = `
        <div style="text-align:center;padding:var(--space-sm) 0" class="stack-xs">
          <div style="display:flex;align-items:center;justify-content:center;gap:var(--space-sm)">
            <span class="hanzi" style="font-size:3.25rem;font-weight:700;line-height:1.05">${esc(wText(w))}</span>
            <button type="button" id="snap-speak-btn" class="stock-btn stock-btn--compact" aria-label="Speak word">${svg('volume', 16)}</button>
          </div>
          <div style="font-size:var(--text-md)">${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</div>
          <div class="mono" style="font-size:var(--text-xs);color:var(--color-muted)">Rank #${w.rank}, ${esc(w.pos)}</div>
        </div>
      `;
    }

    const optionsHTML = step.options.map((opt, oi) => {
      const mainLabel = step.kind === 'hanzi2meaning'
        ? `<div style="font-size:var(--text-md);font-weight:600">${esc(opt.meaning)}</div><div style="font-size:var(--text-xs);color:var(--color-muted)">${esc(opt.pos)}</div>`
        : step.kind === 'ear'
          ? `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:var(--space-xs)"><span class="hanzi" style="font-size:var(--text-xl);font-weight:700">${esc(wText(opt))}</span><span style="font-size:var(--text-xs);color:var(--color-muted)">${esc(opt.pos)}</span></div><div style="font-size:var(--text-xs);color:var(--color-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(opt.meaning)}</div>`
          : `<div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)"><span class="hanzi" style="font-size:var(--text-xl);font-weight:700">${esc(wText(opt))}</span><span style="font-size:var(--text-xs);color:var(--color-muted)">${esc(opt.pos)}</span></div>`;

      return `
        <button type="button" data-opt-idx="${oi}" data-opt-id="${opt.id}" class="flow-opt">
          <span class="opt-key mono">${oi + 1}</span>
          <div style="flex:1;min-width:0">${mainLabel}</div>
        </button>
      `;
    }).join('');

    stage.innerHTML = `
      <div id="challenge-card" class="paper-sheet stack-md modal-pop">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <span class="pill-badge pill-badge--blue">${svg(badgeIcon, 13)}<span>${badgeText}</span></span>
          <span class="hide-sm" style="font-size:var(--text-xs);color:var(--color-muted)">Keys 1 to 4 answer, Space plays audio</span>
        </div>

        ${promptHTML}

        <div class="options-grid">
          ${optionsHTML}
        </div>

        <div id="challenge-feedback" class="is-hidden paper-well stack-sm modal-pop"></div>
      </div>
    `;

    if ($('#ear-play-btn')) {
      const btn = $('#ear-play-btn');
      btn.addEventListener('click', () => speakWord(w, btn, false));
      $('#ear-slow-btn').addEventListener('click', () => speakWord(w, btn, true));
      $('#ear-synth-btn').addEventListener('click', () => {
        $('#ear-contour-reveal').classList.remove('is-hidden');
        HF.sfx.playToneContour(HF.tones.getTones(w.pinyin, [...w.simp].length));
      });
      if (autoPlay) setTimeout(() => speakWord(w, btn, false), 160);
    }
    if ($('#snap-speak-btn')) {
      const btn = $('#snap-speak-btn');
      btn.addEventListener('click', () => speakWord(w, btn, false));
      if (autoPlay) setTimeout(() => speakWord(w, btn, false), 160);
    }

    $$('.flow-opt').forEach((btn) => {
      btn.addEventListener('click', () => submitFlowOption(Number(btn.dataset.optId), btn));
    });
  }

  function submitFlowOption(chosenId, btnEl) {
    if (!flow || flow.answered) return;
    flow.answered = true;
    const step = flow.steps[flow.idx];
    const w = step.word;
    const ok = chosenId === w.id;
    const card = $('#challenge-card');

    $$('.flow-opt').forEach((b) => {
      b.disabled = true;
      const bid = Number(b.dataset.optId);
      if (bid === w.id) b.classList.add('is-correct');
      else if (bid === chosenId && !ok) b.classList.add('is-wrong');
      else b.classList.add('is-dimmed');
    });

    if (ok) {
      flow.combo++;
      if (flow.combo > flow.maxCombo) flow.maxCombo = flow.combo;
      HF.engine.updateBestCombo(flow.combo);
      flow.right++;
      const xpGain = 12 + Math.min(18, (flow.combo - 1) * 3);
      flow.xpEarned += xpGain;
      const res = HF.engine.recordReview(w.id, true, xpGain);
      if (res.leveledWord) flow.leveledWords.push(w);
      handleBadges(res.newBadges);

      HF.sfx.play('correct', { combo: flow.combo });
      card.classList.add('anim-correct');
      const pos = elementCenter(btnEl);
      spawnFloat(`+${xpGain} XP${flow.combo >= 2 ? ` (${flow.combo}x)` : ''}`, pos.x, pos.y, 'var(--color-mint-deep)');
      spawnBurst(pos.x, pos.y);
    } else {
      flow.combo = 0;
      flow.wrong++;
      flow.xpEarned += 3;
      const res = HF.engine.recordReview(w.id, false, 3);
      handleBadges(res.newBadges);
      HF.sfx.play('wrong');
      card.classList.add('anim-wrong');
    }

    if (step.kind === 'cloze' && $('#cloze-slot')) {
      const slot = $('#cloze-slot');
      slot.textContent = wText(w);
      slot.classList.add('filled');
    }
    if ($('#ear-contour-reveal')) $('#ear-contour-reveal').classList.remove('is-hidden');

    updateFlowHUD();
    refreshHeader();

    if (step.kind === 'cloze' && step.ex) {
      setTimeout(() => speakSentence(exText(step.ex), null), 220);
    } else if (step.kind === 'meaning2hanzi') {
      setTimeout(() => speakWord(w, null, false), 220);
    }

    const fb = $('#challenge-feedback');
    fb.style.border = `1px solid ${ok ? 'var(--color-mint-deep)' : 'var(--color-error)'}`;
    const u0 = w.usage && w.usage[0];
    fb.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
        <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--space-xs)">
          <span style="font-size:var(--text-sm);font-weight:600;color:${ok ? 'var(--color-mint-deep)' : 'var(--color-error)'}">${ok ? 'Correct.' : 'Review this one:'}</span>
          <span class="hanzi" style="font-size:var(--text-lg);font-weight:700">${esc(wText(w))}</span>
          <span>${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</span>
          <span style="font-size:var(--text-xs);color:var(--color-muted)">(${esc(w.meaning)})</span>
        </div>
        <button type="button" id="fb-speak-word" class="stock-btn stock-btn--compact">${svg('volume', 14)}<span>Hear</span></button>
      </div>
      ${u0 ? `<div style="font-size:var(--text-xs);color:var(--color-ink-2)">Usage: <strong class="hanzi">${esc(useText(u0))}</strong> (${esc(u0.py)}) means ${esc(u0.m)}</div>` : ''}
      ${w.note ? `<div style="font-size:var(--text-xs);color:var(--color-muted);display:flex;align-items:flex-start;gap:var(--space-2xs)">${svg('bulb', 14)}<span>${esc(w.note)}</span></div>` : ''}
      <div style="display:flex;justify-content:flex-end">
        <button type="button" id="btn-flow-continue" class="stock-btn stock-btn--primary">Next card</button>
      </div>
    `;
    fb.classList.remove('is-hidden');
    $('#fb-speak-word').addEventListener('click', () => speakWord(w, $('#fb-speak-word'), false));
    $('#btn-flow-continue').addEventListener('click', () => {
      HF.sfx.play('flip');
      flow.idx++;
      renderFlowStep();
    });
  }

  function renderFlowSummary() {
    HF.sfx.play('complete');
    const fin = HF.engine.recordFlowFinished(flow.maxCombo, {
      scope: flow.label || 'Smart flow',
      right: flow.right,
      wrong: flow.wrong,
      xpEarned: (flow.xpEarned || 0) + 30,
      durationSec: Math.max(1, Math.round((Date.now() - (flow.startedAt || Date.now())) / 1000)),
    });
    handleBadges(fin.newBadges);
    flow.xpEarned += 30;
    refreshHeader();

    const totalQ = flow.right + flow.wrong;
    const acc = totalQ ? Math.round((flow.right / totalQ) * 100) : 100;
    const stage = $('#flow-card-stage');
    const c = elementCenter(stage);
    spawnBurst(c.x, c.y);

    stage.innerHTML = `
      <div class="paper-sheet stack-md modal-pop" style="text-align:center">
        <div style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;margin-inline:auto;border-radius:var(--radius-stock);background-color:var(--color-accent);border:1px solid var(--color-accent-deep);color:var(--color-ink)">
          ${svg('trophy', 28)}
        </div>
        <div class="stack-sm" style="gap:var(--space-2xs);align-items:center">
          <span class="pill-badge pill-badge--mint">Flow complete</span>
          <h2 style="font-size:var(--text-2xl)">Smooth session</h2>
          <p style="font-size:var(--text-sm);color:var(--color-muted)">Short daily bursts build steady Mandarin recall without fatigue.</p>
        </div>

        <div class="stat-strip" style="max-width:460px;width:100%;margin-inline:auto">
          <div class="stat-cell">
            <div class="stat-val mono" style="color:var(--color-mint-deep)">+${flow.xpEarned}</div>
            <div class="stat-lbl">XP earned</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val mono" style="color:var(--color-accent-2)">${acc}%</div>
            <div class="stat-lbl">Accuracy</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val mono" style="color:var(--color-accent-3)">${flow.maxCombo}x</div>
            <div class="stat-lbl">Best combo</div>
          </div>
        </div>

        ${flow.leveledWords.length ? `
          <div class="stack-xs">
            <div style="font-size:var(--text-xs);font-weight:600;color:var(--color-muted)">Words strengthened</div>
            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:var(--space-xs)">
              ${flow.leveledWords.map((w) => `<span class="pill-badge pill-badge--mint"><span class="hanzi" style="font-size:var(--text-sm)">${esc(wText(w))}</span> ${esc(w.pinyin)}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:var(--space-sm);padding-top:var(--space-xs)">
          <button type="button" id="btn-another-flow" class="stock-btn stock-btn--primary">Start another flow</button>
          <button type="button" id="btn-back-dash" class="stock-btn">Back to dashboard</button>
        </div>
      </div>
    `;

    $('#btn-another-flow').addEventListener('click', () => startFlowSession(flow.mode, flow.label));
    $('#btn-back-dash').addEventListener('click', exitFlowSession);
  }

  /* ---------- VIEW 2: ATLAS (EXPLORE ALL 846 WORDS) ---------- */
  function populateAtlasFilters() {
    const chSel = $('#atlas-chapter');
    if (chSel && !chSel.options.length) {
      chSel.innerHTML = `<option value="all">All ranks (1 to 906)</option>` +
        HF.engine.CHAPTERS.map((c) => `<option value="${c.id}">Ch.${c.id}: ${c.range[0]} to ${c.range[1]}</option>`).join('');
    }
    const topSel = $('#atlas-topic');
    if (topSel && !topSel.options.length) {
      topSel.innerHTML = `<option value="all">All topics</option>` +
        HF.engine.TOPICS.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
    }
  }

  function renderAtlas() {
    populateAtlasFilters();
    const vocab = HF.VOCAB || [];
    const q = atlasState.search.trim().toLowerCase();
    const qFlat = HF.tones.stripTones(q);

    atlasState.filtered = vocab.filter((w) => {
      if (atlasState.chapter !== 'all') {
        const ch = HF.engine.CHAPTERS.find((c) => c.id === Number(atlasState.chapter));
        if (ch && (w.rank < ch.range[0] || w.rank > ch.range[1])) return false;
      }
      if (atlasState.topic !== 'all' && w.topic !== atlasState.topic) return false;
      const st = HF.engine.getStatus(w.id);
      const rec = HF.engine.getWordRecord(w.id);
      if (atlasState.status === 'starred' && !rec.starred) return false;
      else if (atlasState.status !== 'all' && atlasState.status !== 'starred' && st !== atlasState.status) return false;

      if (q) {
        const pyStripped = HF.tones.stripTones(w.pinyin).replace(/\s+/g, '');
        const hit =
          w.simp.includes(q) ||
          w.trad.includes(q) ||
          w.pinyin.toLowerCase().includes(q) ||
          (qFlat && pyStripped.includes(qFlat.replace(/\s+/g, ''))) ||
          w.meaning.toLowerCase().includes(q) ||
          String(w.rank) === q;
        if (!hit) return false;
      }
      return true;
    });

    $('#atlas-result-count').textContent = `${atlasState.filtered.length} words`;
    const slice = atlasState.filtered.slice(0, atlasState.limit);
    const grid = $('#atlas-grid');

    if (!slice.length) {
      grid.innerHTML = `<div class="paper-sheet stack-xs" style="grid-column:1 / -1;text-align:center;padding:var(--space-xl)">
        <div style="font-size:var(--text-lg);font-weight:600">No words match your current filter</div>
        <div style="font-size:var(--text-sm);color:var(--color-muted)">Clear the search field or switch chapter filters to see entries again.</div>
      </div>`;
      $('#atlas-load-more-wrap').classList.add('is-hidden');
      return;
    }

    const statusLabel = {
      new: { label: 'New', cls: '' },
      learning: { label: 'Learning', cls: 'pill-badge--coral' },
      familiar: { label: 'Familiar', cls: 'pill-badge--blue' },
      mastered: { label: 'Mastered', cls: 'pill-badge--mint' },
    };

    grid.innerHTML = slice.map((w) => {
      const st = HF.engine.getStatus(w.id);
      const rec = HF.engine.getWordRecord(w.id);
      const sb = statusLabel[st];
      const revealed = atlasState.revealed.has(w.id);

      return `
        <div data-word-id="${w.id}" tabindex="0" role="button" aria-label="${esc(wText(w))}, ${esc(w.pinyin)}, ${esc(w.meaning)}" class="word-tile ${revealed ? 'is-revealed' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
            <div style="display:flex;align-items:center;gap:var(--space-xs);min-width:0">
              <span class="mono" style="font-size:var(--text-xs);color:var(--color-muted)">#${w.rank}</span>
              ${st !== 'new' ? `<span class="pill-badge ${sb.cls}" style="padding:1px 7px;font-size:11px">${sb.label}</span>` : ''}
              ${rec.starred ? `<span style="color:var(--color-accent-deep);display:inline-flex" title="Starred">${svg('star', 13, true)}</span>` : ''}
            </div>
            <button type="button" data-quick-speak="${w.id}" class="stock-btn stock-btn--compact" style="min-height:30px;padding:0 var(--space-xs)" title="Hear pronunciation" aria-label="Hear ${esc(wText(w))}">${svg('volume', 13)}</button>
          </div>

          <div class="stack-sm" style="gap:2px">
            <div class="${atlasState.blind.hanzi ? 'blind-mask' : ''}">
              <span class="hanzi" style="font-size:1.65rem;font-weight:700;line-height:1.15">${esc(wText(w))}</span>
            </div>
            <div class="${atlasState.blind.pinyin ? 'blind-mask' : ''}" style="font-size:var(--text-xs)">
              ${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}
            </div>
            <div class="${atlasState.blind.meaning ? 'blind-mask' : ''}" style="font-size:var(--text-xs);color:var(--color-ink-2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">
              ${esc(w.meaning)}
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs);padding-top:var(--space-xs);border-top:var(--rule-hair) solid var(--color-rule);font-size:11px;color:var(--color-muted)">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(w.pos)}</span>
            <span style="color:var(--color-accent-2);font-weight:600;flex-shrink:0">${(w.usage || []).length} uses, ${(w.ex || []).length} ex</span>
          </div>
        </div>
      `;
    }).join('');

    $('#atlas-load-more-wrap').classList.toggle('is-hidden', atlasState.filtered.length <= atlasState.limit);
  }

  /* ---------- WORD DETAIL MODAL ---------- */
  function openWordModal(wordId) {
    const w = HF.VOCAB.find((x) => x.id === wordId);
    if (!w) return;
    modalWordId = wordId;
    deckState = null;
    const rec = HF.engine.getWordRecord(w.id);
    const st = HF.engine.getStatus(w.id);
    const ch = HF.engine.getChapterForRank(w.rank);
    const tones = HF.tones.getTones(w.pinyin, [...w.simp].length);
    const chars = [...wText(w)];
    const simpChars = [...w.simp];
    const syls = HF.tones.splitSyllables(w.pinyin, simpChars.length);
    const breakdownHtml = chars.length > 1
      ? `<div style="display:flex;flex-wrap:wrap;gap:var(--space-xs);padding-top:var(--space-xs)">
          ${chars.map((c, ci) => {
            const sc = simpChars[ci] || c;
            const singleEntry = HF.VOCAB.find((x) => x.simp === sc);
            const syl = syls[ci] || '';
            return `<button type="button" data-mod-speak="${esc(c)}" class="mod-speak-item stock-btn stock-btn--compact" style="min-height:44px;padding:var(--space-2xs) var(--space-sm);text-align:left">
              <span class="hanzi" style="font-size:var(--text-lg);font-weight:700">${esc(c)}</span>
              <span style="display:flex;flex-direction:column;line-height:1.2">
                <span style="font-size:11px;color:var(--color-accent-2);font-weight:600">${esc(syl)}</span>
                ${singleEntry ? `<span style="font-size:11px;color:var(--color-muted);max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(singleEntry.meaning)}</span>` : ''}
              </span>
            </button>`;
          }).join('')}
        </div>`
      : '';

    const card = $('#word-modal-card');
    card.innerHTML = `
      <div class="stack-md">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-xs)">
            <span class="pill-badge pill-badge--blue mono">Rank #${w.rank}</span>
            <span class="pill-badge">Ch.${ch.id}, ${esc(w.topic)}</span>
            <span class="pill-badge">${esc(w.pos)}</span>
          </div>
          <button type="button" id="modal-close" class="stock-btn stock-btn--compact">${svg('x', 14)}<span>Close</span></button>
        </div>

        <div class="paper-well" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-md)">
          <div class="stack-xs" style="flex:1;min-width:220px">
            <div style="display:flex;align-items:baseline;gap:var(--space-sm)">
              <span class="hanzi" style="font-size:3.25rem;font-weight:700;line-height:1.05">${esc(wText(w))}</span>
              ${w.simp !== w.trad ? `<span class="hanzi" style="font-size:var(--text-md);color:var(--color-muted)">${HF.engine.getState().script === 'trad' ? '简' : '繁'}: ${esc(altText(w))}</span>` : ''}
            </div>
            <div style="font-size:var(--text-lg)">${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</div>
            <div style="font-size:var(--text-md);font-weight:600;color:var(--color-mint-deep)">${esc(w.meaning)}</div>
            ${breakdownHtml}
          </div>

          <div class="stack-xs" style="align-items:center">
            ${HF.tones.renderToneContourSVG(w.pinyin, w.simp, 'mod-' + w.id)}
            <div style="display:flex;align-items:center;gap:var(--space-xs)">
              <button type="button" id="mod-speak" class="stock-btn stock-btn--compact">
                ${svg('volume', 14)}<span>Speak</span>
                <span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>
              </button>
              <button type="button" id="mod-slow" class="stock-btn stock-btn--compact" title="Slow">${svg('slow', 14)}</button>
              <button type="button" id="mod-synth" class="stock-btn stock-btn--compact" title="Tone contour audio">${svg('wave', 14)}</button>
            </div>
          </div>
        </div>

        <div class="stack-xs">
          <h3 style="font-size:var(--text-sm);color:var(--color-muted)">Ways to use it and collocations</h3>
          <div class="usage-grid">
            ${(w.usage || []).map((u) => `
              <button type="button" data-mod-speak="${esc(u.p)}" class="mod-speak-item stock-btn" style="flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-sm);white-space:normal;text-align:left;gap:2px">
                <div style="display:flex;align-items:center;justify-content:space-between;width:100%">
                  <span class="hanzi" style="font-size:var(--text-md);font-weight:700">${esc(useText(u))}</span>
                  <span style="color:var(--color-accent-2);display:inline-flex">${svg('volume', 13)}</span>
                </div>
                <div style="font-size:var(--text-xs);color:var(--color-accent-2)">${esc(u.py)}</div>
                <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">${esc(u.m)}</div>
              </button>
            `).join('')}
          </div>
          ${w.note ? `<div class="tip-well" style="display:flex;align-items:flex-start;gap:var(--space-xs)">${svg('bulb', 15)}<span>${esc(w.note)}</span></div>` : ''}
        </div>

        <div class="stack-xs">
          <h3 style="font-size:var(--text-sm);color:var(--color-muted)">Real examples</h3>
          <div class="stack-xs">
            ${(w.ex || []).map((e) => `
              <button type="button" data-mod-speak="${esc(e.zh)}" class="mod-speak-item stock-btn" style="width:100%;flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-sm) var(--space-md);white-space:normal;text-align:left;gap:2px">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;width:100%;gap:var(--space-xs)">
                  <span class="hanzi" style="font-size:var(--text-md);font-weight:700">${esc(exText(e))}</span>
                  <span style="color:var(--color-mint-deep);display:inline-flex">${svg('volume', 14)}</span>
                </div>
                <div style="font-size:var(--text-xs);color:var(--color-accent-2)">${esc(e.py)}</div>
                <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">${esc(e.en)}</div>
              </button>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs);padding-top:var(--space-sm);border-top:var(--rule-hair) solid var(--color-rule)">
          <div style="display:flex;gap:var(--space-xs)">
            <button type="button" id="mod-toggle-known" class="stock-btn stock-btn--compact ${st === 'mastered' ? 'stock-btn--mint' : ''}">${svg('check', 14)}<span>${st === 'mastered' ? 'Mastered' : 'Mark mastered'}</span></button>
            <button type="button" id="mod-toggle-star" class="stock-btn stock-btn--compact ${rec.starred ? 'is-active-filter' : ''}">${svg('star', 14, rec.starred)}<span>${rec.starred ? 'Starred' : 'Star'}</span></button>
          </div>
          <div style="display:flex;gap:var(--space-xs)">
            <button type="button" id="mod-prev" class="stock-btn stock-btn--compact">Previous</button>
            <button type="button" id="mod-next" class="stock-btn stock-btn--compact">Next</button>
          </div>
        </div>
      </div>
    `;

    $('#word-modal').classList.remove('is-hidden');
    const spBtn = $('#mod-speak');
    spBtn.addEventListener('click', () => speakWord(w, spBtn, false));
    $('#mod-slow').addEventListener('click', () => speakWord(w, spBtn, true));
    $('#mod-synth').addEventListener('click', () => HF.sfx.playToneContour(tones));
    $$('.mod-speak-item').forEach((b) => {
      b.addEventListener('click', () => speakSentence(b.dataset.modSpeak, b));
    });
    $('#modal-close').addEventListener('click', closeWordModal);
    $('#mod-toggle-known').addEventListener('click', () => {
      const next = HF.engine.getStatus(w.id) !== 'mastered';
      HF.engine.markKnown(w.id, next);
      HF.sfx.play(next ? 'mastered' : 'tap');
      openWordModal(w.id);
      renderAtlas();
      refreshHeader();
    });
    $('#mod-toggle-star').addEventListener('click', () => {
      HF.engine.toggleStar(w.id);
      HF.sfx.play('pop');
      openWordModal(w.id);
      renderAtlas();
      refreshHeader();
    });
    $('#mod-prev').addEventListener('click', () => stepModalWord(-1));
    $('#mod-next').addEventListener('click', () => stepModalWord(1));

    if (HF.speech.getPrefs().autoPlay) setTimeout(() => speakWord(w, spBtn, false), 150);
  }

  function stepModalWord(dir) {
    const list = atlasState.filtered.length ? atlasState.filtered : HF.VOCAB;
    const idx = list.findIndex((w) => w.id === modalWordId);
    if (idx === -1) return;
    const next = list[(idx + dir + list.length) % list.length];
    HF.sfx.play('flip');
    openWordModal(next.id);
  }

  function closeWordModal() {
    modalWordId = null;
    deckState = null;
    HF.speech.stop();
    $('#word-modal').classList.add('is-hidden');
  }

  /* ---------- 3D FLIP DECK MODE ---------- */
  function openFlipDeck(words) {
    if (!words || !words.length) {
      showToast('No words in current filter to flip.', 'compass', 'amber');
      return;
    }
    modalWordId = null;
    deckState = { list: words.slice(0, 60), idx: 0, flipped: false };
    HF.sfx.play('flip');
    renderFlipDeck();
    $('#word-modal').classList.remove('is-hidden');
  }

  function renderFlipDeck() {
    if (!deckState) return;
    const w = deckState.list[deckState.idx];
    const tones = HF.tones.getTones(w.pinyin, [...w.simp].length);
    const u0 = w.usage && w.usage[0];
    const ex0 = w.ex && w.ex[0];

    $('#word-modal-card').innerHTML = `
      <div class="stack-md">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <span class="pill-badge pill-badge--blue mono">Flip deck, ${deckState.idx + 1} / ${deckState.list.length}</span>
          <button type="button" id="deck-close" class="stock-btn stock-btn--compact">${svg('x', 14)}<span>Close</span></button>
        </div>

        <div class="flip-scene">
          <div id="deck-flip-card" class="flip-card ${deckState.flipped ? 'is-flipped' : ''}" role="button" tabindex="0" aria-label="Flip flashcard" style="cursor:pointer">
            <div class="flip-face paper-well" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:var(--space-sm);border:1px solid var(--color-rule)">
              <span class="mono" style="font-size:var(--text-xs);color:var(--color-muted)">Rank #${w.rank}, ${esc(w.pos)}</span>
              <div class="hanzi" style="font-size:3.5rem;font-weight:700;line-height:1.05">${esc(wText(w))}</div>
              <div style="font-size:var(--text-xs);color:var(--color-muted)">Tap card to flip, Space flips, click Speak to listen</div>
              <button type="button" id="deck-speak-front" class="stock-btn stock-btn--compact">${svg('volume', 14)}<span>Speak</span></button>
            </div>
            <div class="flip-face flip-back paper-well stack-sm" style="min-height:290px;border:1px solid var(--color-mint-deep);justify-content:space-between">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:var(--space-sm)">
                <div>
                  <div style="display:flex;align-items:baseline;gap:var(--space-sm)">
                    <span class="hanzi" style="font-size:var(--text-2xl);font-weight:700">${esc(wText(w))}</span>
                    <span>${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</span>
                  </div>
                  <div style="font-size:var(--text-md);font-weight:600;color:var(--color-mint-deep);margin-top:var(--space-2xs)">${esc(w.meaning)}</div>
                </div>
                <div style="flex-shrink:0">${HF.tones.renderToneContourSVG(w.pinyin, w.simp, 'dk' + w.id)}</div>
              </div>
              ${u0 ? `<div style="padding:var(--space-xs) var(--space-sm);border-radius:var(--radius-input);background-color:var(--color-card);font-size:var(--text-xs)"><strong>Use:</strong> <span class="hanzi">${esc(useText(u0))}</span> (${esc(u0.py)}) means ${esc(u0.m)}</div>` : ''}
              ${ex0 ? `<div style="padding:var(--space-xs) var(--space-sm);border-radius:var(--radius-input);background-color:var(--color-card);font-size:var(--text-xs)"><div class="hanzi" style="font-size:var(--text-sm);font-weight:700">${esc(exText(ex0))}</div><div style="color:var(--color-accent-2)">${esc(ex0.py)}</div><div style="color:var(--color-muted)">${esc(ex0.en)}</div></div>` : ''}
              ${w.note ? `<div style="font-size:11px;color:var(--color-muted);display:flex;align-items:flex-start;gap:var(--space-2xs)">${svg('bulb', 13)}<span>${esc(w.note)}</span></div>` : ''}
            </div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:var(--space-xs)">
          <button type="button" id="deck-again" class="stock-btn" style="flex:1">${svg('refresh', 14)}<span>Still learning</span></button>
          <button type="button" id="deck-synth" class="stock-btn" title="Tone contour synth">${svg('wave', 15)}</button>
          <button type="button" id="deck-got" class="stock-btn stock-btn--mint" style="flex:1">${svg('check', 15)}<span>Got it</span></button>
        </div>
      </div>
    `;

    $('#deck-close').addEventListener('click', closeWordModal);
    $('#deck-speak-front').addEventListener('click', (e) => {
      e.stopPropagation();
      speakWord(w, e.currentTarget, false);
    });
    $('#deck-flip-card').addEventListener('click', () => {
      deckState.flipped = !deckState.flipped;
      HF.sfx.play('flip');
      $('#deck-flip-card').classList.toggle('is-flipped', deckState.flipped);
      if (deckState.flipped) speakWord(w, null, false);
    });
    $('#deck-synth').addEventListener('click', () => HF.sfx.playToneContour(tones));
    $('#deck-again').addEventListener('click', () => {
      HF.engine.recordReview(w.id, false, 3);
      HF.sfx.play('wrong');
      refreshHeader();
      deckState.idx = (deckState.idx + 1) % deckState.list.length;
      deckState.flipped = false;
      renderFlipDeck();
    });
    $('#deck-got').addEventListener('click', (e) => {
      const res = HF.engine.recordReview(w.id, true, 10);
      handleBadges(res.newBadges);
      HF.sfx.play('correct', { combo: 2 });
      const c = elementCenter(e.currentTarget);
      spawnFloat('+10 XP', c.x, c.y, 'var(--color-mint-deep)');
      refreshHeader();
      deckState.idx = (deckState.idx + 1) % deckState.list.length;
      deckState.flipped = false;
      renderFlipDeck();
    });

    if (HF.speech.getPrefs().autoPlay) setTimeout(() => speakWord(w, $('#deck-speak-front'), false), 150);
  }

  /* ---------- VIEW 3: SENTENCE & PATTERN LAB ---------- */
  function nextLabPuzzle() {
    const tier = $('#lab-tier') ? $('#lab-tier').value : 'smart';
    const vocab = HF.VOCAB || [];
    let pool = vocab;
    if (tier === 'top100') pool = vocab.filter((w) => w.rank <= 100);
    else if (tier === 'top300') pool = vocab.filter((w) => w.rank <= 300);
    else if (tier === 'smart') {
      const learned = vocab.filter((w) => HF.engine.getStatus(w.id) !== 'new');
      pool = learned.length >= 6 ? learned : vocab.filter((w) => w.rank <= 120);
    }
    const pick = pool[Math.floor(Math.random() * pool.length)] || vocab[0];
    labPuzzle = HF.engine.buildSentencePuzzle(pick);
    const tokens = HF.engine.getState().script === 'trad' ? labPuzzle.tradTokens : labPuzzle.simpTokens;
    labPlaced = [];
    labSolved = false;
    labWrongAttempts = 0;
    labStartedAt = Date.now();
    labPool = HF.engine.shuffle(tokens.map((t, i) => ({ id: i, text: t, used: false })));
    HF.sfx.play('flip');
    renderLab();
  }

  function renderLab() {
    if (!labPuzzle) return;
    const w = labPuzzle.word;
    const ex = labPuzzle.ex;
    const targetTokens = HF.engine.getState().script === 'trad' ? labPuzzle.tradTokens : labPuzzle.simpTokens;

    $('#lab-stage').innerHTML = `
      <div class="paper-well stack-xs">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <span class="pill-badge pill-badge--mint">
            Focus: <strong class="hanzi">${esc(wText(w))}</strong> (${esc(w.pinyin)}), ${esc(w.meaning)}
          </span>
          <button type="button" id="lab-hear-hint" class="stock-btn stock-btn--compact">${svg('volume', 14)}<span>Audio hint</span></button>
        </div>
        <div style="font-size:var(--text-lg);font-weight:600;padding-top:var(--space-2xs)">“${esc(ex.en)}”</div>
      </div>

      <div id="lab-tray" class="lab-tray ${labSolved ? 'is-solved' : ''}">
        ${
          labPlaced.length
            ? labPlaced.map((tile, pi) => `<button type="button" data-tray-idx="${pi}" class="stock-btn stock-btn--compact is-active-filter hanzi" style="font-size:var(--text-lg)">${esc(tile.text)}</button>`).join('')
            : '<span style="font-size:var(--text-xs);color:var(--color-muted)">Tap word tiles below in Mandarin word order…</span>'
        }
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs);justify-content:center;padding:var(--space-xs) 0">
        ${labPool.map((tile) => `
          <button type="button" data-pool-id="${tile.id}" ${tile.used || labSolved ? 'disabled' : ''} class="stock-btn hanzi" style="font-size:var(--text-lg);min-height:44px">${esc(tile.text)}</button>
        `).join('')}
      </div>

      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
        <div style="display:flex;gap:var(--space-xs)">
          <button type="button" id="lab-clear" class="stock-btn stock-btn--compact">Clear</button>
          <button type="button" id="lab-peek" class="stock-btn stock-btn--compact">Hint next tile</button>
        </div>
        <button type="button" id="lab-check" class="stock-btn stock-btn--primary" ${labPlaced.length !== targetTokens.length && !labSolved ? 'disabled' : ''}>
          ${labSolved ? 'Next sentence' : 'Check sentence'}
        </button>
      </div>

      ${labSolved ? `
        <div class="pear-band stack-xs modal-pop">
          <div class="hanzi" style="font-size:var(--text-xl);font-weight:700">${esc(exText(ex))}</div>
          <div style="font-size:var(--text-xs);font-weight:600">${esc(ex.py)}</div>
          <div style="font-size:var(--text-xs)">${esc(ex.en)}</div>
        </div>
      ` : ''}
    `;

    $('#lab-hear-hint').addEventListener('click', () => speakSentence(exText(ex), $('#lab-hear-hint')));
    $$('[data-pool-id]').forEach((b) => {
      b.addEventListener('click', () => {
        if (labSolved) return;
        const id = Number(b.dataset.poolId);
        const item = labPool.find((x) => x.id === id);
        if (!item || item.used) return;
        item.used = true;
        labPlaced.push(item);
        HF.sfx.play('tap');
        renderLab();
      });
    });
    $$('[data-tray-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        if (labSolved) return;
        const pi = Number(b.dataset.trayIdx);
        const removed = labPlaced.splice(pi, 1)[0];
        if (removed) removed.used = false;
        HF.sfx.play('pop');
        renderLab();
      });
    });
    $('#lab-clear').addEventListener('click', () => {
      if (labSolved) return;
      labPlaced.forEach((x) => { x.used = false; });
      labPlaced = [];
      HF.sfx.play('tap');
      renderLab();
    });
    $('#lab-peek').addEventListener('click', () => {
      if (labSolved) return;
      const nextWanted = targetTokens[labPlaced.length];
      if (!nextWanted) return;
      const match = labPool.find((x) => !x.used && x.text === nextWanted);
      if (match) {
        match.used = true;
        labPlaced.push(match);
        HF.sfx.play('reveal');
        renderLab();
      }
    });
    $('#lab-check').addEventListener('click', (e) => {
      if (labSolved) {
        nextLabPuzzle();
        return;
      }
      const attempt = labPlaced.map((x) => x.text).join('');
      const target = targetTokens.join('');
      if (attempt === target) {
        labSolved = true;
        const res = HF.engine.recordLabSolved({
          wrong: labWrongAttempts,
          durationSec: Math.max(1, Math.round((Date.now() - (labStartedAt || Date.now())) / 1000)),
          scope: wText(w),
        });
        handleBadges(res.newBadges);
        HF.sfx.play('mastered');
        const c = elementCenter(e.currentTarget);
        spawnFloat('+20 XP', c.x, c.y, 'var(--color-mint-deep)');
        spawnBurst(c.x, c.y);
        refreshHeader();
        speakSentence(exText(ex), null);
        renderLab();
      } else {
        labWrongAttempts++;
        HF.sfx.play('wrong');
        $('#lab-tray').classList.add('anim-wrong');
        showToast('Not quite that word order yet. Tap placed tiles to rearrange.', 'puzzle', 'error');
      }
    });
  }

  /* ---------- VIEW 4: HARMONIC BLITZ ARCADE ---------- */
  function renderArcadeLobby() {
    const st = HF.engine.getState();
    $('#arcade-stage').innerHTML = `
      <div class="stack-sm" style="text-align:center;align-items:center">
        <div style="width:56px;height:56px;border-radius:var(--radius-stock);background-color:var(--color-accent);border:1px solid var(--color-accent-deep);display:grid;place-items:center">
          ${svg('music', 24)}
        </div>
        <h2 class="section-heading">Harmonic blitz arcade</h2>
        <p style="font-size:var(--text-sm);color:var(--color-muted);max-width:46ch">
          45-second rapid flow. Chain answers to climb the Chinese pentatonic scale and multiply your score without penalties.
        </p>
        <div style="display:inline-flex;align-items:center;gap:var(--space-sm)">
          <span class="pill-badge pill-badge--pear mono">${svg('trophy', 13)} Best score: ${st.bestBlitz || 0}</span>
          <span class="pill-badge pill-badge--mint mono">${svg('flame', 13)} Best combo: ${st.bestCombo || 0}x</span>
        </div>
      </div>

      <div class="usage-grid">
        <button type="button" data-blitz-kind="meaning" class="stock-btn" style="flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-md);white-space:normal;text-align:left;gap:var(--space-xs)">
          <span style="color:var(--color-mint-deep)">${svg('bolt', 20)}</span>
          <span style="font-size:var(--text-md);font-weight:600">Meaning snap blitz</span>
          <span style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">See and hear high-frequency words, then pick the English meaning fast.</span>
        </button>
        <button type="button" data-blitz-kind="tone" class="stock-btn" style="flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-md);white-space:normal;text-align:left;gap:var(--space-xs)">
          <span style="color:var(--color-accent-2)">${svg('headphones', 20)}</span>
          <span style="font-size:var(--text-md);font-weight:600">Tone ear blitz</span>
          <span style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">Listen to Mandarin pronunciation and match the exact tone pattern.</span>
        </button>
      </div>
    `;

    $$('[data-blitz-kind]').forEach((b) => {
      b.addEventListener('click', () => startBlitz(b.dataset.blitzKind));
    });
  }

  function startBlitz(kind) {
    const vocab = HF.VOCAB || [];
    const familiar = vocab.filter((w) => HF.engine.getStatus(w.id) !== 'new');
    const pool = familiar.length >= 16 ? familiar : vocab.slice(0, 120);

    blitz = {
      active: true,
      kind,
      pool,
      startedAt: Date.now(),
      timeLeft: 45,
      score: 0,
      combo: 0,
      maxCombo: 0,
      right: 0,
      total: 0,
      current: null,
    };

    HF.sfx.play('blitzStart');
    nextBlitzQ();

    if (blitzTimer) clearInterval(blitzTimer);
    blitzTimer = setInterval(() => {
      if (!blitz || !blitz.active) return;
      blitz.timeLeft--;
      if (blitz.timeLeft <= 5 && blitz.timeLeft > 0) HF.sfx.play('tick');
      const tEl = $('#blitz-timer');
      if (tEl) tEl.textContent = `${blitz.timeLeft}s`;
      if (blitz.timeLeft <= 0) {
        stopBlitz(true);
      }
    }, 1000);
  }

  function nextBlitzQ() {
    if (!blitz || !blitz.active) return;
    const w = blitz.pool[Math.floor(Math.random() * blitz.pool.length)];
    let options = [];

    if (blitz.kind === 'tone') {
      const targetTones = HF.tones.getTones(w.pinyin, [...w.simp].length);
      const targetKey = targetTones.join('-');
      const variants = new Set([targetKey]);
      while (variants.size < 4) {
        const fake = targetTones.map(() => 1 + Math.floor(Math.random() * 4)).join('-');
        variants.add(fake);
      }
      options = HF.engine.shuffle(Array.from(variants)).map((k) => ({
        key: k,
        ok: k === targetKey,
        tones: k.split('-').map(Number),
      }));
    } else {
      const dist = HF.engine.pickDistractors(w, HF.VOCAB, 3);
      options = HF.engine.shuffle([w, ...dist]).map((o) => ({
        key: String(o.id),
        ok: o.id === w.id,
        word: o,
      }));
    }

    blitz.current = { word: w, options };
    renderBlitzCard();
  }

  function renderBlitzCard() {
    if (!blitz || !blitz.active) return;
    const q = blitz.current;
    const w = q.word;

    $('#arcade-stage').innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
        <button type="button" id="blitz-quit" class="stock-btn stock-btn--compact">${svg('x', 14)}<span>Quit</span></button>
        <div style="display:flex;align-items:center;gap:var(--space-xs)" class="mono">
          <span class="pill-badge pill-badge--mint">Score: ${blitz.score}</span>
          <span class="pill-badge ${blitz.combo >= 3 ? 'pill-badge--pear' : ''}">${svg('flame', 13)} ${blitz.combo}x</span>
          <span id="blitz-timer" class="pill-badge pill-badge--coral">${blitz.timeLeft}s</span>
        </div>
      </div>

      <div style="text-align:center;padding:var(--space-md) 0" class="stack-xs">
        <div style="display:flex;align-items:center;justify-content:center;gap:var(--space-sm)">
          <span class="hanzi" style="font-size:3.25rem;font-weight:700;line-height:1.05">${esc(wText(w))}</span>
          <button type="button" id="blitz-speak" class="stock-btn stock-btn--compact" aria-label="Speak">${svg('volume', 16)}</button>
        </div>
        ${
          blitz.kind === 'tone'
            ? `<div style="font-size:var(--text-sm);color:var(--color-muted)">${esc(HF.tones.stripTones(w.pinyin))}, <span style="color:var(--color-ink-2)">${esc(w.meaning)}</span></div>`
            : `<div style="font-size:var(--text-md)">${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</div>`
        }
      </div>

      <div class="options-grid">
        ${q.options.map((opt, idx) => {
          if (blitz.kind === 'tone') {
            const pills = opt.tones.map((t) => `<span class="pill-badge tone-bg-${t} mono">T${t}</span>`).join(' ');
            return `<button type="button" data-bidx="${idx}" class="blitz-opt flow-opt" style="justify-content:space-between">
              <span class="opt-key mono">${idx + 1}</span>
              <div style="display:flex;align-items:center;gap:var(--space-xs)">${pills}</div>
            </button>`;
          }
          return `<button type="button" data-bidx="${idx}" class="blitz-opt flow-opt">
            <span class="opt-key mono">${idx + 1}</span>
            <span style="font-size:var(--text-sm);font-weight:600">${esc(opt.word.meaning)}</span>
          </button>`;
        }).join('')}
      </div>
    `;

    $('#blitz-quit').addEventListener('click', () => stopBlitz(false));
    $('#blitz-speak').addEventListener('click', () => speakWord(w, $('#blitz-speak'), false));
    if (HF.speech.getPrefs().autoPlay) speakWord(w, $('#blitz-speak'), false);

    $$('.blitz-opt').forEach((b) => {
      b.addEventListener('click', () => answerBlitz(Number(b.dataset.bidx), b));
    });
  }

  function answerBlitz(idx, btn) {
    if (!blitz || !blitz.active) return;
    const opt = blitz.current.options[idx];
    if (!opt) return;
    blitz.total++;
    const pos = elementCenter(btn);

    if (opt.ok) {
      blitz.combo++;
      if (blitz.combo > blitz.maxCombo) blitz.maxCombo = blitz.combo;
      blitz.right++;
      const pts = 10 + Math.min(20, (blitz.combo - 1) * 4);
      blitz.score += pts;
      HF.sfx.play('correct', { combo: blitz.combo });
      spawnFloat(`+${pts}`, pos.x, pos.y, 'var(--color-mint-deep)');
      spawnBurst(pos.x, pos.y);
      nextBlitzQ();
    } else {
      blitz.combo = 0;
      HF.sfx.play('wrong');
      btn.classList.add('anim-wrong', 'is-wrong');
      spawnFloat('Reset', pos.x, pos.y, 'var(--color-error)');
      setTimeout(() => nextBlitzQ(), 260);
    }
  }

  function stopBlitz(showResults) {
    if (blitzTimer) { clearInterval(blitzTimer); blitzTimer = null; }
    if (!blitz) return;
    blitz.active = false;
    HF.speech.stop();
    if (!showResults) {
      renderArcadeLobby();
      return;
    }
    HF.sfx.play('blitzEnd');
    const res = HF.engine.recordBlitzFinished(blitz.score, blitz.maxCombo, {
      kind: blitz.kind,
      right: blitz.right,
      total: blitz.total,
      durationSec: Math.max(1, Math.round((Date.now() - (blitz.startedAt || Date.now())) / 1000)),
    });
    handleBadges(res.newBadges);
    refreshHeader();

    $('#arcade-stage').innerHTML = `
      <div class="stack-md modal-pop" style="text-align:center;align-items:center">
        <div style="width:64px;height:64px;border-radius:var(--radius-stock);background-color:var(--color-accent);border:1px solid var(--color-accent-deep);display:grid;place-items:center">
          ${svg(res.isRecord ? 'trophy' : 'music', 28)}
        </div>
        <div class="stack-xs" style="align-items:center">
          <span class="pill-badge pill-badge--pear">${res.isRecord ? 'New personal best' : 'Blitz complete'}</span>
          <h2 style="font-size:var(--text-3xl)" class="mono">${blitz.score} pts</h2>
          <p style="font-size:var(--text-xs);color:var(--color-muted)">${blitz.right} / ${blitz.total} hits, max combo ${blitz.maxCombo}x</p>
        </div>
        <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;justify-content:center">
          <button type="button" id="blitz-again" class="stock-btn stock-btn--primary">Play again</button>
          <button type="button" id="blitz-lobby" class="stock-btn">Change mode</button>
        </div>
      </div>
    `;
    $('#blitz-again').addEventListener('click', () => startBlitz(blitz.kind));
    $('#blitz-lobby').addEventListener('click', renderArcadeLobby);
  }

  /* ---------- PROFILE, STATS & BACKUP MODAL ---------- */
  function openProfileModal() {
    HF.sfx.play('pop');
    const st = HF.engine.getState();
    const lv = HF.engine.getLevel();
    const stats = HF.engine.getStats(HF.VOCAB);

    const topicBars = HF.engine.TOPICS.map((t) => {
      const items = HF.VOCAB.filter((w) => w.topic === t);
      const done = items.filter((w) => {
        const s = HF.engine.getStatus(w.id);
        return s === 'familiar' || s === 'mastered';
      }).length;
      const ratio = items.length ? done / items.length : 0;
      const pct = Math.round(ratio * 100);
      return `
        <div class="stack-xs" style="gap:var(--space-3xs)">
          <div style="display:flex;justify-content:space-between;font-size:var(--text-xs)">
            <span style="font-weight:600">${esc(t)}</span>
            <span class="mono" style="color:var(--color-muted)">${done}/${items.length} (${pct}%)</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill" style="transform:scaleX(${Math.max(0.02, ratio)})"></div>
          </div>
        </div>
      `;
    }).join('');

    const badgesHtml = HF.engine.BADGES.map((b) => {
      const has = st.badges.includes(b.id);
      return `<div style="padding:var(--space-sm);border-radius:var(--radius-input);border:1px solid ${has ? 'var(--color-accent-deep)' : 'var(--color-rule)'};background-color:${has ? 'var(--color-accent)' : 'var(--color-paper-2)'};opacity:${has ? '1' : '0.55'};text-align:center" class="stack-xs" title="${esc(b.desc)}">
        <div style="display:flex;justify-content:center">${svg(b.icon, 20)}</div>
        <div style="font-size:11px;font-weight:600;line-height:1.2">${esc(b.name)}</div>
      </div>`;
    }).join('');

    $('#profile-modal-card').innerHTML = `
      <div class="stack-md">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <div>
            <span class="pill-badge pill-badge--mint">Level ${lv.lv}, ${esc(lv.name)}</span>
            <h2 style="font-size:var(--text-xl);margin-top:var(--space-2xs)">Your Mandarin journey</h2>
          </div>
          <button type="button" id="prof-close" class="stock-btn stock-btn--compact">${svg('x', 14)}<span>Close</span></button>
        </div>

        <div class="paper-well" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));text-align:center;gap:var(--space-xs)">
          <div><div class="mono" style="font-size:var(--text-lg);font-weight:600;color:var(--color-mint-deep)">${stats.mastered}</div><div style="font-size:11px;color:var(--color-muted)">Mastered</div></div>
          <div><div class="mono" style="font-size:var(--text-lg);font-weight:600;color:var(--color-accent-2)">${stats.familiar}</div><div style="font-size:11px;color:var(--color-muted)">Familiar</div></div>
          <div><div class="mono" style="font-size:var(--text-lg);font-weight:600;color:var(--color-accent-3)">${stats.learning}</div><div style="font-size:11px;color:var(--color-muted)">Learning</div></div>
          <div><div class="mono" style="font-size:var(--text-lg);font-weight:600;color:var(--color-ink)">${stats.fresh}</div><div style="font-size:11px;color:var(--color-muted)">New</div></div>
        </div>

        <div class="paper-well" style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs);font-size:var(--text-xs)">
          <span style="font-weight:600">Daily rhythm goal</span>
          <div style="display:flex;gap:var(--space-2xs)">
            ${[8, 12, 20].map((g) => `<button type="button" data-goal="${g}" class="goal-btn stock-btn stock-btn--compact ${st.dailyGoal === g ? 'is-active-filter' : ''}">${g}/day</button>`).join('')}
          </div>
        </div>

        <div class="stack-xs">
          <h3 style="font-size:var(--text-sm);color:var(--color-muted)">Topic mastery</h3>
          <div class="stack-xs">${topicBars}</div>
        </div>

        <div class="stack-xs">
          <h3 style="font-size:var(--text-sm);color:var(--color-muted)">Milestone badges</h3>
          <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-xs)">${badgesHtml}</div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs);padding-top:var(--space-sm);border-top:var(--rule-hair) solid var(--color-rule)">
          <div style="display:flex;gap:var(--space-xs)">
            <button type="button" id="prof-export" class="stock-btn stock-btn--compact">Export JSON</button>
            <label class="stock-btn stock-btn--compact" style="cursor:pointer">
              Import JSON <input id="prof-import" type="file" accept=".json" class="is-hidden" />
            </label>
          </div>
          <button type="button" id="prof-reset" class="stock-btn stock-btn--compact stock-btn--danger">Reset progress</button>
        </div>
      </div>
    `;

    $('#profile-modal').classList.remove('is-hidden');
    $('#prof-close').addEventListener('click', () => $('#profile-modal').classList.add('is-hidden'));
    $$('.goal-btn').forEach((b) => {
      b.addEventListener('click', () => {
        HF.engine.setDailyGoal(Number(b.dataset.goal));
        HF.sfx.play('tap');
        openProfileModal();
        refreshHeader();
      });
    });
    $('#prof-export').addEventListener('click', () => {
      const blob = new Blob([HF.engine.exportJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hanziflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      HF.sfx.play('pop');
    });
    $('#prof-import').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          HF.engine.importJSON(String(reader.result));
          HF.sfx.play('mastered');
          openProfileModal();
          refreshHeader();
          renderFlowDashboard();
        } catch (err) {
          HF.sfx.play('wrong');
          showToast(err.message, 'x', 'error');
        }
      };
      reader.readAsText(file);
    });
    let resetArmed = false;
    $('#prof-reset').addEventListener('click', (e) => {
      if (!resetArmed) {
        resetArmed = true;
        e.currentTarget.textContent = 'Click again to confirm';
        return;
      }
      HF.engine.resetAll();
      HF.sfx.play('tap');
      $('#profile-modal').classList.add('is-hidden');
      refreshHeader();
      renderFlowDashboard();
      renderAtlas();
    });
  }

  /* ---------- ACCOUNT AUTH & SYNC UI ---------- */
  let authModalMode = 'signin';

  function updateAuthUI(statusObj) {
    const btn = $('#btn-auth');
    const dot = $('#auth-dot');
    const lbl = $('#auth-btn-label');
    if (!btn || !dot || !lbl) return;

    const st = statusObj || (HF.cloud && HF.cloud.getStatus ? HF.cloud.getStatus() : { status: 'guest', user: null });
    dot.className = 'sync-dot';
    if (st.status === 'synced') dot.classList.add('is-synced');
    else if (st.status === 'syncing' || st.status === 'connecting') dot.classList.add('is-syncing');
    else if (st.status === 'db-pending' || st.status === 'offline') dot.classList.add('is-pending');
    else if (st.status === 'error') dot.classList.add('is-error');

    if (st.user) {
      const name = st.user.displayName || (st.user.email ? st.user.email.split('@')[0] : 'Account');
      lbl.textContent = name.length > 14 ? `${name.slice(0, 13)}...` : name;
      btn.title = `${st.user.email || name}, ${st.detail || 'Signed in'}`;
    } else {
      lbl.textContent = 'Sign in';
      btn.title = 'Sign in or create an account to save progress in the cloud';
    }
  }

  function renderAuthError(msg) {
    const el = $('#auth-err-box');
    if (!el) return;
    if (!msg) {
      el.textContent = '';
      el.classList.add('is-hidden');
    } else {
      el.textContent = msg;
      el.classList.remove('is-hidden');
    }
  }

  function openAuthModal(requestedMode) {
    if (requestedMode === 'signin' || requestedMode === 'signup') {
      authModalMode = requestedMode;
    }
    const st = HF.cloud && HF.cloud.getStatus ? HF.cloud.getStatus() : { status: 'guest', detail: '', user: null };
    const card = $('#auth-modal-card');
    if (!card) return;
    HF.sfx.play('pop');

    if (st.user) {
      const pillCls = st.status === 'synced' ? 'pill-badge--mint' : st.status === 'db-pending' ? 'pill-badge--pear' : st.status === 'error' ? 'pill-badge--coral' : 'pill-badge--blue';
      const statusText = st.status === 'synced' ? 'Synced to hanziflow' : st.status === 'syncing' ? 'Syncing now' : st.status === 'db-pending' ? 'Firestore DB setup pending' : st.status === 'offline' ? 'Offline cache active' : 'Signed in';
      const name = st.user.displayName || (st.user.email ? st.user.email.split('@')[0] : 'Learner');
      card.innerHTML = `
        <div class="stack-md">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
            <div>
              <span class="pill-badge ${pillCls}">${svg('cloud', 13)}<span>${esc(statusText)}</span></span>
              <h2 style="font-size:var(--text-xl);margin-top:var(--space-2xs)">${esc(name)}</h2>
              <div style="font-size:var(--text-xs);color:var(--color-muted)">${esc(st.user.email || 'Signed-in account')}</div>
            </div>
            <button type="button" id="auth-close" class="stock-btn stock-btn--compact">${svg('x', 14)}<span>Close</span></button>
          </div>

          <div class="paper-well stack-xs" style="font-size:var(--text-xs);color:var(--color-ink-2)">
            <div><strong>Database:</strong> Cloud Firestore Enterprise (asia-southeast1, <span class="mono">hanziflow</span>)</div>
            <div>${esc(st.detail || 'Your vocabulary mastery, SRS schedule, and sessions are saved per account.')}</div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs);justify-content:space-between">
            <div style="display:flex;gap:var(--space-xs);flex-wrap:wrap">
              <button type="button" id="auth-sync-now" class="stock-btn stock-btn--compact stock-btn--mint">${svg('refresh', 14)}<span>Sync now</span></button>
              <button type="button" id="auth-go-analytics" class="stock-btn stock-btn--compact">${svg('chart', 14)}<span>Open analytics</span></button>
            </div>
            <button type="button" id="auth-signout" class="stock-btn stock-btn--compact stock-btn--danger">Sign out</button>
          </div>
        </div>
      `;
      $('#auth-modal').classList.remove('is-hidden');
      $('#auth-close').addEventListener('click', () => $('#auth-modal').classList.add('is-hidden'));
      $('#auth-go-analytics').addEventListener('click', () => {
        $('#auth-modal').classList.add('is-hidden');
        switchTab('analytics');
      });
      $('#auth-sync-now').addEventListener('click', async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        b.textContent = 'Syncing...';
        const ok = await HF.cloud.forceSyncNow();
        if (ok) {
          HF.sfx.play('correct', { combo: 1 });
          showToast('Cloud sync complete', 'cloud', 'blue');
        } else {
          showToast(HF.cloud.getStatus().detail || 'Could not reach Firestore yet', 'cloud', 'amber');
        }
        openAuthModal();
      });
      $('#auth-signout').addEventListener('click', async () => {
        await HF.cloud.signOutUser();
        HF.sfx.play('tap');
        $('#auth-modal').classList.add('is-hidden');
        showToast('Signed out cleanly', 'user', 'blue');
      });
      return;
    }

    const isSignUp = authModalMode === 'signup';
    card.innerHTML = `
      <div class="stack-md">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <div>
            <span class="pill-badge pill-badge--blue">${svg('cloud', 13)}<span>Cloud account</span></span>
            <h2 style="font-size:var(--text-xl);margin-top:var(--space-2xs)">${isSignUp ? 'Create your HanziFlow account' : 'Sign in to HanziFlow'}</h2>
          </div>
          <button type="button" id="auth-close" class="stock-btn stock-btn--compact">${svg('x', 14)}<span>Close</span></button>
        </div>

        <div class="auth-tabs" role="tablist">
          <button type="button" data-auth-mode="signin" class="auth-tab ${!isSignUp ? 'is-active' : ''}">Sign in</button>
          <button type="button" data-auth-mode="signup" class="auth-tab ${isSignUp ? 'is-active' : ''}">Create account</button>
        </div>

        <button type="button" id="auth-google-btn" class="stock-btn" style="width:100%">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"/></svg>
          <span>Continue with Google</span>
        </button>

        <div class="auth-divider">or use email and password</div>

        <div id="auth-err-box" class="auth-error is-hidden" role="alert"></div>

        <form id="auth-form" class="stack-sm">
          ${isSignUp ? `
            <div class="stack-xs" style="gap:var(--space-3xs)">
              <label for="auth-name" style="font-size:var(--text-xs);font-weight:600">Display name</label>
              <input id="auth-name" type="text" maxlength="60" autocomplete="name" class="field-input" placeholder="e.g. Daven" required />
            </div>
          ` : ''}
          <div class="stack-xs" style="gap:var(--space-3xs)">
            <label for="auth-email" style="font-size:var(--text-xs);font-weight:600">Email address</label>
            <input id="auth-email" type="email" autocomplete="email" class="field-input" placeholder="you@example.com" required />
          </div>
          <div class="stack-xs" style="gap:var(--space-3xs)">
            <label for="auth-pass" style="font-size:var(--text-xs);font-weight:600">Password</label>
            <input id="auth-pass" type="password" minlength="6" autocomplete="${isSignUp ? 'new-password' : 'current-password'}" class="field-input" placeholder="At least 6 characters" required />
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs);padding-top:var(--space-2xs)">
            ${!isSignUp ? '<button type="button" id="auth-forgot" class="inline-link" style="font-size:var(--text-xs)">Forgot password?</button>' : '<span style="font-size:11px;color:var(--color-muted)">Existing browser progress merges cleanly.</span>'}
            <button type="submit" id="auth-submit-btn" class="stock-btn stock-btn--primary">${isSignUp ? 'Create account' : 'Sign in'}</button>
          </div>
        </form>
      </div>
    `;

    $('#auth-modal').classList.remove('is-hidden');
    $('#auth-close').addEventListener('click', () => $('#auth-modal').classList.add('is-hidden'));
    $$('[data-auth-mode]').forEach((t) => {
      t.addEventListener('click', () => {
        HF.sfx.play('tap');
        openAuthModal(t.dataset.authMode);
      });
    });

    $('#auth-google-btn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      renderAuthError('');
      const res = await HF.cloud.signInGoogle();
      if (res.ok) {
        HF.sfx.play('mastered');
        $('#auth-modal').classList.add('is-hidden');
        showToast('Signed in with Google', 'cloud', 'blue');
      } else {
        btn.disabled = false;
        renderAuthError(res.error);
      }
    });

    if ($('#auth-forgot')) {
      $('#auth-forgot').addEventListener('click', async () => {
        const email = ($('#auth-email').value || '').trim();
        if (!email) {
          renderAuthError('Enter your email address above first to send a reset link.');
          return;
        }
        const res = await HF.cloud.resetPassword(email);
        if (res.ok) {
          renderAuthError('');
          showToast('Password reset link sent to your inbox', 'cloud', 'blue');
        } else {
          renderAuthError(res.error);
        }
      });
    }

    $('#auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const subBtn = $('#auth-submit-btn');
      const email = ($('#auth-email').value || '').trim();
      const pass = $('#auth-pass').value || '';
      const name = $('#auth-name') ? $('#auth-name').value.trim() : '';
      renderAuthError('');
      subBtn.disabled = true;
      subBtn.textContent = isSignUp ? 'Creating...' : 'Signing in...';

      const res = isSignUp
        ? await HF.cloud.signUpEmail(name, email, pass)
        : await HF.cloud.signInEmail(email, pass);

      if (res.ok) {
        HF.sfx.play('mastered');
        $('#auth-modal').classList.add('is-hidden');
        showToast(isSignUp ? 'Account created and synced' : 'Welcome back', 'cloud', 'blue');
      } else {
        subBtn.disabled = false;
        subBtn.textContent = isSignUp ? 'Create account' : 'Sign in';
        renderAuthError(res.error);
      }
    });
  }

  /* ---------- VIEW 5: WORD ANALYTICS & PIPELINES DASHBOARD ---------- */
  let analyticsReqId = 0;

  function buildDailyChartSvg(dailyRows, dailyGoal) {
    const rows = (dailyRows || []).slice(-14);
    const maxVal = Math.max(dailyGoal || 12, ...rows.map((r) => r.reviews || 0), 8);
    const W = 640;
    const H = 190;
    const padL = 34;
    const padR = 14;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const baselineY = padT + plotH;
    const step = plotW / Math.max(1, rows.length);
    const barW = 18;

    const yTicks = [0, Math.round(maxVal / 2), maxVal];
    const gridLines = yTicks.map((val) => {
      const y = baselineY - (val / maxVal) * plotH;
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--color-rule)" stroke-width="1" />
        <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--color-muted)" font-size="11" font-family="var(--font-mono)">${val}</text>
      `;
    }).join('');

    const goalY = baselineY - (Math.min(dailyGoal, maxVal) / maxVal) * plotH;
    const goalLine = `<line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${W - padR}" y2="${goalY.toFixed(1)}" stroke="var(--color-mint-deep)" stroke-width="1" stroke-dasharray="4 4" />`;

    const bars = rows.map((row, i) => {
      const rev = row.reviews || 0;
      const cx = padL + step * i + step / 2;
      const bx = cx - barW / 2;
      const h = rev > 0 ? Math.max(4, (rev / maxVal) * plotH) : 2;
      const by = baselineY - h;
      const fill = rev === 0 ? 'var(--color-rule)' : rev >= dailyGoal ? 'var(--color-mint-deep)' : 'var(--color-accent-2)';
      const shortDate = String(row.date || '').slice(5);
      const showLabel = i % 2 === 0 || i === rows.length - 1;
      return `
        <g>
          <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="3" fill="${fill}">
            <title>${esc(row.date)}: ${rev} reviews, ${row.xp || 0} XP</title>
          </rect>
          ${rev > 0 ? `<text x="${cx.toFixed(1)}" y="${Math.max(12, by - 4).toFixed(1)}" text-anchor="middle" fill="var(--color-ink-2)" font-size="10" font-family="var(--font-mono)">${rev}</text>` : ''}
          ${showLabel ? `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="var(--color-muted)" font-size="10" font-family="var(--font-mono)">${esc(shortDate)}</text>` : ''}
        </g>
      `;
    }).join('');

    return `
      <div class="chart-wrap">
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="14-day Mandarin word reviews bar chart">
          ${gridLines}
          ${goalLine}
          ${bars}
        </svg>
      </div>
    `;
  }

  function mergePipelineWithLocal(pipeData, localData) {
    const vocab = HF.VOCAB || [];
    const byId = new Map(vocab.map((w) => [w.id, w]));

    const pipeTopics = new Map((pipeData.topics || []).map((t) => [t.topic, t]));
    const topics = (localData.topics || []).map((lt) => {
      const pt = pipeTopics.get(lt.topic);
      if (!pt) return lt;
      return {
        topic: lt.topic,
        totalWords: lt.totalWords,
        studied: Number(pt.studied) || 0,
        mastered: Number(pt.mastered) || 0,
        right: Number(pt.right) || 0,
        wrong: Number(pt.wrong) || 0,
        avgAccuracy: Math.round(Number(pt.avgAccuracy) || 0),
      };
    });

    const pipeTones = new Map((pipeData.tones || []).map((t) => [Number(t.tone), t]));
    const tones = [1, 2, 3, 4, 5].map((tn) => {
      const pt = pipeTones.get(tn);
      if (!pt) return { tone: tn, words: 0, right: 0, wrong: 0 };
      return {
        tone: tn,
        words: Number(pt.words) || 0,
        right: Number(pt.right) || 0,
        wrong: Number(pt.wrong) || 0,
      };
    });

    const pipeDailyMap = new Map((pipeData.daily || []).map((d) => [d.date, d]));
    const daily = (localData.daily || []).map((ld) => {
      const pd = pipeDailyMap.get(ld.date);
      return pd
        ? { date: ld.date, reviews: pd.reviews || 0, right: pd.right || 0, wrong: pd.wrong || 0, xp: pd.xp || 0, sessions: pd.sessions || 0 }
        : ld;
    });

    const weakWords = (pipeData.weakWords || []).map((pw) => {
      const v = byId.get(Number(pw.wordId));
      return {
        wordId: Number(pw.wordId),
        rank: pw.rank || (v && v.rank) || 1,
        simp: pw.simp || (v && v.simp) || '',
        trad: (v && v.trad) || pw.simp || '',
        pinyin: (v && v.pinyin) || '',
        meaning: (v && v.meaning) || '',
        topic: pw.topic || (v && v.topic) || '',
        box: pw.box || 0,
        status: pw.status || 'learning',
        right: pw.right || 0,
        wrong: pw.wrong || 0,
        accuracy: Math.round(Number(pw.accuracy) || 0),
      };
    });

    return {
      source: 'cloud-pipeline',
      overview: Object.assign({}, localData.overview, pipeData.overview, {
        totalVocab: vocab.length,
        fresh: Math.max(0, vocab.length - (Number(pipeData.overview.studied) || 0)),
      }),
      topics,
      tones,
      chapters: localData.chapters,
      weakWords,
      daily,
      sessions: (pipeData.sessions && pipeData.sessions.length) ? pipeData.sessions : localData.sessions,
    };
  }

  function paintAnalytics(data) {
    const stage = $('#analytics-stage');
    if (!stage) return;

    const st = HF.engine.getState();
    const cloudSt = HF.cloud && HF.cloud.getStatus ? HF.cloud.getStatus() : { status: 'guest', user: null, detail: '' };
    const ov = data.overview || {};
    const isPipeline = data.source === 'cloud-pipeline';
    const sourceBadge = isPipeline
      ? `<span class="pill-badge pill-badge--mint">${svg('cloud', 13)}<span>Firestore Enterprise Pipeline (hanziflow)</span></span>`
      : cloudSt.user
        ? `<span class="pill-badge pill-badge--pear">${svg('cloud', 13)}<span>${esc(cloudSt.status === 'db-pending' ? 'Account signed in, local analytics' : 'Local analytics cache')}</span></span>`
        : `<span class="pill-badge">${svg('user', 13)}<span>Guest browser analytics</span></span>`;

    const toneMeta = [
      { t: 1, label: 'Tone 1', sub: 'High flat' },
      { t: 2, label: 'Tone 2', sub: 'Rising' },
      { t: 3, label: 'Tone 3', sub: 'Dipping' },
      { t: 4, label: 'Tone 4', sub: 'Falling' },
      { t: 5, label: 'Tone 5', sub: 'Neutral' },
    ];

    const topicRows = (data.topics || []).map((tp) => {
      const attempts = (tp.right || 0) + (tp.wrong || 0);
      const acc = attempts > 0 ? Math.round((tp.right / attempts) * 100) : (tp.avgAccuracy || 0);
      const covRatio = tp.totalWords ? (tp.studied / tp.totalWords) : 0;
      return `
        <div class="stack-xs" style="gap:var(--space-3xs)">
          <div style="display:flex;justify-content:space-between;gap:var(--space-xs);font-size:var(--text-xs)">
            <span style="font-weight:600">${esc(tp.topic)}</span>
            <span class="viz-num" style="color:var(--color-muted)">${tp.studied}/${tp.totalWords} words, ${attempts > 0 ? `${acc}% acc` : 'untested'}</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill" style="transform:scaleX(${Math.max(0.02, covRatio)})"></div>
          </div>
        </div>
      `;
    }).join('');

    const toneRows = toneMeta.map((tm) => {
      const row = (data.tones || []).find((x) => Number(x.tone) === tm.t) || { words: 0, right: 0, wrong: 0 };
      const tot = (row.right || 0) + (row.wrong || 0);
      const acc = tot > 0 ? Math.round((row.right / tot) * 100) : 0;
      const scale = tot > 0 ? Math.max(0.04, acc / 100) : 0;
      return `
        <div class="tone-stat-row">
          <div>
            <div style="font-weight:600;color:var(--tone-${tm.t})">${tm.label}</div>
            <div style="font-size:11px;color:var(--color-muted)">${tm.sub}</div>
          </div>
          <div class="tone-bar-track">
            <div class="tone-bar-fill" style="transform:scaleX(${scale.toFixed(2)});background-color:var(--tone-${tm.t})"></div>
          </div>
          <div class="viz-num" style="text-align:right;color:var(--color-ink-2)">
            ${tot > 0 ? `${acc}% (${tot})` : '0 tries'}
          </div>
        </div>
      `;
    }).join('');

    const weakTable = (data.weakWords || []).length
      ? `
        <table class="viz-table">
          <thead>
            <tr>
              <th>Word</th>
              <th>Pinyin & meaning</th>
              <th>Accuracy</th>
              <th>Record</th>
              <th style="text-align:right">Inspect</th>
            </tr>
          </thead>
          <tbody>
            ${data.weakWords.map((w) => `
              <tr>
                <td><span class="hanzi" style="font-size:var(--text-lg);font-weight:700">${esc(st.script === 'trad' ? (w.trad || w.simp) : w.simp)}</span></td>
                <td>
                  <div style="font-weight:600">${esc(w.pinyin || '')}</div>
                  <div style="color:var(--color-muted);max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(w.meaning || w.topic)}</div>
                </td>
                <td class="viz-num" style="color:var(--color-error);font-weight:600">${w.accuracy}%</td>
                <td class="viz-num">${w.right} ok / ${w.wrong} miss</td>
                <td style="text-align:right">
                  <button type="button" data-analytics-word="${w.wordId}" class="stock-btn stock-btn--compact">Open</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
      : `<div class="tip-well">No trouble words recorded yet. Complete a Flow session to identify tricky characters and tones.</div>`;

    const sessTable = (data.sessions || []).length
      ? `
        <table class="viz-table">
          <thead>
            <tr>
              <th>Mode</th>
              <th>Focus</th>
              <th>Accuracy</th>
              <th>XP</th>
              <th style="text-align:right">Date</th>
            </tr>
          </thead>
          <tbody>
            ${data.sessions.slice(0, 8).map((s) => `
              <tr>
                <td><span class="pill-badge pill-badge--blue">${esc(s.mode || 'flow')}</span></td>
                <td>${esc(s.scope || 'Practice')}</td>
                <td class="viz-num">${Math.round(Number(s.accuracy) || 0)}%</td>
                <td class="viz-num" style="color:var(--color-mint-deep)">+${s.xp || 0}</td>
                <td class="viz-num" style="text-align:right;color:var(--color-muted)">${esc(s.date || '')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
      : `<div class="tip-well">Finish a Flow, Sentence Lab, or Blitz round to populate your session log.</div>`;

    stage.innerHTML = `
      <div class="paper-sheet stack-md">
        <div class="section-bar">
          <div class="stack-xs" style="gap:var(--space-2xs)">
            <div>${sourceBadge}</div>
            <h2 class="section-heading">Word analytics and retention</h2>
            <p class="section-sub">Track recall accuracy across all 846 high-frequency words, tones 1 to 5, daily rhythm, and recent sessions.</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs);align-items:center">
            ${!cloudSt.user ? `<button type="button" id="ana-signin-btn" class="stock-btn stock-btn--primary">Sign in to sync</button>` : `<button type="button" id="ana-refresh-btn" class="stock-btn stock-btn--compact">${svg('refresh', 14)}<span>Refresh pipelines</span></button>`}
            ${(data.weakWords || []).length ? `<button type="button" id="ana-practice-weak" class="stock-btn ${cloudSt.user ? 'stock-btn--primary' : ''}">Practice weak words</button>` : ''}
          </div>
        </div>

        <div class="stat-strip">
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-mint-deep)">${ov.avgAccuracy || 0}%</div>
            <div class="stat-lbl">Retention accuracy</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-accent-2)">${ov.studied || 0} / ${ov.totalVocab || (HF.VOCAB ? HF.VOCAB.length : 846)}</div>
            <div class="stat-lbl">Words studied</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-ink)">${(ov.mastered || 0) + (ov.familiar || 0)}</div>
            <div class="stat-lbl">Mastered + familiar</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-accent-3)">${ov.due || 0}</div>
            <div class="stat-lbl">Due for review</div>
          </div>
        </div>
      </div>

      <div class="paper-sheet stack-md">
        <div class="section-bar">
          <div>
            <h3 style="font-size:var(--text-lg)">14-day review rhythm</h3>
            <p style="font-size:var(--text-xs);color:var(--color-muted)">Daily word reviews completed. Dashed line shows your ${st.dailyGoal}/day target.</p>
          </div>
          <span class="pill-badge pill-badge--mint viz-num">${ov.totalRight || 0} correct, ${ov.totalWrong || 0} missed</span>
        </div>
        ${buildDailyChartSvg(data.daily, st.dailyGoal)}
      </div>

      <div class="analytics-grid">
        <div class="paper-sheet stack-sm">
          <h3 style="font-size:var(--text-lg)">Topic coverage and accuracy</h3>
          <div class="stack-sm">${topicRows}</div>
        </div>
        <div class="paper-sheet stack-sm">
          <h3 style="font-size:var(--text-lg)">Mandarin tone accuracy (Tones 1 to 5)</h3>
          <p style="font-size:var(--text-xs);color:var(--color-muted)">Aggregated per syllable tone across every practiced entry.</p>
          <div class="stack-sm" style="padding-top:var(--space-xs)">${toneRows}</div>
        </div>
      </div>

      <div class="analytics-grid">
        <div class="paper-sheet stack-sm">
          <h3 style="font-size:var(--text-lg)">Words needing attention</h3>
          ${weakTable}
        </div>
        <div class="paper-sheet stack-sm">
          <h3 style="font-size:var(--text-lg)">Recent sessions</h3>
          ${sessTable}
        </div>
      </div>
    `;

    if ($('#ana-signin-btn')) {
      $('#ana-signin-btn').addEventListener('click', () => openAuthModal('signup'));
    }
    if ($('#ana-refresh-btn')) {
      $('#ana-refresh-btn').addEventListener('click', () => renderAnalyticsView(true));
    }
    if ($('#ana-practice-weak')) {
      $('#ana-practice-weak').addEventListener('click', () => {
        switchTab('flow');
        startFlowSession('weak', 'Weak words focus');
      });
    }
    $$('[data-analytics-word]').forEach((b) => {
      b.addEventListener('click', () => openWordModal(Number(b.dataset.analyticsWord)));
    });
  }

  async function renderAnalyticsView(forceFeedback = false) {
    const myId = ++analyticsReqId;
    const localData = HF.engine.computeLocalAnalytics(HF.VOCAB);
    paintAnalytics(localData);

    if (HF.cloud && HF.cloud.isSignedIn && HF.cloud.isSignedIn()) {
      try {
        const pipeData = await HF.cloud.fetchPipelineAnalytics();
        if (pipeData && myId === analyticsReqId && activeTab === 'analytics') {
          paintAnalytics(mergePipelineWithLocal(pipeData, localData));
          if (forceFeedback) showToast('Pipelines refreshed from hanziflow', 'chart', 'blue');
        }
      } catch (err) {
        if (forceFeedback) showToast('Showing local analytics cache', 'cloud', 'amber');
      }
    }
  }

  /* ---------- VIEW 6: COMPLETE MASTERY ROADMAP & ENDLESS GRIND ---------- */
  const roadmapState = {
    tierFilter: 'all',
    expandedPhases: new Set(),
    initializedExpand: false,
    frameworkOpen: true,
    selectedGrindMode: 'marathon',
    autoAdvance: false,
  };

  function formatDurationClock(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${pad(m)}:${pad(rem)}`;
  }

  function pauseGrindTimers() {
    if (grindTimer) { clearInterval(grindTimer); grindTimer = null; }
    if (grindAutoTimer) { clearTimeout(grindAutoTimer); grindAutoTimer = null; }
  }

  function resumeGrindTimers() {
    if (!grind || grind.finished) return;
    if (!grindTimer) {
      grindTimer = setInterval(() => {
        if (!grind || grind.finished) return;
        grind.elapsedSec++;
        const el = $('#grind-timer');
        if (el) el.textContent = formatDurationClock(grind.elapsedSec);
      }, 1000);
    }
  }

  function renderRoadmapView() {
    refreshHeader();
    const container = $('#roadmap-overview');
    if (!container) return;

    const prog = HF.engine.getRoadmapProgress(HF.VOCAB);
    const rm = prog.roadmap;
    const recNode = prog.recommendedNode;

    if (!roadmapState.initializedExpand && recNode) {
      roadmapState.expandedPhases.add(recNode.phaseId);
      roadmapState.initializedExpand = true;
    }

    const stageCounts = {
      encode: prog.stages.encode,
      recognize: prog.stages.recognize,
      produce: prog.stages.produce,
      mastered: prog.stages.mastered,
    };

    const stagesHtml = HF.engine.FRAMEWORK_STAGES.map((st) => {
      const cnt = stageCounts[st.id] || 0;
      const ratio = prog.totalVocab ? cnt / prog.totalVocab : 0;
      return `
        <div class="stage-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
            <span class="pill-badge pill-badge--blue">Stage ${st.step}</span>
            <span class="viz-num" style="font-size:var(--text-xs);font-weight:600;color:var(--color-ink)">${cnt} words</span>
          </div>
          <div style="font-size:var(--text-sm);font-weight:600;color:var(--color-ink)">${esc(st.name)} (${esc(st.boxDesc)})</div>
          <p style="font-size:11px;color:var(--color-muted);line-height:1.45">${esc(st.desc)}</p>
          <div class="meter-track" style="margin-top:auto">
            <div class="meter-fill" style="transform:scaleX(${Math.max(0.02, ratio)})"></div>
          </div>
        </div>
      `;
    }).join('');

    const paceHtml = HF.engine.PACE_PLANS.map((p) => `
      <div class="pace-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <strong style="font-size:var(--text-sm)">${esc(p.name)}</strong>
          <span class="pill-badge pill-badge--mint viz-num">${esc(p.daily)}</span>
        </div>
        <div style="font-size:var(--text-xs);color:var(--color-ink-2)">${esc(p.target)}</div>
        <div class="viz-num" style="font-size:11px;color:var(--color-muted)">${esc(p.horizon)}</div>
      </div>
    `).join('');

    const visibleTiers = rm.tiers.filter((t) => roadmapState.tierFilter === 'all' || String(t.id) === roadmapState.tierFilter);

    const tiersHtml = visibleTiers.map((tier) => {
      const tierPhases = rm.phases.filter((p) => tier.phases.includes(p.id));
      const tierTotal = tierPhases.reduce((acc, p) => acc + p.words.length, 0);
      const tierMastered = tierPhases.reduce((acc, p) => acc + (prog.phaseProgress[p.id].mastered || 0), 0);
      const tierFamiliar = tierPhases.reduce((acc, p) => acc + (prog.phaseProgress[p.id].familiarPlus || 0), 0);

      const phasesHtml = tierPhases.map((phase) => {
        const pp = prog.phaseProgress[phase.id];
        const isOpen = roadmapState.expandedPhases.has(phase.id);

        const nodesHtml = isOpen
          ? `
            <div class="node-grid">
              ${phase.nodes.map((node) => {
                const np = prog.nodeProgress[node.id];
                const tileCls = np.status === 'mastered'
                  ? 'is-mastered'
                  : np.status === 'next'
                    ? 'is-next'
                    : np.status === 'cleared'
                      ? 'is-cleared'
                      : '';
                const badgeMap = {
                  mastered: { label: 'Mastered', cls: 'pill-badge--mint' },
                  cleared: { label: 'Cleared', cls: 'pill-badge--blue' },
                  next: { label: 'Up next', cls: 'pill-badge--pear' },
                  active: { label: 'In progress', cls: 'pill-badge--coral' },
                  upcoming: { label: 'Queued', cls: '' },
                };
                const b = badgeMap[np.status] || badgeMap.upcoming;
                const preview = node.words.slice(0, 6).map((w) => wText(w)).join(' ');

                return `
                  <div class="node-tile ${tileCls}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)">
                      <span class="viz-num" style="font-size:var(--text-xs);font-weight:600;color:var(--color-muted)">Unit ${esc(node.code)} (#${node.rankRange[0]} to #${node.rankRange[1]})</span>
                      <span class="pill-badge ${b.cls}" style="padding:1px 7px;font-size:11px">${b.label}</span>
                    </div>
                    <div class="node-preview hanzi">${esc(preview)}</div>
                    <div style="font-size:11px;color:var(--color-muted)">${esc(node.subtitle)} (${np.total} words)</div>
                    <div class="stack-xs" style="gap:var(--space-3xs)">
                      <div style="display:flex;justify-content:space-between;font-size:11px" class="viz-num">
                        <span style="color:var(--color-accent-2)">${np.familiarPlus}/${np.total} familiar</span>
                        <span style="color:var(--color-mint-deep)">${np.mastered}/${np.total} mastered</span>
                      </div>
                      <div class="meter-track">
                        <div class="meter-fill" style="transform:scaleX(${Math.max(0.03, np.familiarPlus / Math.max(1, np.total))})"></div>
                      </div>
                    </div>
                    <div style="display:flex;gap:var(--space-xs);padding-top:var(--space-2xs)">
                      <button type="button" data-start-node="${esc(node.id)}" class="stock-btn stock-btn--compact ${np.status === 'next' ? 'stock-btn--mint' : ''}" style="flex:1">Study</button>
                      <button type="button" data-grind-node="${esc(node.id)}" class="stock-btn stock-btn--compact" title="Endlessly drill these ${np.total} words until mastered">Grind</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="boss-banner ${pp.bossStatus === 'mastered' ? 'is-mastered' : ''}">
              <div style="display:flex;align-items:center;gap:var(--space-sm)">
                <span style="color:var(--color-accent-deep);display:inline-flex">${svg('shield', 20)}</span>
                <div>
                  <div style="font-size:var(--text-sm);font-weight:600">${esc(phase.boss.title)}</div>
                  <div style="font-size:var(--text-xs);color:var(--color-muted)">12 mixed retrieval, ear, cloze, and sentence challenges across all ${phase.words.length} Phase ${phase.id} words. Score 80%+ to pass.</div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:var(--space-xs)">
                <span class="pill-badge ${pp.bossStatus === 'mastered' ? 'pill-badge--mint' : pp.bossStatus === 'ready' ? 'pill-badge--pear' : ''}">${pp.bossStatus === 'mastered' ? 'Phase mastered' : pp.bossStatus === 'ready' ? 'Ready for boss' : `${pp.pctFamiliar}% familiar`}</span>
                <button type="button" data-start-boss="${phase.id}" class="stock-btn stock-btn--compact stock-btn--mint">Challenge boss</button>
              </div>
            </div>
          `
          : '';

        return `
          <div class="phase-card">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-sm)">
              <button type="button" data-toggle-phase="${phase.id}" class="phase-toggle" style="flex:1;min-width:240px" aria-expanded="${isOpen ? 'true' : 'false'}">
                <div class="stack-xs" style="gap:2px">
                  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-xs)">
                    <span class="pill-badge pill-badge--blue">Phase ${phase.id}</span>
                    <span style="font-size:var(--text-md);font-weight:600">${esc(phase.label)}</span>
                    <span class="viz-num" style="font-size:var(--text-xs);color:var(--color-muted)">Ranks ${phase.range[0]} to ${phase.range[1]} (${phase.nodes.length} units)</span>
                  </div>
                  <div style="font-size:var(--text-xs);color:var(--color-muted)">${esc(phase.desc)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:var(--space-sm)">
                  <span class="viz-num" style="font-size:var(--text-xs);font-weight:600;color:var(--color-mint-deep)">${pp.mastered}/${pp.total} mastered</span>
                  <span class="pill-badge">${isOpen ? 'Collapse' : 'Open units'}</span>
                </div>
              </button>
              <button type="button" data-grind-phase="${phase.id}" class="stock-btn stock-btn--compact" title="Endlessly grind all Phase ${phase.id} words">Grind phase</button>
            </div>
            <div class="meter-track" style="margin-top:var(--space-xs)">
              <div class="meter-fill" style="transform:scaleX(${Math.max(0.02, pp.familiarPlus / Math.max(1, pp.total))})"></div>
            </div>
            ${nodesHtml}
          </div>
        `;
      }).join('');

      return `
        <div class="stack-md">
          <div class="section-bar">
            <div>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-xs)">
                <span class="pill-badge pill-badge--pear">Tier ${esc(tier.roman)}</span>
                <h3 style="font-size:var(--text-xl)">${esc(tier.title)}</h3>
                <span class="pill-badge">${esc(tier.coverage)}</span>
              </div>
              <p style="font-size:var(--text-xs);color:var(--color-muted);margin-top:var(--space-3xs)">${esc(tier.desc)}</p>
            </div>
            <div style="display:flex;align-items:center;gap:var(--space-xs)">
              <span class="viz-num" style="font-size:var(--text-xs);color:var(--color-muted)">${tierFamiliar}/${tierTotal} familiar, ${tierMastered} mastered</span>
              <button type="button" data-grind-tier="${tier.id}" class="stock-btn stock-btn--compact">Grind Tier ${esc(tier.roman)}</button>
            </div>
          </div>
          <div class="stack-sm">${phasesHtml}</div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="paper-sheet stack-md">
        <div class="section-bar">
          <div class="stack-xs" style="gap:var(--space-2xs)">
            <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs)">
              <span class="pill-badge pill-badge--mint">${svg('route', 13)}<span>4 Tiers, 9 Phases, ${prog.totalNodes} Units + 9 Boss Gates</span></span>
              ${prog.consolidationActive ? `<span class="pill-badge pill-badge--pear">Consolidation Guard active (${prog.learningQueueSize} learning)</span>` : ''}
            </div>
            <h2 class="section-heading">Mastery Roadmap and Endless Grind</h2>
            <p class="section-sub">Follow all 846 high-frequency Mandarin entries step by step from Survival Core to Fluency Polish, or launch an adaptive multi-hour marathon that feeds reviews, weak words, new units, and sentence production continuously.</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs);align-items:center">
            ${recNode ? `<button type="button" id="rm-continue-next" class="stock-btn stock-btn--primary">${svg('bolt', 16)}<span>Continue Unit ${esc(recNode.code)}</span></button>` : ''}
            <button type="button" id="rm-quick-marathon" class="stock-btn stock-btn--mint">Start Endless Marathon</button>
          </div>
        </div>

        <div class="stat-strip">
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-accent-2)">${prog.clearedNodes} / ${prog.totalNodes}</div>
            <div class="stat-lbl">Units cleared</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-mint-deep)">${prog.stages.mastered} / ${prog.totalVocab}</div>
            <div class="stat-lbl">Mastered (${prog.overallMasteryPct}%)</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-ink)">${prog.learningQueueSize}</div>
            <div class="stat-lbl">Active learning queue</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-accent-3)">${prog.totalDue}</div>
            <div class="stat-lbl">SRS reviews due</div>
          </div>
        </div>

        <div class="grind-bar">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-sm);flex:1;min-width:240px">
            <div>
              <label for="grind-mode-select" style="display:block;font-size:11px;font-weight:600;color:var(--color-muted);margin-bottom:2px">Endless grind strategy</label>
              <select id="grind-mode-select" class="field-select" style="min-height:38px">
                <option value="marathon" ${roadmapState.selectedGrindMode === 'marathon' ? 'selected' : ''}>Adaptive Marathon (All 846 + Consolidation Guard)</option>
                <option value="mastery-push" ${roadmapState.selectedGrindMode === 'mastery-push' ? 'selected' : ''}>Mastery Push (Promote Box 1 to 3 into Mastered)</option>
                <option value="weakness" ${roadmapState.selectedGrindMode === 'weakness' ? 'selected' : ''}>Weakness Crusher (Missed and low-accuracy words)</option>
                <option value="tier-1" ${roadmapState.selectedGrindMode === 'tier-1' ? 'selected' : ''}>Tier I Deep Grind (Ranks 1 to 200)</option>
                <option value="tier-2" ${roadmapState.selectedGrindMode === 'tier-2' ? 'selected' : ''}>Tier II Deep Grind (Ranks 201 to 400)</option>
                <option value="tier-3" ${roadmapState.selectedGrindMode === 'tier-3' ? 'selected' : ''}>Tier III Deep Grind (Ranks 401 to 700)</option>
                <option value="tier-4" ${roadmapState.selectedGrindMode === 'tier-4' ? 'selected' : ''}>Tier IV Deep Grind (Ranks 701 to 906)</option>
              </select>
            </div>
            <button type="button" id="rm-toggle-auto" class="stock-btn stock-btn--compact ${roadmapState.autoAdvance ? 'is-active-filter' : ''}" style="margin-top:14px">
              Auto-advance: ${roadmapState.autoAdvance ? 'On' : 'Off'}
            </button>
          </div>
          <button type="button" id="rm-launch-grind" class="stock-btn stock-btn--mint">Launch Endless Grind</button>
        </div>
      </div>

      <div class="paper-sheet stack-md">
        <div class="section-bar">
          <div>
            <h3 style="font-size:var(--text-lg)">The HanziFlow 4-Stage Mastery Framework</h3>
            <p style="font-size:var(--text-xs);color:var(--color-muted)">Every word climbs from Spark Encoding to automated long-term memory. Consolidation Guard automatically pauses new words if 25+ entries sit unstabilized in Stage 1.</p>
          </div>
          <button type="button" id="rm-toggle-framework" class="stock-btn stock-btn--compact">${roadmapState.frameworkOpen ? 'Hide blueprint' : 'Show blueprint'}</button>
        </div>
        ${roadmapState.frameworkOpen ? `
          <div class="stage-grid">${stagesHtml}</div>
          <div class="stack-xs">
            <div style="font-size:var(--text-xs);font-weight:600;color:var(--color-muted)">Recommended grind schedules</div>
            <div class="pace-grid">${paceHtml}</div>
          </div>
        ` : ''}
      </div>

      <div class="stack-md">
        <div class="section-bar">
          <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs)">
            <button type="button" data-tier-filter="all" class="stock-btn stock-btn--compact ${roadmapState.tierFilter === 'all' ? 'is-active-filter' : ''}">All Tiers (846)</button>
            ${rm.tiers.map((t) => `<button type="button" data-tier-filter="${t.id}" class="stock-btn stock-btn--compact ${roadmapState.tierFilter === String(t.id) ? 'is-active-filter' : ''}">Tier ${esc(t.roman)}: ${esc(t.title)}</button>`).join('')}
          </div>
          <button type="button" id="rm-expand-all" class="inline-link">${roadmapState.expandedPhases.size >= rm.phases.length ? 'Collapse phases' : 'Expand all phases'}</button>
        </div>
        <div class="stack-lg">${tiersHtml}</div>
      </div>
    `;

    if ($('#rm-continue-next') && recNode) {
      $('#rm-continue-next').addEventListener('click', () => startRoadmapNode(recNode.id));
    }
    if ($('#rm-quick-marathon')) {
      $('#rm-quick-marathon').addEventListener('click', () => startEndlessGrind('marathon', 'Adaptive Marathon'));
    }
    if ($('#grind-mode-select')) {
      $('#grind-mode-select').addEventListener('change', (e) => {
        roadmapState.selectedGrindMode = e.target.value;
      });
    }
    if ($('#rm-toggle-auto')) {
      $('#rm-toggle-auto').addEventListener('click', () => {
        roadmapState.autoAdvance = !roadmapState.autoAdvance;
        HF.sfx.play('tap');
        renderRoadmapView();
      });
    }
    if ($('#rm-launch-grind')) {
      $('#rm-launch-grind').addEventListener('click', () => {
        const sel = $('#grind-mode-select');
        const mode = sel ? sel.value : roadmapState.selectedGrindMode;
        const label = sel && sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text.split(' (')[0] : 'Endless Grind';
        startEndlessGrind(mode, label);
      });
    }
    if ($('#rm-toggle-framework')) {
      $('#rm-toggle-framework').addEventListener('click', () => {
        roadmapState.frameworkOpen = !roadmapState.frameworkOpen;
        HF.sfx.play('tap');
        renderRoadmapView();
      });
    }
    if ($('#rm-expand-all')) {
      $('#rm-expand-all').addEventListener('click', () => {
        if (roadmapState.expandedPhases.size >= rm.phases.length) {
          roadmapState.expandedPhases.clear();
          if (recNode) roadmapState.expandedPhases.add(recNode.phaseId);
        } else {
          rm.phases.forEach((p) => roadmapState.expandedPhases.add(p.id));
        }
        HF.sfx.play('tap');
        renderRoadmapView();
      });
    }
    $$('[data-tier-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        roadmapState.tierFilter = b.dataset.tierFilter;
        HF.sfx.play('tap');
        renderRoadmapView();
      });
    });
    $$('[data-toggle-phase]').forEach((b) => {
      b.addEventListener('click', () => {
        const pid = Number(b.dataset.togglePhase);
        if (roadmapState.expandedPhases.has(pid)) roadmapState.expandedPhases.delete(pid);
        else roadmapState.expandedPhases.add(pid);
        HF.sfx.play('tap');
        renderRoadmapView();
      });
    });
    $$('[data-start-node]').forEach((b) => {
      b.addEventListener('click', () => startRoadmapNode(b.dataset.startNode));
    });
    $$('[data-grind-node]').forEach((b) => {
      const nid = b.dataset.grindNode;
      const node = rm.nodeMap[nid];
      b.addEventListener('click', () => startEndlessGrind(`node-${nid}`, node ? `Grind ${node.title}` : 'Unit Grind'));
    });
    $$('[data-grind-phase]').forEach((b) => {
      const pid = Number(b.dataset.grindPhase);
      b.addEventListener('click', () => startEndlessGrind(`phase-${pid}`, `Phase ${pid} Deep Grind`));
    });
    $$('[data-grind-tier]').forEach((b) => {
      const tid = Number(b.dataset.grindTier);
      b.addEventListener('click', () => startEndlessGrind(`tier-${tid}`, `Tier ${tid} Deep Grind`));
    });
    $$('[data-start-boss]').forEach((b) => {
      b.addEventListener('click', () => startBossCheckpoint(Number(b.dataset.startBoss)));
    });
  }

  /* ---------- UNIFIED ENDLESS GRIND, UNIT & BOSS RUNNER ---------- */
  function openGrindRunner(config) {
    pauseGrindTimers();
    HF.sfx.play('flip');
    grind = Object.assign({
      runKind: 'endless', // endless | node | boss
      mode: 'marathon',
      label: 'Adaptive Marathon',
      nodeId: null,
      phaseId: null,
      steps: [],
      idx: 0,
      current: null,
      count: 0,
      right: 0,
      wrong: 0,
      combo: 0,
      maxCombo: 0,
      xpEarned: 0,
      elapsedSec: 0,
      checkpointedAtCount: 0,
      answered: false,
      finished: false,
      recentIds: [],
      leechQueue: [],
      followUpQueue: [],
      sparkedSet: new Set(),
      promotedWords: [],
      sentPlaced: [],
      sentPool: [],
      sentSolved: false,
    }, config);

    $('#roadmap-overview').classList.add('is-hidden');
    $('#grind-session').classList.remove('is-hidden');
    resumeGrindTimers();
    advanceGrindStep(true);
  }

  function startEndlessGrind(mode, label) {
    openGrindRunner({
      runKind: 'endless',
      mode: mode || 'marathon',
      label: label || 'Adaptive Marathon',
    });
  }

  function startRoadmapNode(nodeId) {
    const rm = HF.engine.buildRoadmap(HF.VOCAB);
    const node = rm.nodeMap[nodeId];
    const steps = HF.engine.buildNodeSession(nodeId, HF.VOCAB);
    if (!node || !steps.length) {
      showToast('Could not build unit lesson.', 'route', 'amber');
      return;
    }
    openGrindRunner({
      runKind: 'node',
      mode: `node-${nodeId}`,
      nodeId,
      phaseId: node.phaseId,
      label: `${node.title}, ${node.subtitle}`,
      steps,
    });
  }

  function startBossCheckpoint(phaseId) {
    const steps = HF.engine.buildBossSession(phaseId, HF.VOCAB);
    if (!steps.length) {
      showToast('Could not build Boss Checkpoint.', 'shield', 'amber');
      return;
    }
    openGrindRunner({
      runKind: 'boss',
      mode: `phase-${phaseId}`,
      phaseId,
      label: `Phase ${phaseId} Boss Checkpoint`,
      steps,
    });
  }

  function updateGrindHUD() {
    if (!grind) return;
    $('#grind-mode-pill').textContent = grind.label;
    $('#grind-timer').textContent = formatDurationClock(grind.elapsedSec);
    if (grind.runKind === 'endless') {
      const wave = Math.floor(grind.count / 10) + 1;
      const inWave = grind.count % 10;
      $('#grind-cards-pill').textContent = `Wave ${wave}, ${grind.count} cards`;
      $('#grind-progress-bar').style.transform = `scaleX(${Math.max(0.06, (inWave + (grind.answered ? 1 : 0)) / 10)})`;
    } else {
      const total = Math.max(1, grind.steps.length);
      $('#grind-cards-pill').textContent = `Step ${Math.min(grind.idx + 1, total)} / ${total}`;
      $('#grind-progress-bar').style.transform = `scaleX(${Math.max(0.05, Math.min(1, (grind.idx + (grind.answered ? 1 : 0)) / total))})`;
    }
    const attempts = grind.right + grind.wrong;
    const acc = attempts > 0 ? Math.round((grind.right / attempts) * 100) : 100;
    $('#grind-acc-pill').textContent = `${acc}%`;
    const comboPill = $('#grind-combo-pill');
    comboPill.textContent = `${grind.combo}x`;
    comboPill.classList.toggle('is-hidden', grind.combo < 2);

    const guardPill = $('#grind-guard-pill');
    const isGuard = Boolean(grind.current && grind.current.consolidationActive);
    guardPill.classList.toggle('is-hidden', !isGuard);

    const autoBtn = $('#btn-grind-auto');
    if (autoBtn) {
      autoBtn.textContent = `Auto: ${roadmapState.autoAdvance ? 'On' : 'Off'}`;
      autoBtn.classList.toggle('is-active-filter', roadmapState.autoAdvance);
    }
  }

  function advanceGrindStep(isFirst = false) {
    if (!grind) return;
    if (grindAutoTimer) { clearTimeout(grindAutoTimer); grindAutoTimer = null; }
    HF.speech.stop();

    if (!isFirst) {
      if (grind.runKind === 'endless') {
        grind.count++;
        if (grind.count > 0 && grind.count % 10 === 0) {
          HF.sfx.play('complete');
          showToast(`Wave ${grind.count / 10} complete. ${grind.count} cards cleared.`, 'flame', 'amber');
        }
        if (grind.count > 0 && grind.count % 25 === 0) {
          showToast('25-card milestone. Roll your shoulders and hydrate whenever you need.', 'bulb', 'blue');
        }
        // Periodic background checkpoint every 15 cards so multi-hour grinds persist continuously
        if ((grind.count - grind.checkpointedAtCount) >= 15 && (grind.right + grind.wrong) > 0) {
          grind.checkpointedAtCount = grind.count;
          HF.engine.recordGrindCheckpoint({
            scope: `${grind.label} (checkpoint)`,
            right: grind.right,
            wrong: grind.wrong,
            xpEarned: grind.xpEarned,
            maxCombo: grind.maxCombo,
            durationSec: Math.max(1, grind.elapsedSec),
          });
        }
      } else {
        grind.idx++;
        if (grind.idx >= grind.steps.length) {
          renderGrindSummary();
          return;
        }
      }
    }

    grind.answered = false;
    grind.sentPlaced = [];
    grind.sentPool = [];
    grind.sentSolved = false;

    if (grind.runKind === 'endless') {
      const nextCard = HF.engine.pickNextGrindCard(grind, HF.VOCAB);
      if (!nextCard) {
        exitGrindSession(true);
        return;
      }
      grind.current = nextCard;
      grind.recentIds.push(nextCard.word.id);
      if (grind.recentIds.length > 4) grind.recentIds.shift();
    } else {
      grind.current = grind.steps[grind.idx];
    }

    updateGrindHUD();
    renderGrindCard();
  }

  function renderGrindCard() {
    if (!grind || !grind.current) return;
    const step = grind.current;
    const w = step.word;
    const stage = $('#grind-card-stage');
    const autoPlay = HF.speech.getPrefs().autoPlay;
    const tones = HF.tones.getTones(w.pinyin, [...w.simp].length);

    if (step.kind === 'spark') {
      const ch = HF.engine.getChapterForRank(w.rank);
      stage.innerHTML = `
        <div class="paper-sheet stack-md modal-pop">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
            <span class="pill-badge pill-badge--mint">${svg('spark', 13)}<span>${esc(step.reason || 'Stage 1: Encode new word')}</span></span>
            <span class="pill-badge viz-num">Rank #${w.rank}, Ch.${ch.id}, ${esc(w.pos)}</span>
          </div>

          <div class="paper-well" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-md)">
            <div class="stack-xs">
              <div style="display:flex;align-items:baseline;gap:var(--space-sm)">
                <span class="hanzi" style="font-size:3.25rem;font-weight:700;line-height:1.05">${esc(wText(w))}</span>
                ${w.simp !== w.trad ? `<span class="hanzi" style="font-size:var(--text-md);color:var(--color-muted)">(${esc(altText(w))})</span>` : ''}
              </div>
              <div style="font-size:var(--text-lg)">${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</div>
              <div style="font-size:var(--text-md);font-weight:600;color:var(--color-mint-deep)">${esc(w.meaning)}</div>
            </div>
            <div class="stack-xs" style="align-items:center">
              ${HF.tones.renderToneContourSVG(w.pinyin, w.simp, 'gsp' + grind.count + '_' + grind.idx)}
              <div style="display:flex;gap:var(--space-xs)">
                <button type="button" id="gspark-speak" class="stock-btn stock-btn--compact">${svg('volume', 14)}<span>Speak</span></button>
                <button type="button" id="gspark-slow" class="stock-btn stock-btn--compact" title="Slow">${svg('slow', 14)}</button>
                <button type="button" id="gspark-synth" class="stock-btn stock-btn--compact" title="Tone synth">${svg('wave', 14)}</button>
              </div>
            </div>
          </div>

          <div class="usage-grid">
            ${(w.usage || []).slice(0, 2).map((u) => `
              <button type="button" data-gspk="${esc(u.p)}" class="gspk-item stock-btn" style="flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-sm);white-space:normal;text-align:left;gap:2px">
                <span class="hanzi" style="font-size:var(--text-md);font-weight:700">${esc(useText(u))}</span>
                <span style="font-size:var(--text-xs);color:var(--color-accent-2)">${esc(u.py)}</span>
                <span style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">${esc(u.m)}</span>
              </button>
            `).join('')}
          </div>

          ${w.ex && w.ex[0] ? `
            <button type="button" data-gspk="${esc(w.ex[0].zh)}" class="gspk-item stock-btn" style="width:100%;flex-direction:column;align-items:flex-start;min-height:auto;padding:var(--space-sm) var(--space-md);white-space:normal;text-align:left;gap:2px">
              <span class="hanzi" style="font-size:var(--text-md);font-weight:700">${esc(exText(w.ex[0]))}</span>
              <span style="font-size:var(--text-xs);color:var(--color-accent-2)">${esc(w.ex[0].py)}</span>
              <span style="font-size:var(--text-xs);color:var(--color-muted);font-weight:500">${esc(w.ex[0].en)}</span>
            </button>
          ` : ''}

          <div style="display:flex;justify-content:space-between;align-items:center;gap:var(--space-sm)">
            <span style="font-size:var(--text-xs);color:var(--color-muted)">Encoded now, recall check coming up in 2 cards.</span>
            <button type="button" id="btn-gspark-next" class="stock-btn stock-btn--primary">Got it, continue</button>
          </div>
        </div>
      `;

      const spk = $('#gspark-speak');
      spk.addEventListener('click', () => speakWord(w, spk, false));
      $('#gspark-slow').addEventListener('click', () => speakWord(w, spk, true));
      $('#gspark-synth').addEventListener('click', () => HF.sfx.playToneContour(tones));
      $$('.gspk-item').forEach((b) => b.addEventListener('click', () => speakSentence(b.dataset.gspk, b)));
      $('#btn-gspark-next').addEventListener('click', () => {
        HF.sfx.play('flip');
        advanceGrindStep(false);
      });
      if (autoPlay) setTimeout(() => speakWord(w, spk, false), 140);
      return;
    }

    if (step.kind === 'sentence' && step.puzzle) {
      const puz = step.puzzle;
      const targetTokens = HF.engine.getState().script === 'trad' ? puz.tradTokens : puz.simpTokens;
      if (!grind.sentPool.length) {
        grind.sentPool = HF.engine.shuffle(targetTokens.map((t, i) => ({ id: i, text: t, used: false })));
      }
      renderGrindSentenceCard(puz, targetTokens);
      return;
    }

    // Multiple-choice challenge (cloze | ear | meaning2hanzi | hanzi2meaning)
    let badgeText = 'Snap recall';
    let badgeIcon = 'bolt';
    let promptHTML = '';

    if (step.kind === 'cloze' && step.ex) {
      badgeText = 'Context cloze';
      badgeIcon = 'puzzle';
      const sentence = exText(step.ex);
      const targetStr = wText(w);
      const masked = sentence.replace(targetStr, '<span id="gcloze-slot" class="cloze-blank">___</span>');
      promptHTML = `
        <div class="stack-sm" style="text-align:center;padding:var(--space-sm) 0">
          <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:600">Complete the natural Mandarin sentence:</div>
          <div class="hanzi" style="font-size:var(--text-2xl);font-weight:700;line-height:1.45">${masked}</div>
          <div style="font-size:var(--text-sm);color:var(--color-ink-2)">“${esc(step.ex.en)}”</div>
        </div>
      `;
    } else if (step.kind === 'ear') {
      badgeText = 'Ear listen';
      badgeIcon = 'headphones';
      promptHTML = `
        <div class="stack-md" style="text-align:center;padding:var(--space-sm) 0;align-items:center">
          <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:600">Listen carefully and lock the right word:</div>
          <div style="display:flex;align-items:center;gap:var(--space-xs);flex-wrap:wrap;justify-content:center">
            <button type="button" id="gear-play-btn" class="stock-btn">${svg('volume', 18)}<span>Play audio</span></button>
            <button type="button" id="gear-slow-btn" class="stock-btn stock-btn--compact">${svg('slow', 14)}<span>Slow</span></button>
            <button type="button" id="gear-synth-btn" class="stock-btn stock-btn--compact">${svg('wave', 14)}<span>Tone hint</span></button>
          </div>
          <div id="gear-contour-reveal" class="is-hidden" style="display:flex;justify-content:center">
            ${HF.tones.renderToneContourSVG(w.pinyin, w.simp, 'gear' + grind.count + '_' + grind.idx)}
          </div>
        </div>
      `;
    } else if (step.kind === 'meaning2hanzi') {
      badgeText = 'Meaning to Hanzi';
      badgeIcon = 'compass';
      promptHTML = `
        <div style="text-align:center;padding:var(--space-md) 0" class="stack-sm">
          <div style="font-size:var(--text-xs);color:var(--color-muted);font-weight:600">Which Mandarin word means:</div>
          <div style="font-size:var(--text-2xl);font-weight:600;color:var(--color-ink)">${esc(w.meaning)}</div>
          <div style="display:flex;justify-content:center;gap:var(--space-xs);flex-wrap:wrap">
            <span class="pill-badge">${esc(w.pos)}</span>
            ${w.usage && w.usage[0] ? `<span class="pill-badge">Pattern: ${esc(w.usage[0].m)}</span>` : ''}
          </div>
        </div>
      `;
    } else {
      promptHTML = `
        <div style="text-align:center;padding:var(--space-sm) 0" class="stack-xs">
          <div style="display:flex;align-items:center;justify-content:center;gap:var(--space-sm)">
            <span class="hanzi" style="font-size:3.25rem;font-weight:700;line-height:1.05">${esc(wText(w))}</span>
            <button type="button" id="gsnap-speak-btn" class="stock-btn stock-btn--compact" aria-label="Speak word">${svg('volume', 16)}</button>
          </div>
          <div style="font-size:var(--text-md)">${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</div>
          <div class="viz-num" style="font-size:var(--text-xs);color:var(--color-muted)">Rank #${w.rank}, ${esc(w.pos)}</div>
        </div>
      `;
    }

    const optionsHTML = step.options.map((opt, oi) => {
      const mainLabel = step.kind === 'hanzi2meaning'
        ? `<div style="font-size:var(--text-md);font-weight:600">${esc(opt.meaning)}</div><div style="font-size:var(--text-xs);color:var(--color-muted)">${esc(opt.pos)}</div>`
        : step.kind === 'ear'
          ? `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:var(--space-xs)"><span class="hanzi" style="font-size:var(--text-xl);font-weight:700">${esc(wText(opt))}</span><span style="font-size:var(--text-xs);color:var(--color-muted)">${esc(opt.pos)}</span></div><div style="font-size:var(--text-xs);color:var(--color-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(opt.meaning)}</div>`
          : `<div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-xs)"><span class="hanzi" style="font-size:var(--text-xl);font-weight:700">${esc(wText(opt))}</span><span style="font-size:var(--text-xs);color:var(--color-muted)">${esc(opt.pos)}</span></div>`;

      return `
        <button type="button" data-gopt-idx="${oi}" data-gopt-id="${opt.id}" class="flow-opt">
          <span class="opt-key mono">${oi + 1}</span>
          <div style="flex:1;min-width:0">${mainLabel}</div>
        </button>
      `;
    }).join('');

    stage.innerHTML = `
      <div id="grind-challenge-card" class="paper-sheet stack-md modal-pop">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs)">
            <span class="pill-badge pill-badge--blue">${svg(badgeIcon, 13)}<span>${badgeText}</span></span>
            ${step.reason ? `<span class="pill-badge">${esc(step.reason)}</span>` : ''}
          </div>
          <span class="hide-sm" style="font-size:var(--text-xs);color:var(--color-muted)">1-4 answer, Space speak, Enter next, A auto</span>
        </div>

        ${promptHTML}

        <div class="options-grid">${optionsHTML}</div>

        <div id="grind-feedback" class="is-hidden paper-well stack-sm modal-pop"></div>
      </div>
    `;

    if ($('#gear-play-btn')) {
      const btn = $('#gear-play-btn');
      btn.addEventListener('click', () => speakWord(w, btn, false));
      $('#gear-slow-btn').addEventListener('click', () => speakWord(w, btn, true));
      $('#gear-synth-btn').addEventListener('click', () => {
        $('#gear-contour-reveal').classList.remove('is-hidden');
        HF.sfx.playToneContour(tones);
      });
      if (autoPlay) setTimeout(() => speakWord(w, btn, false), 140);
    }
    if ($('#gsnap-speak-btn')) {
      const btn = $('#gsnap-speak-btn');
      btn.addEventListener('click', () => speakWord(w, btn, false));
      if (autoPlay) setTimeout(() => speakWord(w, btn, false), 140);
    }

    $$('[data-gopt-id]').forEach((btn) => {
      btn.addEventListener('click', () => submitGrindOption(Number(btn.dataset.goptId), btn));
    });
  }

  function renderGrindSentenceCard(puz, targetTokens) {
    const w = puz.word;
    const ex = puz.ex;
    const stage = $('#grind-card-stage');
    stage.innerHTML = `
      <div class="paper-sheet stack-md modal-pop">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <span class="pill-badge pill-badge--mint">${svg('puzzle', 13)}<span>Stage 4: Sentence production</span></span>
          <button type="button" id="gsent-hear" class="stock-btn stock-btn--compact">${svg('volume', 14)}<span>Audio hint</span></button>
        </div>

        <div class="paper-well stack-xs">
          <div style="font-size:var(--text-xs);color:var(--color-muted)">Target word: <strong class="hanzi">${esc(wText(w))}</strong> (${esc(w.pinyin)}), ${esc(w.meaning)}</div>
          <div style="font-size:var(--text-lg);font-weight:600">“${esc(ex.en)}”</div>
        </div>

        <div id="gsent-tray" class="lab-tray ${grind.sentSolved ? 'is-solved' : ''}">
          ${grind.sentPlaced.length
            ? grind.sentPlaced.map((t, pi) => `<button type="button" data-gtray="${pi}" class="stock-btn stock-btn--compact is-active-filter hanzi" style="font-size:var(--text-lg)">${esc(t.text)}</button>`).join('')
            : '<span style="font-size:var(--text-xs);color:var(--color-muted)">Assemble the Mandarin word order below...</span>'}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:var(--space-xs);justify-content:center">
          ${grind.sentPool.map((t) => `<button type="button" data-gpool="${t.id}" ${t.used || grind.sentSolved ? 'disabled' : ''} class="stock-btn hanzi" style="font-size:var(--text-lg);min-height:44px">${esc(t.text)}</button>`).join('')}
        </div>

        ${grind.sentSolved ? `<div class="tip-well"><strong class="hanzi">${esc(exText(ex))}</strong> (${esc(ex.py)})</div>` : ''}

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <div style="display:flex;gap:var(--space-xs)">
            <button type="button" id="gsent-clear" class="stock-btn stock-btn--compact" ${grind.sentSolved ? 'disabled' : ''}>Clear</button>
            <button type="button" id="gsent-peek" class="stock-btn stock-btn--compact" ${grind.sentSolved ? 'disabled' : ''}>Peek tile</button>
          </div>
          <button type="button" id="gsent-check" class="stock-btn stock-btn--primary" ${!grind.sentSolved && grind.sentPlaced.length < targetTokens.length ? 'disabled' : ''}>${grind.sentSolved ? 'Next card' : 'Check order'}</button>
        </div>
      </div>
    `;

    $('#gsent-hear').addEventListener('click', (e) => speakSentence(exText(ex), e.currentTarget));
    $$('[data-gpool]').forEach((b) => {
      b.addEventListener('click', () => {
        if (grind.sentSolved) return;
        const item = grind.sentPool.find((x) => x.id === Number(b.dataset.gpool));
        if (!item || item.used) return;
        item.used = true;
        grind.sentPlaced.push(item);
        HF.sfx.play('pop');
        renderGrindSentenceCard(puz, targetTokens);
      });
    });
    $$('[data-gtray]').forEach((b) => {
      b.addEventListener('click', () => {
        if (grind.sentSolved) return;
        const removed = grind.sentPlaced.splice(Number(b.dataset.gtray), 1)[0];
        if (removed) removed.used = false;
        HF.sfx.play('tap');
        renderGrindSentenceCard(puz, targetTokens);
      });
    });
    $('#gsent-clear').addEventListener('click', () => {
      if (grind.sentSolved) return;
      grind.sentPlaced.forEach((x) => { x.used = false; });
      grind.sentPlaced = [];
      HF.sfx.play('tap');
      renderGrindSentenceCard(puz, targetTokens);
    });
    $('#gsent-peek').addEventListener('click', () => {
      if (grind.sentSolved) return;
      const wanted = targetTokens[grind.sentPlaced.length];
      const match = grind.sentPool.find((x) => !x.used && x.text === wanted);
      if (match) {
        match.used = true;
        grind.sentPlaced.push(match);
        HF.sfx.play('reveal');
        renderGrindSentenceCard(puz, targetTokens);
      }
    });
    $('#gsent-check').addEventListener('click', (e) => {
      if (grind.sentSolved) {
        advanceGrindStep(false);
        return;
      }
      const attempt = grind.sentPlaced.map((x) => x.text).join('');
      if (attempt === targetTokens.join('')) {
        grind.sentSolved = true;
        grind.answered = true;
        grind.right++;
        grind.combo++;
        if (grind.combo > grind.maxCombo) grind.maxCombo = grind.combo;
        grind.xpEarned += 20;
        const res = HF.engine.recordReview(w.id, true, 20);
        if (res.leveledWord && !grind.promotedWords.some((x) => x.id === w.id)) grind.promotedWords.push(w);
        handleBadges(res.newBadges);
        HF.sfx.play('mastered');
        const c = elementCenter(e.currentTarget);
        spawnFloat('+20 XP', c.x, c.y, 'var(--color-mint-deep)');
        spawnBurst(c.x, c.y);
        updateGrindHUD();
        refreshHeader();
        speakSentence(exText(ex), null);
        renderGrindSentenceCard(puz, targetTokens);
      } else {
        grind.wrong++;
        grind.combo = 0;
        HF.sfx.play('wrong');
        $('#gsent-tray').classList.add('anim-wrong');
        updateGrindHUD();
        showToast('Not quite that word order. Tap tiles to adjust.', 'puzzle', 'error');
      }
    });
  }

  function submitGrindOption(chosenId, btnEl) {
    if (!grind || grind.answered || !grind.current) return;
    grind.answered = true;
    const step = grind.current;
    const w = step.word;
    const ok = chosenId === w.id;
    const card = $('#grind-challenge-card');

    $$('[data-gopt-id]').forEach((b) => {
      b.disabled = true;
      const bid = Number(b.dataset.goptId);
      if (bid === w.id) b.classList.add('is-correct');
      else if (bid === chosenId && !ok) b.classList.add('is-wrong');
      else b.classList.add('is-dimmed');
    });

    if (ok) {
      grind.combo++;
      if (grind.combo > grind.maxCombo) grind.maxCombo = grind.combo;
      HF.engine.updateBestCombo(grind.combo);
      grind.right++;
      const xpGain = 12 + Math.min(18, (grind.combo - 1) * 3);
      grind.xpEarned += xpGain;
      const res = HF.engine.recordReview(w.id, true, xpGain);
      if (res.leveledWord && !grind.promotedWords.some((x) => x.id === w.id)) grind.promotedWords.push(w);
      handleBadges(res.newBadges);
      HF.sfx.play('correct', { combo: grind.combo });
      if (card) card.classList.add('anim-correct');
      const pos = elementCenter(btnEl);
      spawnFloat(`+${xpGain} XP${grind.combo >= 2 ? ` (${grind.combo}x)` : ''}`, pos.x, pos.y, 'var(--color-mint-deep)');
      spawnBurst(pos.x, pos.y);
    } else {
      grind.combo = 0;
      grind.wrong++;
      grind.xpEarned += 3;
      const res = HF.engine.recordReview(w.id, false, 3);
      handleBadges(res.newBadges);
      HF.sfx.play('wrong');
      if (card) card.classList.add('anim-wrong');
      // Schedule immediate Leech Rescue 3 cards later during Endless Grind!
      if (grind.runKind === 'endless' && !grind.leechQueue.some((l) => l.word.id === w.id)) {
        grind.leechQueue.push({ word: w, minCardIdx: grind.count + 3, retries: 1 });
      }
    }

    if (step.kind === 'cloze' && $('#gcloze-slot')) {
      const slot = $('#gcloze-slot');
      slot.textContent = wText(w);
      slot.classList.add('filled');
    }
    if ($('#gear-contour-reveal')) $('#gear-contour-reveal').classList.remove('is-hidden');

    updateGrindHUD();
    refreshHeader();

    if (step.kind === 'cloze' && step.ex) setTimeout(() => speakSentence(exText(step.ex), null), 180);
    else if (step.kind === 'meaning2hanzi') setTimeout(() => speakWord(w, null, false), 180);

    const fb = $('#grind-feedback');
    if (fb) {
      fb.style.border = `1px solid ${ok ? 'var(--color-mint-deep)' : 'var(--color-error)'}`;
      const u0 = w.usage && w.usage[0];
      fb.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--space-xs)">
          <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--space-xs)">
            <span style="font-size:var(--text-sm);font-weight:600;color:${ok ? 'var(--color-mint-deep)' : 'var(--color-error)'}">${ok ? 'Correct.' : 'Queued for re-lock:'}</span>
            <span class="hanzi" style="font-size:var(--text-lg);font-weight:700">${esc(wText(w))}</span>
            <span>${HF.tones.formatColoredPinyin(w.pinyin, [...w.simp].length)}</span>
            <span style="font-size:var(--text-xs);color:var(--color-muted)">(${esc(w.meaning)})</span>
          </div>
          <button type="button" id="gfb-speak" class="stock-btn stock-btn--compact">${svg('volume', 14)}<span>Hear</span></button>
        </div>
        ${u0 ? `<div style="font-size:var(--text-xs);color:var(--color-ink-2)">Usage: <strong class="hanzi">${esc(useText(u0))}</strong> (${esc(u0.py)}) means ${esc(u0.m)}</div>` : ''}
        <div style="display:flex;justify-content:flex-end">
          <button type="button" id="btn-grind-next" class="stock-btn stock-btn--primary">Next card</button>
        </div>
      `;
      fb.classList.remove('is-hidden');
      $('#gfb-speak').addEventListener('click', () => speakWord(w, $('#gfb-speak'), false));
      $('#btn-grind-next').addEventListener('click', () => {
        HF.sfx.play('flip');
        advanceGrindStep(false);
      });
    }

    if (ok && roadmapState.autoAdvance) {
      grindAutoTimer = setTimeout(() => {
        if (grind && grind.answered && !grind.finished) advanceGrindStep(false);
      }, 950);
    }
  }

  function renderGrindSummary() {
    if (!grind) return;
    pauseGrindTimers();
    grind.finished = true;

    const attempts = grind.right + grind.wrong;
    const acc = attempts > 0 ? Math.round((grind.right / attempts) * 100) : 100;
    const isBoss = grind.runKind === 'boss';
    const bossPassed = isBoss && acc >= 80;
    const bonusXp = isBoss ? (bossPassed ? 80 : 20) : grind.runKind === 'node' ? 35 : 0;

    if (attempts > 0 || bonusXp > 0) {
      const ck = HF.engine.recordGrindCheckpoint({
        scope: grind.label,
        right: grind.right,
        wrong: grind.wrong,
        xpEarned: grind.xpEarned + bonusXp,
        bonusXp,
        maxCombo: grind.maxCombo,
        durationSec: Math.max(1, grind.elapsedSec),
      });
      handleBadges(ck.newBadges);
    }
    grind.xpEarned += bonusXp;
    refreshHeader();
    HF.sfx.play(bossPassed || !isBoss ? 'complete' : 'blitzEnd');

    const prog = HF.engine.getRoadmapProgress(HF.VOCAB);
    const nextNode = prog.recommendedNode;
    const stage = $('#grind-card-stage');

    let primaryCta = `<button type="button" id="gs-back-rm" class="stock-btn stock-btn--primary">Back to Roadmap</button>`;
    let secondaryCta = `<button type="button" id="gs-keep-grinding" class="stock-btn stock-btn--mint">Continue Endless Marathon</button>`;

    if (grind.runKind === 'node' && nextNode) {
      primaryCta = `<button type="button" id="gs-next-node" class="stock-btn stock-btn--primary">Continue to ${esc(nextNode.title)}</button>`;
    } else if (isBoss && !bossPassed) {
      primaryCta = `<button type="button" id="gs-retry-boss" class="stock-btn stock-btn--primary">Retry Boss Checkpoint</button>`;
    } else if (isBoss && bossPassed && nextNode) {
      primaryCta = `<button type="button" id="gs-next-node" class="stock-btn stock-btn--primary">Advance to ${esc(nextNode.title)}</button>`;
    }

    stage.innerHTML = `
      <div class="paper-sheet stack-md modal-pop" style="text-align:center">
        <div style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;margin-inline:auto;border-radius:var(--radius-stock);background-color:var(--color-accent);border:1px solid var(--color-accent-deep);color:var(--color-ink)">
          ${svg(isBoss ? 'shield' : 'trophy', 28)}
        </div>
        <div class="stack-xs" style="align-items:center">
          <span class="pill-badge ${isBoss ? (bossPassed ? 'pill-badge--mint' : 'pill-badge--coral') : 'pill-badge--mint'}">${isBoss ? (bossPassed ? 'Boss checkpoint passed' : 'Need 80% to pass') : grind.runKind === 'endless' ? 'Marathon saved' : 'Unit complete'}</span>
          <h2 style="font-size:var(--text-2xl)">${esc(grind.label)}</h2>
          <p style="font-size:var(--text-sm);color:var(--color-muted)">Time studied: ${formatDurationClock(grind.elapsedSec)}. Overall corpus mastery: ${prog.stages.mastered} / ${prog.totalVocab} words.</p>
        </div>

        <div class="stat-strip" style="max-width:520px;width:100%;margin-inline:auto">
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-mint-deep)">+${grind.xpEarned}</div>
            <div class="stat-lbl">XP earned</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-accent-2)">${acc}%</div>
            <div class="stat-lbl">Accuracy</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-ink)">${grind.right + grind.wrong}</div>
            <div class="stat-lbl">Answers</div>
          </div>
          <div class="stat-cell">
            <div class="stat-val viz-num" style="color:var(--color-accent-3)">${grind.maxCombo}x</div>
            <div class="stat-lbl">Max combo</div>
          </div>
        </div>

        ${grind.promotedWords.length ? `
          <div class="stack-xs">
            <div style="font-size:var(--text-xs);font-weight:600;color:var(--color-muted)">Words promoted this session (${grind.promotedWords.length})</div>
            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:var(--space-xs)">
              ${grind.promotedWords.slice(0, 14).map((w) => `<span class="pill-badge pill-badge--mint"><span class="hanzi">${esc(wText(w))}</span> ${esc(w.pinyin)}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:var(--space-sm);padding-top:var(--space-xs)">
          ${primaryCta}
          ${secondaryCta}
          ${grind.runKind !== 'endless' ? '<button type="button" id="gs-back-rm-sec" class="stock-btn">Roadmap overview</button>' : ''}
        </div>
      </div>
    `;

    if ($('#gs-next-node') && nextNode) {
      $('#gs-next-node').addEventListener('click', () => startRoadmapNode(nextNode.id));
    }
    if ($('#gs-retry-boss')) {
      $('#gs-retry-boss').addEventListener('click', () => startBossCheckpoint(grind.phaseId));
    }
    if ($('#gs-keep-grinding')) {
      $('#gs-keep-grinding').addEventListener('click', () => startEndlessGrind('marathon', 'Adaptive Marathon'));
    }
    if ($('#gs-back-rm')) {
      $('#gs-back-rm').addEventListener('click', () => exitGrindSession(false));
    }
    if ($('#gs-back-rm-sec')) {
      $('#gs-back-rm-sec').addEventListener('click', () => exitGrindSession(false));
    }
  }

  function exitGrindSession(showRecap = false) {
    if (showRecap && grind && !grind.finished && (grind.right + grind.wrong) > 0) {
      renderGrindSummary();
      return;
    }
    pauseGrindTimers();
    HF.speech.stop();
    HF.sfx.play('tap');
    grind = null;
    $('#grind-session').classList.add('is-hidden');
    $('#roadmap-overview').classList.remove('is-hidden');
    renderRoadmapView();
  }

  /* ---------- Event Wiring & Boot ---------- */
  function boot() {
    if (!Array.isArray(HF.VOCAB) || !HF.VOCAB.length) {
      $('#flow-dashboard').innerHTML = `<div class="paper-sheet" style="text-align:center;color:var(--color-error)">Vocabulary dataset failed to load. Ensure js/data.js is present.</div>`;
      return;
    }

    document.addEventListener('pointerdown', () => HF.sfx.unlock(), { once: true });

    $$('.nav-pill').forEach((b) => {
      b.addEventListener('click', () => switchTab(b.dataset.tab));
    });

    $('#btn-script-toggle').addEventListener('click', () => {
      const cur = HF.engine.getState().script;
      HF.engine.setScript(cur === 'simp' ? 'trad' : 'simp');
      HF.sfx.play('pop');
      refreshHeader();
      if (activeTab === 'flow' && !flow) renderFlowDashboard();
      else if (activeTab === 'flow' && flow) renderFlowStep();
      else if (activeTab === 'roadmap' && !grind) renderRoadmapView();
      else if (activeTab === 'roadmap' && grind && !grind.finished) renderGrindCard();
      else if (activeTab === 'atlas') renderAtlas();
      else if (activeTab === 'lab') renderLab();
      else if (activeTab === 'analytics') renderAnalyticsView();
      if (modalWordId) openWordModal(modalWordId);
      if (deckState) renderFlipDeck();
    });

    $('#btn-audio-studio').addEventListener('click', (e) => {
      e.stopPropagation();
      HF.sfx.play('tap');
      renderAudioPopover();
      $('#audio-popover').classList.toggle('is-hidden');
    });
    $('#btn-close-audio').addEventListener('click', () => {
      HF.sfx.play('tap');
      $('#audio-popover').classList.add('is-hidden');
    });
    document.addEventListener('click', (e) => {
      const pop = $('#audio-popover');
      if (pop && !pop.classList.contains('is-hidden') && !pop.contains(e.target) && !e.target.closest('#btn-audio-studio')) {
        pop.classList.add('is-hidden');
      }
    });

    $('#toggle-sfx').addEventListener('click', () => {
      const cur = HF.sfx.getSettings().enabled;
      HF.sfx.setEnabled(!cur);
      renderAudioPopover();
      refreshHeader();
    });
    $('#sfx-volume').addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      HF.sfx.setVolume(v);
      $('#sfx-vol-label').textContent = `${e.target.value}%`;
    });
    $$('.sfx-theme-btn').forEach((b) => {
      b.addEventListener('click', () => {
        HF.sfx.setTheme(b.dataset.sfxTheme);
        renderAudioPopover();
      });
    });
    $('#toggle-autoplay').addEventListener('click', () => {
      HF.speech.setAutoPlay(!HF.speech.getPrefs().autoPlay);
      HF.sfx.play('tap');
      renderAudioPopover();
    });
    $('#voice-select').addEventListener('change', (e) => {
      HF.speech.setVoice(e.target.value);
      HF.speech.speak('你好，欢迎学习中文！');
    });
    $$('.rate-btn').forEach((b) => {
      b.addEventListener('click', () => {
        HF.speech.setRate(Number(b.dataset.rate));
        HF.sfx.play('tap');
        renderAudioPopover();
      });
    });
    $('#btn-test-chime').addEventListener('click', () => HF.sfx.play('mastered'));
    $('#btn-test-voice').addEventListener('click', () => {
      HF.speech.speak('你好！今天我们来学习中文。', {
        tones: [2, 3],
        onNoVoice: () => showToast('Playing tone synth (no Mandarin TTS installed)', 'music', 'amber'),
      });
    });
    HF.speech.onVoicesChange(populateVoiceSelect);

    $('#btn-profile').addEventListener('click', openProfileModal);
    $('#profile-modal').addEventListener('click', (e) => {
      if (e.target === $('#profile-modal')) $('#profile-modal').classList.add('is-hidden');
    });
    if ($('#btn-auth')) {
      $('#btn-auth').addEventListener('click', () => openAuthModal('signin'));
    }
    if ($('#auth-modal')) {
      $('#auth-modal').addEventListener('click', (e) => {
        if (e.target === $('#auth-modal')) $('#auth-modal').classList.add('is-hidden');
      });
    }

    $('#btn-start-smart-flow').addEventListener('click', () => startFlowSession('smart', 'Smart 3-min flow'));
    $$('.quick-flow-btn').forEach((b) => {
      b.addEventListener('click', () => startFlowSession(b.dataset.flowMode, b.textContent.trim()));
    });
    $('#btn-exit-flow').addEventListener('click', exitFlowSession);
    $('#btn-jump-atlas').addEventListener('click', () => switchTab('atlas'));

    $('#chapters-grid').addEventListener('click', (e) => {
      const fBtn = e.target.closest('[data-flow-ch]');
      const bBtn = e.target.closest('[data-browse-ch]');
      if (fBtn) {
        const cid = fBtn.dataset.flowCh;
        startFlowSession(`chapter-${cid}`, `Chapter ${cid} flow`);
      } else if (bBtn) {
        atlasState.chapter = bBtn.dataset.browseCh;
        atlasState.limit = 110;
        switchTab('atlas');
        $('#atlas-chapter').value = atlasState.chapter;
        renderAtlas();
      }
    });
    $('#topic-pills-row').addEventListener('click', (e) => {
      const tBtn = e.target.closest('[data-flow-topic]');
      if (tBtn) {
        const topic = tBtn.dataset.flowTopic;
        startFlowSession(`topic-${topic}`, topic);
      }
    });

    $('#atlas-search').addEventListener('input', (e) => {
      atlasState.search = e.target.value;
      atlasState.limit = 84;
      $('#atlas-clear-search').classList.toggle('is-hidden', !atlasState.search);
      renderAtlas();
    });
    $('#atlas-clear-search').addEventListener('click', () => {
      atlasState.search = '';
      $('#atlas-search').value = '';
      $('#atlas-clear-search').classList.add('is-hidden');
      renderAtlas();
    });
    $('#atlas-chapter').addEventListener('change', (e) => {
      atlasState.chapter = e.target.value;
      atlasState.limit = 110;
      HF.sfx.play('tap');
      renderAtlas();
    });
    $('#atlas-topic').addEventListener('change', (e) => {
      atlasState.topic = e.target.value;
      atlasState.limit = 84;
      HF.sfx.play('tap');
      renderAtlas();
    });
    $('#atlas-status').addEventListener('change', (e) => {
      atlasState.status = e.target.value;
      atlasState.limit = 84;
      HF.sfx.play('tap');
      renderAtlas();
    });
    $$('.blind-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.blind;
        atlasState.blind[k] = !atlasState.blind[k];
        atlasState.revealed.clear();
        HF.sfx.play('tap');
        b.classList.toggle('is-active-filter', atlasState.blind[k]);
        renderAtlas();
      });
    });
    $('#btn-atlas-more').addEventListener('click', () => {
      atlasState.limit += 84;
      HF.sfx.play('tap');
      renderAtlas();
    });
    $('#btn-deck-filtered').addEventListener('click', () => {
      openFlipDeck(atlasState.filtered);
    });
    $('#btn-practice-filtered').addEventListener('click', () => {
      switchTab('flow');
      if (atlasState.chapter !== 'all') startFlowSession(`chapter-${atlasState.chapter}`, `Chapter ${atlasState.chapter} flow`);
      else if (atlasState.topic !== 'all') startFlowSession(`topic-${atlasState.topic}`, atlasState.topic);
      else startFlowSession('smart', 'Smart flow');
    });

    $('#atlas-grid').addEventListener('click', (e) => {
      const qSpk = e.target.closest('[data-quick-speak]');
      if (qSpk) {
        e.stopPropagation();
        const w = HF.VOCAB.find((x) => x.id === Number(qSpk.dataset.quickSpeak));
        if (w) speakWord(w, qSpk, false);
        return;
      }
      const tile = e.target.closest('[data-word-id]');
      if (!tile) return;
      const wid = Number(tile.dataset.wordId);
      const anyBlind = atlasState.blind.hanzi || atlasState.blind.pinyin || atlasState.blind.meaning;
      if (anyBlind && !atlasState.revealed.has(wid)) {
        atlasState.revealed.add(wid);
        tile.classList.add('is-revealed');
        HF.sfx.play('reveal');
        const w = HF.VOCAB.find((x) => x.id === wid);
        if (w) speakWord(w, tile, false);
        return;
      }
      HF.sfx.play('pop');
      openWordModal(wid);
    });

    $('#atlas-grid').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const tile = e.target.closest('[data-word-id]');
      if (tile && !e.target.closest('button')) {
        e.preventDefault();
        tile.click();
      }
    });

    $('#word-modal').addEventListener('click', (e) => {
      if (e.target === $('#word-modal')) closeWordModal();
    });

    $('#btn-lab-next').addEventListener('click', nextLabPuzzle);
    $('#lab-tier').addEventListener('change', nextLabPuzzle);
    if ($('#btn-open-roadmap')) {
      $('#btn-open-roadmap').addEventListener('click', () => switchTab('roadmap'));
    }
    if ($('#btn-exit-grind')) {
      $('#btn-exit-grind').addEventListener('click', () => exitGrindSession(true));
    }
    if ($('#btn-grind-auto')) {
      $('#btn-grind-auto').addEventListener('click', () => {
        roadmapState.autoAdvance = !roadmapState.autoAdvance;
        HF.sfx.play('tap');
        updateGrindHUD();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 'Escape') {
        if (modalWordId || deckState) closeWordModal();
        $('#profile-modal').classList.add('is-hidden');
        if ($('#auth-modal')) $('#auth-modal').classList.add('is-hidden');
        $('#audio-popover').classList.add('is-hidden');
        return;
      }
      if (deckState) {
        if (e.key === ' ') {
          e.preventDefault();
          const card = $('#deck-flip-card');
          if (card) card.click();
        } else if (e.key === 'ArrowRight') {
          const got = $('#deck-got');
          if (got) got.click();
        } else if (e.key === 'ArrowLeft') {
          const ag = $('#deck-again');
          if (ag) ag.click();
        }
        return;
      }
      if (modalWordId) {
        if (e.key === 'ArrowLeft') stepModalWord(-1);
        else if (e.key === 'ArrowRight') stepModalWord(1);
        else if (e.key === ' ') {
          e.preventDefault();
          const w = HF.VOCAB.find((x) => x.id === modalWordId);
          if (w) speakWord(w, $('#mod-speak'), false);
        }
        return;
      }
      if (activeTab === 'flow' && flow) {
        if (['1', '2', '3', '4'].includes(e.key) && !flow.answered) {
          const btn = $(`[data-opt-idx="${Number(e.key) - 1}"]`);
          if (btn) btn.click();
        } else if (e.key === 'Enter') {
          const nextBtn = $('#btn-flow-continue') || $('#btn-spark-next');
          if (nextBtn) nextBtn.click();
        } else if (e.key === ' ') {
          e.preventDefault();
          const sp = $('#spark-speak') || $('#ear-play-btn') || $('#snap-speak-btn');
          if (sp) sp.click();
        }
      } else if (activeTab === 'roadmap' && grind && !grind.finished) {
        if (['1', '2', '3', '4'].includes(e.key) && !grind.answered) {
          const btn = $(`[data-gopt-idx="${Number(e.key) - 1}"]`);
          if (btn) btn.click();
        } else if (e.key === 'Enter') {
          const nextBtn = $('#btn-grind-next') || $('#btn-gspark-next') || $('#gsent-check');
          if (nextBtn && !nextBtn.disabled) nextBtn.click();
        } else if (e.key === ' ') {
          e.preventDefault();
          const sp = $('#gspark-speak') || $('#gear-play-btn') || $('#gsnap-speak-btn') || $('#gsent-hear');
          if (sp) sp.click();
        } else if (e.key === 'a' || e.key === 'A') {
          const ab = $('#btn-grind-auto');
          if (ab) ab.click();
        }
      } else if (activeTab === 'arcade' && blitz && blitz.active) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const btn = $(`[data-bidx="${Number(e.key) - 1}"]`);
          if (btn) btn.click();
        } else if (e.key === ' ') {
          e.preventDefault();
          const sp = $('#blitz-speak');
          if (sp) sp.click();
        }
      }
    });

    refreshHeader();
    renderFlowDashboard();

    if (HF.cloud) {
      HF.cloud.onStatusChange((st) => {
        updateAuthUI(st);
      });
      HF.cloud.init((merged, st) => {
        if (st && st.user && HF.engine.activateCloudUser) {
          HF.engine.activateCloudUser(st.user.uid, merged);
        } else if (HF.engine.deactivateCloudUser) {
          HF.engine.deactivateCloudUser();
        }
        refreshHeader();
        updateAuthUI(st || (HF.cloud.getStatus && HF.cloud.getStatus()));
        if (activeTab === 'flow' && !flow) renderFlowDashboard();
        else if (activeTab === 'roadmap' && !grind) renderRoadmapView();
        else if (activeTab === 'atlas') renderAtlas();
        else if (activeTab === 'analytics') renderAnalyticsView();
        else if (activeTab === 'arcade' && (!blitz || !blitz.active)) renderArcadeLobby();
        if (!$('#auth-modal').classList.contains('is-hidden')) openAuthModal();
      });
    }
  }

  window.addEventListener('DOMContentLoaded', boot);
})(window.HF = window.HF || {});
