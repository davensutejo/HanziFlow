/* Mandarin Pinyin Tone Parser, Colorizer & Animated SVG Pitch Contour Renderer */
(function (HF) {
  'use strict';

  const TONE_MAP = {
    'ā': 1, 'ē': 1, 'ī': 1, 'ō': 1, 'ū': 1, 'ǖ': 1,
    'á': 2, 'é': 2, 'í': 2, 'ó': 2, 'ú': 2, 'ǘ': 2,
    'ǎ': 3, 'ě': 3, 'ǐ': 3, 'ǒ': 3, 'ǔ': 3, 'ǚ': 3,
    'à': 4, 'è': 4, 'ì': 4, 'ò': 4, 'ù': 4, 'ǜ': 4,
  };

  const TONE_META = {
    1: { name: '1st (High Flat)', short: 'T1 ˉ', color: 'var(--tone-1)', desc: 'High & steady (55)' },
    2: { name: '2nd (Rising)', short: 'T2 ˊ', color: 'var(--tone-2)', desc: 'Rising like asking "what?" (35)' },
    3: { name: '3rd (Dipping)', short: 'T3 ˇ', color: 'var(--tone-3)', desc: 'Low dip & rise (214)' },
    4: { name: '4th (Falling)', short: 'T4 ˋ', color: 'var(--tone-4)', desc: 'Crisp drop (51)' },
    5: { name: 'Neutral (Light)', short: 'T5 ·', color: 'var(--tone-5)', desc: 'Short & unstressed' },
  };

  const STRIP_MAP = {
    'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
    'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
    'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
    'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
    'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
    'ǖ': 'ü', 'ǘ': 'ü', 'ǚ': 'ü', 'ǜ': 'ü',
  };

  const INITIALS = [
    'zh', 'ch', 'sh',
    'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
    'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w',
  ];

  const FINALS = [
    'iang', 'iong', 'uang', 'ueng', 'üan',
    'ian', 'iao', 'ing', 'ong', 'uai', 'uan', 'ang', 'eng', 'üe', 'ün',
    'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ia', 'ie', 'iu', 'ua', 'uo', 'ui', 'ue', 'un', 'in', 'er',
    'a', 'o', 'e', 'i', 'u', 'ü',
  ];

  function stripTones(pinyin) {
    return String(pinyin || '')
      .toLowerCase()
      .replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g, (ch) => (ch === 'ü' || ch === 'ǖ' || ch === 'ǘ' || ch === 'ǚ' || ch === 'ǜ' ? 'v' : (STRIP_MAP[ch] || ch)))
      .replace(/[^a-z0-9\s]/g, '');
  }

  function toPlainKeepUmlaut(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, (ch) => STRIP_MAP[ch] || ch);
  }

  function matchSyllablesExact(orig, plain, start, targetCount) {
    if (start === plain.length) return [];
    const candidates = [];

    // Try matching initial (optional) + final
    const initOpts = [''];
    for (const ini of INITIALS) {
      if (plain.startsWith(ini, start)) initOpts.push(ini);
    }

    for (const ini of initOpts) {
      const fStart = start + ini.length;
      for (const fin of FINALS) {
        if (plain.startsWith(fin, fStart)) {
          const end = fStart + fin.length;
          // Ensure a valid syllable has at most 1 tone-marked vowel
          const sliceOrig = orig.slice(start, end);
          let marks = 0;
          for (const ch of sliceOrig.toLowerCase()) if (TONE_MAP[ch]) marks++;
          if (marks > 1) continue;

          // Disallow invalid split where consonant before vowel is swallowed without vowel (handled by DP)
          const rest = matchSyllablesExact(orig, plain, end, targetCount ? targetCount - 1 : 0);
          if (rest !== null) {
            candidates.push([sliceOrig, ...rest]);
          }
        }
      }
    }

    if (!candidates.length) return null;
    if (targetCount) {
      const exact = candidates.find((c) => c.length === targetCount);
      if (exact) return exact;
    }
    // Prefer fewest syllables (longest valid greedy match, e.g. 'xian' over 'xi'+'an') unless split by apostrophe
    candidates.sort((a, b) => a.length - b.length);
    return candidates[0];
  }

  // Split multi-syllable pinyin into syllables preserving tone marks
  function splitSyllables(pinyin, expectedCount = 0) {
    const clean = String(pinyin || '').trim();
    if (!clean) return [];
    const rawParts = clean.split(/[\s'’/-]+/).filter(Boolean);
    const out = [];

    rawParts.forEach((part, idx) => {
      const plain = toPlainKeepUmlaut(part);
      const remTarget = expectedCount && rawParts.length === 1 ? expectedCount : 0;
      const parsed = matchSyllablesExact(part, plain, 0, remTarget);
      if (parsed && parsed.length) {
        out.push(...parsed);
      } else {
        out.push(part);
      }
    });
    return out;
  }

  function detectTone(syllable) {
    const lower = String(syllable || '').toLowerCase();
    for (const ch of lower) {
      if (TONE_MAP[ch]) return TONE_MAP[ch];
    }
    return 5;
  }

  function getTones(pinyin, expectedCount) {
    const syls = splitSyllables(pinyin, expectedCount || 0);
    let tones = syls.map(detectTone);
    if (expectedCount && tones.length !== expectedCount) {
      // Fallback: extract tone marks in order if syllable boundary differed
      const extracted = [];
      for (const ch of String(pinyin || '').toLowerCase()) {
        if (TONE_MAP[ch]) extracted.push(TONE_MAP[ch]);
      }
      if (extracted.length === expectedCount) return extracted;
      while (tones.length < expectedCount) tones.push(5);
      if (tones.length > expectedCount) tones = tones.slice(0, expectedCount);
    }
    return tones;
  }

  function formatColoredPinyin(pinyin, hanziLen) {
    const syls = splitSyllables(pinyin, hanziLen || 0);
    if (!syls.length) return '';
    return syls
      .map((s) => {
        const t = detectTone(s);
        return `<span class="tone-${t}" style="font-weight:600">${escapeHtml(s)}</span>`;
      })
      .join(' ');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /**
   * Generates an animated multi-syllable SVG Tone Contour graphic (pitch levels 1..5).
   */
  function renderToneContourSVG(pinyin, hanzi, animateKey = '') {
    const tones = getTones(pinyin, hanzi ? [...hanzi].length : 0);
    const colW = 54;
    const padX = 12;
    const width = Math.max(88, tones.length * colW + padX * 2);
    const height = 54;

    const guides = [10, 20, 30, 40, 48]
      .map((y) => `<line x1="6" y1="${y}" x2="${width - 6}" y2="${y}" stroke="rgba(148,163,184,0.14)" stroke-width="1" />`)
      .join('');

    const paths = tones.map((t, i) => {
      const x0 = padX + i * colW + 4;
      const x1 = x0 + colW - 14;
      const xm = (x0 + x1) / 2;
      const color = TONE_META[t].color;
      let d = '';
      if (t === 1) d = `M ${x0} 12 L ${x1} 12`;
      else if (t === 2) d = `M ${x0} 32 Q ${xm} 25 ${x1} 12`;
      else if (t === 3) d = `M ${x0} 32 Q ${xm} 50 ${x1} 20`;
      else if (t === 4) d = `M ${x0} 11 Q ${xm} 24 ${x1} 45`;
      else d = `M ${xm - 3} 28 A 3 3 0 1 0 ${xm + 3} 28 A 3 3 0 1 0 ${xm - 3} 28`;

      const delay = (i * 0.14).toFixed(2);
      return `
        <path
          d="${d}"
          fill="${t === 5 ? color : 'none'}"
          stroke="${color}"
          stroke-width="${t === 5 ? 2 : 3.5}"
          stroke-linecap="round"
          class="tone-path"
          style="animation-delay: ${delay}s"
        />
        <text x="${xm}" y="${height - 1}" text-anchor="middle" fill="${color}" font-size="9.5" font-weight="700" font-family="var(--font-outlier)">T${t}</text>
      `;
    }).join('');

    return `<svg data-anim="${escapeHtml(String(animateKey))}" viewBox="0 0 ${width} ${height}" style="height:3rem;width:auto;overflow:visible" aria-hidden="true">${guides}${paths}</svg>`;
  }

  HF.tones = {
    TONE_META,
    stripTones,
    splitSyllables,
    detectTone,
    getTones,
    formatColoredPinyin,
    renderToneContourSVG,
    escapeHtml,
  };
})(window.HF = window.HF || {});
