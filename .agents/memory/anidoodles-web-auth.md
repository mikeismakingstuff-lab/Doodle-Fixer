---
name: ANI-DOODLES web auth
description: Auth approach for the ani-doodles-web artifact — JWT cookies, session secret, cors config
---

JWT stored in httpOnly cookie named `ani_session`. Signed with `SESSION_SECRET` env var (already provisioned as a Replit secret).

**Why:** Simple stateless auth without a session store. 30-day expiry matches the subscription renewal cycle.

**How to apply:**
- `artifacts/api-server/src/lib/auth.ts` exports `setAuthCookie`, `clearAuthCookie`, `getUserIdFromRequest`, `requireAuth`.
- `app.ts` must mount `cors({ origin: true, credentials: true })` AND `cookieParser()` before routes, in that order.
- Frontend must pass `credentials: 'include'` on fetch — the Orval custom-fetch wrapper already does this via the base URL config.
- bcryptjs (not bcrypt) is used for password hashing — no native bindings, works in Node without recompilation.
