/**
 * AI pipeline: vision → confidence check → story → scene illustrations.
 *
 * Fallback chain (each step):
 *   1. HuggingFace Inference API  (free tier — needs HF_API_KEY env var)
 *   2. Deterministic template     (always works, no network required)
 *
 * Confidence check uses BLIP-VQA.  If the top answer scores < 50 % the route
 * returns a clarification question so the user can identify their character.
 */

const HF_BASE = 'https://api-inference.huggingface.co';

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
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
  /** Friendly question to show the user (empty when confident) */
  question: string;
  /** Multiple-choice options (empty when confident) */
  candidates: string[];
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
  'dog', 'cat', 'horse', 'bird', 'rabbit', 'fish', 'bear', 'lion', 'tiger',
  'elephant', 'pig', 'cow', 'sheep', 'goat', 'duck', 'frog', 'snake', 'turtle',
  'mouse', 'rat', 'chicken', 'owl', 'fox', 'wolf', 'deer', 'monkey', 'giraffe',
  'zebra', 'penguin', 'parrot', 'hamster', 'guinea', 'bunny', 'pony', 'donkey',
]);

/**
 * Ask BLIP-VQA "What is the main character?" and check if the top answer scores
 * below 50%.  Returns confident=true when there is no HF key (skips clarification).
 */
export async function analyzeImageConfidence(
  base64Image: string,
): Promise<ConfidenceResult> {
  const hfKey = process.env['HF_API_KEY'];
  if (!hfKey) return { confident: true, question: '', candidates: [] };

  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');

  try {
    const res = await fetch(
      `${HF_BASE}/models/Salesforce/blip-vqa-base`,
      {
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
      },
    );

    if (!res.ok) return { confident: true, question: '', candidates: [] };

    const data = (await res.json()) as Array<{ score: number; answer: string }>;
    if (!Array.isArray(data) || data.length === 0) {
      return { confident: true, question: '', candidates: [] };
    }

    const topScore = data[0]?.score ?? 1;

    // Model is confident enough — proceed without asking
    if (topScore >= 0.5) return { confident: true, question: '', candidates: [] };

    // Low confidence — build a friendly multiple-choice question
    const top4 = data.slice(0, 4).map((d) => capitalize(d.answer));
    const isAnimalContext = top4.some((c) =>
      ANIMAL_TERMS.has(c.toLowerCase()),
    );
    const subjectWord = isAnimalContext ? 'animal' : 'character or creature';

    // Ensure we always have at least 3 options; pad with a generic fallback
    const candidates = [...top4];
    while (candidates.length < 3) candidates.push('Something else…');
    if (!candidates.includes('Something else…')) candidates.push('Something else…');

    return {
      confident: false,
      question: `What kind of ${subjectWord} is in your drawing?`,
      candidates,
    };
  } catch {
    // Network error or model error — don't block story generation
    return { confident: true, question: '', candidates: [] };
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
      { sentence: 'They found a magical village where everyone danced and laughed.', setting: 'festive village, lantern lights' },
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
            parameters: {
              max_new_tokens: 600,
              temperature: 0.8,
              return_full_text: false,
            },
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
            if (parsed.scenes && parsed.scenes.length > 0) {
              return normalizeScenes(parsed);
            }
          } catch {
            // bad JSON — fall through
          }
        }
      }
    } catch {
      // fall through
    }
  }

  return templateStory(characterSheet);
}

// ── Scene Image Generation (Stable Diffusion 2.1) ────────────────────────────

/**
 * Generates 6 unique scene illustrations in parallel.
 * Character description anchors visual identity; scene setting drives composition.
 * Returns empty string for any scene where generation failed (client falls back).
 */
export async function generateSceneImages(
  characterSheet: string,
  scenes: StoryScene[],
): Promise<string[]> {
  const hfKey = process.env['HF_API_KEY'];
  if (!hfKey) return scenes.map(() => '');

  const MODEL = 'stabilityai/stable-diffusion-2-1';

  const buildPrompt = (scene: StoryScene): string =>
    [
      "children's picture book illustration",
      characterSheet,
      `scene: ${scene.setting}`,
      `action: ${scene.sentence}`,
      'watercolor and colored pencil style',
      'vibrant colors',
      'whimsical storybook art',
      'soft warm lighting',
      'character as main subject',
      'detailed background',
      'high quality',
    ].join(', ');

  const generateOne = async (scene: StoryScene): Promise<string> => {
    try {
      const res = await fetch(`${HF_BASE}/models/${MODEL}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfKey}`,
          'Content-Type': 'application/json',
          'X-Wait-For-Model': 'true',
        },
        body: JSON.stringify({
          inputs: buildPrompt(scene),
          parameters: {
            num_inference_steps: 25,
            guidance_scale: 7.5,
            width: 768,
            height: 768,
          },
        }),
        signal: AbortSignal.timeout(90000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.warn(`[IMG] Scene generation failed (${res.status}): ${errText.slice(0, 120)}`);
        return '';
      }

      const buffer = await res.arrayBuffer();
      if (buffer.byteLength === 0) return '';

      const base64 = Buffer.from(buffer).toString('base64');
      const ct = res.headers.get('content-type') ?? 'image/jpeg';
      const mime = ct.includes('png') ? 'image/png' : 'image/jpeg';
      return `data:${mime};base64,${base64}`;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      console.warn(`[IMG] Scene generation threw: ${msg}`);
      return '';
    }
  };

  return Promise.all(scenes.map((scene) => generateOne(scene)));
}
