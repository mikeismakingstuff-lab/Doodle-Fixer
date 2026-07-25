/**
 * AI pipeline: vision → confidence check → story → scene illustrations.
 *
 * Images — Pollinations.ai  (free, no API key needed, FLUX quality)
 *   GET https://image.pollinations.ai/prompt/{encoded}?width=512&height=512&seed=N&nologo=true
 *   Each of the 6 scenes gets a unique seed so all images differ.
 *
 * Story / vision — HuggingFace Inference API (HF_API_KEY env var)
 *   Falls back to a deterministic template when the key is absent.
 *
 * Confidence check — BLIP-VQA via HF; skipped without HF_API_KEY.
 */

const HF_BASE = 'https://api-inference.huggingface.co';

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface StoryScene {
  sentence: string;
  setting: string;
}

export interface StoryBeats {
  storyText: string;
  scenes: StoryScene[];
}

export interface ConfidenceResult {
  confident: boolean;
  question: string;
  candidates: string[];
  rawScores: number[];
}

// ── Character Vision (BLIP captioning) ───────────────────────────────────────

export async function getCharacterSheet(base64Image: string): Promise<string> {
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
  const hfKey = process.env['HF_API_KEY'];

  if (hfKey) {
    try {
      const buffer = Buffer.from(base64Data, 'base64');
      const res = await fetch(
        `${HF_BASE}/models/Salesforce/blip-image-captioning-large`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${hfKey}`,
            'Content-Type': 'application/octet-stream',
            'X-Wait-For-Model': 'true',
          },
          body: buffer,
          signal: AbortSignal.timeout(25000),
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

// ── Confidence Check (BLIP-VQA) ───────────────────────────────────────────────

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
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfKey}`,
        'Content-Type': 'application/json',
        'X-Wait-For-Model': 'true',
      },
      body: JSON.stringify({
        inputs: {
          question: 'What is the main character or creature in this picture?',
          image: base64Data,
        },
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) return { confident: true, question: '', candidates: [], rawScores: [] };

    const data = (await res.json()) as Array<{ score: number; answer: string }>;
    if (!Array.isArray(data) || data.length === 0)
      return { confident: true, question: '', candidates: [], rawScores: [] };

    const topScore = data[0]?.score ?? 1;
    // Trigger guessing-game UI when confidence is strictly below 40 %
    if (topScore >= 0.4) return { confident: true, question: '', candidates: [], rawScores: [] };

    // Take up to 4 candidates; client adds the "None of these / Other" option
    const top4Items = data.slice(0, 4);
    const candidates = top4Items.map((d) => capitalize(d.answer));
    const rawScores  = top4Items.map((d) => d.score);

    const isAnimalContext = candidates.some((c) => ANIMAL_TERMS.has(c.toLowerCase()));
    const subjectWord = isAnimalContext ? 'animal' : 'character or creature';

    return {
      confident: false,
      question: `What kind of ${subjectWord} is in your drawing?`,
      candidates,
      rawScores,
    };
  } catch {
    return { confident: true, question: '', candidates: [], rawScores: [] };
  }
}

// ── Story Generation (Mistral-7B) ─────────────────────────────────────────────

function buildStoryPrompt(characterSheet: string): string {
  return `You are a creative storyteller for children aged 4–8.
A child drew this character: "${characterSheet}"

Write a short whimsical story (~100 words) split into exactly 6 sentences.
For each sentence give a brief 5-word setting description.

Return ONLY valid JSON (no commentary):
{
  "storyText": "Full story as one paragraph.",
  "scenes": [
    { "sentence": "Sentence 1.", "setting": "5-word setting" },
    { "sentence": "Sentence 2.", "setting": "5-word setting" },
    { "sentence": "Sentence 3.", "setting": "5-word setting" },
    { "sentence": "Sentence 4.", "setting": "5-word setting" },
    { "sentence": "Sentence 5.", "setting": "5-word setting" },
    { "sentence": "Sentence 6.", "setting": "5-word setting" }
  ]
}`;
}

function normalizeScenes(result: Partial<StoryBeats>): StoryBeats {
  const scenes: StoryScene[] = result.scenes ?? [];
  const last = scenes[scenes.length - 1] ?? {
    sentence: 'And they lived happily ever after.',
    setting: 'cosy cottage, golden sunset',
  };
  while (scenes.length < 6) scenes.push(last);
  return {
    storyText: result.storyText ?? scenes.map((s) => s.sentence).join(' '),
    scenes: scenes.slice(0, 6),
  };
}

function templateStory(characterSheet: string): StoryBeats {
  const name = characterSheet.split(' ').slice(0, 3).join(' ');
  return {
    storyText: `Once upon a time, ${name} set off on a grand adventure. They skipped through an enchanted forest full of singing birds. At the edge of the woods, a friendly dragon offered them a ride. Together they soared over sparkling rivers and rainbow mountains. They found a magical village where everyone danced and laughed. ${name} returned home tired, happy, and full of wonder.`,
    scenes: [
      { sentence: `Once upon a time, ${name} set off on a grand adventure.`, setting: 'sunlit meadow at dawn' },
      { sentence: 'They skipped through an enchanted forest full of singing birds.', setting: 'glowing forest, singing birds' },
      { sentence: 'A friendly dragon offered them a ride.', setting: 'hilltop, dragon landing' },
      { sentence: 'Together they soared over sparkling rivers and mountains.', setting: 'sky view, rainbow mountains' },
      { sentence: 'They found a magical village where everyone danced.', setting: 'festive village, lantern lights' },
      { sentence: 'They returned home tired, happy, and full of wonder.', setting: 'cosy cottage, golden sunset' },
    ],
  };
}

export async function generateStoryBeats(characterSheet: string): Promise<StoryBeats> {
  const hfKey = process.env['HF_API_KEY'];

  if (hfKey) {
    try {
      const res = await fetch(
        `${HF_BASE}/models/mistralai/Mistral-7B-Instruct-v0.2`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${hfKey}`,
            'Content-Type': 'application/json',
            'X-Wait-For-Model': 'true',
          },
          body: JSON.stringify({
            inputs: `<s>[INST] ${buildStoryPrompt(characterSheet)} [/INST]`,
            parameters: { max_new_tokens: 600, temperature: 0.8, return_full_text: false },
          }),
          signal: AbortSignal.timeout(50000),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as Array<{ generated_text?: string }>;
        const text = data?.[0]?.generated_text ?? '';
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]) as Partial<StoryBeats>;
            if (parsed.scenes && parsed.scenes.length > 0) return normalizeScenes(parsed);
          } catch { /* bad JSON — fall through */ }
        }
      }
    } catch { /* fall through */ }
  }

  return templateStory(characterSheet);
}

// ── Scene Image Generation (Pollinations.ai — free, no key required) ──────────
//
// Uses the Pollinations.ai public inference API backed by FLUX.
// No API key is needed.  Each scene gets a random seed so all 6 images differ.
// Requests are staggered by 300 ms to stay within the service's rate limits.

const POLLINATIONS_BASE = 'https://image.pollinations.ai/prompt';

function buildImagePrompt(characterSheet: string, scene: StoryScene): string {
  // Keep the prompt concise — FLUX responds better to shorter, vivid descriptions.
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
  scenes: StoryScene[],
): Promise<string[]> {

  const generateOne = async (
    scene: StoryScene,
    index: number,
  ): Promise<string> => {
    try {
      // Stagger requests by 300 ms each to avoid rate-limit bursts.
      await delay(index * 300);

      const prompt = buildImagePrompt(characterSheet, scene);
      const encoded = encodeURIComponent(prompt);
      // Unique seed per scene ensures all 6 images are visually distinct.
      const seed = Math.floor(Math.random() * 999_999) + index * 111_111;
      const url = `${POLLINATIONS_BASE}/${encoded}?width=512&height=512&seed=${seed}&nologo=true&model=flux`;

      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) {
        console.warn(`[IMG] Pollinations failed scene ${index}: HTTP ${res.status}`);
        return '';
      }

      const buffer = await res.arrayBuffer();
      if (buffer.byteLength === 0) return '';

      const base64 = Buffer.from(buffer).toString('base64');
      // Pollinations returns JPEG
      return `data:image/jpeg;base64,${base64}`;
    } catch (e: unknown) {
      console.warn(`[IMG] Scene ${index} error: ${e instanceof Error ? e.message : String(e)}`);
      return '';
    }
  };

  return Promise.all(scenes.map((scene, i) => generateOne(scene, i)));
}
