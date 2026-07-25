import { Router } from "express";
import {
  analyzeImageConfidence,
  generateSceneImages,
  generateStoryBeats,
  generateStoryFromImage,
  getCharacterSheet,
} from "../utils/storyHandler.js";

const router = Router();

/**
 * POST /api/story/generate
 * Body: { image: string; clarification?: string }
 *
 * ── When HF_API_KEY is set (full pipeline) ─────────────────────────────────
 *   1. Vision      → characterSheet (BLIP captioning)
 *   2. Confidence  → VQA score < 40% → return clarification prompt
 *   3. Story       → 6 scene beats (Mistral-7B, random seed each call)
 *   4. Images      → 6 illustrations (Pollinations FLUX)
 *
 * ── When HF_API_KEY is absent (Pollinations-only pipeline) ─────────────────
 *   1. Vision + Story → combined call to Pollinations text/vision API
 *      — actually analyses the uploaded image
 *      — random seed → different story every call
 *   2. Images → 6 illustrations (Pollinations FLUX, same as above)
 *
 * ── Follow-up call (user answered clarification) ───────────────────────────
 *   Confidence step is skipped; clarification is appended to characterSheet.
 */
router.post("/generate", async (req, res) => {
  const { image, clarification } = req.body as {
    image?:         string;
    clarification?: string;
  };

  if (!image || typeof image !== "string") {
    res.status(400).json({ error: "image (base64 data URL) is required" });
    return;
  }

  const t0 = Date.now();
  const ms = () => Date.now() - t0;
  const hasHF = Boolean(process.env["HF_API_KEY"]);

  try {
    let characterSheet: string;
    let beats: Awaited<ReturnType<typeof generateStoryBeats>>;

    if (!hasHF && !clarification) {
      // ── Pollinations vision+story path (no HF key) ──────────────────────
      // Single call: analyses the actual image and generates a random story.
      const result = await generateStoryFromImage(image);
      req.log.info({ ms: ms() }, "Vision+story complete (Pollinations)");

      characterSheet = result.characterSheet;
      beats          = { storyText: result.storyText, scenes: result.scenes };

    } else {
      // ── HF path (or clarification follow-up) ────────────────────────────

      // Step 1: Vision
      const rawSheet = await getCharacterSheet(image);
      req.log.info({ ms: ms() }, "Vision complete (BLIP)");

      // Step 2: Confidence check (skip on clarification follow-up)
      if (!clarification) {
        const confidence = await analyzeImageConfidence(image);
        req.log.info(
          { ms: ms(), confident: confidence.confident },
          "Confidence check complete",
        );

        if (!confidence.confident) {
          res.json({
            needsClarification:    true,
            clarificationQuestion: confidence.question,
            clarificationOptions:  confidence.candidates,
            clarificationScores:   confidence.rawScores,
          });
          return;
        }
      }

      // Step 3: Build final character sheet
      characterSheet = clarification
        ? `${rawSheet}. The character is specifically: ${clarification}`
        : rawSheet;

      // Step 4: Story
      beats = await generateStoryBeats(characterSheet);
      req.log.info({ ms: ms() }, "Story complete");
    }

    // ── Scene images (both paths) ──────────────────────────────────────────
    const sceneImages = await generateSceneImages(characterSheet, beats.scenes);
    req.log.info(
      {
        ms:        ms(),
        generated: sceneImages.filter(Boolean).length,
        total:     sceneImages.length,
      },
      "Images complete",
    );

    res.json({
      needsClarification: false,
      characterSheet,
      beats,
      sceneImages,
    });

  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";
    req.log.error({ error: message }, "Story generation failed");
    res.status(500).json({ error: message });
  }
});

export default router;
