import { Router } from "express";
import { db, storiesTable, usersTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import {
  UploadStoryBody,
  UploadStoryResponse,
  ListGalleryQueryParams,
  ListGalleryResponse,
  ListFeaturedGalleryResponse,
  ListRecentGalleryQueryParams,
  ListRecentGalleryResponse,
  GetGalleryStatsResponse,
  GetGalleryStoryParams,
  GetGalleryStoryResponse,
} from "@workspace/api-zod";
import { getUserIdFromRequest } from "../lib/auth";

const router = Router();

function storyToItem(
  story: typeof storiesTable.$inferSelect,
  authorName: string,
) {
  return {
    id: story.id,
    title: story.title,
    characterName: story.characterName,
    thumbnailUrl: story.thumbnailUrl ?? null,
    authorName,
    createdAt: story.createdAt.toISOString(),
    isFeatured: story.isFeatured,
  };
}

// GET /gallery — paginated public list
router.get("/", async (req, res): Promise<void> => {
  const parsed = ListGalleryQueryParams.safeParse(req.query);
  const page = parsed.success ? (parsed.data.page ?? 1) : 1;
  const limit = parsed.success ? (parsed.data.limit ?? 12) : 12;
  const offset = (page - 1) * limit;

  const [totalRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(storiesTable);
  const total = Number(totalRow.count);

  const rows = await db
    .select({
      story: storiesTable,
      userName: usersTable.name,
    })
    .from(storiesTable)
    .innerJoin(usersTable, eq(storiesTable.userId, usersTable.id))
    .orderBy(desc(storiesTable.createdAt))
    .limit(limit)
    .offset(offset);

  const items = rows.map((r) => storyToItem(r.story, r.userName));

  res.json(
    ListGalleryResponse.parse({
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    }),
  );
});

// GET /gallery/featured — editor picks
router.get("/featured", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ story: storiesTable, userName: usersTable.name })
    .from(storiesTable)
    .innerJoin(usersTable, eq(storiesTable.userId, usersTable.id))
    .where(eq(storiesTable.isFeatured, true))
    .orderBy(desc(storiesTable.createdAt))
    .limit(6);

  const items = rows.map((r) => storyToItem(r.story, r.userName));
  res.json(ListFeaturedGalleryResponse.parse(items));
});

// GET /gallery/recent
router.get("/recent", async (req, res): Promise<void> => {
  const parsed = ListRecentGalleryQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 6) : 6;

  const rows = await db
    .select({ story: storiesTable, userName: usersTable.name })
    .from(storiesTable)
    .innerJoin(usersTable, eq(storiesTable.userId, usersTable.id))
    .orderBy(desc(storiesTable.createdAt))
    .limit(limit);

  const items = rows.map((r) => storyToItem(r.story, r.userName));
  res.json(ListRecentGalleryResponse.parse(items));
});

// GET /gallery/stats
router.get("/stats", async (_req, res): Promise<void> => {
  const [totalRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(storiesTable);

  const [subsRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(usersTable)
    .where(eq(usersTable.subscriptionStatus, "active"));

  const [weekRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(storiesTable)
    .where(
      sql`created_at >= now() - interval '7 days'`,
    );

  res.json(
    GetGalleryStatsResponse.parse({
      totalStories: Number(totalRow.count),
      totalSubscribers: Number(subsRow.count),
      storiesThisWeek: Number(weekRow.count),
    }),
  );
});

// GET /gallery/:id — full story detail (must come after named sub-routes)
router.get("/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetGalleryStoryParams.safeParse({ id: Number(rawId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid story id." });
    return;
  }

  const [row] = await db
    .select({ story: storiesTable, userName: usersTable.name })
    .from(storiesTable)
    .innerJoin(usersTable, eq(storiesTable.userId, usersTable.id))
    .where(eq(storiesTable.id, parsed.data.id))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Story not found." });
    return;
  }

  let scenes: { sentence: string; setting: string }[] = [];
  let sceneImages: string[] = [];
  try {
    scenes = JSON.parse(row.story.scenesJson);
    sceneImages = JSON.parse(row.story.sceneImagesJson);
  } catch {
    // malformed JSON — return empty arrays
  }

  res.json(
    GetGalleryStoryResponse.parse({
      id: row.story.id,
      title: row.story.title,
      characterName: row.story.characterName,
      authorName: row.userName,
      createdAt: row.story.createdAt.toISOString(),
      isFeatured: row.story.isFeatured,
      scenes,
      sceneImages,
    }),
  );
});

// POST /gallery — upload a story (requires active subscription)
router.post("/", async (req, res): Promise<void> => {
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  // Check subscription
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    res.status(401).json({ error: "User not found." });
    return;
  }

  const isActive =
    user.subscriptionStatus === "active" &&
    (user.subscriptionExpiresAt === null ||
      user.subscriptionExpiresAt > new Date());

  if (!isActive) {
    res.status(403).json({ error: "An active subscription is required to upload stories." });
    return;
  }

  const bodyParsed = UploadStoryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const { title, characterName, scenes, sceneImages, thumbnailUrl } = bodyParsed.data;

  // Use the first non-empty scene image as thumbnail if not provided
  const thumb =
    thumbnailUrl ??
    sceneImages.find((img) => img && img.length > 10) ??
    null;

  const [story] = await db
    .insert(storiesTable)
    .values({
      userId,
      title,
      characterName,
      scenesJson: JSON.stringify(scenes),
      sceneImagesJson: JSON.stringify(sceneImages),
      thumbnailUrl: thumb,
    })
    .returning();

  res.status(201).json(
    UploadStoryResponse.parse(storyToItem(story, user.name)),
  );
});

export default router;
