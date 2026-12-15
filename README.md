# FormKit SSR auto-id leak repro

Reproduction for: **module-level `idCount` in `@formkit/core` leaks across concurrent Nuxt SSR requests**, causing hydration attribute mismatches (`id="input_N"` on server vs `input_0` on client).

**Versions:** `@formkit/nuxt` / `@formkit/core` `2.10.0`, Nuxt `4.7.1`, Vue 3.5

## Quick proof (no server)

```bash
npm install
npm test
```

The unit test drives concurrent `createNode()` calls against the shared module counter (same shape as overlapping SSR). One test shows sequential + `resetCount()` is fine; the other shows concurrent requests do **not** both get `input_0..n-1`.

## Full SSR repro

```bash
npm install
npm run build
npm start
```

In another terminal:

```bash
npm run repro
# or: CONCURRENCY=16 npm run repro
```

Look for lines marked `LEAK` where `min` is `input_4` (or any value &gt; 0). Those HTML responses would hydrate against a client that starts again at `input_0`.

The page includes `SsrYield` — a short `await` after FormKit creates its nodes — so concurrent SSR can overlap before `@formkit/nuxt`'s `resetCount()` in `app:rendered`. Real apps get the same window from `useFetch` / other async setup; a fully sync page would finish and reset before the next request runs.

Or open `/api/repro?n=16` on a running server for a one-click check.

## Workaround

Scope auto-ids per Nuxt app (config factory runs once per request on the server):

```ts
import type { FormKitNode } from '@formkit/core'
import { defineFormKitConfig } from '@formkit/vue'

export default defineFormKitConfig(() => {
  let count = 0
  const ownIds = (node: FormKitNode) => {
    if (/^input_\d+$/.test(String(node.props.id))) {
      node.props.id = `fk-${count++}`
    }
  }
  return { plugins: [ownIds] }
})
```

## Suggested fix upstream

Create the counter per Vue app (plugin install / root), or use Vue 3.5 `useId()` for default ids (same class of bug Headless UI fixed: tailwindlabs/headlessui#2913 / #2959).

## Deploy on Render (optional live demo)

Create a **Web Service** (not Static Site) from this repo:

| Setting | Value |
|---|---|
| Runtime | Node |
| Build command | `npm ci && npm run build` |
| Start command | `npm start` |
| Node version | `22.22.3` (env `NODE_VERSION`) |

Or use Blueprint: this repo includes `render.yaml`.

After deploy, open `/api/repro` (or `/api/repro?n=16`) — it fires concurrent SSR requests against itself and reports leaks. Retry a few times; the race is timing-dependent.

**Why build failed with `nuxt: not found`:** the build ran without installing deps (empty install command), or the service was set up as a Static Site. Use the commands above.
