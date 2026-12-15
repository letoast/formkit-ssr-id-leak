<script setup lang="ts">
/**
 * Yields during SSR so another concurrent request can run FormKit createNode
 * against the shared module-level idCount before this request's app:rendered
 * resetCount() fires. Without an await, Node finishes each render (and reset)
 * before the next starts — the race never shows.
 */
const ms = 300
if (import.meta.server) {
	await new Promise<void>(resolve => setTimeout(resolve, ms))
}
</script>

<template>
	<span data-ssr-yield hidden />
</template>
