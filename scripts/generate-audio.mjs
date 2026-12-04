/* Official Neural TTS Static Audio Generator for HanziFlow 1000
 * Generates static MP3 clips + audio/manifest.json via Azure AI Speech or Google Cloud Text-to-Speech.
 * Resumable: skips existing clips > 256 bytes and saves manifest checkpoints every 100 clips.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'audio');
const MANIFEST_PATH = path.join(AUDIO_DIR, 'manifest.json');

const DEFAULTS = {
  azure: { voice: 'zh-CN-XiaoxiaoNeural', rate: '-5%' },
  google: { voice: 'cmn-CN-Wavenet-A', rate: 0.95 },
};

const EXTRA_SAMPLES = [
  '你好，今天学习中文。',
  '你好！今天我们来学习中文。',
  '你好，欢迎学习中文！',
];

function parseArgs(argv) {
  const args = {
    provider: '',
    scope: 'words-and-examples',
    voice: '',
    concurrency: 4,
    limit: 0,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--provider' && argv[i + 1]) args.provider = argv[++i].toLowerCase();
    else if (a === '--scope' && argv[i + 1]) args.scope = argv[++i].toLowerCase();
    else if (a === '--voice' && argv[i + 1]) args.voice = argv[++i];
    else if (a === '--concurrency' && argv[i + 1]) args.concurrency = Math.max(1, Math.min(8, Number(argv[++i]) || 4));
    else if (a === '--limit' && argv[i + 1]) args.limit = Math.max(0, Number(argv[++i]) || 0);
  }
  return args;
}

function loadVocab() {
  const dataPath = path.join(ROOT, 'js', 'data.js');
  const code = fs.readFileSync(dataPath, 'utf8');
  const sb = { window: {}, HF: {} };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(code, sb);
  return sb.HF.VOCAB || [];
}

function hashText(text) {
  return crypto.createHash('sha1').update(text, 'utf8').digest('hex').slice(0, 12);
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildClipPlan(vocab, scope) {
  const items = [];
  const seenText = new Set();

  const addItem = (kind, text, relPath) => {
    const clean = String(text || '').trim();
    if (!clean || seenText.has(clean)) return;
    seenText.add(clean);
    items.push({ kind, text: clean, relPath });
  };

  for (const w of vocab) {
    const rel = `w/${String(w.id).padStart(3, '0')}.mp3`;
    addItem('word', w.simp, rel);
  }

  for (const w of vocab) {
    for (const ex of (w.ex || [])) {
      if (ex && ex.zh) {
        addItem('example', ex.zh, `s/${hashText(ex.zh.trim())}.mp3`);
      }
    }
  }

  if (scope === 'all') {
    for (const w of vocab) {
      for (const u of (w.usage || [])) {
        if (u && u.p) {
          addItem('usage', u.p, `s/${hashText(u.p.trim())}.mp3`);
        }
      }
    }
  }

  for (const sample of EXTRA_SAMPLES) {
    addItem('sample', sample, `s/${hashText(sample.trim())}.mp3`);
  }

  return items;
}

async function synthAzure(text, voice, key, region) {
  const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const ssml = `<speak version='1.0' xml:lang='zh-CN'><voice name='${escapeXml(voice)}'><prosody rate='${DEFAULTS.azure.rate}'>${escapeXml(text)}</prosody></voice></speak>`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'HanziFlow1000-Generator',
    },
    body: ssml,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`Azure TTS HTTP ${res.status}: ${errText.slice(0, 180)}`);
    err.status = res.status;
    throw err;
  }
  return Buffer.from(await res.arrayBuffer());
}

async function synthGoogle(text, voice, apiKey) {
  const endpoint = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`;
  const langMatch = voice.match(/^([a-z]{2,3}-[A-Z]{2})/);
  const languageCode = langMatch ? langMatch[1] : 'cmn-CN';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode, name: voice },
      audioConfig: { audioEncoding: 'MP3', speakingRate: DEFAULTS.google.rate },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`Google TTS HTTP ${res.status}: ${errText.slice(0, 180)}`);
    err.status = res.status;
    throw err;
  }
  const payload = await res.json();
  if (!payload.audioContent) throw new Error('Google TTS returned empty audioContent');
  return Buffer.from(payload.audioContent, 'base64');
}

async function withRetry(fn) {
  const delays = [1000, 2000, 4000, 8000];
  let lastErr;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const retryable = err.status === 429 || (err.status >= 500 && err.status < 600) || !err.status;
      if (!retryable || attempt === delays.length) throw err;
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
  throw lastErr;
}

function writeManifest(provider, voice, clipsObj) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const out = {
    version: 1,
    provider,
    voice,
    generatedAt: new Date().toISOString(),
    count: Object.keys(clipsObj).length,
    clips: clipsObj,
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(out, null, 2));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const vocab = loadVocab();
  const plan = buildClipPlan(vocab, args.scope);
  const sliced = args.limit > 0 ? plan.slice(0, args.limit) : plan;

  const counts = { word: 0, example: 0, usage: 0, sample: 0, totalChars: 0 };
  for (const item of sliced) {
    counts[item.kind] = (counts[item.kind] || 0) + 1;
    counts.totalChars += [...item.text].length;
  }

  if (args.dryRun) {
    const estMbLow = ((sliced.length * 1.4 * 48) / 8 / 1024).toFixed(1);
    const estMbHigh = ((sliced.length * 2.2 * 48) / 8 / 1024).toFixed(1);
    console.log(JSON.stringify({
      dryRun: true,
      scope: args.scope,
      totalClips: sliced.length,
      breakdown: counts,
      estimatedSizeMB: `${estMbLow}-${estMbHigh} MB (48 kbps mono MP3)`,
      sampleClips: [sliced[0], sliced.find((x) => x.kind === 'example'), sliced[sliced.length - 1]],
    }, null, 2));
    return;
  }

  if (args.provider !== 'azure' && args.provider !== 'google') {
    console.error('Usage: node scripts/generate-audio.mjs --provider <azure|google> [--scope words-and-examples|all] [--voice <name>] [--concurrency 4] [--limit N] [--dry-run]');
    process.exit(1);
  }

  const voice = args.voice || DEFAULTS[args.provider].voice;
  const azKey = process.env.AZURE_SPEECH_KEY || '';
  const azRegion = process.env.AZURE_SPEECH_REGION || '';
  const ggKey = process.env.GOOGLE_TTS_API_KEY || '';

  if (args.provider === 'azure' && (!azKey || !azRegion)) {
    console.error('Missing AZURE_SPEECH_KEY or AZURE_SPEECH_REGION environment variables.');
    process.exit(1);
  }
  if (args.provider === 'google' && !ggKey) {
    console.error('Missing GOOGLE_TTS_API_KEY environment variable.');
    process.exit(1);
  }

  fs.mkdirSync(path.join(AUDIO_DIR, 'w'), { recursive: true });
  fs.mkdirSync(path.join(AUDIO_DIR, 's'), { recursive: true });

  const clipsObj = {};
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      if (prev && prev.clips) Object.assign(clipsObj, prev.clips);
    } catch (e) { /* start fresh */ }
  }

  let done = 0;
  let skipped = 0;
  let generated = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < sliced.length) {
      const idx = cursor++;
      const item = sliced[idx];
      const absPath = path.join(AUDIO_DIR, item.relPath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });

      if (fs.existsSync(absPath) && fs.statSync(absPath).size > 256) {
        clipsObj[item.text] = item.relPath;
        skipped++;
        done++;
      } else {
        const buf = await withRetry(() =>
          args.provider === 'azure'
            ? synthAzure(item.text, voice, azKey, azRegion)
            : synthGoogle(item.text, voice, ggKey)
        );
        fs.writeFileSync(absPath, buf);
        clipsObj[item.text] = item.relPath;
        generated++;
        done++;
      }

      if (done % 100 === 0) {
        writeManifest(args.provider, voice, clipsObj);
        console.log(`Progress: ${done}/${sliced.length} (generated: ${generated}, skipped existing: ${skipped})`);
      }
    }
  }

  await Promise.all(Array.from({ length: args.concurrency }, () => worker()));
  writeManifest(args.provider, voice, clipsObj);
  console.log(`Complete: ${done}/${sliced.length} clips saved (${generated} newly synthesized, ${skipped} resumed). Manifest: ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
