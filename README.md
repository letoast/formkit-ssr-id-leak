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

`@formkit/nuxt` calls `resetCount()` in `app:rendered`, which is too late once two renders overlap.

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
