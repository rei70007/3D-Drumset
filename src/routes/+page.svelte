<script>
	import { base } from '$app/paths';
	import Konfigurator from '$lib/Konfigurator.svelte';
	import { defaultConfig } from '$lib/config.js';

	let config = $state(defaultConfig());
</script>

<svelte:head>
	<title>Drum Kit Configurator · 3D</title>
</svelte:head>

<main>
	<section class="hero">
		<h1>Build your own drum kit.</h1>
		<p class="lead">
			Choose shell color, finish, hardware, cymbals, sizes and equipment, and view the kit from
			every angle in real time.
		</p>
	</section>

	<section>
		<Konfigurator modelUrl="{base}/schlagzeug1.glb" bind:config />
	</section>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #0b0c0e;
		color: #ecebe7;
		font-family:
			'Inter',
			system-ui,
			-apple-system,
			'Segoe UI',
			sans-serif;
		-webkit-font-smoothing: antialiased;
	}
	:global(button) {
		font: inherit;
	}
	main {
		max-width: 1400px;
		margin: 0 auto;
		padding: 0 24px 40px;
	}
	.hero {
		padding: 40px 0 28px;
		max-width: 760px;
	}
	h1 {
		font-size: clamp(34px, 5vw, 60px);
		line-height: 1.02;
		letter-spacing: -0.03em;
		margin: 0 0 16px;
	}
	.lead {
		color: #a4a6ae;
		font-size: 18px;
		line-height: 1.55;
		margin: 0;
	}
</style>
