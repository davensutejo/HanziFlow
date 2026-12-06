/* HanziFlow 1000 — Firebase Authentication & Firestore Enterprise Cloud Sync + Pipelines Analytics */
(function (HF) {
  'use strict';

  const FIREBASE_CONFIG = {
    projectId: 'hanziflow-studio-ds26',
    appId: '1:577876538719:web:95ea2fb308092265fdf2ea',
    storageBucket: 'hanziflow-studio-ds26.firebasestorage.app',
    apiKey: 'AIzaSyDg3lyABl1dtsq4ARxzeR4XSc7_SQVf2l0',
    authDomain: (typeof window !== 'undefined' && window.location && /^hanziflow-studio-ds26\.(web\.app|firebaseapp\.com)$/.test(window.location.hostname))
      ? window.location.hostname
      : 'hanziflow-studio-ds26.firebaseapp.com',
    messagingSenderId: '577876538719',
  };

  const DATABASE_ID = 'hanziflow-db';
  const SDK_BASE = 'https://www.gstatic.com/firebasejs/13.4.0';

  let sdk = null;
  let pipeSdk = null;
  let app = null;
  let auth = null;
  let db = null;
  let initPromise = null;
  let signInSyncPromise = null;
  let currentUser = null;
  let userDocCreated = false;
  let syncStatus = 'guest'; // guest | connecting | syncing | synced | db-pending | offline | error
  let syncDetail = '';
  let lastSyncedAt = 0;

  const pendingWords = new Map();
  const pendingDaily = new Map();
  let pendingProfileState = null;
  const pendingSessions = [];
  let flushTimer = null;
  let flushInFlight = null;
  let lifecycleBound = false;

  const listeners = new Set();

  function emitStatus() {
    const payload = getStatusSnapshot();
    listeners.forEach((fn) => {
      try { fn(payload); } catch (e) { /* ignore listener errors */ }
    });
  }

  function getStatusSnapshot() {
    return {
      status: syncStatus,
      detail: syncDetail,
      lastSyncedAt,
      user: currentUser
        ? {
            uid: currentUser.uid,
            email: currentUser.email || '',
            displayName: currentUser.displayName || '',
            photoURL: currentUser.photoURL || '',
            providerId: (currentUser.providerData && currentUser.providerData[0] && currentUser.providerData[0].providerId) || 'password',
          }
        : null,
    };
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function nonNegInt(v) {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function clampInt(v, min, max, fallback) {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function clampStr(v, maxLen, fallback = '') {
    const raw = String(v == null ? fallback : v).trim();
    const s = raw || fallback;
    return s.length > maxLen ? s.slice(0, maxLen) : s;
  }

  function isValidYmd(s) {
    return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
  }

  function withTimeout(promise, ms, label) {
    let tid = null;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        tid = setTimeout(() => reject(new Error(label || 'Network timeout (offline)')), ms);
      }),
    ]).finally(() => { if (tid) clearTimeout(tid); });
  }

  function classifyDbError(err) {
    const code = String((err && err.code) || '').toLowerCase();
    const msg = String((err && (err.message || err.code)) || '');
    const lower = `${code} ${msg}`.toLowerCase();
    if (
      lower.includes('permission-denied') ||
      lower.includes('not_found') ||
      lower.includes('not-found') ||
      lower.includes('service_disabled') ||
      lower.includes('has not been used') ||
      lower.includes('failed-precondition') ||
      lower.includes('unimplemented') ||
      lower.includes('data access') ||
      lower.includes('mongodb')
    ) {
      return {
        status: 'db-pending',
        detail: 'Cloud database hanziflow-db requires Firestore Data Access and Realtime Updates enabled.',
      };
    }
    if (
      lower.includes('unavailable') ||
      lower.includes('network') ||
      lower.includes('offline') ||
      lower.includes('timeout') ||
      lower.includes('deadline')
    ) {
      return { status: 'offline', detail: 'Offline or slow connection. Progress is saved locally and retries automatically.' };
    }
    return { status: 'error', detail: msg.slice(0, 120) || 'Cloud sync paused.' };
  }

  function formatAuthError(err) {
    const code = (err && err.code) || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try signing in instead.';
      case 'auth/missing-email':
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters long.';
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-credential':
        return 'Incorrect email or password.';
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Sign-in window was closed before completing.';
      case 'auth/popup-blocked':
        return 'Browser blocked the sign-in popup. Please allow popups for this site.';
      case 'auth/unauthorized-domain':
        return 'This domain is not yet in Firebase Authorized Domains.';
      case 'auth/expired-action-code':
        return 'This reset link has expired. Request a fresh link below.';
      case 'auth/invalid-action-code':
        return 'This reset link is invalid or has already been used. Request a fresh link below.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error while reaching authentication server.';
      default:
        return (err && err.message) ? err.message.replace(/^Firebase:\s*/i, '') : 'Authentication failed.';
    }
  }

  function wordStatus(rec) {
    if (rec.box >= 4) return 'mastered';
    if (rec.box >= 2) return 'familiar';
    if (rec.box >= 1 || (rec.right + rec.wrong) > 0) return 'learning';
    return 'new';
  }

  function buildUserDoc(user, engineState, includeCreatedAt) {
    const t = todayStr();
    const fallbackName = user.email ? user.email.split('@')[0] : 'Learner';
    const badges = Array.isArray(engineState.badges)
      ? engineState.badges.map((b) => clampStr(b, 40)).filter(Boolean).slice(0, 20)
      : [];

    const payload = {
      displayName: clampStr(user.displayName || fallbackName, 80, 'Learner'),
      email: clampStr(user.email || '', 160, ''),
      script: engineState.script === 'trad' ? 'trad' : 'simp',
      dailyGoal: clampInt(engineState.dailyGoal, 5, 50, 12),
      xp: nonNegInt(engineState.xp),
      bestCombo: nonNegInt(engineState.bestCombo),
      bestBlitz: nonNegInt(engineState.bestBlitz),
      flowsDone: nonNegInt(engineState.flowsDone),
      labsDone: nonNegInt(engineState.labsDone),
      streakCount: nonNegInt(engineState.streak && engineState.streak.count),
      streakLastDate: clampStr((engineState.streak && engineState.streak.lastDate) || '', 16, ''),
      todayDate: clampStr((engineState.today && engineState.today.date) || t, 16, t),
      todayReviews: nonNegInt(engineState.today && engineState.today.reviews),
      todayXp: nonNegInt(engineState.today && engineState.today.xp),
      badges,
      updatedAt: sdk.fs.serverTimestamp(),
    };

    if (includeCreatedAt) {
      payload.uid = String(user.uid);
      payload.createdAt = sdk.fs.serverTimestamp();
    }
    return payload;
  }

  function buildWordProgressDoc(wordObj, rec) {
    const wordId = clampInt(wordObj && wordObj.id, 1, 846, 0);
    if (!wordId) return null;
    const ch = HF.engine.getChapterForRank(wordObj.rank || 1);
    const charsLen = [...String(wordObj.simp || '')].length || 1;
    let rawTones = (HF.tones && HF.tones.getTones(wordObj.pinyin || '', charsLen)) || [5];
    rawTones = rawTones.slice(0, 6).map((t) => clampInt(t, 1, 5, 5));
    if (!rawTones.length) rawTones = [5];

    const right = nonNegInt(rec && rec.right);
    const wrong = nonNegInt(rec && rec.wrong);
    const total = right + wrong;
    const accuracy = total > 0 ? Math.round((right / total) * 100) : 0;
    const box = clampInt(rec && rec.box, 0, 5, 0);

    return {
      wordId,
      rank: clampInt(wordObj.rank, 1, 1000, wordId),
      simp: clampStr(wordObj.simp, 16, '词'),
      topic: clampStr(wordObj.topic, 48, 'Core Grammar & Glue'),
      pos: clampStr(wordObj.pos, 40, 'word'),
      chapter: clampInt(ch && ch.id, 1, 9, 1),
      tones: rawTones,
      box,
      status: wordStatus({ box, right, wrong }),
      right,
      wrong,
      accuracy: clampNum(accuracy, 0, 100, 0),
      due: clampNum(rec && rec.due, 0, 8640000000000000, 0),
      lastSeen: clampNum(rec && rec.lastSeen, 0, 8640000000000000, 0),
      starred: Boolean(rec && rec.starred),
      updatedAt: sdk.fs.serverTimestamp(),
    };
  }

  function buildSessionDoc(s) {
    const mode = ['flow', 'blitz', 'lab', 'deck'].includes(s && s.mode) ? s.mode : 'flow';
    const d = isValidYmd(s && s.date) ? s.date : todayStr();
    return {
      mode,
      scope: clampStr((s && s.scope) || 'Mandarin practice', 64, 'Practice'),
      date: d,
      right: nonNegInt(s && s.right),
      wrong: nonNegInt(s && s.wrong),
      accuracy: clampNum(s && s.accuracy, 0, 100, 100),
      score: nonNegInt(s && s.score),
      maxCombo: nonNegInt(s && s.maxCombo),
      xp: nonNegInt(s && s.xp),
      durationSec: nonNegInt(s && s.durationSec),
      createdAt: sdk.fs.serverTimestamp(),
    };
  }

  async function ensureSdkLoaded() {
    if (sdk) return sdk;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${SDK_BASE}/firebase-app.js`),
      import(`${SDK_BASE}/firebase-auth.js`),
      import(`${SDK_BASE}/firebase-firestore.js`),
    ]);

    app = appMod.initializeApp(FIREBASE_CONFIG);
    auth = authMod.getAuth(app);
    try {
      db = fsMod.initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, DATABASE_ID);
    } catch (e) {
      db = fsMod.getFirestore(app, DATABASE_ID);
    }
    sdk = { app: appMod, auth: authMod, fs: fsMod };
    return sdk;
  }

  async function ensurePipelinesLoaded() {
    if (pipeSdk) return pipeSdk;
    pipeSdk = await import(`${SDK_BASE}/firebase-firestore-pipelines.js`);
    return pipeSdk;
  }

  function clearPendingQueues() {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    pendingWords.clear();
    pendingDaily.clear();
    pendingProfileState = null;
    pendingSessions.length = 0;
  }

  function bindLifecycleListeners() {
    if (lifecycleBound || typeof window === 'undefined') return;
    lifecycleBound = true;
    window.addEventListener('online', () => {
      if (!currentUser || !db || !sdk) return;
      if (syncStatus === 'offline' || syncStatus === 'error') {
        if (!userDocCreated) {
          runDbWrite(() => syncOnSignIn(currentUser));
        } else {
          scheduleFlush(true);
        }
      }
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') scheduleFlush(true);
      });
    }
    window.addEventListener('pagehide', () => scheduleFlush(true));
  }

  async function init(onHydrateCallback) {
    if (initPromise) return initPromise;
    bindLifecycleListeners();
    syncStatus = 'connecting';
    syncDetail = 'Connecting authentication service...';
    emitStatus();

    initPromise = (async () => {
      try {
        await ensureSdkLoaded();
        sdk.auth.onAuthStateChanged(auth, async (user) => {
          currentUser = user || null;
          userDocCreated = false;
          clearPendingQueues();

          if (!user) {
            signInSyncPromise = null;
            syncStatus = 'guest';
            syncDetail = 'Saved locally in this browser';
            emitStatus();
            if (typeof onHydrateCallback === 'function') onHydrateCallback(null, getStatusSnapshot());
            return;
          }

          syncStatus = 'syncing';
          syncDetail = 'Syncing study records...';
          emitStatus();

          const p = withTimeout(syncOnSignIn(user), 12000, 'Cloud sync timed out (offline)');
          signInSyncPromise = p;
          try {
            const merged = await p;
            if (currentUser !== user) return;
            syncStatus = 'synced';
            lastSyncedAt = Date.now();
            syncDetail = 'Cloud database hanziflow-db connected';
            emitStatus();
            if (typeof onHydrateCallback === 'function') onHydrateCallback(merged, getStatusSnapshot());
          } catch (err) {
            if (currentUser !== user) return;
            const classified = classifyDbError(err);
            syncStatus = classified.status;
            syncDetail = classified.detail;
            emitStatus();
            if (typeof onHydrateCallback === 'function') onHydrateCallback(null, getStatusSnapshot());
          } finally {
            if (signInSyncPromise === p) signInSyncPromise = null;
          }
        });
      } catch (err) {
        syncStatus = 'offline';
        syncDetail = 'Cloud SDK unreachable. Running offline.';
        emitStatus();
      }
    })();

    return initPromise;
  }

  function mergeTwoRecords(localRec, cloudRec) {
    const a = localRec || { box: 0, right: 0, wrong: 0, due: 0, lastSeen: 0, starred: false };
    const b = cloudRec || { box: 0, right: 0, wrong: 0, due: 0, lastSeen: 0, starred: false };
    const box = Math.max(a.box || 0, b.box || 0);
    const right = Math.max(a.right || 0, b.right || 0);
    const wrong = Math.max(a.wrong || 0, b.wrong || 0);
    const due = (a.lastSeen || 0) >= (b.lastSeen || 0) ? (a.due || b.due || 0) : (b.due || a.due || 0);
    return {
      box,
      right,
      wrong,
      due,
      lastSeen: Math.max(a.lastSeen || 0, b.lastSeen || 0),
      starred: Boolean(a.starred || b.starred),
      streak: a.streak || 0,
      bestStreak: a.bestStreak || 0,
      lastPromotedAt: a.lastPromotedAt || 0,
      history: Array.isArray(a.history) ? a.history : [],
    };
  }

  async function syncOnSignIn(user) {
    const uid = user.uid;
    const localState = HF.engine.getStateForCloud ? HF.engine.getStateForCloud(uid) : HF.engine.getState();
    const userRef = sdk.fs.doc(db, 'users', uid);

    const [userSnap, wordsSnap, dailySnap] = await Promise.all([
      sdk.fs.getDoc(userRef),
      sdk.fs.getDocs(sdk.fs.collection(db, 'users', uid, 'wordProgress')),
      sdk.fs.getDocs(sdk.fs.collection(db, 'users', uid, 'dailyStats')),
    ]);

    const cloudUser = userSnap.exists() ? userSnap.data() : null;
    userDocCreated = Boolean(cloudUser);

    const cloudWords = {};
    wordsSnap.forEach((d) => {
      const data = d.data();
      cloudWords[d.id] = {
        box: data.box || 0,
        right: data.right || 0,
        wrong: data.wrong || 0,
        due: data.due || 0,
        lastSeen: data.lastSeen || 0,
        starred: Boolean(data.starred),
      };
    });

    const cloudDaily = {};
    dailySnap.forEach((d) => {
      const data = d.data();
      cloudDaily[d.id] = {
        reviews: nonNegInt(data.reviews),
        right: nonNegInt(data.right),
        wrong: nonNegInt(data.wrong),
        xp: nonNegInt(data.xp),
        sessions: nonNegInt(data.sessions),
      };
    });

    // Merge profile stats cleanly
    const t = todayStr();
    const mergedBadges = Array.from(new Set([
      ...(Array.isArray(localState.badges) ? localState.badges : []),
      ...(cloudUser && Array.isArray(cloudUser.badges) ? cloudUser.badges : []),
    ])).slice(0, 20);

    let mergedStreak = localState.streak || { count: 0, lastDate: '' };
    if (cloudUser) {
      const cDate = cloudUser.streakLastDate || '';
      const lDate = mergedStreak.lastDate || '';
      if (cDate > lDate || (cDate === lDate && (cloudUser.streakCount || 0) > (mergedStreak.count || 0))) {
        mergedStreak = { count: cloudUser.streakCount || 0, lastDate: cDate };
      }
    }

    const mergedToday = {
      date: t,
      reviews: Math.max(
        (localState.today && localState.today.date === t) ? (localState.today.reviews || 0) : 0,
        (cloudUser && cloudUser.todayDate === t) ? (cloudUser.todayReviews || 0) : 0
      ),
      xp: Math.max(
        (localState.today && localState.today.date === t) ? (localState.today.xp || 0) : 0,
        (cloudUser && cloudUser.todayDate === t) ? (cloudUser.todayXp || 0) : 0
      ),
    };

    const mergedWords = {};
    const allWordIds = new Set([...Object.keys(localState.words || {}), ...Object.keys(cloudWords)]);
    const wordsToPush = [];

    allWordIds.forEach((wid) => {
      const l = localState.words && localState.words[wid];
      const c = cloudWords[wid];
      const m = mergeTwoRecords(l, c);
      mergedWords[wid] = m;
      if (!c || m.box > c.box || m.right > c.right || m.wrong > c.wrong || m.starred !== c.starred || m.lastSeen > c.lastSeen) {
        wordsToPush.push(wid);
      }
    });

    const localDaily = localState.dailyHistory || {};
    const mergedDaily = Object.assign({}, localDaily);
    Object.keys(cloudDaily).forEach((d) => {
      const ld = mergedDaily[d] || { reviews: 0, right: 0, wrong: 0, xp: 0, sessions: 0 };
      const cd = cloudDaily[d];
      mergedDaily[d] = {
        reviews: Math.max(ld.reviews, cd.reviews),
        right: Math.max(ld.right, cd.right),
        wrong: Math.max(ld.wrong, cd.wrong),
        xp: Math.max(ld.xp, cd.xp),
        sessions: Math.max(ld.sessions, cd.sessions),
      };
    });

    const mergedState = {
      script: cloudUser ? cloudUser.script : localState.script,
      showPinyin: localState.showPinyin !== false,
      dailyGoal: cloudUser ? cloudUser.dailyGoal : localState.dailyGoal,
      xp: Math.max(localState.xp || 0, (cloudUser && cloudUser.xp) || 0),
      bestCombo: Math.max(localState.bestCombo || 0, (cloudUser && cloudUser.bestCombo) || 0),
      bestBlitz: Math.max(localState.bestBlitz || 0, (cloudUser && cloudUser.bestBlitz) || 0),
      flowsDone: Math.max(localState.flowsDone || 0, (cloudUser && cloudUser.flowsDone) || 0),
      labsDone: Math.max(localState.labsDone || 0, (cloudUser && cloudUser.labsDone) || 0),
      streak: mergedStreak,
      today: mergedToday,
      badges: mergedBadges,
      words: mergedWords,
      dailyHistory: mergedDaily,
      toneDaily: localState.toneDaily || {},
      growthLog: localState.growthLog || [],
      recentSessions: localState.recentSessions || [],
    };

    // Push user doc
    if (!userDocCreated) {
      await sdk.fs.setDoc(userRef, buildUserDoc(user, mergedState, true));
      userDocCreated = true;
    } else {
      await sdk.fs.updateDoc(userRef, buildUserDoc(user, mergedState, false));
    }

    // Batch push wordProgress and missing dailyStats updates
    const ops = [];
    const vocabById = new Map((HF.VOCAB || []).map((w) => [String(w.id), w]));
    wordsToPush.forEach((wid) => {
      const wordObj = vocabById.get(String(wid));
      if (!wordObj) return;
      const payload = buildWordProgressDoc(wordObj, mergedWords[wid]);
      if (payload) {
        ops.push({ ref: sdk.fs.doc(db, 'users', uid, 'wordProgress', String(wid)), data: payload });
      }
    });

    Object.keys(mergedDaily).forEach((dateKey) => {
      if (!isValidYmd(dateKey)) return;
      const md = mergedDaily[dateKey];
      const cd = cloudDaily[dateKey];
      if (!cd || md.reviews > cd.reviews || md.xp > cd.xp || md.sessions > cd.sessions) {
        ops.push({
          ref: sdk.fs.doc(db, 'users', uid, 'dailyStats', dateKey),
          data: {
            date: dateKey,
            reviews: nonNegInt(md.reviews),
            right: nonNegInt(md.right),
            wrong: nonNegInt(md.wrong),
            xp: nonNegInt(md.xp),
            sessions: nonNegInt(md.sessions),
            updatedAt: sdk.fs.serverTimestamp(),
          },
        });
      }
    });

    for (let i = 0; i < ops.length; i += 350) {
      const batch = sdk.fs.writeBatch(db);
      const chunk = ops.slice(i, i + 350);
      chunk.forEach((op) => batch.set(op.ref, op.data));
      await batch.commit();
    }

    return mergedState;
  }

  async function runDbWrite(fn) {
    if (!currentUser || !db || !sdk) return false;
    try {
      syncStatus = 'syncing';
      emitStatus();
      await withTimeout(fn(), 12000, 'Cloud write timed out (offline)');
      syncStatus = 'synced';
      lastSyncedAt = Date.now();
      syncDetail = 'Synced to hanziflow-db';
      emitStatus();
      return true;
    } catch (err) {
      const classified = classifyDbError(err);
      syncStatus = classified.status;
      syncDetail = classified.detail;
      emitStatus();
      return false;
    }
  }

  function hasPendingWrites() {
    return pendingWords.size > 0 || pendingDaily.size > 0 || Boolean(pendingProfileState) || pendingSessions.length > 0;
  }

  function scheduleFlush(immediate = false) {
    if (!currentUser || !db || !sdk || !hasPendingWrites()) return;
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    if (immediate) {
      flushPendingWrites();
    } else {
      flushTimer = setTimeout(() => {
        flushTimer = null;
        flushPendingWrites();
      }, 600);
    }
  }

  async function flushPendingWrites() {
    if (flushInFlight) return flushInFlight;
    if (!currentUser || !db || !sdk || !hasPendingWrites()) return true;

    const user = currentUser;
    flushInFlight = (async () => {
      if (signInSyncPromise) {
        try { await signInSyncPromise; } catch (e) { /* proceed with safe userDoc check */ }
      }
      if (currentUser !== user || !hasPendingWrites()) return true;

      const wordsSnap = Array.from(pendingWords.entries());
      const dailySnap = Array.from(pendingDaily.entries());
      const profSnap = pendingProfileState;
      const sessSnap = pendingSessions.splice(0, pendingSessions.length);
      pendingWords.clear();
      pendingDaily.clear();
      pendingProfileState = null;

      const ok = await runDbWrite(async () => {
        const uid = user.uid;
        const ops = [];

        wordsSnap.forEach(([wid, item]) => {
          const payload = buildWordProgressDoc(item.wordObj, item.rec);
          if (payload) {
            ops.push({ type: 'set', ref: sdk.fs.doc(db, 'users', uid, 'wordProgress', String(wid)), data: payload });
          }
        });

        dailySnap.forEach(([dateKey, totals]) => {
          ops.push({
            type: 'set',
            ref: sdk.fs.doc(db, 'users', uid, 'dailyStats', dateKey),
            data: {
              date: dateKey,
              reviews: nonNegInt(totals.reviews),
              right: nonNegInt(totals.right),
              wrong: nonNegInt(totals.wrong),
              xp: nonNegInt(totals.xp),
              sessions: nonNegInt(totals.sessions),
              updatedAt: sdk.fs.serverTimestamp(),
            },
          });
        });

        sessSnap.forEach((s) => {
          ops.push({ type: 'set', ref: sdk.fs.doc(db, 'users', uid, 'sessions', s.id), data: s.payload });
        });

        if (profSnap) {
          const userRef = sdk.fs.doc(db, 'users', uid);
          if (!userDocCreated) {
            const snap = await sdk.fs.getDoc(userRef);
            userDocCreated = snap.exists();
          }
          ops.push({
            type: userDocCreated ? 'update' : 'set',
            ref: userRef,
            data: buildUserDoc(user, profSnap, !userDocCreated),
          });
        }

        for (let i = 0; i < ops.length; i += 350) {
          const batch = sdk.fs.writeBatch(db);
          ops.slice(i, i + 350).forEach((op) => {
            if (op.type === 'update') batch.update(op.ref, op.data);
            else batch.set(op.ref, op.data);
          });
          await batch.commit();
        }
        if (profSnap) userDocCreated = true;
      });

      if (!ok && currentUser === user) {
        // Re-queue failed writes without overwriting newer pending entries
        wordsSnap.forEach(([wid, item]) => { if (!pendingWords.has(wid)) pendingWords.set(wid, item); });
        dailySnap.forEach(([dk, totals]) => { if (!pendingDaily.has(dk)) pendingDaily.set(dk, totals); });
        if (profSnap && !pendingProfileState) pendingProfileState = profSnap;
        if (sessSnap.length) pendingSessions.unshift(...sessSnap);
      }
      return ok;
    })().finally(() => {
      flushInFlight = null;
      if (hasPendingWrites() && syncStatus === 'synced') scheduleFlush(false);
    });

    return flushInFlight;
  }

  function syncProfile(engineState) {
    if (!currentUser || !engineState) return;
    pendingProfileState = engineState;
    scheduleFlush(false);
  }

  function syncWord(wordObj, rec, engineState) {
    if (!currentUser || !wordObj) return;
    pendingWords.set(String(wordObj.id), { wordObj, rec });
    if (engineState) pendingProfileState = engineState;
    scheduleFlush(false);
  }

  function syncDailyStats(dateKey, dayTotals) {
    if (!currentUser || !isValidYmd(dateKey) || !dayTotals) return;
    pendingDaily.set(dateKey, dayTotals);
    scheduleFlush(false);
  }

  function logSession(sessionObj, engineState) {
    if (!currentUser) return;
    const payload = buildSessionDoc(sessionObj);
    const sid = `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    pendingSessions.push({ id: sid, payload });
    if (engineState) pendingProfileState = engineState;
    scheduleFlush(true);
  }

  async function fetchPipelineAnalytics() {
    if (!currentUser || !db || !sdk) {
      return null;
    }
    const pipe = await ensurePipelinesLoaded();
    if (!pipe) return null;

    const uid = currentUser.uid;
    const { execute, field, countAll, sum, average, and } = pipe;
    const wpPath = `users/${uid}/wordProgress`;
    const dailyPath = `users/${uid}/dailyStats`;
    const sessPath = `users/${uid}/sessions`;
    const now = Date.now();

    const overviewPipe = db.pipeline()
      .collection(wpPath)
      .aggregate(
        countAll().as('studied'),
        sum('right').as('totalRight'),
        sum('wrong').as('totalWrong'),
        average('accuracy').as('avgAccuracy'),
        field('status').equal('mastered').countIf().as('mastered'),
        field('status').equal('familiar').countIf().as('familiar'),
        field('status').equal('learning').countIf().as('learning'),
        field('starred').equal(true).countIf().as('starred')
      );

    const duePipe = db.pipeline()
      .collection(wpPath)
      .where(and(
        field('box').greaterThan(0),
        field('box').lessThan(5),
        field('due').greaterThan(0),
        field('due').lessThanOrEqual(now)
      ))
      .aggregate(countAll().as('due'));

    const topicPipe = db.pipeline()
      .collection(wpPath)
      .aggregate({
        groups: ['topic'],
        accumulators: [
          countAll().as('studied'),
          field('status').equal('mastered').countIf().as('mastered'),
          sum('right').as('right'),
          sum('wrong').as('wrong'),
          average('accuracy').as('avgAccuracy'),
        ],
      });

    const tonePipe = db.pipeline()
      .collection(wpPath)
      .unnest(field('tones').as('tone'))
      .aggregate({
        groups: ['tone'],
        accumulators: [
          countAll().as('words'),
          sum('right').as('right'),
          sum('wrong').as('wrong'),
        ],
      });

    const weakPipe = db.pipeline()
      .collection(wpPath)
      .where(field('wrong').greaterThan(0))
      .sort(field('accuracy').ascending(), field('wrong').descending())
      .limit(8);

    const dailyPipe = db.pipeline()
      .collection(dailyPath)
      .sort(field('date').descending())
      .limit(14);

    const sessionsPipe = db.pipeline()
      .collection(sessPath)
      .sort(field('createdAt').descending())
      .limit(10);

    const [ovSnap, dueSnap, topicSnap, toneSnap, weakSnap, dailySnap, sessSnap] = await Promise.all([
      execute(overviewPipe),
      execute(duePipe),
      execute(topicPipe),
      execute(tonePipe),
      execute(weakPipe),
      execute(dailyPipe),
      execute(sessionsPipe),
    ]);

    const ov = ovSnap.results[0] ? ovSnap.results[0].data() : {};
    const dueRes = dueSnap.results[0] ? dueSnap.results[0].data() : {};

    return {
      source: 'cloud-pipeline',
      overview: {
        studied: nonNegInt(ov.studied),
        mastered: nonNegInt(ov.mastered),
        familiar: nonNegInt(ov.familiar),
        learning: nonNegInt(ov.learning),
        starred: nonNegInt(ov.starred),
        totalRight: nonNegInt(ov.totalRight),
        totalWrong: nonNegInt(ov.totalWrong),
        avgAccuracy: Math.round(Number(ov.avgAccuracy) || 0),
        due: nonNegInt(dueRes.due),
      },
      topics: topicSnap.results.map((r) => r.data()),
      tones: toneSnap.results.map((r) => r.data()),
      weakWords: weakSnap.results.map((r) => r.data()),
      daily: dailySnap.results.map((r) => r.data()),
      sessions: sessSnap.results.map((r) => r.data()),
    };
  }

  async function signUpEmail(displayName, email, password) {
    await ensureSdkLoaded();
    try {
      const cred = await sdk.auth.createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = clampStr(displayName, 80);
      if (cleanName) {
        await sdk.auth.updateProfile(cred.user, { displayName: cleanName });
      }
      currentUser = cred.user;
      emitStatus();
      return { ok: true, user: cred.user };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function signInEmail(email, password) {
    await ensureSdkLoaded();
    try {
      const cred = await sdk.auth.signInWithEmailAndPassword(auth, email.trim(), password);
      currentUser = cred.user;
      emitStatus();
      return { ok: true, user: cred.user };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function signInGoogle() {
    await ensureSdkLoaded();
    try {
      const provider = new sdk.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await sdk.auth.signInWithPopup(auth, provider);
      currentUser = cred.user;
      emitStatus();
      return { ok: true, user: cred.user };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function resetPassword(email) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    try {
      await ensureSdkLoaded();
      const host = typeof window !== 'undefined' && window.location ? window.location.hostname : '';
      const actionSettings = /^(hanziflow-studio-ds26\.(web\.app|firebaseapp\.com)|localhost|127\.0\.0\.1)$/.test(host)
        ? { url: `${window.location.origin}/?auth=signin` }
        : null;
      if (actionSettings) {
        await sdk.auth.sendPasswordResetEmail(auth, cleanEmail, actionSettings);
      } else {
        await sdk.auth.sendPasswordResetEmail(auth, cleanEmail);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function verifyResetCode(oobCode) {
    const code = String(oobCode || '').trim();
    if (!code) {
      return { ok: false, error: 'This reset link is invalid or incomplete. Request a fresh link below.' };
    }
    try {
      await ensureSdkLoaded();
      const email = await sdk.auth.verifyPasswordResetCode(auth, code);
      return { ok: true, email: email || '' };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function confirmResetCode(oobCode, newPassword) {
    const code = String(oobCode || '').trim();
    const pass = String(newPassword || '');
    if (!code) {
      return { ok: false, error: 'This reset link is invalid or incomplete. Request a fresh link below.' };
    }
    if (pass.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    try {
      await ensureSdkLoaded();
      await sdk.auth.confirmPasswordReset(auth, code, pass);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function applyEmailActionCode(oobCode) {
    const code = String(oobCode || '').trim();
    if (!code) {
      return { ok: false, error: 'This link is invalid or incomplete.' };
    }
    try {
      await ensureSdkLoaded();
      await sdk.auth.applyActionCode(auth, code);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function signOutUser() {
    if (!sdk || !auth) return { ok: true };
    try {
      if (hasPendingWrites() && syncStatus === 'synced') {
        await withTimeout(flushPendingWrites(), 2500, 'Sign-out flush timeout').catch(() => {});
      }
      clearPendingQueues();
      await sdk.auth.signOut(auth);
      currentUser = null;
      userDocCreated = false;
      syncStatus = 'guest';
      syncDetail = 'Saved locally in this browser';
      emitStatus();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  HF.cloud = {
    DATABASE_ID,
    init,
    onStatusChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getStatus: getStatusSnapshot,
    isSignedIn: () => Boolean(currentUser),
    syncProfile,
    syncWord,
    syncDailyStats,
    logSession,
    forceSyncNow: async () => {
      if (!currentUser || !sdk || !db) return false;
      if (hasPendingWrites()) await flushPendingWrites();
      return runDbWrite(() => syncOnSignIn(currentUser));
    },
    fetchPipelineAnalytics,
    signUpEmail,
    signInEmail,
    signInGoogle,
    resetPassword,
    verifyResetCode,
    confirmResetCode,
    applyEmailActionCode,
    signOutUser,
  };
})(window.HF = window.HF || {});
