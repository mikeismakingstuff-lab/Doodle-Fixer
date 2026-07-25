/**
 * AI pipeline: vision → confidence check → story → scene illustrations.
 *
 * Images    — Pollinations.ai image API  (free, no key, FLUX quality)
 * Text/Vision — Pollinations.ai text API (free, no key, vision-capable)
 *               Used when HF_API_KEY is absent. Random seed every call.
 * Story/vision  — HuggingFace Inference API (HF_API_KEY env var, optional)
 *
 * "10-second story" target: 6 scenes × ~8-word sentences ≈ 48 words ≈ 12 s TTS.
 */

const HF_BASE          = 'https://api-inference.huggingface.co';
const POLLINATIONS_TEXT = 'https://text.pollinations.ai';
const POLLINATIONS_IMG  = 'https://image.pollinations.ai/prompt';

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomSeed(): number {
  return Math.floor(Math.random() * 999_999_999);
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface StoryScene {
  sentence: string;
  setting:  string;
}

export interface StoryBeats {
  storyText: string;
  scenes:    StoryScene[];
}

export interface ConfidenceResult {
  confident:  boolean;
  question:   string;
  candidates: string[];
  rawScores:  number[];
}

// ── Pollinations text / vision helper ─────────────────────────────────────────

type PollinationsMessage = {
  role:    string;
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
};

async function pollinationsChat(
  messages: PollinationsMessage[],
  seed: number,
): Promise<string> {
  const res = await fetch(`${POLLINATIONS_TEXT}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      model:   'openai',   // vision-capable model on Pollinations
      seed,
      private: true,       // don't show in public feed
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`Pollinations text API: HTTP ${res.status}`);
  return res.text();
}

// ── Combined vision + story via Pollinations (no HF key required) ─────────────

const STORY_SCHEMA = `{
  "characterSheet": "one-sentence description of what you see",
  "storyText": "all 6 sentences joined into one paragraph",
  "scenes": [
    { "sentence": "Scene 1 sentence.", "setting": "3-5 word place" },
    { "sentence": "Scene 2 sentence.", "setting": "3-5 word place" },
    { "sentence": "Scene 3 sentence.", "setting": "3-5 word place" },
    { "sentence": "Scene 4 sentence.", "setting": "3-5 word place" },
    { "sentence": "Scene 5 sentence.", "setting": "3-5 word place" },
    { "sentence": "Scene 6 sentence.", "setting": "3-5 word place" }
  ]
}`;

export async function generateStoryFromImage(
  base64Image: string,
): Promise<{ characterSheet: string } & StoryBeats> {
  const seed = randomSeed();

  const promptText =
    `You are a creative storyteller for children aged 4–8. ` +
    `Look carefully at this child's drawing and write a whimsical story ABOUT EXACTLY WHAT YOU SEE.\n\n` +
    `Rules:\n` +
    `• Study the drawing — identify the main character/creature/object.\n` +
    `• Every scene sentence must be SHORT: 6–10 words maximum.\n` +
    `• Be imaginative and surprising — no generic "once upon a time" openings.\n` +
    `• The setting for each scene should be vivid but brief (3–5 words).\n` +
    `• Return ONLY valid JSON, no markdown fences, no commentary:\n\n` +
    STORY_SCHEMA;

  try {
    const text = await pollinationsChat(
      [
        {
          role: 'user',
          content: [
            { type: 'text', text: promptText },
            { type: 'image_url', image_url: { url: base64Image } },
          ],
        },
      ],
      seed,
    );

    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]) as Partial<{
        characterSheet: string;
        storyText:      string;
        scenes:         StoryScene[];
      }>;
      if (parsed.scenes && parsed.scenes.length > 0) {
        const scenes = parsed.scenes.slice(0, 6);
        return {
          characterSheet: parsed.characterSheet ?? "child's drawing character",
          storyText:      parsed.storyText ?? scenes.map((s) => s.sentence).join(' '),
          scenes,
        };
      }
    }
  } catch (e) {
    console.warn('[Story] Pollinations vision+story failed:', e);
  }

  // Last-resort: randomised template (no API at all)
  return randomTemplateStory();
}

// ── Character Vision (BLIP captioning) — HF only ─────────────────────────────

export async function getCharacterSheet(base64Image: string): Promise<string> {
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
  const hfKey = process.env['HF_API_KEY'];

  if (hfKey) {
    try {
      const buffer = Buffer.from(base64Data, 'base64');
      const res = await fetch(
        `${HF_BASE}/models/Salesforce/blip-image-captioning-large`,
        {
          method:  'POST',
          headers: {
            Authorization:    `Bearer ${hfKey}`,
            'Content-Type':   'application/octet-stream',
            'X-Wait-For-Model': 'true',
          },
          body:   buffer,
          signal: AbortSignal.timeout(25_000),
        },
      );
      if (res.ok) {
        const result = (await res.json()) as Array<{ generated_text?: string }>;
        const text = result?.[0]?.generated_text;
        if (text) {
          return `${text}, hand-drawn crayon character on white paper, child's artwork`;
        }
      }
    } catch {
      // fall through
    }
  }

  return "A charming hand-drawn character with colorful crayon details, children's artwork style";
}

// ── Confidence Check (BLIP-VQA) — HF only ────────────────────────────────────

const ANIMAL_TERMS = new Set([
  'dog','cat','horse','bird','rabbit','fish','bear','lion','tiger',
  'elephant','pig','cow','sheep','goat','duck','frog','snake','turtle',
  'mouse','rat','chicken','owl','fox','wolf','deer','monkey','giraffe',
  'zebra','penguin','parrot','hamster','guinea','bunny','pony','donkey',
]);

export async function analyzeImageConfidence(
  base64Image: string,
): Promise<ConfidenceResult> {
  const hfKey = process.env['HF_API_KEY'];
  if (!hfKey) return { confident: true, question: '', candidates: [], rawScores: [] };

  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');

  try {
    const res = await fetch(`${HF_BASE}/models/Salesforce/blip-vqa-base`, {
      method:  'POST',
      headers: {
        Authorization:    `Bearer ${hfKey}`,
        'Content-Type':   'application/json',
        'X-Wait-For-Model': 'true',
      },
      body:   JSON.stringify({
        inputs: {
          question: 'What is the main character or creature in this picture?',
          image:    base64Data,
        },
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!res.ok) return { confident: true, question: '', candidates: [], rawScores: [] };

    const data = (await res.json()) as Array<{ score: number; answer: string }>;
    if (!Array.isArray(data) || data.length === 0)
      return { confident: true, question: '', candidates: [], rawScores: [] };

    const topScore = data[0]?.score ?? 1;
    if (topScore >= 0.4) return { confident: true, question: '', candidates: [], rawScores: [] };

    const top4      = data.slice(0, 4);
    const candidates = top4.map((d) => capitalize(d.answer));
    const rawScores  = top4.map((d) => d.score);

    const isAnimalContext = candidates.some((c) => ANIMAL_TERMS.has(c.toLowerCase()));
    const subjectWord     = isAnimalContext ? 'animal' : 'character or creature';

    return {
      confident: false,
      question:  `What kind of ${subjectWord} is in your drawing?`,
      candidates,
      rawScores,
    };
  } catch {
    return { confident: true, question: '', candidates: [], rawScores: [] };
  }
}

// ── Story Generation (Mistral-7B via HF) ─────────────────────────────────────

function buildStoryPrompt(characterSheet: string): string {
  return (
    `You are a creative storyteller for children aged 4–8.\n` +
    `A child drew this character: "${characterSheet}"\n\n` +
    `Write a SHORT whimsical story split into exactly 6 sentences.\n` +
    `Each sentence must be 6–10 words — short enough to narrate in 10 seconds total.\n` +
    `Be surprising and imaginative. Avoid generic openings like "Once upon a time".\n` +
    `For each sentence give a vivid 3–5-word setting description.\n\n` +
    `Return ONLY valid JSON (no commentary):\n` +
    STORY_SCHEMA
  );
}

function normalizeScenes(result: Partial<StoryBeats>): StoryBeats {
  const scenes: StoryScene[] = result.scenes ?? [];
  const last = scenes[scenes.length - 1] ?? {
    sentence: 'Home at last, full of wonder.',
    setting:  'cosy home, warm light',
  };
  while (scenes.length < 6) scenes.push(last);
  return {
    storyText: result.storyText ?? scenes.map((s) => s.sentence).join(' '),
    scenes:    scenes.slice(0, 6),
  };
}

export async function generateStoryBeats(characterSheet: string): Promise<StoryBeats> {
  const hfKey = process.env['HF_API_KEY'];

  if (hfKey) {
    try {
      const res = await fetch(
        `${HF_BASE}/models/mistralai/Mistral-7B-Instruct-v0.2`,
        {
          method:  'POST',
          headers: {
            Authorization:    `Bearer ${hfKey}`,
            'Content-Type':   'application/json',
            'X-Wait-For-Model': 'true',
          },
          body: JSON.stringify({
            inputs:     `<s>[INST] ${buildStoryPrompt(characterSheet)} [/INST]`,
            parameters: {
              max_new_tokens: 500,
              temperature:    0.9,
              seed:           randomSeed(),   // different story every call
              return_full_text: false,
            },
          }),
          signal: AbortSignal.timeout(50_000),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as Array<{ generated_text?: string }>;
        const text  = data?.[0]?.generated_text ?? '';
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          try {
            const parsed = JSON.parse(match[0]) as Partial<StoryBeats>;
            if (parsed.scenes && parsed.scenes.length > 0) return normalizeScenes(parsed);
          } catch { /* bad JSON — fall through */ }
        }
      }
    } catch { /* fall through */ }
  }

  // No HF key — use Pollinations text API with character sheet (no vision needed here)
  const seed = randomSeed();
  try {
    const text = await pollinationsChat(
      [{ role: 'user', content: buildStoryPrompt(characterSheet) }],
      seed,
    );
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]) as Partial<StoryBeats>;
      if (parsed.scenes && parsed.scenes.length > 0) return normalizeScenes(parsed);
    }
  } catch (e) {
    console.warn('[Story] Pollinations text fallback failed:', e);
  }

  return randomTemplateStory();
}

// ── Randomised last-resort template ──────────────────────────────────────────
// Used only when all network calls fail. Each call picks random elements
// so at least the story varies between sessions.

const RANDOM_OPENERS = [
  'zoomed into the clouds.',
  'discovered a tiny door.',
  'tumbled into a rainbow.',
  'found a glowing map.',
  'heard a magical whistle.',
  'landed on a star.',
];
const RANDOM_MIDDLES = [
  'A friendly dragon waved hello.',
  'A giant cake blocked the path.',
  'The moon offered a trampoline.',
  'An octopus handed over a key.',
  'Singing fish lit the way.',
  'A cloud shaped like a hat smiled.',
];
const RANDOM_SETTINGS = [
  ['sunlit rooftop',       'underwater cave',    'bouncy cloud',   'tiny mushroom town',  'starry bridge',      'warm cosy nest'],
  ['glowing forest edge',  'rainbow waterfall',  'spinning island','cotton-candy hill',   'shimmering lake',    'golden front door'],
  ['sky carnival',         'giant flower field', 'moon crater',    'bubble kingdom',      'tall lighthouse top','mossy garden path'],
];

function randomTemplateStory(): { characterSheet: string } & StoryBeats {
  const opener  = RANDOM_OPENERS[Math.floor(Math.random() * RANDOM_OPENERS.length)]!;
  const middle  = RANDOM_MIDDLES[Math.floor(Math.random() * RANDOM_MIDDLES.length)]!;
  const settingRow = RANDOM_SETTINGS[Math.floor(Math.random() * RANDOM_SETTINGS.length)]!;

  const scenes: StoryScene[] = [
    { sentence: `The little hero ${opener}`,                setting: settingRow[0]! },
    { sentence: middle,                                      setting: settingRow[1]! },
    { sentence: 'They leapt over a sparkling river.',        setting: settingRow[2]! },
    { sentence: 'A secret treasure gleamed ahead.',          setting: settingRow[3]! },
    { sentence: 'Laughter echoed across the whole land.',    setting: settingRow[4]! },
    { sentence: 'Home at last, heart full of joy.',          setting: settingRow[5]! },
  ];

  return {
    characterSheet: 'a brave little hero',
    storyText:      scenes.map((s) => s.sentence).join(' '),
    scenes,
  };
}

// ── Scene Image Generation (Pollinations.ai — free, no key required) ──────────

function buildImagePrompt(characterSheet: string, scene: StoryScene): string {
  return [
    "children's picture book illustration",
    characterSheet,
    scene.setting,
    'watercolor crayon style',
    'vibrant colors',
    'whimsical',
    'soft warm lighting',
    'storybook art',
  ].join(', ');
}

export async function generateSceneImages(
  characterSheet: string,
  scenes:         StoryScene[],
): Promise<string[]> {

  const generateOne = async (scene: StoryScene, index: number): Promise<string> => {
    try {
      await delay(index * 300);

      const prompt  = buildImagePrompt(characterSheet, scene);
      const encoded = encodeURIComponent(prompt);
      const seed    = Math.floor(Math.random() * 999_999) + index * 111_111;
      const url     = `${POLLINATIONS_IMG}/${encoded}?width=512&height=512&seed=${seed}&nologo=true&model=flux`;

      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) {
        console.warn(`[IMG] Pollinations failed scene ${index}: HTTP ${res.status}`);
        return '';
      }

      const buffer = await res.arrayBuffer();
      if (buffer.byteLength === 0) return '';

      const base64 = Buffer.from(buffer).toString('base64');
      return `data:image/jpeg;base64,${base64}`;
    } catch (e: unknown) {
      console.warn(`[IMG] Scene ${index} error: ${e instanceof Error ? e.message : String(e)}`);
      return '';
    }
  };

  return Promise.all(scenes.map((scene, i) => generateOne(scene, i)));
}
