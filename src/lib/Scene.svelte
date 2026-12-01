<script>
	import * as THREE from 'three';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
	import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
	import Drumkit from './Drumkit.svelte';
	import { CAMERAS } from './config.js';

	let {
		url,
		config,
		view,
		autoRotate = false,
		playing = false,
		bpm = 100,
		onprogress,
		onloaded,
		onerror
	} = $props();

	const { renderer, scene } = useThrelte();

	// Umgebungslicht für realistische Reflexionen (Chrom, Lack, Becken) – ohne HDR-Datei
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

	const PRESETS = {
		studio: {
			bg: '#15171c',
			env: 0.9,
			key: ['#ffffff', 2.4],
			fill: ['#bcd3ff', 0.6],
			spots: 0,
			floor: '#1b1d22',
			lamp: '#ffe6c0',
			lampI: 1
		},
		buehne: {
			bg: '#060608',
			env: 0.18,
			key: ['#ffffff', 0.5],
			fill: ['#4a2cff', 0.4],
			spots: 1,
			floor: '#0b0b0e',
			lamp: '#ff2d8a',
			lampI: 1.4
		},
		abend: {
			bg: '#2b1912',
			env: 0.5,
			key: ['#ffb070', 3.0],
			fill: ['#5e7dff', 0.35],
			spots: 0,
			floor: '#2a1c15',
			lamp: '#ffb070',
			lampI: 1.2
		}
	};
	let p = $derived(PRESETS[config.light] ?? PRESETS.studio);

	$effect(() => {
		scene.background = null; // Hintergrund kommt als Farbverlauf aus dem CSS
		scene.environmentIntensity = p.env;
		scene.fog = null;
	});

	// ---------- Kamera-Fahrten zu den Ansichten
	let camera = $state();
	let controls = $state();
	let anim = null;

	$effect(() => {
		const v = CAMERAS[view];
		if (!v) return;
		anim = { pos: new THREE.Vector3(...v.pos), target: new THREE.Vector3(...v.target) };
	});

	useTask((dt) => {
		if (!anim || !camera || !controls) return;
		const k = 1 - Math.exp(-dt * 4);
		camera.position.lerp(anim.pos, k);
		controls.target.lerp(anim.target, k);
		controls.update();
		if (camera.position.distanceTo(anim.pos) < 0.005) anim = null;
	});

	function aimSpot(light, x, z) {
		light.target.position.set(x, 0.5, z);
		light.target.updateMatrixWorld();
	}
</script>

<T.PerspectiveCamera
	makeDefault
	bind:ref={camera}
	position={[-2.2, 1.65, 2.6]}
	fov={38}
	near={0.05}
	far={50}
>
	<OrbitControls
		bind:ref={controls}
		enableDamping
		dampingFactor={0.08}
		target={[0, 0.72, 0]}
		minDistance={0.6}
		maxDistance={6}
		maxPolarAngle={Math.PI * 0.49}
		{autoRotate}
		autoRotateSpeed={0.8}
		onstart={() => (anim = null)}
	/>
</T.PerspectiveCamera>

<!-- Licht -->
<T.HemisphereLight args={['#ffffff', '#202020', 0.35]} />
<T.DirectionalLight
	position={[-2.5, 4.5, 3]}
	color={p.key[0]}
	intensity={p.key[1]}
	castShadow
	shadow.mapSize={[2048, 2048]}
	shadow.camera.left={-4}
	shadow.camera.right={4}
	shadow.camera.top={4}
	shadow.camera.bottom={-4}
	shadow.bias={-0.0004}
	shadow.normalBias={0.02}
/>
<T.DirectionalLight position={[3, 2, -2]} color={p.fill[0]} intensity={p.fill[1]} />

{#if p.spots}
	<T.SpotLight
		position={[-1.6, 3.6, 1.2]}
		color="#ff2d8a"
		intensity={60}
		angle={0.45}
		penumbra={0.6}
		castShadow
		oncreate={(l) => aimSpot(l, -0.2, 0)}
	/>
	<T.SpotLight
		position={[1.6, 3.6, 1.0]}
		color="#21d4ff"
		intensity={60}
		angle={0.45}
		penumbra={0.6}
		oncreate={(l) => aimSpot(l, 0.3, 0)}
	/>
	<T.SpotLight
		position={[0, 4, -2.2]}
		color="#ffffff"
		intensity={45}
		angle={0.35}
		penumbra={0.8}
		oncreate={(l) => aimSpot(l, 0, 0)}
	/>
{/if}

<!-- Unsichtbarer Boden, der nur die Schatten zeigt -->
<T.Mesh rotation.x={-Math.PI / 2} position.y={-0.001} receiveShadow>
	<T.PlaneGeometry args={[30, 30]} />
	<T.ShadowMaterial opacity={0.45} />
</T.Mesh>

<Drumkit {url} {config} {playing} {bpm} {onprogress} {onloaded} {onerror} />
