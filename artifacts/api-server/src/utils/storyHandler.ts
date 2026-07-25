/**
 * AI handler: vision → story → scene illustrations.
 *
 * Fallback chain:
 *   1. HuggingFace Inference API (free tier, needs HF_API_KEY env var)
 *   2. Deterministic template — always works, no network required
 *
 * Image generation uses SD 2.1 with the character description + scene setting
 * as the prompt, giving visual continuity across all 6 scenes.
 */

const HF_BASE = 'https://api-inference.huggingface.co';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface StoryScene {
  sentence: string;
  setting: string;
}

export interface StoryBeats {
  storyText: string;
  scenes: StoryScene[];
}

// ── Character Vision ──────────────────────────────────────────────────────────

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

  return 'A charming hand-drawn character with colorful crayon details, children\'s artwork style';
}

// ── Story Generation ──────────────────────────────────────────────────────────

function buildStoryPrompt(characterSheet: string): string {
  return `You are a creative storyteller for children aged 4-8.
A child drew this character: "${characterSheet}"

Write a short whimsical story (about 100 words) and split it into exactly 6 sentences.
For each sentence, give a brief 5-word setting description.

Return ONLY this JSON (no commentary):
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
      { sentence: `${name} set off on a grand adventure.`, setting: 'sunlit meadow at dawn' },
      { sentence: 'They skipped through an enchanted forest.', setting: 'glowing forest, singing birds' },
      { sentence: 'A friendly dragon offered them a ride.', setting: 'hilltop, dragon landing' },
      { sentence: 'They soared over sparkling rivers and mountains.', setting: 'sky view, rainbow mountains' },
      { sentence: 'They found a magical dancing village.', setting: 'festive village, lantern lights' },
      { sentence: 'They returned home full of wonder.', setting: 'cosy cottage, golden sunset' },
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

// ── Scene Image Generation ────────────────────────────────────────────────────

/**
 * Generates 6 unique scene illustrations using the character description as
 * the avatar source and each scene's setting as the compositional prompt.
 * All 6 requests fire in parallel for minimum total wait time.
 *
 * Returns an array of 6 base64 data URLs. Empty string means generation failed
 * for that scene — the client should fall back to displaying the original drawing.
 */
export async function generateSceneImages(
  characterSheet: string,
  scenes: StoryScene[],
): Promise<string[]> {
  const hfKey = process.env['HF_API_KEY'];

  // Without an HF key, skip generation — client handles the fallback.
  if (!hfKey) return scenes.map(() => '');

  // Use SD 2.1 — reliable, always warm on HF, produces good storybook art.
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
          // Wait for model to load if it's cold-starting (avoids 503 errors)
          'X-Wait-For-Model': 'true',
        },
        body: JSON.stringify({
          inputs: buildPrompt(scene),
          parameters: {
            num_inference_steps: 25,
            guidance_scale: 7.5,
            // 768×768 for crisper storybook illustrations
            width: 768,
            height: 768,
          },
        }),
        // 90s covers model cold-start + generation time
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

  // Fire all 6 in parallel — total time ≈ slowest single image, not sum.
  return Promise.all(scenes.map((scene) => generateOne(scene)));
}
