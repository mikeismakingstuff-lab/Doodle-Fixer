import { Router } from "express";
import {
  generateSceneImages,
  generateStoryBeats,
  getCharacterSheet,
} from "../utils/storyHandler.js";

const router = Router();

/**
 * POST /api/story/generate
 * Body: { image: string }  — base64 data URL of the drawing
 *
 * Pipeline:
 *   1. Vision  → character description (HF BLIP / template)
 *   2. Story   → 6 scene beats (HF Mistral / template)
 *   3. Images  → 6 scene illustrations (HF SD 2.1 / empty-string fallback)
 *      Steps 1 → 2 → 3 are sequential; step 3 fires 6 requests in parallel.
 */
router.post("/generate", async (req, res) => {
  const { image } = req.body as { image?: string };

  if (!image || typeof image !== "string") {
    res.status(400).json({ error: "image (base64 data URL) is required" });
    return;
  }

  const t0 = Date.now();

  try {
    const characterSheet = await getCharacterSheet(image);
    req.log.info({ ms: Date.now() - t0 }, "Vision complete");

    const beats = await generateStoryBeats(characterSheet);
    req.log.info({ ms: Date.now() - t0 }, "Story complete");

    const sceneImages = await generateSceneImages(characterSheet, beats.scenes);
    req.log.info(
      {
        ms: Date.now() - t0,
        generated: sceneImages.filter(Boolean).length,
        total: sceneImages.length,
      },
      "Images complete",
    );

    res.json({ characterSheet, beats, sceneImages });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";
    req.log.error({ error: message }, "Story generation failed");
    res.status(500).json({ error: message });
  }
});

export default router;
