import { Router } from "express";
import {
  getCharacterSheet,
  generateStoryBeats,
} from "../utils/storyHandler.js";

const router = Router();

/**
 * POST /api/story/generate
 * Body: { image: string }  — base64 data URL of the drawing
 * Returns: { characterSheet: string, beats: StoryBeats }
 */
router.post("/generate", async (req, res) => {
  const { image } = req.body as { image?: string };

  if (!image || typeof image !== "string") {
    res.status(400).json({ error: "image (base64 data URL) is required" });
    return;
  }

  const t0 = Date.now();

  try {
    // Vision runs first, then story (sequential by design)
    const characterSheet = await getCharacterSheet(image);
    const beats = await generateStoryBeats(characterSheet);

    req.log.info(
      { durationMs: Date.now() - t0 },
      "Story generated successfully",
    );
    res.json({ characterSheet, beats });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";
    req.log.error({ error: message }, "Story generation failed");
    res.status(500).json({ error: message });
  }
});

export default router;
