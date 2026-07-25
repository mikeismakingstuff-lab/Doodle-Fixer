import { Router } from "express";
import {
  analyzeImageConfidence,
  generateSceneImages,
  generateStoryBeats,
  getCharacterSheet,
} from "../utils/storyHandler.js";

const router = Router();

/**
 * POST /api/story/generate
 * Body: { image: string; clarification?: string }
 *
 * Pipeline (first call, no clarification):
 *   1. Vision   → characterSheet          (BLIP caption / template)
 *   2. Confidence → VQA score check       (BLIP-VQA / skip)
 *      • score < 50 %  → return { needsClarification: true, question, options }
 *      • score ≥ 50 %  → continue
 *   3. Story    → 6 scene beats           (Mistral-7B / template)
 *   4. Images   → 6 scene illustrations  (SD 2.1 ×6 parallel / empty-string)
 *
 * Follow-up call (user answered clarification):
 *   Steps 2 is skipped; clarification text is appended to characterSheet.
 */
router.post("/generate", async (req, res) => {
  const { image, clarification } = req.body as {
    image?: string;
    clarification?: string;
  };

  if (!image || typeof image !== "string") {
    res.status(400).json({ error: "image (base64 data URL) is required" });
    return;
  }

  const t0 = Date.now();
  const ms = () => Date.now() - t0;

  try {
    // ── Step 1: Vision ─────────────────────────────────────────────────────
    const rawSheet = await getCharacterSheet(image);
    req.log.info({ ms: ms() }, "Vision complete");

    // ── Step 2: Confidence check (skip if user already clarified) ──────────
    if (!clarification) {
      const confidence = await analyzeImageConfidence(image);
      req.log.info(
        { ms: ms(), confident: confidence.confident },
        "Confidence check complete",
      );

      if (!confidence.confident) {
        res.json({
          needsClarification: true,
          clarificationQuestion: confidence.question,
          clarificationOptions: confidence.candidates,
          clarificationScores: confidence.rawScores,
        });
        return;
      }
    }

    // ── Step 3: Build final character sheet ────────────────────────────────
    const characterSheet = clarification
      ? `${rawSheet}. The character is specifically: ${clarification}`
      : rawSheet;

    // ── Step 4: Story ──────────────────────────────────────────────────────
    const beats = await generateStoryBeats(characterSheet);
    req.log.info({ ms: ms() }, "Story complete");

    // ── Step 5: Images (all 6 in parallel) ────────────────────────────────
    const sceneImages = await generateSceneImages(characterSheet, beats.scenes);
    req.log.info(
      {
        ms: ms(),
        generated: sceneImages.filter(Boolean).length,
        total: sceneImages.length,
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
