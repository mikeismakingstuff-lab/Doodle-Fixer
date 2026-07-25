---
name: ANI-DOODLES design-subagent pitfall
description: Known bad pattern the design subagent produces for api-client-react imports
---

The design subagent sometimes imports `customFetch` from the deep path `@workspace/api-client-react/src/custom-fetch` — this sub-path is not listed in the package's `exports` map and Vite rejects it at startup.

**Why it happens:** The subagent sees `custom-fetch.ts` in the generated source tree and reaches for it directly instead of using the generated mutation hooks.

**How to apply:** After any design subagent run, grep for `api-client-react/src/` across the new pages — if found, replace the hand-rolled `useMutation` + `customFetch` pattern with the corresponding generated hook (e.g. `useCreateSubscription`). The generated hooks already use the correct fetch internally.

```bash
grep -rn "@workspace/api-client-react/src" artifacts/<slug>/src/
```
