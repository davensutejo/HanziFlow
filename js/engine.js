/* HanziFlow 1000 — Adaptive Learning Engine (FSRS-Lite + Gamification + Sentence Segmentation) */
(function (HF) {
  'use strict';

  const DAY_MS = 86400000;

  const CHAPTERS = [
    { id: 1, label: 'Core Glue & Roots', range: [1, 100], desc: 'Pronouns, particles & essential verbs (~45% of speech)' },
    { id: 2, label: 'Everyday Connectors', range: [101, 200], desc: 'Time frames, logic & high-frequency actions' },
    { id: 3, label: 'People & Actions', range: [201, 300], desc: 'Communication, work, school & daily motion' },
    { id: 4, label: 'Thinking & Context', range: [301, 400], desc: 'Opinions, quantities, directions & sequence' },
    { id: 5, label: 'Society & Ideas', range: [401, 500], desc: 'Abstract verbs, relations & comparisons' },
    { id: 6, label: 'Nuance & Modifiers', range: [501, 600], desc: 'Adverbs, descriptive states & precision' },
    { id: 7, label: 'World & Systems', range: [601, 700], desc: 'Organizations, culture, media & plans' },
    { id: 8, label: 'Expression & Flow', range: [701, 800], desc: 'Conversational phrasing, contrast & cause' },
    { id: 9, label: 'Fluency Polish', range: [801, 910], desc: 'Upper-tier expressions completing the Top 1000 list' },
  ];

  const TOPICS = [
    'Core Grammar & Glue',
    'People & Pronouns',
    'Actions & Verbs',
    'Mind & Speech',
    'Time, Space & Order',
    'Numbers & Measures',
    'Qualities & Logic',
    'Life, Work & Society',
  ];

  const LEVELS = [
    { lv: 1, name: 'Spark Starter', minXp: 0 },
    { lv: 2, name: 'Tone Listener', minXp: 120 },
    { lv: 3, name: 'Pattern Weaver', minXp: 320 },
    { lv: 4, name: 'Core Speaker', minXp: 650 },
    { lv: 5, name: 'Flow Builder', minXp: 1100 },
    { lv: 6, name: 'Sentence Crafter', minXp: 1800 },
    { lv: 7, name: 'Mandarin Navigator', minXp: 2800 },
    { lv: 8, name: '1000-Word Luminary', minXp: 4200 },
  ];

  const BADGES = [
    { id: 'first_flow', name: 'First Spark', icon: 'spark', desc: 'Complete your first Flow session' },
    { id: 'combo_5', name: 'Pentatonic Flow', icon: 'music', desc: 'Reach a 5x answer combo' },
    { id: 'words_25', name: 'Momentum Builder', icon: 'seed', desc: 'Familiarize 25 high-frequency words' },
    { id: 'words_100', name: 'Core 100 Milestone', icon: 'bolt', desc: 'Familiarize 100 words (~45% text coverage)' },
    { id: 'master_50', name: 'Jade Memory', icon: 'gem', desc: 'Master 50 words to full stability' },
    { id: 'lab_5', name: 'Sentence Architect', icon: 'puzzle', desc: 'Solve 5 Sentence Lab puzzles' },
    { id: 'blitz_120', name: 'Harmonic Reflex', icon: 'flame', desc: 'Score 120+ in Harmonic Blitz' },
    { id: 'streak_3', name: '3-Day Rhythm', icon: 'calendar', desc: 'Study on 3 separate days' },
  ];

  const STABILITY_DAYS = [0.2, 1, 3, 7, 18, 45];
  const STATUS_RANK = { new: 0, learning: 1, familiar: 2, mastered: 3 };

  const GUEST_KEY = 'hanziflow_state_v1';
  const userKey = (uid) => `hanziflow_state_v1_${uid}`;
  let activeKey = GUEST_KEY;

  function dateKeyFromMs(ms) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function todayStr() {
    return dateKeyFromMs(Date.now());
  }

  function defaultState() {
    return {
      script: 'simp',
      showPinyin: true,
      dailyGoal: 12,
      xp: 0,
      bestCombo: 0,
      bestBlitz: 0,
      flowsDone: 0,
      labsDone: 0,
      streak: { count: 0, lastDate: '' },
      today: { date: todayStr(), reviews: 0, xp: 0 },
      badges: [],
      words: {},
      dailyHistory: {},
      recentSessions: [],
      growthLog: [],
      toneDaily: {},
    };
  }

  function normalizeState(s) {
    if (!s || typeof s !== 'object') return defaultState();
    const out = Object.assign(defaultState(), s);
    out.showPinyin = out.showPinyin !== false;
    if (!out.words || typeof out.words !== 'object') out.words = {};
    if (!Array.isArray(out.badges)) out.badges = [];
    if (!out.streak || typeof out.streak !== 'object') out.streak = { count: 0, lastDate: '' };
    if (!out.dailyHistory || typeof out.dailyHistory !== 'object') out.dailyHistory = {};
    if (!Array.isArray(out.recentSessions)) out.recentSessions = [];
    if (!Array.isArray(out.growthLog)) out.growthLog = [];
    if (!out.toneDaily || typeof out.toneDaily !== 'object') out.toneDaily = {};
    if (!out.today || out.today.date !== todayStr()) {
      out.today = { date: todayStr(), reviews: 0, xp: 0 };
    }
    return out;
  }

  function safeLoad(key) {
    try {
      const raw = JSON.parse(localStorage.getItem(key));
      if (raw && typeof raw === 'object') return normalizeState(raw);
    } catch (e) { /* ignore */ }
    return defaultState();
  }

  function mergeStates(a, b) {
    const t = todayStr();
    const mergedWords = Object.assign({}, a.words || {});
    Object.keys(b.words || {}).forEach((wid) => {
      const wa = mergedWords[wid];
      const wb = b.words[wid];
      if (!wa) {
        mergedWords[wid] = wb;
      } else {
        const histMap = new Map();
        [...(Array.isArray(wa.history) ? wa.history : []), ...(Array.isArray(wb.history) ? wb.history : [])].forEach((h) => {
          if (h && h.ts) histMap.set(h.ts, h);
        });
        const mergedHist = Array.from(histMap.values()).sort((x, y) => x.ts - y.ts).slice(-20);
        mergedWords[wid] = {
          box: Math.max(wa.box || 0, wb.box || 0),
          right: Math.max(wa.right || 0, wb.right || 0),
          wrong: Math.max(wa.wrong || 0, wb.wrong || 0),
          due: (wa.lastSeen || 0) >= (wb.lastSeen || 0) ? (wa.due || wb.due || 0) : (wb.due || wa.due || 0),
          lastSeen: Math.max(wa.lastSeen || 0, wb.lastSeen || 0),
          starred: Boolean(wa.starred || wb.starred),
          streak: (wa.lastSeen || 0) >= (wb.lastSeen || 0) ? (wa.streak || 0) : (wb.streak || 0),
          bestStreak: Math.max(wa.bestStreak || 0, wb.bestStreak || 0),
          lastPromotedAt: Math.max(wa.lastPromotedAt || 0, wb.lastPromotedAt || 0),
          history: mergedHist,
        };
      }
    });

    const toneDaily = {};
    [a.toneDaily || {}, b.toneDaily || {}].forEach((src) => {
      Object.keys(src).forEach((d) => {
        if (!toneDaily[d]) toneDaily[d] = {};
        Object.keys(src[d] || {}).forEach((tn) => {
          const cur = toneDaily[d][tn] || { r: 0, w: 0 };
          const inc = src[d][tn] || {};
          toneDaily[d][tn] = {
            r: Math.max(cur.r || 0, inc.r || 0),
            w: Math.max(cur.w || 0, inc.w || 0),
          };
        });
      });
    });

    const growthMap = new Map();
    [...(Array.isArray(a.growthLog) ? a.growthLog : []), ...(Array.isArray(b.growthLog) ? b.growthLog : [])].forEach((g) => {
      if (!g || !g.wordId) return;
      growthMap.set(`${g.wordId}:${g.to}:${g.date || ''}`, g);
    });
    const growthLog = Array.from(growthMap.values()).sort((x, y) => (y.ts || 0) - (x.ts || 0)).slice(0, 120);

    const dailyHistory = Object.assign({}, a.dailyHistory || {});
    Object.keys(b.dailyHistory || {}).forEach((d) => {
      const da = dailyHistory[d] || { reviews: 0, right: 0, wrong: 0, xp: 0, sessions: 0 };
      const db = b.dailyHistory[d];
      dailyHistory[d] = {
        reviews: Math.max(da.reviews || 0, db.reviews || 0),
        right: Math.max(da.right || 0, db.right || 0),
        wrong: Math.max(da.wrong || 0, db.wrong || 0),
        xp: Math.max(da.xp || 0, db.xp || 0),
        sessions: Math.max(da.sessions || 0, db.sessions || 0),
      };
    });

    const aDate = (a.streak && a.streak.lastDate) || '';
    const bDate = (b.streak && b.streak.lastDate) || '';
    const streak = bDate > aDate || (bDate === aDate && ((b.streak && b.streak.count) || 0) > ((a.streak && a.streak.count) || 0))
      ? b.streak
      : a.streak;

    return normalizeState({
      script: a.script || b.script,
      showPinyin: a.showPinyin !== false,
      dailyGoal: a.dailyGoal || b.dailyGoal,
      xp: Math.max(a.xp || 0, b.xp || 0),
      bestCombo: Math.max(a.bestCombo || 0, b.bestCombo || 0),
      bestBlitz: Math.max(a.bestBlitz || 0, b.bestBlitz || 0),
      flowsDone: Math.max(a.flowsDone || 0, b.flowsDone || 0),
      labsDone: Math.max(a.labsDone || 0, b.labsDone || 0),
      streak,
      today: {
        date: t,
        reviews: Math.max((a.today && a.today.date === t ? a.today.reviews : 0) || 0, (b.today && b.today.date === t ? b.today.reviews : 0) || 0),
        xp: Math.max((a.today && a.today.date === t ? a.today.xp : 0) || 0, (b.today && b.today.date === t ? b.today.xp : 0) || 0),
      },
      badges: Array.from(new Set([...(a.badges || []), ...(b.badges || [])])).slice(0, 20),
      words: mergedWords,
      dailyHistory,
      toneDaily,
      growthLog,
      recentSessions: [...(a.recentSessions || []), ...(b.recentSessions || [])]
        .sort((x, y) => (y.ts || 0) - (x.ts || 0))
        .slice(0, 30),
    });
  }

  let state = safeLoad(GUEST_KEY);

  function save() {
    try { localStorage.setItem(activeKey, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function getDayEntry(dateKey) {
    if (!state.dailyHistory || typeof state.dailyHistory !== 'object') state.dailyHistory = {};
    if (!state.dailyHistory[dateKey]) {
      state.dailyHistory[dateKey] = { reviews: 0, right: 0, wrong: 0, xp: 0, sessions: 0 };
    }
    return state.dailyHistory[dateKey];
  }

  function bumpDaily(delta) {
    const t = todayStr();
    const d = getDayEntry(t);
    d.reviews += delta.reviews || 0;
    d.right += delta.right || 0;
    d.wrong += delta.wrong || 0;
    d.xp += delta.xp || 0;
    d.sessions += delta.sessions || 0;

    // Keep 90-day window so the 84-day heatmap stays complete
    const keys = Object.keys(state.dailyHistory).sort();
    while (keys.length > 90) {
      delete state.dailyHistory[keys.shift()];
    }
    return d;
  }

  function ensureToday() {
    const t = todayStr();
    if (state.today.date !== t) {
      state.today = { date: t, reviews: 0, xp: 0 };
    }
    if (state.streak && state.streak.lastDate) {
      const yStr = dateKeyFromMs(Date.now() - DAY_MS);
      if (state.streak.lastDate < yStr && state.streak.count > 0) {
        state.streak.count = 0;
      }
    }
  }

  function touchStudyStreak() {
    ensureToday();
    const t = todayStr();
    if (state.streak.lastDate !== t) {
      const yStr = dateKeyFromMs(Date.now() - DAY_MS);
      if (state.streak.lastDate === yStr || state.streak.count === 0) {
        state.streak.count = (state.streak.count || 0) + 1;
      } else {
        // Gentle restart rather than harsh punishment
        state.streak.count = 1;
      }
      state.streak.lastDate = t;
    }
  }

  function getWordRecord(id) {
    return state.words[id] || { box: 0, right: 0, wrong: 0, due: 0, lastSeen: 0, starred: false };
  }

  function statusFromRec(rec) {
    if (!rec) return 'new';
    if (rec.box >= 4) return 'mastered';
    if (rec.box >= 2) return 'familiar';
    if (rec.box >= 1 || (rec.right + rec.wrong) > 0) return 'learning';
    return 'new';
  }

  function getStatus(id) {
    return statusFromRec(getWordRecord(id));
  }

  function getChapterForRank(rank) {
    return CHAPTERS.find((c) => rank >= c.range[0] && rank <= c.range[1]) || CHAPTERS[CHAPTERS.length - 1];
  }

  function addXp(amount) {
    ensureToday();
    const prevLv = getLevel().lv;
    state.xp += amount;
    state.today.xp += amount;
    bumpDaily({ xp: amount });
    save();
    return { xp: state.xp, leveledUp: getLevel().lv > prevLv, level: getLevel() };
  }

  function recordToneAttempt(wordObj, isCorrect, persist = false) {
    if (!wordObj) return;
    if (!state.toneDaily || typeof state.toneDaily !== 'object') state.toneDaily = {};
    const t = todayStr();
    if (!state.toneDaily[t]) state.toneDaily[t] = {};
    const rawTones = (HF.tones && HF.tones.getTones(wordObj.pinyin || '', [...String(wordObj.simp || '')].length)) || [];
    Array.from(new Set(rawTones)).forEach((tn) => {
      if (tn < 1 || tn > 5) return;
      const key = String(tn);
      if (!state.toneDaily[t][key]) state.toneDaily[t][key] = { r: 0, w: 0 };
      if (isCorrect) state.toneDaily[t][key].r++;
      else state.toneDaily[t][key].w++;
    });
    const keys = Object.keys(state.toneDaily).sort();
    while (keys.length > 35) {
      delete state.toneDaily[keys.shift()];
    }
    if (persist) save();
  }

  function syncWordCloud(id, rec) {
    if (!HF.cloud || !HF.cloud.isSignedIn || !HF.cloud.isSignedIn()) return;
    const wordObj = findWord(id);
    if (wordObj) HF.cloud.syncWord(wordObj, rec, state);
  }

  function recordReview(id, isCorrect, xpGain = 12) {
    ensureToday();
    const now = Date.now();
    const t = todayStr();
    const rec = Object.assign(
      { box: 0, right: 0, wrong: 0, due: 0, lastSeen: 0, starred: false, streak: 0, bestStreak: 0, history: [] },
      state.words[id]
    );
    const hadGradedAnswers = (rec.right || 0) + (rec.wrong || 0) > 0;
    const prevStatus = hadGradedAnswers ? statusFromRec(rec) : 'new';
    const prevBox = rec.box;
    if (isCorrect) {
      rec.right++;
      rec.box = Math.min(5, rec.box + 1);
      const days = STABILITY_DAYS[rec.box] || 1;
      rec.due = now + days * DAY_MS;
      rec.streak = (rec.streak || 0) + 1;
      if (rec.streak > (rec.bestStreak || 0)) rec.bestStreak = rec.streak;
      state.today.reviews++;
    } else {
      rec.wrong++;
      rec.box = Math.max(1, rec.box - 1);
      rec.due = now + 10 * 60 * 1000;
      rec.streak = 0;
      state.today.reviews++;
    }
    rec.lastSeen = now;
    const hist = Array.isArray(rec.history) ? rec.history.slice(-19) : [];
    hist.push({ ts: now, ok: Boolean(isCorrect), box: rec.box });
    rec.history = hist;

    const nextStatus = statusFromRec(rec);
    if (isCorrect && STATUS_RANK[nextStatus] > STATUS_RANK[prevStatus]) {
      rec.lastPromotedAt = now;
      if (!Array.isArray(state.growthLog)) state.growthLog = [];
      state.growthLog.unshift({ wordId: Number(id), from: prevStatus, to: nextStatus, ts: now, date: t });
      if (state.growthLog.length > 120) state.growthLog.length = 120;
    }

    state.words[id] = rec;
    const wordObj = findWord(id);
    recordToneAttempt(wordObj, isCorrect, false);

    const dayTotals = bumpDaily({ reviews: 1, right: isCorrect ? 1 : 0, wrong: isCorrect ? 0 : 1 });
    const xpRes = addXp(isCorrect ? xpGain : 3);
    const newBadges = checkBadges();
    save();
    syncWordCloud(id, rec);
    if (HF.cloud && HF.cloud.isSignedIn && HF.cloud.isSignedIn()) {
      HF.cloud.syncDailyStats(t, dayTotals);
    }
    return { rec, prevBox, leveledWord: rec.box > prevBox, xpRes, newBadges };
  }

  /**
   * First exposure to a word (Spark card). Queues the word for first graded recall and grants
   * exploration XP, but is NOT a graded answer: reviews, accuracy, streak, and growth stay untouched.
   */
  function introduceWord(id, xpGain = 5) {
    ensureToday();
    const now = Date.now();
    const t = todayStr();
    const rec = Object.assign({ box: 0, right: 0, wrong: 0, due: 0, lastSeen: 0, starred: false }, state.words[id]);
    const prevBox = rec.box;
    if (rec.box === 0) {
      rec.box = 1;
      rec.due = now + STABILITY_DAYS[0] * DAY_MS;
    }
    rec.lastSeen = now;
    state.words[id] = rec;
    const xpRes = addXp(xpGain);
    const dayTotals = getDayEntry(t);
    const newBadges = checkBadges();
    save();
    syncWordCloud(id, rec);
    if (HF.cloud && HF.cloud.isSignedIn && HF.cloud.isSignedIn()) {
      HF.cloud.syncDailyStats(t, dayTotals);
    }
    return { rec, prevBox, leveledWord: false, xpRes, newBadges };
  }

  function markKnown(id, known = true) {
    const now = Date.now();
    const rec = Object.assign({ box: 0, right: 0, wrong: 0, due: 0, lastSeen: 0, starred: false }, state.words[id]);
    if (known) {
      rec.box = 5;
      rec.right = Math.max(1, rec.right);
      rec.due = now + 45 * DAY_MS;
    } else {
      rec.box = 0;
      rec.due = 0;
    }
    rec.lastSeen = now;
    state.words[id] = rec;
    checkBadges();
    save();
    syncWordCloud(id, rec);
    return rec;
  }

  function toggleStar(id) {
    const rec = Object.assign({ box: 0, right: 0, wrong: 0, due: 0, lastSeen: 0, starred: false }, state.words[id]);
    rec.starred = !rec.starred;
    state.words[id] = rec;
    save();
    syncWordCloud(id, rec);
    return rec.starred;
  }

  function checkBadges() {
    const vocab = HF.VOCAB || [];
    const stats = getStats(vocab);
    const unlocked = [];
    const grant = (id) => {
      if (!state.badges.includes(id)) {
        state.badges.push(id);
        const b = BADGES.find((x) => x.id === id);
        if (b) unlocked.push(b);
      }
    };
    if (state.flowsDone >= 1) grant('first_flow');
    if (state.bestCombo >= 5) grant('combo_5');
    if (stats.familiarPlus >= 25) grant('words_25');
    if (stats.familiarPlus >= 100) grant('words_100');
    if (stats.mastered >= 50) grant('master_50');
    if (state.labsDone >= 5) grant('lab_5');
    if (state.bestBlitz >= 120) grant('blitz_120');
    if ((state.streak.count || 0) >= 3) grant('streak_3');
    if (unlocked.length) save();
    return unlocked;
  }

  function getLevel() {
    let current = LEVELS[0];
    let next = LEVELS[1];
    for (let i = 0; i < LEVELS.length; i++) {
      if (state.xp >= LEVELS[i].minXp) {
        current = LEVELS[i];
        next = LEVELS[i + 1] || null;
      }
    }
    const pct = next
      ? Math.min(100, Math.round(((state.xp - current.minXp) / (next.minXp - current.minXp)) * 100))
      : 100;
    return Object.assign({}, current, { next, pct });
  }

  function getStats(vocab) {
    const list = vocab || HF.VOCAB || [];
    let mastered = 0, familiar = 0, learning = 0, fresh = 0, due = 0, starred = 0;
    const now = Date.now();
    list.forEach((w) => {
      const r = state.words[w.id];
      const st = getStatus(w.id);
      if (st === 'mastered') mastered++;
      else if (st === 'familiar') familiar++;
      else if (st === 'learning') learning++;
      else fresh++;
      if (r && r.starred) starred++;
      if (r && r.box > 0 && r.box < 5 && r.due && r.due <= now) due++;
    });
    return {
      total: list.length,
      mastered,
      familiar,
      learning,
      fresh,
      familiarPlus: mastered + familiar,
      touched: mastered + familiar + learning,
      due,
      starred,
    };
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickDistractors(target, pool, count = 3, avoidText = '') {
    // avoidText: context the learner can see (e.g. a cloze sentence); options already printed there would be giveaways
    const ok = (w) => w.id !== target.id && w.simp !== target.simp &&
      !(avoidText && (avoidText.includes(w.simp) || avoidText.includes(w.trad)));
    const sameTopic = pool.filter((w) => ok(w) && w.topic === target.topic);
    const nearby = pool.filter((w) => ok(w) && Math.abs(w.rank - target.rank) < 180);
    const fallback = pool.filter(ok);
    const candidates = shuffle(sameTopic).concat(shuffle(nearby)).concat(shuffle(fallback));
    const chosen = [];
    const seenMeaning = new Set([target.meaning]);
    const seenSimp = new Set([target.simp]);
    for (const c of candidates) {
      if (chosen.length >= count) break;
      if (seenSimp.has(c.simp) || seenMeaning.has(c.meaning)) continue;
      seenSimp.add(c.simp);
      seenMeaning.add(c.meaning);
      chosen.push(c);
    }
    return chosen;
  }

  function makeChallengeForWord(w, kind, allVocab) {
    if (kind === 'cloze' && Array.isArray(w.ex)) {
      const usable = w.ex.filter((e) => e.zh && e.zh.includes(w.simp) && e.tr && e.tr.includes(w.trad));
      // Spark cards display ex[0]; test with a different sentence when one exists so recall isn't just echo
      const matchingEx = usable.find((e) => e !== w.ex[0]) || usable[0];
      if (matchingEx) {
        const visible = `${matchingEx.zh.replace(w.simp, '')}|${matchingEx.tr.replace(w.trad, '')}`;
        const distractors = pickDistractors(w, allVocab, 3, visible);
        return {
          kind: 'cloze',
          word: w,
          ex: matchingEx,
          options: shuffle([w, ...distractors]),
        };
      }
      kind = 'hanzi2meaning';
    }

    const distractors = pickDistractors(w, allVocab, 3);
    return {
      kind,
      word: w,
      options: shuffle([w, ...distractors]),
    };
  }

  /**
   * Builds an enjoyable ~8-step mixed Flow session:
   * - Introduces up to 3 new words with Spark Discovery cards + tests them later in the same session!
   * - Mixes Context Cloze, Ear Listen, and Snap Recall for high retention without monotony.
   */
  function buildFlowSession(opts = {}) {
    const vocab = HF.VOCAB || [];
    if (!vocab.length) return [];
    const mode = opts.mode || 'smart';
    const count = opts.count || 6; // target unique words -> ~8-9 steps with intros
    const now = Date.now();

    let scoped = vocab;
    if (mode.startsWith('chapter-')) {
      const cid = Number(mode.split('-')[1]);
      const ch = CHAPTERS.find((c) => c.id === cid);
      if (ch) scoped = vocab.filter((w) => w.rank >= ch.range[0] && w.rank <= ch.range[1]);
    } else if (mode.startsWith('topic-')) {
      const topic = mode.slice(6);
      scoped = vocab.filter((w) => w.topic === topic);
    } else if (mode.startsWith('tone-')) {
      const targetTone = Number(mode.slice(5));
      if (targetTone >= 1 && targetTone <= 5 && HF.tones) {
        scoped = vocab.filter((w) => {
          const ts = HF.tones.getTones(w.pinyin || '', [...String(w.simp || '')].length);
          return ts.includes(targetTone);
        });
      }
    } else if (mode === 'starred') {
      scoped = vocab.filter((w) => getWordRecord(w.id).starred);
    } else if (mode === 'weak') {
      scoped = vocab.filter((w) => {
        const r = getWordRecord(w.id);
        return r.wrong > 0 && r.box < 4;
      });
    }

    if (!scoped.length) scoped = vocab;

    const dueList = scoped
      .filter((w) => {
        const r = getWordRecord(w.id);
        return r.box > 0 && r.box < 5 && r.due <= now;
      })
      .sort((a, b) => a.rank - b.rank);

    const learningList = scoped
      .filter((w) => {
        const r = getWordRecord(w.id);
        return r.box > 0 && r.box < 4;
      })
      .sort((a, b) => (getWordRecord(a.id).lastSeen || 0) - (getWordRecord(b.id).lastSeen || 0));

    const newList = scoped
      .filter((w) => getStatus(w.id) === 'new')
      .sort((a, b) => a.rank - b.rank);

    const selected = [];
    const pickedIds = new Set();
    const pushWord = (w) => {
      if (w && !pickedIds.has(w.id) && selected.length < count) {
        pickedIds.add(w.id);
        selected.push(w);
      }
    };

    // Smart mix: up to 3 due/learning + up to 3 fresh frontier words
    dueList.slice(0, 3).forEach(pushWord);
    if (selected.length < 3) learningList.slice(0, 3 - selected.length).forEach(pushWord);
    newList.slice(0, 3).forEach(pushWord);
    // Fill remaining from learning, new, or random mastered refresh
    dueList.forEach(pushWord);
    newList.forEach(pushWord);
    learningList.forEach(pushWord);
    shuffle(scoped).forEach(pushWord);

    const steps = [];
    const quizKinds = mode.startsWith('tone-')
      ? ['ear', 'cloze', 'ear', 'hanzi2meaning']
      : ['cloze', 'ear', 'hanzi2meaning', 'meaning2hanzi'];
    let kindIdx = 0;

    // Interleave Discovery Spark cards for brand-new words with active challenges!
    const followUps = [];
    selected.forEach((w) => {
      const st = getStatus(w.id);
      if (st === 'new') {
        steps.push({ kind: 'spark', word: w });
        // Guarantee a recall check later in the session!
        const checkKind = kindIdx % 2 === 0 ? 'cloze' : 'ear';
        kindIdx++;
        followUps.push(makeChallengeForWord(w, checkKind, vocab));
      } else {
        const k = quizKinds[kindIdx % quizKinds.length];
        kindIdx++;
        steps.push(makeChallengeForWord(w, k, vocab));
      }
    });

    // Interleave follow-up recalls after Spark cards so learning feels natural & flowing
    const merged = [];
    let fIdx = 0;
    steps.forEach((s, i) => {
      merged.push(s);
      if (s.kind !== 'spark' && fIdx < followUps.length) {
        merged.push(followUps[fIdx++]);
      } else if (i >= 1 && s.kind === 'spark' && fIdx < followUps.length) {
        merged.push(followUps[fIdx++]);
      }
    });
    while (fIdx < followUps.length) merged.push(followUps[fIdx++]);

    return merged;
  }

  /**
   * Greedy dictionary-based Chinese sentence segmenter for the Sentence Builder Lab.
   */
  // Everyday compounds that appear in the example sentences but sit outside the Top-1000 list.
  // Without them the Lab splits words like 明天 or 飞机 into single-character tiles.
  const EXTRA_WORDS = (
    '明天 现在 周末 早上 出门 咖啡 下午 晚上 练习 外面 一下 城市 地铁 旅游 考试 下雨 休息 打算 夏天 准备 ' +
    '下周 有点 习惯 衣服 意思 餐厅 记得 毕业 平时 医生 出发 地铁站 消息 坚持 爷爷 昨天 钥匙 上海 昨晚 担心 ' +
    '机场 从小 学会 安静 随时 口语 紧张 免费 突然 桌子 超市 早起 秋天 散步 今晚 进步 遇到 书店 按时 奶奶 ' +
    '水平 小说 方案 妹妹 上午 堵车 旅行 流利 晚饭 检查 风景 小学 跑步 星期 团队 帮忙 网上 提前 介绍 材料 ' +
    '着急 口味 舒服 马上 起床 预报 天气预报 哥哥 行李 聊天 春天 飞机 分钟 便宜 弟弟 睡觉 牛奶 出差 顺利 太阳 ' +
    '午饭 读书 保持 颜色 具体 漂亮 暖和 博物馆 公交 公交车 慢慢 苹果 课本 复习 凉快 感冒 咖啡馆 咖啡店 数学 ' +
    '聪明 帮助 半天 野餐 联系 左右 留学 火锅 航班 放弃 有趣 差点 上课 文章 梦想 中午 仔细 气温 放心 味道 ' +
    '看法 面包 旅客 高铁 冬天 准时 外语 出色 熬夜 风格 学期 生气 效率 年纪 困难 看见 热心 不然 饭馆 窗户 ' +
    '面条 早饭 客人 现金 西瓜 垃圾 周五 饺子 夜市 关键 年级 小狗 门口 屋里 取消 有空 下雪 姐姐 英语 延误 ' +
    '游客 遵守 日常 拍照 同事 蔬菜 发音 声调 忘记 房子 哪儿 房间 网站 医学 复杂 加班 收获 不用 打车 实用 ' +
    '平安 雨伞 时光 合理 环保 优惠 确定 大衣 排队 同意 熟悉 本地 专门 照片 英文 衬衫 麻烦 交流 教材 误会 ' +
    '特意 一致 发烧 参观 精彩 春节 优秀 期末 办公室'
  ).split(' ');

  let segDicts = null;
  function getSegDicts() {
    if (segDicts) return segDicts;
    const vocab = HF.VOCAB || [];
    const simp = new Set();
    const trad = new Set();
    const isPhrase = (s) => [...s].length >= 2 && /^[㐀-鿿]+$/.test(s);
    const addPair = (s, t) => {
      if (s && isPhrase(s)) simp.add(s);
      if (t && isPhrase(t)) trad.add(t);
    };
    // Simplified -> Traditional character map learned from the parallel example sentences
    const s2t = new Map();
    vocab.forEach((w) => {
      addPair(w.simp, w.trad);
      (w.usage || []).forEach((u) => {
        const sp = String(u.p || '').split(/……|…|\.\.\./);
        const tp = String(u.t || '').split(/……|…|\.\.\./);
        sp.forEach((s, i) => addPair(s.trim(), (tp[i] || '').trim()));
      });
      (w.ex || []).forEach((e) => {
        const a = [...(e.zh || '')];
        const b = [...(e.tr || '')];
        if (a.length === b.length) a.forEach((ch, i) => { if (!s2t.has(ch)) s2t.set(ch, b[i]); });
      });
    });
    EXTRA_WORDS.forEach((s) => addPair(s, [...s].map((ch) => s2t.get(ch) || ch).join('')));
    segDicts = { simp, trad };
    return segDicts;
  }

  function segmentSentence(sentence, preferSimp = true) {
    const dicts = getSegDicts();
    const dict = preferSimp ? dicts.simp : dicts.trad;

    // Clean trailing punctuation for tile assembly while keeping it separately
    const clean = sentence.trim().replace(/[。！？，、；：“”"!?,.]+$/g, '');
    const tokens = [];
    let i = 0;
    const chars = [...clean];
    while (i < chars.length) {
      const ch = chars[i];
      if (/[，、；：,\s]/.test(ch)) {
        i++;
        continue;
      }
      let matched = '';
      for (let len = Math.min(4, chars.length - i); len >= 2; len--) {
        const sub = chars.slice(i, i + len).join('');
        if (dict.has(sub)) {
          matched = sub;
          break;
        }
      }
      if (matched) {
        tokens.push(matched);
        i += [...matched].length;
      } else {
        tokens.push(ch);
        i++;
      }
    }
    return tokens;
  }

  function buildSentencePuzzle(targetWord) {
    const vocab = HF.VOCAB || [];
    let w = targetWord;
    if (!w) {
      // Pick from learned/learning words or top 120 frontier
      const pool = vocab.filter((x) => getStatus(x.id) !== 'new' && x.ex && x.ex.length);
      const source = pool.length >= 4 ? pool : vocab.slice(0, 120).filter((x) => x.ex && x.ex.length);
      w = source[Math.floor(Math.random() * source.length)] || vocab[0];
    }
    const ex = w.ex[Math.floor(Math.random() * w.ex.length)];
    const simpTokens = segmentSentence(ex.zh, true);
    const tradTokens = segmentSentence(ex.tr, false);
    const pyMap = new Map();
    vocab.forEach((v) => {
      if (v.simp && !pyMap.has(v.simp)) pyMap.set(v.simp, v.pinyin);
      if (v.trad && !pyMap.has(v.trad)) pyMap.set(v.trad, v.pinyin);
    });
    const tokenPinyin = (() => {
      if (HF.tones && HF.tones.splitSyllables && ex.py) {
        const pyClean = ex.py.replace(/[.,!?;:"'“”‘’()—\-…，。！？、；：]/g, ' ');
        const syls = HF.tones.splitSyllables(pyClean);
        const totalChars = simpTokens.reduce((acc, t) => acc + [...t].filter((c) => /[\u4e00-\u9fff]/.test(c)).length, 0);
        if (syls.length === totalChars) {
          let cursor = 0;
          return simpTokens.map((t) => {
            const len = [...t].filter((c) => /[\u4e00-\u9fff]/.test(c)).length;
            const part = syls.slice(cursor, cursor + len).join(' ');
            cursor += len;
            return part;
          });
        }
      }
      return simpTokens.map((t) => pyMap.get(t) || '');
    })();
    return {
      word: w,
      ex,
      simpTokens,
      tradTokens,
      tokenPinyin,
    };
  }

  function findWord(id) {
    const vocab = HF.VOCAB || [];
    return vocab.find((w) => w.id === Number(id)) || null;
  }

  function pushSessionRecord(entry) {
    const item = Object.assign({
      mode: 'flow',
      scope: 'Practice',
      date: todayStr(),
      right: 0,
      wrong: 0,
      accuracy: 100,
      score: 0,
      maxCombo: 0,
      xp: 0,
      durationSec: 0,
      ts: Date.now(),
    }, entry);
    state.recentSessions = [item, ...(Array.isArray(state.recentSessions) ? state.recentSessions : [])].slice(0, 30);
    return item;
  }

  function syncCloudSession(sessionEntry) {
    if (!HF.cloud || !HF.cloud.isSignedIn || !HF.cloud.isSignedIn()) return;
    HF.cloud.logSession(sessionEntry, state);
    const t = todayStr();
    HF.cloud.syncDailyStats(t, getDayEntry(t));
  }

  function recordLabSolved(meta = {}) {
    touchStudyStreak();
    state.labsDone = (state.labsDone || 0) + 1;
    const wrong = Math.max(0, Number(meta.wrong) || 0);
    state.today.reviews += 1 + wrong;
    const d = bumpDaily({ sessions: 1, reviews: 1 + wrong, right: 1, wrong });
    const xpRes = addXp(20);
    const right = 1;
    const accuracy = Math.round((right / (right + wrong)) * 100);
    const sess = pushSessionRecord({
      mode: 'lab',
      scope: meta.scope || 'Sentence Lab',
      right,
      wrong,
      accuracy,
      score: accuracy,
      maxCombo: 0,
      xp: 20,
      durationSec: Math.max(0, Math.round(Number(meta.durationSec) || 0)),
    });
    const newBadges = checkBadges();
    save();
    syncCloudSession(sess);
    return { xpRes, newBadges, day: d };
  }

  function recordFlowFinished(comboMax, meta = {}) {
    ensureToday();
    const right = Math.max(0, Number(meta.right) || 0);
    const wrong = Math.max(0, Number(meta.wrong) || 0);
    const total = right + wrong;
    if (total > 0) touchStudyStreak();
    state.flowsDone = (state.flowsDone || 0) + 1;
    if (comboMax > (state.bestCombo || 0)) state.bestCombo = comboMax;
    const d = bumpDaily({ sessions: 1 });
    const xpRes = addXp(30);
    const accuracy = total > 0 ? Math.round((right / total) * 100) : 100;
    const sess = pushSessionRecord({
      mode: 'flow',
      scope: meta.scope || 'Smart flow',
      right,
      wrong,
      accuracy,
      score: Math.max(0, Number(meta.xpEarned) || 30),
      maxCombo: Math.max(0, Number(comboMax) || 0),
      xp: Math.max(30, Number(meta.xpEarned) || 30),
      durationSec: Math.max(0, Math.round(Number(meta.durationSec) || 0)),
    });
    const newBadges = checkBadges();
    save();
    syncCloudSession(sess);
    return { xpRes, newBadges, day: d };
  }

  function recordBlitzFinished(score, comboMax, meta = {}) {
    ensureToday();
    if (score > (state.bestBlitz || 0)) state.bestBlitz = score;
    if (comboMax > (state.bestCombo || 0)) state.bestCombo = comboMax;
    const xpGain = Math.max(10, Math.round(score / 3));
    const right = Math.max(0, Number(meta.right) || 0);
    const total = Math.max(right, Number(meta.total) || 0);
    const wrong = Math.max(0, total - right);
    if (total > 0) {
      touchStudyStreak();
      state.today.reviews += total;
    }
    const accuracy = total > 0 ? Math.round((right / total) * 100) : 100;
    const d = bumpDaily({ sessions: 1, reviews: total, right, wrong });
    const xpRes = addXp(xpGain);
    const sess = pushSessionRecord({
      mode: 'blitz',
      scope: meta.kind === 'tone' ? 'Tone ear blitz' : 'Meaning blitz',
      right,
      wrong,
      accuracy,
      score: Math.max(0, Math.round(Number(score) || 0)),
      maxCombo: Math.max(0, Number(comboMax) || 0),
      xp: xpGain,
      durationSec: Math.max(1, Math.round(Number(meta.durationSec) || 45)),
    });
    const newBadges = checkBadges();
    save();
    syncCloudSession(sess);
    return { xpRes, newBadges, isRecord: score >= state.bestBlitz && score > 0, day: d };
  }

  function computeLocalAnalytics(vocabList) {
    const vocab = vocabList || HF.VOCAB || [];
    const stats = getStats(vocab);
    const toneBuckets = {
      1: { tone: 1, words: 0, right: 0, wrong: 0 },
      2: { tone: 2, words: 0, right: 0, wrong: 0 },
      3: { tone: 3, words: 0, right: 0, wrong: 0 },
      4: { tone: 4, words: 0, right: 0, wrong: 0 },
      5: { tone: 5, words: 0, right: 0, wrong: 0 },
    };
    const topicBuckets = {};
    TOPICS.forEach((t) => {
      topicBuckets[t] = { topic: t, totalWords: 0, studied: 0, mastered: 0, familiar: 0, learning: 0, right: 0, wrong: 0, accSum: 0 };
    });
    const chapterBuckets = CHAPTERS.map((c) => ({
      chapter: c.id,
      label: c.label,
      totalWords: 0,
      studied: 0,
      mastered: 0,
      familiarPlus: 0,
    }));

    let totalRight = 0;
    let totalWrong = 0;
    let studiedAccSum = 0;
    let studiedCount = 0;
    const weakList = [];

    vocab.forEach((w) => {
      const ch = getChapterForRank(w.rank);
      const cb = chapterBuckets[ch.id - 1];
      if (cb) cb.totalWords++;

      if (!topicBuckets[w.topic]) {
        topicBuckets[w.topic] = { topic: w.topic, totalWords: 0, studied: 0, mastered: 0, familiar: 0, learning: 0, right: 0, wrong: 0, accSum: 0 };
      }
      const tb = topicBuckets[w.topic];
      tb.totalWords++;

      const r = state.words[w.id];
      if (!r) return;
      const st = getStatus(w.id);
      if (st === 'new' && !r.starred && (r.right + r.wrong) === 0) return;

      studiedCount++;
      const right = r.right || 0;
      const wrong = r.wrong || 0;
      const attempts = right + wrong;
      const acc = attempts > 0 ? Math.round((right / attempts) * 100) : (st === 'mastered' ? 100 : 0);
      totalRight += right;
      totalWrong += wrong;
      studiedAccSum += acc;

      tb.studied++;
      if (st === 'mastered') tb.mastered++;
      else if (st === 'familiar') tb.familiar++;
      else if (st === 'learning') tb.learning++;
      tb.right += right;
      tb.wrong += wrong;
      tb.accSum += acc;

      if (cb) {
        cb.studied++;
        if (st === 'mastered') cb.mastered++;
        if (st === 'mastered' || st === 'familiar') cb.familiarPlus++;
      }

      const rawTones = (HF.tones && HF.tones.getTones(w.pinyin || '', [...String(w.simp || '')].length)) || [];
      Array.from(new Set(rawTones)).forEach((tn) => {
        if (toneBuckets[tn]) {
          toneBuckets[tn].words++;
          toneBuckets[tn].right += right;
          toneBuckets[tn].wrong += wrong;
        }
      });

      if (wrong > 0) {
        weakList.push({
          wordId: w.id,
          rank: w.rank,
          simp: w.simp,
          trad: w.trad,
          pinyin: w.pinyin,
          meaning: w.meaning,
          topic: w.topic,
          box: r.box || 0,
          status: st,
          right,
          wrong,
          accuracy: acc,
          streak: r.streak || 0,
          recentTrail: Array.isArray(r.history) ? r.history.slice(-5).map((h) => Boolean(h.ok)) : [],
        });
      }
    });

    weakList.sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong || a.rank - b.rank);

    const topics = Object.values(topicBuckets).map((tb) => ({
      topic: tb.topic,
      totalWords: tb.totalWords,
      studied: tb.studied,
      mastered: tb.mastered,
      familiar: tb.familiar,
      learning: tb.learning,
      right: tb.right,
      wrong: tb.wrong,
      avgAccuracy: tb.studied > 0 ? Math.round(tb.accSum / tb.studied) : 0,
    }));

    const nowMs = Date.now();
    const goalTarget = Math.max(5, Number(state.dailyGoal) || 12);
    const hist = state.dailyHistory || {};
    const makeDayPoint = (daysAgo) => {
      const ms = nowMs - daysAgo * DAY_MS;
      const dObj = new Date(ms);
      const key = dateKeyFromMs(ms);
      const rec = hist[key] || null;
      const right = rec ? (rec.right || 0) : 0;
      const wrong = rec ? (rec.wrong || 0) : 0;
      const answered = right + wrong;
      const reviews = Math.max(answered, rec ? (rec.reviews || 0) : 0);
      const xp = rec ? (rec.xp || 0) : 0;
      const sessions = rec ? (rec.sessions || 0) : 0;
      const accuracy = answered > 0 ? Math.round((right / answered) * 100) : null;
      const ratio = goalTarget > 0 ? (answered / goalTarget) : 0;
      const level = answered === 0 ? 0 : ratio >= 1 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.3 ? 2 : 1;
      return {
        date: key,
        weekday: (dObj.getDay() + 6) % 7,
        reviews,
        answered,
        right,
        wrong,
        accuracy,
        xp,
        sessions,
        goalHit: answered >= goalTarget,
        level,
      };
    };

    const daily = [];
    for (let i = 13; i >= 0; i--) {
      daily.push(makeDayPoint(i));
    }

    const heatmapDays = [];
    let activeDays = 0;
    let goalHits = 0;
    for (let i = 83; i >= 0; i--) {
      const pt = makeDayPoint(i);
      if (pt.answered > 0) activeDays++;
      if (pt.goalHit) goalHits++;
      heatmapDays.push(pt);
    }

    // Honest current & longest streaks strictly from days with real graded answers
    let currentStreak = 0;
    let run = 0;
    let longestStreak = 0;
    heatmapDays.forEach((pt) => {
      if (pt.answered > 0) {
        run++;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
    });
    for (let i = heatmapDays.length - 1; i >= 0; i--) {
      if (heatmapDays[i].answered > 0) {
        currentStreak++;
      } else if (i === heatmapDays.length - 1) {
        continue; // today not answered yet still keeps yesterday's live streak
      } else {
        break;
      }
    }

    // Weekly growth & 7-day accuracy comparison
    const sumRange = (startAgo, endAgo) => {
      let right = 0, wrong = 0, sessions = 0, xp = 0;
      for (let i = startAgo; i <= endAgo; i++) {
        const pt = makeDayPoint(i);
        right += pt.right;
        wrong += pt.wrong;
        sessions += pt.sessions;
        xp += pt.xp;
      }
      const answered = right + wrong;
      return {
        right,
        wrong,
        answered,
        sessions,
        xp,
        accuracy: answered > 0 ? Math.round((right / answered) * 100) : null,
      };
    };
    const thisWeek = sumRange(0, 6);
    const prevWeek = sumRange(7, 13);
    const accuracyDelta = (thisWeek.answered > 0 && prevWeek.answered > 0)
      ? (thisWeek.accuracy - prevWeek.accuracy)
      : null;

    const weekStartMs = nowMs - 7 * DAY_MS;
    const byId = new Map(vocab.map((v) => [v.id, v]));
    const promoMap = new Map();
    const recentLogs = (Array.isArray(state.growthLog) ? state.growthLog : [])
      .filter((g) => g && g.ts >= weekStartMs && g.wordId);
    // Process oldest -> newest so first `from` and latest `to` collapse cleanly per word
    recentLogs.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach((g) => {
      const prev = promoMap.get(g.wordId);
      if (!prev) {
        promoMap.set(g.wordId, { wordId: g.wordId, from: g.from, to: g.to, ts: g.ts, date: g.date });
      } else {
        prev.to = g.to;
        prev.ts = g.ts;
        prev.date = g.date;
      }
    });
    const promotedWords = Array.from(promoMap.values())
      .filter((p) => STATUS_RANK[p.to] > STATUS_RANK[p.from])
      .sort((a, b) => (b.ts || 0) - (a.ts || 0))
      .slice(0, 12)
      .map((p) => {
        const w = byId.get(Number(p.wordId));
        const r = state.words[p.wordId] || {};
        return Object.assign(p, {
          rank: w ? w.rank : p.wordId,
          simp: w ? w.simp : '',
          trad: w ? w.trad : '',
          pinyin: w ? w.pinyin : '',
          meaning: w ? w.meaning : '',
          right: r.right || 0,
          wrong: r.wrong || 0,
          streak: r.streak || 0,
        });
      });

    // 7-day rolling tone accuracy vs all-time baseline
    const tDaily = state.toneDaily || {};
    const recentToneTotals = { 1: { r: 0, w: 0 }, 2: { r: 0, w: 0 }, 3: { r: 0, w: 0 }, 4: { r: 0, w: 0 }, 5: { r: 0, w: 0 } };
    for (let i = 0; i < 7; i++) {
      const k = dateKeyFromMs(nowMs - i * DAY_MS);
      const dayTones = tDaily[k];
      if (!dayTones) continue;
      [1, 2, 3, 4, 5].forEach((tn) => {
        const cell = dayTones[String(tn)];
        if (cell) {
          recentToneTotals[tn].r += cell.r || 0;
          recentToneTotals[tn].w += cell.w || 0;
        }
      });
    }

    const enrichedTones = [1, 2, 3, 4, 5].map((tn) => {
      const b = toneBuckets[tn];
      const allAttempts = (b.right || 0) + (b.wrong || 0);
      const allAcc = allAttempts > 0 ? Math.round((b.right / allAttempts) * 100) : null;
      const rc = recentToneTotals[tn];
      const recentAttempts = rc.r + rc.w;
      const recentAcc = recentAttempts > 0 ? Math.round((rc.r / recentAttempts) * 100) : null;
      const trendDelta = (recentAttempts >= 3 && allAttempts >= 3) ? (recentAcc - allAcc) : null;
      return Object.assign({}, b, {
        allAttempts,
        allAcc,
        recentRight: rc.r,
        recentWrong: rc.w,
        recentAttempts,
        recentAcc,
        trendDelta,
      });
    });

    const testedPrimary = enrichedTones.filter((x) => x.tone <= 4 && x.allAttempts >= 2);
    const testedAny = testedPrimary.length ? testedPrimary : enrichedTones.filter((x) => x.allAttempts >= 2);
    let weakestTone = null;
    if (testedAny.length) {
      testedAny.sort((a, b) => (a.allAcc - b.allAcc) || (b.wrong - a.wrong) || (a.tone - b.tone));
      weakestTone = testedAny[0].tone;
    }

    const totalAttempts = totalRight + totalWrong;
    return {
      source: 'local',
      overview: {
        totalVocab: vocab.length,
        studied: studiedCount,
        mastered: stats.mastered,
        familiar: stats.familiar,
        learning: stats.learning,
        fresh: stats.fresh,
        starred: stats.starred,
        due: stats.due,
        totalRight,
        totalWrong,
        avgAccuracy: totalAttempts > 0 ? Math.round((totalRight / totalAttempts) * 100) : 0,
      },
      topics,
      tones: enrichedTones,
      weakestTone,
      chapters: chapterBuckets,
      weakWords: weakList.slice(0, 8),
      daily,
      heatmap: {
        days: heatmapDays,
        activeDays,
        goalHits,
        currentStreak,
        longestStreak,
        goal: goalTarget,
      },
      weeklyGrowth: {
        thisWeek,
        prevWeek,
        accuracyDelta,
        promotedWords,
      },
      sessions: (state.recentSessions || []).slice(0, 10),
    };
  }

  function getWordTimeline(wordId) {
    const r = getWordRecord(wordId);
    const st = statusFromRec(r);
    const right = r.right || 0;
    const wrong = r.wrong || 0;
    const attempts = right + wrong;
    const accuracy = attempts > 0 ? Math.round((right / attempts) * 100) : null;
    const box = r.box || 0;
    const now = Date.now();
    const due = r.due || 0;
    const sparkOnly = box > 0 && attempts === 0;
    const stabilityDays = attempts > 0 ? (STABILITY_DAYS[Math.min(box, STABILITY_DAYS.length - 1)] || 1) : 0;

    let dueLabel = 'Not practiced yet';
    if (sparkOnly && !due) {
      dueLabel = 'Queued from Spark';
    } else if (attempts > 0 || due > 0) {
      const diff = due - now;
      if (due === 0) dueLabel = 'Ready to review';
      else if (diff <= 0) dueLabel = 'Due now';
      else if (diff < DAY_MS) dueLabel = `In ${Math.max(1, Math.round(diff / 3600000))}h`;
      else {
        const d = Math.max(1, Math.round(diff / DAY_MS));
        dueLabel = box >= 5 ? `Mastered (${d}d review)` : `In ${d}d`;
      }
    }

    return {
      wordId: Number(wordId),
      status: st,
      box,
      right,
      wrong,
      attempts,
      accuracy,
      streak: r.streak || 0,
      bestStreak: r.bestStreak || 0,
      stabilityDays,
      due,
      dueLabel,
      sparkOnly,
      lastSeen: r.lastSeen || 0,
      lastPromotedAt: r.lastPromotedAt || 0,
      history: Array.isArray(r.history) ? r.history.slice(-14) : [],
    };
  }

  function getStateForCloud(uid) {
    const guest = safeLoad(GUEST_KEY);
    const targetKey = uid ? userKey(uid) : activeKey;
    if (targetKey === GUEST_KEY) return guest;
    const current = safeLoad(targetKey);
    const hasGuestProgress = Object.keys(guest.words || {}).length > 0 || (guest.xp || 0) > 0;
    if (!hasGuestProgress) return current;
    return mergeStates(current, guest);
  }

  function activateCloudUser(uid, cloudMergedState) {
    const uKey = userKey(uid);
    const existingLocal = getStateForCloud(uid);
    activeKey = uKey;
    if (cloudMergedState && typeof cloudMergedState === 'object') {
      state = mergeStates(existingLocal, normalizeState(Object.assign(defaultState(), cloudMergedState)));
    } else {
      state = existingLocal;
    }
    ensureToday();
    save();
    // Clear absorbed guest bucket once migrated into authenticated account
    try { localStorage.setItem(GUEST_KEY, JSON.stringify(defaultState())); } catch (e) { /* ignore */ }
    return state;
  }

  function deactivateCloudUser() {
    activeKey = GUEST_KEY;
    state = safeLoad(GUEST_KEY);
    ensureToday();
    return state;
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.words !== 'object') {
      throw new Error('Invalid HanziFlow backup file.');
    }
    state = normalizeState(Object.assign(defaultState(), parsed));
    save();
    if (HF.cloud && HF.cloud.isSignedIn && HF.cloud.isSignedIn()) {
      HF.cloud.forceSyncNow();
    }
    return state;
  }

  /* ---------- COMPLETE MASTERY ROADMAP & ENDLESS GRIND ENGINE ---------- */
  const TIERS = [
    {
      id: 1,
      roman: 'I',
      title: 'Survival Core',
      phases: [1, 2],
      coverage: '~55% of spoken Mandarin',
      desc: 'Master the pronouns, particles, time frames, and core glue verbs that appear in every sentence.',
    },
    {
      id: 2,
      roman: 'II',
      title: 'Conversational Engine',
      phases: [3, 4],
      coverage: '~66% cumulative coverage',
      desc: 'Unlock daily motion, communication, questions, opinions, and natural sequence connectors.',
    },
    {
      id: 3,
      roman: 'III',
      title: 'Connected Speech & Ideas',
      phases: [5, 6, 7],
      coverage: '~73% cumulative coverage',
      desc: 'Build nuance modifiers, abstract actions, comparisons, culture, media, and institutional terms.',
    },
    {
      id: 4,
      roman: 'IV',
      title: 'High-Frequency Mastery',
      phases: [8, 9],
      coverage: '~75%+ corpus mastery',
      desc: 'Lock down conversational phrasing, contrast logic, and upper-tier fluency vocabulary.',
    },
  ];

  const FRAMEWORK_STAGES = [
    { id: 'encode', step: 1, name: 'Encode', boxDesc: 'Box 0 to 1', desc: 'Spark discovery, tone pitch trace, usage collocations, and immediate recall check.' },
    { id: 'recognize', step: 2, name: 'Recognize', boxDesc: 'Box 2', desc: 'Fast visual and ear-only auditory recognition to lock tones without reading pinyin.' },
    { id: 'produce', step: 3, name: 'Contextualize', boxDesc: 'Box 3', desc: 'Real-corpus cloze sentences and active Mandarin word-order assembly.' },
    { id: 'mastered', step: 4, name: 'Automate', boxDesc: 'Box 4 to 5', desc: 'Long-interval spaced repetition (18d to 45d) and phase boss mastery gates.' },
  ];

  const PACE_PLANS = [
    { id: 'steady', name: 'Steady Habit', daily: '30 min / day', target: '20 new words + reviews', horizon: '~42 days to all 846' },
    { id: 'sprint', name: 'Focused Sprint', daily: '1.5 to 2 hrs / day', target: '1 Phase every 2 days + Boss', horizon: '~18 days to all 846' },
    { id: 'marathon', name: 'Marathon Grind', daily: '3 to 5+ hrs / day', target: '1 to 2 Phases / day (Guard on)', horizon: '~6 to 9 days intensive' },
  ];

  let cachedRoadmap = null;
  let cachedRoadmapLen = -1;

  function buildRoadmap(vocabList) {
    const vocab = vocabList || HF.VOCAB || [];
    if (cachedRoadmap && cachedRoadmapLen === vocab.length) return cachedRoadmap;

    const sorted = vocab.slice().sort((a, b) => a.rank - b.rank || a.id - b.id);
    const phases = [];
    const allNodes = [];
    const nodeMap = {};

    CHAPTERS.forEach((ch) => {
      const tier = TIERS.find((t) => t.phases.includes(ch.id)) || TIERS[0];
      const words = sorted.filter((w) => w.rank >= ch.range[0] && w.rank <= ch.range[1]);
      const nodes = [];
      let i = 0;
      let idx = 1;
      while (i < words.length) {
        const remaining = words.length - i;
        const take = remaining <= 14 ? remaining : 10;
        const slice = words.slice(i, i + take);
        const topicCounts = {};
        slice.forEach((w) => {
          topicCounts[w.topic] = (topicCounts[w.topic] || 0) + 1;
        });
        const dominantTopic = Object.keys(topicCounts).sort((a, b) => topicCounts[b] - topicCounts[a])[0] || ch.label;
        const node = {
          id: `n-${ch.id}-${idx}`,
          code: `${ch.id}.${idx}`,
          phaseId: ch.id,
          tierId: tier.id,
          indexInPhase: idx,
          title: `Unit ${ch.id}.${idx}`,
          subtitle: dominantTopic,
          words: slice,
          wordIds: slice.map((w) => w.id),
          rankRange: slice.length ? [slice[0].rank, slice[slice.length - 1].rank] : ch.range,
        };
        nodes.push(node);
        allNodes.push(node);
        nodeMap[node.id] = node;
        i += take;
        idx++;
      }

      phases.push({
        id: ch.id,
        tierId: tier.id,
        label: ch.label,
        range: ch.range,
        desc: ch.desc,
        words,
        nodes,
        boss: {
          id: `boss-${ch.id}`,
          phaseId: ch.id,
          tierId: tier.id,
          title: `Phase ${ch.id} Boss Checkpoint`,
          wordCount: words.length,
        },
      });
    });

    cachedRoadmap = { tiers: TIERS, phases, nodes: allNodes, nodeMap };
    cachedRoadmapLen = vocab.length;
    return cachedRoadmap;
  }

  function getRoadmapProgress(vocabList) {
    const vocab = vocabList || HF.VOCAB || [];
    const rm = buildRoadmap(vocab);
    const now = Date.now();

    const stages = { unseen: 0, encode: 0, recognize: 0, produce: 0, mastered: 0 };
    let learningQueueSize = 0;
    let totalDue = 0;
    let totalWeak = 0;

    vocab.forEach((w) => {
      const r = state.words[w.id];
      if (!r || (r.box === 0 && (r.right + r.wrong) === 0)) {
        stages.unseen++;
        return;
      }
      if (r.box >= 4) stages.mastered++;
      else if (r.box === 3) stages.produce++;
      else if (r.box === 2) stages.recognize++;
      else {
        stages.encode++;
        learningQueueSize++;
      }
      if (r.box > 0 && r.box < 5 && r.due && r.due <= now) totalDue++;
      if (r.wrong > 0 && r.box < 4) totalWeak++;
    });

    let recommendedNode = null;
    let clearedNodes = 0;
    let masteredNodes = 0;

    const nodeProgress = {};
    rm.nodes.forEach((node) => {
      let touched = 0, familiarPlus = 0, mastered = 0, due = 0, weak = 0, right = 0, wrong = 0;
      node.words.forEach((w) => {
        const r = state.words[w.id];
        const st = getStatus(w.id);
        if (st !== 'new') touched++;
        if (st === 'familiar' || st === 'mastered') familiarPlus++;
        if (st === 'mastered') mastered++;
        if (r) {
          right += r.right || 0;
          wrong += r.wrong || 0;
          if (r.box > 0 && r.box < 5 && r.due && r.due <= now) due++;
          if (r.wrong > 0 && r.box < 4) weak++;
        }
      });
      const total = node.words.length || 1;
      const isMastered = mastered === total;
      const isCleared = familiarPlus === total;
      if (isCleared) clearedNodes++;
      if (isMastered) masteredNodes++;

      let status = 'upcoming';
      if (isMastered) status = 'mastered';
      else if (isCleared) status = 'cleared';
      else if (touched > 0) status = 'active';

      if (!recommendedNode && !isCleared) {
        recommendedNode = node;
        status = 'next';
      }

      nodeProgress[node.id] = {
        total,
        touched,
        familiarPlus,
        mastered,
        due,
        weak,
        accuracy: (right + wrong) > 0 ? Math.round((right / (right + wrong)) * 100) : 0,
        pctFamiliar: Math.round((familiarPlus / total) * 100),
        pctMastered: Math.round((mastered / total) * 100),
        status,
      };
    });

    if (!recommendedNode && rm.nodes.length) {
      const unmastered = rm.nodes.find((n) => nodeProgress[n.id].status !== 'mastered');
      recommendedNode = unmastered || rm.nodes[rm.nodes.length - 1];
      if (unmastered) nodeProgress[unmastered.id].status = 'next';
    }

    const phaseProgress = {};
    rm.phases.forEach((p) => {
      const total = p.words.length || 1;
      let touched = 0, familiarPlus = 0, mastered = 0, due = 0;
      p.words.forEach((w) => {
        const r = state.words[w.id];
        const st = getStatus(w.id);
        if (st !== 'new') touched++;
        if (st === 'familiar' || st === 'mastered') familiarPlus++;
        if (st === 'mastered') mastered++;
        if (r && r.box > 0 && r.box < 5 && r.due && r.due <= now) due++;
      });
      const bossStatus = (mastered / total) >= 0.85
        ? 'mastered'
        : ((familiarPlus / total) >= 0.7 || (touched / total) >= 0.8)
          ? 'ready'
          : 'practice';
      phaseProgress[p.id] = {
        total,
        touched,
        familiarPlus,
        mastered,
        due,
        pctFamiliar: Math.round((familiarPlus / total) * 100),
        pctMastered: Math.round((mastered / total) * 100),
        bossStatus,
      };
    });

    const totalVocab = vocab.length || 1;
    const familiarTotal = stages.recognize + stages.produce + stages.mastered;
    return {
      roadmap: rm,
      stages,
      learningQueueSize,
      consolidationActive: learningQueueSize >= 25,
      totalDue,
      totalWeak,
      totalVocab,
      clearedNodes,
      masteredNodes,
      totalNodes: rm.nodes.length,
      overallFamiliarPct: Math.round((familiarTotal / totalVocab) * 100),
      overallMasteryPct: Math.round((stages.mastered / totalVocab) * 100),
      recommendedNode,
      nodeProgress,
      phaseProgress,
    };
  }

  function buildNodeSession(nodeId, vocabList) {
    const vocab = vocabList || HF.VOCAB || [];
    const rm = buildRoadmap(vocab);
    const node = rm.nodeMap[nodeId];
    if (!node || !node.words.length) return [];

    const now = Date.now();
    const unseen = node.words.filter((w) => getStatus(w.id) === 'new');
    const learning = node.words.filter((w) => {
      const st = getStatus(w.id);
      return st === 'learning' || st === 'familiar';
    }).sort((a, b) => (getWordRecord(a.id).box || 0) - (getWordRecord(b.id).box || 0));
    const mastered = node.words.filter((w) => getStatus(w.id) === 'mastered');

    const selected = [];
    const seenIds = new Set();
    const addW = (w) => {
      if (w && !seenIds.has(w.id) && selected.length < node.words.length) {
        seenIds.add(w.id);
        selected.push(w);
      }
    };

    // Prioritize up to 4 unseen frontier words + all learning/familiar + refresh mastered
    unseen.slice(0, 4).forEach(addW);
    learning.forEach(addW);
    unseen.slice(4).forEach(addW);
    mastered.sort((a, b) => (getWordRecord(a.id).due || now) - (getWordRecord(b.id).due || now)).forEach(addW);

    const steps = [];
    const followUps = [];
    const quizKinds = ['cloze', 'ear', 'hanzi2meaning', 'meaning2hanzi'];
    let kIdx = 0;

    selected.forEach((w) => {
      const st = getStatus(w.id);
      if (st === 'new') {
        steps.push({ kind: 'spark', word: w });
        followUps.push(makeChallengeForWord(w, kIdx % 2 === 0 ? 'cloze' : 'ear', vocab));
        kIdx++;
      } else {
        const rec = getWordRecord(w.id);
        const preferred = rec.box >= 3 ? (kIdx % 2 === 0 ? 'cloze' : 'meaning2hanzi') : quizKinds[kIdx % quizKinds.length];
        steps.push(makeChallengeForWord(w, preferred, vocab));
        kIdx++;
      }
    });

    const merged = [];
    let fIdx = 0;
    steps.forEach((s, i) => {
      merged.push(s);
      if (s.kind !== 'spark' && fIdx < followUps.length) {
        merged.push(followUps[fIdx++]);
      } else if (i >= 1 && s.kind === 'spark' && fIdx < followUps.length) {
        merged.push(followUps[fIdx++]);
      }
    });
    while (fIdx < followUps.length) merged.push(followUps[fIdx++]);

    // Capstone sentence construction puzzle for the node!
    const sentCandidates = node.words.filter((w) => w.ex && w.ex.length);
    if (sentCandidates.length) {
      const pick = sentCandidates[Math.floor(Math.random() * sentCandidates.length)];
      merged.push({ kind: 'sentence', word: pick, puzzle: buildSentencePuzzle(pick) });
    }
    return merged;
  }

  function buildBossSession(phaseId, vocabList) {
    const vocab = vocabList || HF.VOCAB || [];
    const rm = buildRoadmap(vocab);
    const phase = rm.phases.find((p) => p.id === Number(phaseId));
    if (!phase || !phase.words.length) return [];

    // Sample 12 words biased toward weak, familiar, and unmastered words across the full phase
    const pool = phase.words.slice().sort((a, b) => {
      const ra = getWordRecord(a.id);
      const rb = getWordRecord(b.id);
      const scoreA = (ra.wrong > 0 ? -20 : 0) + (ra.box || 0) * 5 + Math.random() * 8;
      const scoreB = (rb.wrong > 0 ? -20 : 0) + (rb.box || 0) * 5 + Math.random() * 8;
      return scoreA - scoreB;
    });
    const chosen = shuffle(pool.slice(0, Math.min(20, pool.length))).slice(0, 12);
    const kinds = ['cloze', 'ear', 'meaning2hanzi', 'hanzi2meaning'];

    return chosen.map((w, idx) => {
      if ((idx === 5 || idx === 11) && w.ex && w.ex.length) {
        return { kind: 'sentence', word: w, puzzle: buildSentencePuzzle(w) };
      }
      return makeChallengeForWord(w, kinds[idx % kinds.length], vocab);
    });
  }

  function resolveGrindPool(mode, vocab) {
    const rm = buildRoadmap(vocab);
    if (mode && mode.startsWith('tier-')) {
      const tid = Number(mode.split('-')[1]);
      const tier = TIERS.find((t) => t.id === tid);
      if (tier) {
        const words = rm.phases.filter((p) => tier.phases.includes(p.id)).flatMap((p) => p.words);
        if (words.length) return words;
      }
    }
    if (mode && mode.startsWith('phase-')) {
      const pid = Number(mode.split('-')[1]);
      const phase = rm.phases.find((p) => p.id === pid);
      if (phase && phase.words.length) return phase.words;
    }
    if (mode && mode.startsWith('node-')) {
      const nid = mode.slice(5);
      const node = rm.nodeMap[nid];
      if (node && node.words.length) return node.words;
    }
    return vocab.slice().sort((a, b) => a.rank - b.rank || a.id - b.id);
  }

  /**
   * Infinite adaptive card generator for multi-hour Endless Grind / Marathon sessions.
   * Balances: Session Leech Rescue, Consolidation Guard, Due SRS Reviews, Frontier Spark,
   * Mastery Push (Box 2-3 -> 4-5), and inline Sentence Construction every 6th active card.
   */
  function pickNextGrindCard(grindState, vocabList) {
    const vocab = vocabList || HF.VOCAB || [];
    if (!vocab.length) return null;

    const gs = grindState || {};
    const mode = gs.mode || 'marathon';
    const count = gs.count || 0;
    const recentIds = Array.isArray(gs.recentIds) ? gs.recentIds : [];
    const leechQueue = Array.isArray(gs.leechQueue) ? gs.leechQueue : [];
    const followUpQueue = Array.isArray(gs.followUpQueue) ? gs.followUpQueue : [];
    const sparkedSet = gs.sparkedSet instanceof Set ? gs.sparkedSet : new Set();

    const pool = resolveGrindPool(mode, vocab);
    const now = Date.now();
    const notRecent = (w) => pool.length <= 5 || !recentIds.includes(w.id);

    // 1. Immediate Follow-up recall for recently Sparked words!
    const readyFollow = followUpQueue.findIndex((f) => f.minCardIdx <= count && notRecent(f.word));
    if (readyFollow >= 0) {
      const item = followUpQueue.splice(readyFollow, 1)[0];
      return Object.assign(makeChallengeForWord(item.word, item.kind || 'cloze', vocab), {
        reason: 'Immediate recall lock',
      });
    }

    // 2. Session Leech Rescue (missed earlier in this grind -> re-test after 3 cards!)
    const readyLeech = leechQueue.findIndex((l) => l.minCardIdx <= count && notRecent(l.word));
    if (readyLeech >= 0) {
      const item = leechQueue.splice(readyLeech, 1)[0];
      const kind = item.retries % 2 === 0 ? 'ear' : 'cloze';
      return Object.assign(makeChallengeForWord(item.word, kind, vocab), {
        reason: 'Weakness re-lock',
        isLeechRetry: true,
      });
    }

    // Partition pool by SRS mastery state
    const dueList = [];
    const weakList = [];
    const learningList = [];
    const familiarList = [];
    const unseenList = [];

    pool.forEach((w) => {
      const r = state.words[w.id];
      const st = getStatus(w.id);
      if (st === 'new') unseenList.push(w);
      else if (st === 'learning') learningList.push(w);
      else if (st === 'familiar') familiarList.push(w);
      if (r && r.box > 0 && r.box < 5 && r.due && r.due <= now) dueList.push(w);
      if (r && r.wrong > 0 && r.box < 4) weakList.push(w);
    });

    const consolidationActive = learningList.length >= 25;
    let target = null;
    let reason = 'Roadmap frontier';

    const pickFrom = (arr) => {
      const filtered = arr.filter(notRecent);
      const src = filtered.length ? filtered : arr;
      if (!src.length) return null;
      // Pick from top 4 candidates to keep frequency ordering while avoiding robotic cycles
      const band = src.slice(0, Math.min(4, src.length));
      return band[Math.floor(Math.random() * band.length)];
    };

    if (mode === 'weakness') {
      weakList.sort((a, b) => {
        const ra = getWordRecord(a.id);
        const rb = getWordRecord(b.id);
        const accA = (ra.right || 0) / Math.max(1, (ra.right || 0) + (ra.wrong || 0));
        const accB = (rb.right || 0) / Math.max(1, (rb.right || 0) + (rb.wrong || 0));
        return accA - accB || (rb.wrong || 0) - (ra.wrong || 0);
      });
      target = pickFrom(weakList) || pickFrom(learningList) || pickFrom(familiarList) || pickFrom(pool);
      reason = weakList.length ? 'Weakness crusher' : 'Accuracy lock';
    } else if (mode === 'mastery-push') {
      const pushPool = familiarList.concat(learningList).sort((a, b) => (getWordRecord(b.id).box || 0) - (getWordRecord(a.id).box || 0));
      target = pickFrom(dueList) || pickFrom(pushPool) || pickFrom(unseenList) || pickFrom(pool);
      reason = 'Mastery push (Box 2-3 to 4+)';
    } else {
      // Adaptive Marathon / Tier / Phase / Node wave mix
      const slot = count % 8;
      if (consolidationActive) {
        // Consolidation Guard: hammer learning, due, and weak words before adding new load!
        if (slot % 2 === 0 && dueList.length) {
          target = pickFrom(dueList);
          reason = 'Consolidation guard (due review)';
        } else if (weakList.length && slot % 3 === 0) {
          target = pickFrom(weakList);
          reason = 'Consolidation guard (weak word)';
        } else {
          target = pickFrom(learningList) || pickFrom(familiarList) || pickFrom(dueList) || pickFrom(pool);
          reason = 'Consolidation guard (stabilize)';
        }
      } else {
        if ((slot === 1 || slot === 5) && dueList.length) {
          target = pickFrom(dueList);
          reason = 'Spaced repetition review';
        } else if (slot === 3 && weakList.length) {
          target = pickFrom(weakList);
          reason = 'Weak word drill';
        } else if ((slot === 0 || slot === 4) && unseenList.length) {
          target = pickFrom(unseenList);
          reason = 'New frontier word';
        } else if ((slot === 2 || slot === 6) && (learningList.length || familiarList.length)) {
          target = pickFrom(learningList) || pickFrom(familiarList);
          reason = 'Stage promotion';
        } else {
          target = pickFrom(unseenList) || pickFrom(learningList) || pickFrom(familiarList) || pickFrom(dueList) || pickFrom(pool);
          reason = unseenList.length ? 'New frontier word' : 'Mastery retention';
        }
      }
    }

    if (!target) target = pool[0];
    const rec = getWordRecord(target.id);
    const st = getStatus(target.id);

    // Stage 1: Brand-new unseen words get a crisp Spark Discovery card once per grind
    if (st === 'new' && !sparkedSet.has(target.id)) {
      sparkedSet.add(target.id);
      followUpQueue.push({
        word: target,
        minCardIdx: count + 2,
        kind: count % 2 === 0 ? 'cloze' : 'ear',
      });
      return {
        kind: 'spark',
        word: target,
        reason: 'Stage 1: Encode new word',
        consolidationActive,
      };
    }

    // Stage 4: Every 6th active recall card weaves in an inline Sentence Builder puzzle!
    if (count > 0 && count % 6 === 5 && rec.box >= 1 && target.ex && target.ex.length) {
      return {
        kind: 'sentence',
        word: target,
        puzzle: buildSentencePuzzle(target),
        reason: 'Stage 4: Sentence production',
        consolidationActive,
      };
    }

    // Rotate modality based on cognitive mastery stage
    let kind;
    if (rec.box <= 1) {
      kind = ['hanzi2meaning', 'ear', 'cloze'][count % 3];
    } else if (rec.box === 2) {
      kind = ['ear', 'cloze', 'meaning2hanzi'][count % 3];
    } else {
      kind = ['cloze', 'meaning2hanzi', 'ear', 'hanzi2meaning'][count % 4];
    }

    return Object.assign(makeChallengeForWord(target, kind, vocab), {
      reason,
      consolidationActive,
    });
  }

  function recordGrindCheckpoint(meta = {}) {
    ensureToday();
    const right = Math.max(0, Number(meta.right) || 0);
    const wrong = Math.max(0, Number(meta.wrong) || 0);
    const total = right + wrong;
    if (total > 0) touchStudyStreak();
    const accuracy = total > 0 ? Math.round((right / total) * 100) : 100;
    const bonusXp = Math.max(0, Math.round(Number(meta.bonusXp) || 0));
    if (bonusXp > 0) addXp(bonusXp);
    const d = bumpDaily({ sessions: 1 });
    if ((meta.maxCombo || 0) > (state.bestCombo || 0)) state.bestCombo = meta.maxCombo;
    const sess = pushSessionRecord({
      mode: 'flow',
      scope: String(meta.scope || 'Endless grind').slice(0, 64),
      right,
      wrong,
      accuracy,
      score: Math.max(0, Math.round(Number(meta.score) || (meta.xpEarned || 0))),
      maxCombo: Math.max(0, Number(meta.maxCombo) || 0),
      xp: Math.max(0, Math.round(Number(meta.xpEarned) || bonusXp)),
      durationSec: Math.max(1, Math.round(Number(meta.durationSec) || 1)),
    });
    const newBadges = checkBadges();
    save();
    syncCloudSession(sess);
    return { newBadges, day: d, session: sess };
  }

  function resetAll() {
    state = defaultState();
    save();
    return state;
  }

  HF.engine = {
    CHAPTERS,
    TOPICS,
    LEVELS,
    BADGES,
    TIERS,
    FRAMEWORK_STAGES,
    PACE_PLANS,
    getState: () => state,
    getStateForCloud,
    activateCloudUser,
    deactivateCloudUser,
    setScript(s) {
      state.script = s === 'trad' ? 'trad' : 'simp';
      save();
      if (HF.cloud && HF.cloud.isSignedIn && HF.cloud.isSignedIn()) HF.cloud.syncProfile(state);
    },
    setShowPinyin(v) {
      state.showPinyin = Boolean(v);
      save();
    },
    setDailyGoal(g) {
      state.dailyGoal = Math.max(5, Math.min(50, Number(g) || 12));
      save();
      if (HF.cloud && HF.cloud.isSignedIn && HF.cloud.isSignedIn()) HF.cloud.syncProfile(state);
    },
    getWordRecord,
    getWordTimeline,
    getStatus,
    getChapterForRank,
    getLevel,
    getStats,
    computeLocalAnalytics,
    buildRoadmap,
    getRoadmapProgress,
    buildNodeSession,
    buildBossSession,
    pickNextGrindCard,
    recordGrindCheckpoint,
    recordReview,
    recordToneAttempt,
    introduceWord,
    markKnown,
    toggleStar,
    buildFlowSession,
    buildSentencePuzzle,
    recordLabSolved,
    recordFlowFinished,
    recordBlitzFinished,
    updateBestCombo(c) {
      if (c > (state.bestCombo || 0)) {
        state.bestCombo = c;
        checkBadges();
        save();
        if (HF.cloud && HF.cloud.isSignedIn && HF.cloud.isSignedIn()) HF.cloud.syncProfile(state);
      }
    },
    shuffle,
    pickDistractors,
    exportJSON,
    importJSON,
    resetAll,
  };
})(window.HF = window.HF || {});
