/**
 * AI story handler — HuggingFace free tier → deterministic template fallback.
 * No paid APIs required. Works without any API key via template fallback.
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

  // 1. Try HuggingFace BLIP (free tier, no billing required)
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
          },
          body: buffer,
          signal: AbortSignal.timeout(20000),
        },
      );
      if (res.ok) {
        const result = (await res.json()) as Array<{ generated_text?: string }>;
        const text = result?.[0]?.generated_text;
        if (text) {
          return `${text}, drawn in crayon on paper, child's artwork`;
        }
      }
    } catch {
      // fall through to template
    }
  }

  // 2. Template fallback — always works
  return 'A charming hand-drawn character with colorful details, crayon art style';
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

function normalizeScenes(
  result: Partial<StoryBeats>,
  characterSheet: string,
): StoryBeats {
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
      {
        sentence: `${name} set off on a grand adventure.`,
        setting: 'sunlit meadow at dawn',
      },
      {
        sentence: 'They skipped through an enchanted forest.',
        setting: 'glowing forest, singing birds',
      },
      {
        sentence: 'A friendly dragon offered them a ride.',
        setting: 'hilltop, dragon landing',
      },
      {
        sentence: 'They soared over sparkling rivers and mountains.',
        setting: 'sky view, rainbow mountains',
      },
      {
        sentence: 'They found a magical dancing village.',
        setting: 'festive village, lantern lights',
      },
      {
        sentence: 'They returned home full of wonder.',
        setting: 'cosy cottage, golden sunset',
      },
    ],
  };
}

export async function generateStoryBeats(
  characterSheet: string,
): Promise<StoryBeats> {
  const hfKey = process.env['HF_API_KEY'];

  // 1. Try HuggingFace Mistral-7B-Instruct (free tier)
  if (hfKey) {
    try {
      const res = await fetch(
        `${HF_BASE}/models/mistralai/Mistral-7B-Instruct-v0.2`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${hfKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            inputs: `<s>[INST] ${buildStoryPrompt(characterSheet)} [/INST]`,
            parameters: {
              max_new_tokens: 600,
              temperature: 0.8,
              return_full_text: false,
            },
          }),
          signal: AbortSignal.timeout(45000),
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
              return normalizeScenes(parsed, characterSheet);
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

  // 2. Template fallback — always works, character-aware
  return templateStory(characterSheet);
}
