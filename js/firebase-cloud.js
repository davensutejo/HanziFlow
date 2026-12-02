/* HanziFlow 1000 — Firebase Authentication & Firestore Enterprise Cloud Sync + Pipelines Analytics */
(function (HF) {
  'use strict';

  const FIREBASE_CONFIG = {
    projectId: 'boya-chinese-tones-ds26',
    appId: '1:693781446139:web:925ce41327996e2b621f5e',
    storageBucket: 'boya-chinese-tones-ds26.firebasestorage.app',
    apiKey: 'AIzaSyB_EZozAXJE9BvuKp2YJ_il--_NdFuouKw',
    authDomain: (typeof window !== 'undefined' && window.location && /^(hanziflow-1000|boya-chinese-tones-ds26)\.(web\.app|firebaseapp\.com)$/.test(window.location.hostname))
      ? window.location.hostname
      : 'boya-chinese-tones-ds26.firebaseapp.com',
    messagingSenderId: '693781446139',
  };

  const DATABASE_ID = 'hanziflow';
  const SDK_BASE = 'https://www.gstatic.com/firebasejs/13.4.0';

  let sdk = null;
  let app = null;
  let auth = null;
  let db = null;
  let initPromise = null;
  let currentUser = null;
  let userDocCreated = false;
  let syncStatus = 'guest'; // guest | connecting | syncing | synced | db-pending | offline | error
  let syncDetail = '';
  let lastSyncedAt = 0;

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

  function classifyDbError(err) {
    const msg = String((err && (err.message || err.code)) || '');
    if (
      msg.includes('permission-denied') ||
      msg.includes('NOT_FOUND') ||
      msg.includes('not-found') ||
      msg.includes('SERVICE_DISABLED') ||
      msg.includes('has not been used') ||
      msg.includes('failed-precondition')
    ) {
      return {
        status: 'db-pending',
        detail: 'Signed in. Enable Firestore Enterprise database hanziflow on Firebase Console to sync across devices.',
      };
    }
    if (msg.includes('unavailable') || msg.includes('network') || msg.includes('offline')) {
      return { status: 'offline', detail: 'Offline mode. Local changes will sync when reconnected.' };
    }
    return { status: 'error', detail: msg.slice(0, 120) || 'Cloud sync paused.' };
  }

  function formatAuthError(err) {
    const code = (err && err.code) || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try signing in instead.';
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
    const [appMod, authMod, fsMod, pipeMod] = await Promise.all([
      import(`${SDK_BASE}/firebase-app.js`),
      import(`${SDK_BASE}/firebase-auth.js`),
      import(`${SDK_BASE}/firebase-firestore.js`),
      import(`${SDK_BASE}/firebase-firestore-pipelines.js`),
    ]);

    app = appMod.initializeApp(FIREBASE_CONFIG);
    auth = authMod.getAuth(app);
    db = fsMod.getFirestore(app, DATABASE_ID);
    sdk = { app: appMod, auth: authMod, fs: fsMod, pipe: pipeMod };
    return sdk;
  }

  async function init(onHydrateCallback) {
    if (initPromise) return initPromise;
    syncStatus = 'connecting';
    syncDetail = 'Connecting authentication service...';
    emitStatus();

    initPromise = (async () => {
      try {
        await ensureSdkLoaded();
        sdk.auth.onAuthStateChanged(auth, async (user) => {
          currentUser = user || null;
          userDocCreated = false;

          if (!user) {
            syncStatus = 'guest';
            syncDetail = 'Saved locally in this browser';
            emitStatus();
            if (typeof onHydrateCallback === 'function') onHydrateCallback(null, getStatusSnapshot());
            return;
          }

          syncStatus = 'syncing';
          syncDetail = 'Syncing study records...';
          emitStatus();

          try {
            const merged = await syncOnSignIn(user);
            syncStatus = 'synced';
            lastSyncedAt = Date.now();
            syncDetail = 'Cloud database hanziflow connected';
            emitStatus();
            if (typeof onHydrateCallback === 'function') onHydrateCallback(merged, getStatusSnapshot());
          } catch (err) {
            const classified = classifyDbError(err);
            syncStatus = classified.status;
            syncDetail = classified.detail;
            emitStatus();
            if (typeof onHydrateCallback === 'function') onHydrateCallback(null, getStatusSnapshot());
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
    };
  }

  async function syncOnSignIn(user) {
    const uid = user.uid;
    const localState = HF.engine.getStateForCloud ? HF.engine.getStateForCloud() : HF.engine.getState();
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
      await fn();
      syncStatus = 'synced';
      lastSyncedAt = Date.now();
      syncDetail = 'Synced to hanziflow';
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

  function syncProfile(engineState) {
    if (!currentUser) return;
    runDbWrite(async () => {
      const userRef = sdk.fs.doc(db, 'users', currentUser.uid);
      if (!userDocCreated) {
        const snap = await sdk.fs.getDoc(userRef);
        userDocCreated = snap.exists();
      }
      if (!userDocCreated) {
        await sdk.fs.setDoc(userRef, buildUserDoc(currentUser, engineState, true));
        userDocCreated = true;
      } else {
        await sdk.fs.updateDoc(userRef, buildUserDoc(currentUser, engineState, false));
      }
    });
  }

  function syncWord(wordObj, rec, engineState) {
    if (!currentUser || !wordObj) return;
    const payload = buildWordProgressDoc(wordObj, rec);
    if (!payload) return;
    runDbWrite(async () => {
      const wRef = sdk.fs.doc(db, 'users', currentUser.uid, 'wordProgress', String(wordObj.id));
      await sdk.fs.setDoc(wRef, payload);
      if (engineState) {
        const userRef = sdk.fs.doc(db, 'users', currentUser.uid);
        if (!userDocCreated) {
          await sdk.fs.setDoc(userRef, buildUserDoc(currentUser, engineState, true));
          userDocCreated = true;
        } else {
          await sdk.fs.updateDoc(userRef, buildUserDoc(currentUser, engineState, false));
        }
      }
    });
  }

  function syncDailyStats(dateKey, dayTotals) {
    if (!currentUser || !isValidYmd(dateKey)) return;
    runDbWrite(async () => {
      const dRef = sdk.fs.doc(db, 'users', currentUser.uid, 'dailyStats', dateKey);
      await sdk.fs.setDoc(dRef, {
        date: dateKey,
        reviews: nonNegInt(dayTotals.reviews),
        right: nonNegInt(dayTotals.right),
        wrong: nonNegInt(dayTotals.wrong),
        xp: nonNegInt(dayTotals.xp),
        sessions: nonNegInt(dayTotals.sessions),
        updatedAt: sdk.fs.serverTimestamp(),
      });
    });
  }

  function logSession(sessionObj, engineState) {
    if (!currentUser) return;
    const payload = buildSessionDoc(sessionObj);
    runDbWrite(async () => {
      const sid = `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await sdk.fs.setDoc(sdk.fs.doc(db, 'users', currentUser.uid, 'sessions', sid), payload);
      if (engineState) {
        const userRef = sdk.fs.doc(db, 'users', currentUser.uid);
        if (userDocCreated) {
          await sdk.fs.updateDoc(userRef, buildUserDoc(currentUser, engineState, false));
        }
      }
    });
  }

  async function fetchPipelineAnalytics() {
    if (!currentUser || !db || !sdk || !sdk.pipe) {
      return null;
    }

    const uid = currentUser.uid;
    const { execute, field, countAll, sum, average, and } = sdk.pipe;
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
    await ensureSdkLoaded();
    try {
      await sdk.auth.sendPasswordResetEmail(auth, email.trim());
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function signOutUser() {
    if (!sdk || !auth) return { ok: true };
    try {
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
      return runDbWrite(() => syncOnSignIn(currentUser));
    },
    fetchPipelineAnalytics,
    signUpEmail,
    signInEmail,
    signInGoogle,
    resetPassword,
    signOutUser,
  };
})(window.HF = window.HF || {});
