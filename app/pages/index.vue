<script setup lang="ts">
function onSubmit() {}
</script>

<template>
	<main style="max-width: 28rem; margin: 2rem auto; font-family: system-ui, sans-serif">
		<h1>FormKit SSR id leak repro</h1>
		<p>
			Inputs have no explicit <code>id</code>. Auto ids come from FormKit's
			module-level <code>idCount</code> (<code>input_0</code>, <code>input_1</code>, …).
		</p>
		<p>
			Live race check:
			<a href="/api/repro">/api/repro</a>
			(try <a href="/api/repro?n=16">?n=16</a> a few times).
		</p>

		<!--
			FormKit nodes are created first; SsrYield then awaits so another
			request can continue the shared idCount before resetCount().
		-->
		<FormKit
			type="form"
			@submit="onSubmit"
		>
			<FormKit
				type="text"
				name="email"
				label="Email"
			/>
			<FormKit
				type="password"
				name="password"
				label="Password"
			/>
			<FormKit
				type="text"
				name="note"
				label="Note"
			/>
		</FormKit>
		<SsrYield />
	</main>
</template>
