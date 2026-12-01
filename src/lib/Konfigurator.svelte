<script>
	// Wiederverwendbare Svelte-Komponente "Konfigurator":
	// 3D-Ansicht (Zoom + Perspektive per Maus/Touch) + Optionspanel + Ladeanzeige.
	import { onMount } from 'svelte';
	import { WebGLRenderer } from 'three';
	import { Canvas } from '@threlte/core';
	import Scene from './Scene.svelte';
	import {
		SHELL_COLORS,
		SHELL_FINISHES,
		HARDWARE,
		CYMBALS,
		HEADS,
		EXTRAS,
		CAMERAS,
		LIGHTS,
		defaultConfig,
		priceOf,
		encodeConfig,
		decodeConfig
	} from './config.js';

	let { modelUrl, config = $bindable(defaultConfig()) } = $props();

	let progress = $state(0);
	let loaded = $state(false);
	let error = $state('');
	let view = $state('gesamt');
	let autoRotate = $state(false);
	let tab = $state('kessel');
	let toast = $state('');
	let playing = $state(false);
	let bpm = $state(100);
	let viewer;

	const price = $derived(priceOf(config));
	const fmt = new Intl.NumberFormat('en-IE', {
		style: 'currency',
		currency: 'EUR',
		maximumFractionDigits: 0
	});

	onMount(() => {
		const m = location.hash.match(/c=([^&]+)/);
		if (m) {
			const c = decodeConfig(m[1]);
			if (c) config = c;
		}
	});

	function flash(msg) {
		toast = msg;
		setTimeout(() => (toast = ''), 2200);
	}

	async function share() {
		const url = `${location.origin}${location.pathname}#c=${encodeConfig($state.snapshot(config))}`;
		history.replaceState(null, '', url);
		try {
			await navigator.clipboard.writeText(url);
			flash('Link copied');
		} catch {
			flash('Link is in the address bar');
		}
	}

	// Hintergrund-Farbverlauf passend zur Lichtstimmung
	const BACKDROPS = {
		studio: ['#2c2f38', '#0f1013'],
		buehne: ['#1f1424', '#060608'],
		abend: ['#3b2419', '#120b08']
	};
	const backdrop = $derived(BACKDROPS[config.light] ?? BACKDROPS.studio);

	function screenshot() {
		const canvas = viewer.querySelector('canvas');
		// Farbverlauf + 3D-Bild zusammen in ein Bild zeichnen
		const out = document.createElement('canvas');
		out.width = canvas.width;
		out.height = canvas.height;
		const g = out.getContext('2d');
		const r = Math.hypot(out.width, out.height) * 0.6;
		const grad = g.createRadialGradient(
			out.width / 2,
			out.height * 0.4,
			0,
			out.width / 2,
			out.height * 0.4,
			r
		);
		grad.addColorStop(0, backdrop[0]);
		grad.addColorStop(1, backdrop[1]);
		g.fillStyle = grad;
		g.fillRect(0, 0, out.width, out.height);
		g.drawImage(canvas, 0, 0);
		const a = document.createElement('a');
		a.download = 'my-drum-kit.png';
		a.href = out.toDataURL('image/png');
		a.click();
	}

	function reset() {
		config = defaultConfig();
		view = 'gesamt';
	}

	const tabs = [
		['kessel', 'Shells'],
		['hardware', 'Hardware'],
		['groesse', 'Sizes'],
		['ausstattung', 'Equipment']
	];
</script>

<div class="konfigurator">
	<div class="viewer" bind:this={viewer} style="--bg1:{backdrop[0]};--bg2:{backdrop[1]}">
		<Canvas
			shadows
			dpr={[1, 2]}
			createRenderer={(canvas) =>
				new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true })}
		>
			<Scene
				url={modelUrl}
				{config}
				{view}
				{autoRotate}
				{playing}
				{bpm}
				onprogress={(p) => (progress = p)}
				onloaded={() => {
					progress = 1;
					setTimeout(() => (loaded = true), 350);
				}}
				onerror={(e) => (error = String(e?.message ?? e))}
			/>
		</Canvas>

		{#if !loaded}
			<div class="loading" class:fade={progress >= 1}>
				<div class="sticks" aria-hidden="true"><span></span><span></span></div>
				<p>{error ? 'Model could not be loaded' : 'Setting up the drum kit …'}</p>
				<div class="bar"><div style="width:{Math.round(progress * 100)}%"></div></div>
				<small>{error || `${Math.round(progress * 100)} %`}</small>
			</div>
		{/if}

		<div class="views">
			{#each Object.entries(CAMERAS) as [id, c]}
				<button
					class:active={view === id}
					onclick={() => {
						view = id;
						autoRotate = false;
					}}>{c.label}</button
				>
			{/each}
			<button
				class:active={autoRotate}
				onclick={() => (autoRotate = !autoRotate)}
				title="Auto rotate">⟳</button
			>
		</div>

		<div class="lights">
			{#each LIGHTS as l}
				<button class:active={config.light === l.id} onclick={() => (config.light = l.id)}
					>{l.label}</button
				>
			{/each}
		</div>
		{#if loaded}
			<div class="player">
				<button class="play" class:active={playing} onclick={() => (playing = !playing)}>
					{playing ? '■ Stop' : '▶ Play Beat'}
				</button>
				<label>
					<span>{bpm} BPM</span>
					<input type="range" min="70" max="160" step="5" bind:value={bpm} />
				</label>
			</div>
		{/if}
		<p class="hint">
			Click a drum = sound · Drag = rotate · Scroll/Pinch = zoom · Right-click = pan
		</p>
		{#if toast}<div class="toast">{toast}</div>{/if}
	</div>

	<aside class="panel">
		<nav>
			{#each tabs as [id, label]}
				<button class:active={tab === id} onclick={() => (tab = id)}>{label}</button>
			{/each}
		</nav>

		<div class="options">
			{#if tab === 'kessel'}
				<h3>Shell Color</h3>
				<div class="swatches">
					{#each SHELL_COLORS as c}
						<button
							class="swatch"
							class:active={config.shellColor === c.hex}
							style="--c:{c.hex}"
							title={c.label}
							aria-label={c.label}
							onclick={() => (config.shellColor = c.hex)}
						></button>
					{/each}
					<label class="swatch custom" title="Custom color">
						<input type="color" bind:value={config.shellColor} />
					</label>
				</div>
				<h3>Finish</h3>
				<div class="chips">
					{#each SHELL_FINISHES as f}
						<button class:active={config.finish === f.id} onclick={() => (config.finish = f.id)}>
							{f.label}{#if f.price}<em>+{f.price} €</em>{/if}
						</button>
					{/each}
				</div>
				<h3>Drumheads</h3>
				<div class="chips">
					{#each HEADS as h}
						<button class:active={config.heads === h.id} onclick={() => (config.heads = h.id)}>
							{h.label}{#if h.price}<em>+{h.price} €</em>{/if}
						</button>
					{/each}
				</div>
			{:else if tab === 'hardware'}
				<h3>Hardware Finish</h3>
				<div class="chips">
					{#each HARDWARE as h}
						<button
							class:active={config.hardware === h.id}
							onclick={() => (config.hardware = h.id)}
						>
							<i style="--c:{h.hex}"></i>{h.label}{#if h.price}<em>+{h.price} €</em>{/if}
						</button>
					{/each}
				</div>
				<h3>Cymbal Series</h3>
				<div class="chips">
					{#each CYMBALS as c}
						<button class:active={config.cymbals === c.id} onclick={() => (config.cymbals = c.id)}>
							<i style="--c:{c.hex}"></i>{c.label}{#if c.price}<em>+{c.price} €</em>{/if}
						</button>
					{/each}
				</div>
			{:else if tab === 'groesse'}
				<p class="note">
					These options change the geometry using morph targets (shape keys from Blender).
				</p>
				<label class="slider">
					<span>Bass Drum Diameter <b>{config.bassSize.toFixed(1)}″</b></span>
					<input type="range" min="22" max="24" step="0.1" bind:value={config.bassSize} />
					<small><span>22″</span><span>24″</span></small>
				</label>
				<label class="slider">
					<span>Snare Depth <b>{config.snareDepth.toFixed(1)}″</b></span>
					<input type="range" min="5.5" max="8" step="0.1" bind:value={config.snareDepth} />
					<small><span>5.5″</span><span>8″</span></small>
				</label>
				<label class="slider">
					<span>Cymbal Size <b>+{Math.round(config.cymbalSize * 2)}″</b></span>
					<input type="range" min="0" max="1" step="0.01" bind:value={config.cymbalSize} />
					<small><span>Standard</span><span>+2″</span></small>
				</label>
				<button class="link" onclick={() => (view = 'snare')}>→ View snare up close</button>
			{:else if tab === 'ausstattung'}
				<h3>Equipment</h3>
				{#each EXTRAS as e}
					<label class="toggle">
						<input type="checkbox" bind:checked={config.extras[e.id]} />
						<span class="sw"></span>
						<span class="t">{e.label}</span>
						<em>+{e.price} €</em>
					</label>
				{/each}
			{/if}
		</div>

		<footer>
			<div class="price">
				<small>Total Price</small>
				<strong>{fmt.format(price)}</strong>
			</div>
			<div class="actions">
				<button onclick={screenshot}>Save Image</button>
				<button onclick={share}>Share Link</button>
				<button onclick={reset}>Reset</button>
			</div>
		</footer>
	</aside>
</div>

<style>
	.konfigurator {
		--bg: #0f1013;
		--panel: #17181d;
		--line: #2a2c33;
		--text: #ecebe7;
		--muted: #8d8f98;
		--accent: #ff5a36;
		display: grid;
		grid-template-columns: 1fr 360px;
		height: min(82vh, 820px);
		min-height: 540px;
		border: 1px solid var(--line);
		border-radius: 18px;
		overflow: hidden;
		background: var(--bg);
		color: var(--text);
	}
	.viewer {
		position: relative;
		min-width: 0;
		touch-action: none;
		background: radial-gradient(ellipse at 50% 40%, var(--bg1), var(--bg2) 75%);
		transition: background 0.4s;
	}
	.viewer :global(canvas) {
		display: block;
		cursor: grab;
	}
	.viewer :global(canvas:active) {
		cursor: grabbing;
	}

	/* Ladeanzeige */
	.loading {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 14px;
		background: radial-gradient(circle at 50% 40%, #23252d, #0d0e11 70%);
		transition: opacity 0.35s;
		z-index: 5;
	}
	.loading.fade {
		opacity: 0;
	}
	.loading p {
		margin: 0;
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.loading small {
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.bar {
		width: 240px;
		height: 6px;
		border-radius: 3px;
		background: #2b2d35;
		overflow: hidden;
	}
	.bar div {
		height: 100%;
		background: var(--accent);
		transition: width 0.2s;
	}
	.sticks {
		position: relative;
		width: 70px;
		height: 50px;
	}
	.sticks span {
		position: absolute;
		bottom: 6px;
		width: 6px;
		height: 46px;
		border-radius: 3px;
		background: linear-gradient(#e8cfa4, #b98d5a);
		transform-origin: 50% 100%;
		animation: hit 0.5s ease-in-out infinite alternate;
	}
	.sticks span:first-child {
		left: 18px;
		--r: -38deg;
	}
	.sticks span:last-child {
		right: 18px;
		--r: 38deg;
		animation-delay: 0.25s;
	}
	@keyframes hit {
		from {
			transform: rotate(var(--r));
		}
		to {
			transform: rotate(calc(var(--r) * 0.2));
		}
	}

	.views,
	.lights {
		position: absolute;
		left: 14px;
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}
	.views {
		top: 14px;
	}
	.lights {
		bottom: 40px;
	}
	.views button,
	.lights button {
		background: rgba(20, 21, 26, 0.75);
		backdrop-filter: blur(8px);
		border: 1px solid var(--line);
		color: var(--text);
		padding: 7px 12px;
		border-radius: 999px;
		font-size: 13px;
		cursor: pointer;
	}
	.views button.active,
	.lights button.active {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.player {
		position: absolute;
		right: 14px;
		bottom: 40px;
		display: flex;
		align-items: center;
		gap: 12px;
		background: rgba(20, 21, 26, 0.75);
		backdrop-filter: blur(8px);
		border: 1px solid var(--line);
		border-radius: 999px;
		padding: 6px 16px 6px 6px;
	}
	.play {
		background: var(--accent);
		color: #fff;
		border: 0;
		border-radius: 999px;
		padding: 8px 16px;
		font-weight: 700;
		font-size: 13px;
		cursor: pointer;
	}
	.play.active {
		background: #fff;
		color: #111;
	}
	.player label {
		display: grid;
		gap: 2px;
		font-size: 11px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.player input {
		width: 110px;
	}
	.hint {
		position: absolute;
		left: 16px;
		bottom: 10px;
		margin: 0;
		font-size: 12px;
		color: var(--muted);
	}
	.toast {
		position: absolute;
		top: 16px;
		right: 16px;
		background: #fff;
		color: #111;
		padding: 8px 14px;
		border-radius: 8px;
		font-size: 14px;
	}

	/* Panel */
	.panel {
		display: flex;
		flex-direction: column;
		background: var(--panel);
		border-left: 1px solid var(--line);
		min-height: 0;
	}
	nav {
		display: flex;
		border-bottom: 1px solid var(--line);
		overflow-x: auto;
	}
	nav button {
		flex: 1;
		background: none;
		border: 0;
		border-bottom: 2px solid transparent;
		color: var(--muted);
		padding: 14px 8px;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
	}
	nav button.active {
		color: var(--text);
		border-bottom-color: var(--accent);
	}
	.options {
		flex: 1;
		overflow-y: auto;
		padding: 6px 20px 20px;
	}
	h3 {
		font-size: 12px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
		margin: 20px 0 10px;
	}
	.note {
		font-size: 13px;
		color: var(--muted);
		margin: 16px 0 4px;
		line-height: 1.45;
	}
	.swatches {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.swatch {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		border: 2px solid var(--line);
		background: var(--c);
		cursor: pointer;
		padding: 0;
		box-shadow:
			inset 0 -6px 10px rgba(0, 0, 0, 0.35),
			inset 0 4px 8px rgba(255, 255, 255, 0.18);
	}
	.swatch.active {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
	.swatch.custom {
		background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
		position: relative;
		overflow: hidden;
	}
	.swatch.custom input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	.chips {
		display: grid;
		gap: 8px;
	}
	.chips button {
		display: flex;
		align-items: center;
		gap: 10px;
		text-align: left;
		background: #1e2026;
		border: 1px solid var(--line);
		color: var(--text);
		padding: 11px 14px;
		border-radius: 10px;
		cursor: pointer;
		font-size: 14px;
	}
	.chips button.active {
		border-color: var(--accent);
		background: #26211f;
	}
	.chips i {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--c);
	}
	em {
		margin-left: auto;
		font-style: normal;
		font-size: 12px;
		color: var(--muted);
	}
	.slider {
		display: grid;
		gap: 8px;
		margin: 22px 0;
		font-size: 14px;
	}
	.slider span b {
		float: right;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}
	.slider small {
		display: flex;
		justify-content: space-between;
		color: var(--muted);
		font-size: 11px;
	}
	input[type='range'] {
		accent-color: var(--accent);
		width: 100%;
	}
	.toggle {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
		cursor: pointer;
		font-size: 14px;
	}
	.toggle input {
		display: none;
	}
	.sw {
		width: 38px;
		height: 22px;
		border-radius: 11px;
		background: #33353d;
		position: relative;
		transition: background 0.2s;
		flex: none;
	}
	.sw::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #fff;
		transition: transform 0.2s;
	}
	.toggle input:checked + .sw {
		background: var(--accent);
	}
	.toggle input:checked + .sw::after {
		transform: translateX(16px);
	}
	.text {
		width: 100%;
		box-sizing: border-box;
		background: #1e2026;
		border: 1px solid var(--line);
		color: var(--text);
		padding: 11px 14px;
		border-radius: 10px;
		font-size: 15px;
	}
	.link {
		background: none;
		border: 0;
		color: var(--accent);
		padding: 0;
		margin-top: 18px;
		cursor: pointer;
		font-size: 14px;
	}
	footer {
		display: grid;
		gap: 12px;
		padding: 16px 20px;
		border-top: 1px solid var(--line);
	}
	.price small {
		display: block;
		color: var(--muted);
		font-size: 12px;
	}
	.price strong {
		font-size: 24px;
		font-variant-numeric: tabular-nums;
	}
	.actions {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.actions button {
		height: 40px;
		padding: 0 8px;
		border-radius: 10px;
		border: 1px solid var(--line);
		background: #1e2026;
		color: var(--text);
		font-size: 12.5px;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s;
	}
	.actions button:hover {
		border-color: var(--accent);
		background: #26211f;
	}

	@media (max-width: 860px) {
		.konfigurator {
			grid-template-columns: 1fr;
			grid-template-rows: 56vh auto;
			height: auto;
		}
		.panel {
			border-left: 0;
			border-top: 1px solid var(--line);
		}
		.options {
			max-height: 46vh;
		}
	}
</style>
