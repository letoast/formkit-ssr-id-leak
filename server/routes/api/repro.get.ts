/**
 * One-click SSR race check: fires N overlapping fetches at `/` on this same
 * process and reports whether any HTML started above input_0.
 */
export default defineEventHandler(async (event) => {
	const query = getQuery(event)
	const concurrency = Math.min(32, Math.max(2, Number(query.n) || 8))

	const url = getRequestURL(event)
	const origin = `${url.protocol}//${url.host}`
	const idRe = /\bid="(input_\d+)"/g

	const results = await Promise.all(
		Array.from({ length: concurrency }, async (_, index) => {
			const res = await fetch(`${origin}/`)
			const html = await res.text()
			const ids = [...html.matchAll(idRe)].map(m => m[1]!)
			const nums = ids.map(id => Number(id.replace(/^input_/, '')))
			const min = nums.length ? Math.min(...nums) : null
			return {
				index,
				status: res.status,
				count: ids.length,
				min: min === null ? null : `input_${min}`,
				sample: ids.slice(0, 6),
				leak: min !== null && min > 0,
			}
		}),
	)

	const leaked = results.filter(r => r.leak).length

	return {
		concurrency,
		leaked,
		message: leaked
			? `${leaked}/${concurrency} responses started above input_0 (shared idCount leak).`
			: `No leak this run (${concurrency} requests). Refresh — the race is timing-dependent.`,
		results,
	}
})
