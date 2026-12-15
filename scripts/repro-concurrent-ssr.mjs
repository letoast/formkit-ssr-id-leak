#!/usr/bin/env node
/**
 * Hit a running Nuxt SSR server with overlapping requests and print the
 * FormKit auto-ids found in each HTML response.
 *
 * Usage:
 *   npm run build && npm start   # terminal 1
 *   npm run repro                # terminal 2
 */
const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000'
const CONCURRENCY = Number(process.env.CONCURRENCY || 8)
const PATH = process.env.PATH_NAME || '/'

const ID_RE = /\bid="(input_\d+)"/g

async function fetchIds(index) {
  const res = await fetch(`${BASE}${PATH}`)
  const html = await res.text()
  const ids = [...html.matchAll(ID_RE)].map(m => m[1])
  const nums = ids.map(id => Number(id.replace(/^input_/, '')))
  const min = nums.length ? Math.min(...nums) : null
  return { index, status: res.status, count: ids.length, min, sample: ids.slice(0, 6) }
}

const results = await Promise.all(
  Array.from({ length: CONCURRENCY }, (_, i) => fetchIds(i)),
)

let leaked = 0
for (const r of results) {
  const flag = r.min !== null && r.min > 0 ? ' LEAK' : ''
  if (flag) leaked++
  console.log(
    `#${r.index} status=${r.status} count=${r.count} min=${r.min === null ? 'n/a' : `input_${r.min}`} sample=${r.sample.join(',')}${flag}`,
  )
}

console.log(
  leaked
    ? `\n${leaked}/${CONCURRENCY} responses started above input_0 (shared idCount leak).`
    : `\nNo leak observed this run (${CONCURRENCY} requests). Retry — the race is timing-dependent.`,
)

process.exit(leaked ? 1 : 0)
