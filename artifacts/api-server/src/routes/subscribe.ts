import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateSubscriptionBody,
  CreateSubscriptionResponse,
  GetSubscriptionStatusResponse,
} from "@workspace/api-zod";
import { getUserIdFromRequest } from "../lib/auth";

const router = Router();

const PRICE_PER_MONTH = 0.99;

function buildSubscriptionResponse(user: typeof usersTable.$inferSelect) {
  return {
    status: user.subscriptionStatus as "free" | "active" | "cancelled",
    expiresAt: user.subscriptionExpiresAt?.toISOString() ?? null,
    cardLast4: user.cardLast4 ?? null,
    pricePerMonth: PRICE_PER_MONTH,
  };
}

// POST /subscribe
router.post("/", async (req, res): Promise<void> => {
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const parsed = CreateSubscriptionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    res.status(401).json({ error: "User not found." });
    return;
  }

  if (user.subscriptionStatus === "active") {
    res.status(400).json({ error: "You already have an active subscription." });
    return;
  }

  const { cardNumber } = parsed.data;
  // Store only the last 4 digits — never the full card number
  const cardLast4 = cardNumber.replace(/\D/g, "").slice(-4);

  // Set subscription active for 30 days
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const [updated] = await db
    .update(usersTable)
    .set({
      subscriptionStatus: "active",
      subscriptionExpiresAt: expiresAt,
      cardLast4,
    })
    .where(eq(usersTable.id, userId))
    .returning();

  res.json(CreateSubscriptionResponse.parse(buildSubscriptionResponse(updated)));
});

// GET /subscribe/status
router.get("/status", async (req, res): Promise<void> => {
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    res.status(401).json({ error: "User not found." });
    return;
  }

  res.json(GetSubscriptionStatusResponse.parse(buildSubscriptionResponse(user)));
});

export default router;
