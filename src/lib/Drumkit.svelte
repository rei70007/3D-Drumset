<script>
	// Lädt das Blender-Modell (GLB) und wendet die Konfiguration darauf an:
	// Materialien (Farbe/Finish), Sichtbarkeit (Ausstattung) und Morph Targets (Geometrie).
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { T, useTask } from '@threlte/core';
	import { interactivity } from '@threlte/extras';
	import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
	import { HARDWARE, CYMBALS, EXTRAS } from './config.js';
	import {
		woodTexture,
		sparkleTexture,
		cymbalGrooveTexture,
		frontHeadTexture
	} from './textures.js';
	import { play, startBeat, stopBeat, onHit, emitHit } from './sounds.js';

	let {
		url,
		config,
		playing = false,
		bpm = 100,
		onprogress = () => {},
		onloaded = () => {},
		onerror = () => {}
	} = $props();

	interactivity();

	let scene = $state(null);
	const morphMeshes = [];
	const nodes = {};
	const current = { BD_Groesse: 0, SN_Tiefe: 0, CY_Groesse: 0 };

	// Eigene, gemeinsam genutzte Materialien (ersetzen die aus Blender per Name)
	const M = {
		Shell: new THREE.MeshPhysicalMaterial({ name: 'Shell', side: THREE.DoubleSide }),
		Head: new THREE.MeshPhysicalMaterial({ name: 'Head', side: THREE.DoubleSide }),
		FrontHead: new THREE.MeshStandardMaterial({
			name: 'FrontHead',
			roughness: 0.55,
			side: THREE.DoubleSide
		}),
		Hardware: new THREE.MeshStandardMaterial({ name: 'Hardware' }),
		Cymbal: new THREE.MeshStandardMaterial({ name: 'Cymbal', metalness: 1, side: THREE.DoubleSide })
	};
	let tex = null;

	onMount(() => {
		tex = { wood: woodTexture(), sparkle: sparkleTexture(), groove: cymbalGrooveTexture() };
		tex.wood.repeat.set(2, 1);
		M.Cymbal.bumpMap = tex.groove;
		M.Cymbal.roughnessMap = tex.groove;

		const loader = new GLTFLoader();
		loader.load(
			url,
			(gltf) => {
				prepare(gltf.scene);
				scene = gltf.scene;
				onloaded();
			},
			(e) => onprogress(e.total ? e.loaded / e.total : Math.min(0.95, e.loaded / 2.3e6)),
			(err) => onerror(err)
		);
		// Schläge aus dem Groove-Spiel (Tastatur) animieren
		const off = onHit((name) => strike(name));
		return () => {
			off();
			stopBeat();
			Object.values(M).forEach((m) => m.dispose());
			tex && Object.values(tex).forEach((t) => t.dispose());
		};
	});

	function prepare(root) {
		root.traverse((o) => {
			if (o.name) nodes[o.name] = o;
			if (!o.isMesh) return;
			o.castShadow = true;
			o.receiveShadow = true;
			const name = o.material?.name;
			if (M[name]) o.material = M[name];
			if (o.morphTargetDictionary) morphMeshes.push(o);
		});
		if (nodes.Rug)
			nodes.Rug.traverse((o) => {
				o.castShadow = false;
				if (o.isMesh) o.material.color.set('#2b2522');
			});
		// Ausgangslage merken, damit die Schlag-Animation wieder zurückfedert
		for (const name of PLAYABLE) {
			const o = nodes[name];
			if (o) base[name] = { scale: o.scale.clone(), rot: o.rotation.clone() };
		}
	}

	// ---------- Sound + Animation beim Schlag
	const PLAYABLE = [
		'BassDrum',
		'Snare',
		'Tom1',
		'Tom2',
		'FloorTom',
		'Crash',
		'Crash2',
		'Ride',
		'HiHat_Top',
		'HiHat_Bottom'
	];
	const base = {};
	const pulse = {};

	function strike(name) {
		pulse[name] = 1;
	}

	// Klick auf ein Instrument
	function hit(e) {
		let o = e.object;
		while (o && !PLAYABLE.includes(o.name)) o = o.parent;
		if (o) {
			e.stopPropagation();
			play(o.name);
			emitHit(o.name);
		}
	}

	// Ist ein Instrument gerade sichtbar? (Tom2/Crash2 sind optional)
	function available(name) {
		let o = nodes[name];
		if (!o) return false;
		while (o) {
			if (!o.visible) return false;
			o = o.parent;
		}
		return true;
	}

	// Automatischer Beat an/aus
	$effect(() => {
		if (playing && scene) startBeat({ bpm, onhit: strike, available });
		else stopBeat();
		return () => stopBeat();
	});

	// ---------- Kessel: Farbe + Finish
	$effect(() => {
		const { shellColor, finish } = config;
		if (!tex) return;
		const m = M.Shell;
		const col = new THREE.Color(shellColor);
		m.map = null;
		m.bumpMap = null;
		m.roughnessMap = null;
		m.metalness = 0;
		m.sheen = 0;
		switch (finish) {
			case 'sparkle':
				m.color.copy(col);
				m.metalness = 0.6;
				m.roughness = 0.38;
				m.roughnessMap = tex.sparkle;
				m.bumpMap = tex.sparkle;
				m.bumpScale = 0.6;
				m.clearcoat = 1;
				m.clearcoatRoughness = 0.04;
				break;
			case 'holz':
				m.map = tex.wood;
				m.color.set('#ffffff').lerp(col, 0.55); // Beize
				m.roughness = 0.42;
				m.clearcoat = 0.7;
				m.clearcoatRoughness = 0.12;
				break;
			case 'matt':
				m.color.copy(col);
				m.roughness = 0.78;
				m.clearcoat = 0;
				m.sheen = 0.4;
				m.sheenColor.set('#ffffff');
				break;
			default: // Hochglanz
				m.color.copy(col);
				m.roughness = 0.2;
				m.clearcoat = 1;
				m.clearcoatRoughness = 0.03;
		}
		m.needsUpdate = true;
	});

	// ---------- Hardware
	$effect(() => {
		const h = HARDWARE.find((x) => x.id === config.hardware) ?? HARDWARE[0];
		M.Hardware.color.set(h.hex);
		M.Hardware.metalness = h.metalness;
		M.Hardware.roughness = h.roughness;
	});

	// ---------- Becken
	$effect(() => {
		const c = CYMBALS.find((x) => x.id === config.cymbals) ?? CYMBALS[0];
		M.Cymbal.color.set(c.hex);
		M.Cymbal.roughness = c.roughness * 1.6;
		M.Cymbal.bumpScale = c.groove * 1.2;
	});

	// ---------- Felle
	$effect(() => {
		const m = M.Head;
		m.transparent = false;
		m.opacity = 1;
		m.depthWrite = true;
		m.transmission = 0;
		if (config.heads === 'clear') {
			m.color.set('#f4f1e8');
			m.roughness = 0.08;
			m.transparent = true;
			m.opacity = 0.28;
			m.depthWrite = false;
		} else if (config.heads === 'schwarz') {
			m.color.set('#141416');
			m.roughness = 0.45;
		} else {
			m.color.set('#ece9e1');
			m.roughness = 0.8;
		}
		m.needsUpdate = true;
	});

	// ---------- Bassdrum-Logo
	$effect(() => {
		const { frontColor, logo, shellColor } = config;
		if (!tex) return;
		const old = M.FrontHead.map;
		M.FrontHead.map = frontHeadTexture(frontColor, logo, shellColor);
		M.FrontHead.color.set('#ffffff');
		M.FrontHead.needsUpdate = true;
		old?.dispose();
	});

	// ---------- Ausstattung (Sichtbarkeit der Blender-Gruppen)
	$effect(() => {
		if (!scene) return;
		for (const e of EXTRAS) if (nodes[e.node]) nodes[e.node].visible = !!config.extras[e.id];
	});

	// ---------- Morph Targets (sanft animiert) + Schlag-Animation
	useTask((dt) => {
		if (!scene) return;
		for (const name in pulse) {
			const o = nodes[name];
			const b = base[name];
			if (!o || !b) continue;
			const v = pulse[name];
			if (name.startsWith('Crash') || name === 'Ride' || name.startsWith('HiHat')) {
				// Becken wackeln
				o.rotation.x = b.rot.x + Math.sin((1 - v) * 18) * v * 0.09;
			} else {
				// Trommeln federn kurz
				o.scale.copy(b.scale).multiplyScalar(1 + v * 0.035);
			}
			pulse[name] = Math.max(0, v - dt * (name.startsWith('Crash') ? 1.2 : 5));
		}

		const target = {
			BD_Groesse: (config.bassSize - 22) / 2,
			SN_Tiefe: (config.snareDepth - 5.5) / 2.5,
			CY_Groesse: config.cymbalSize
		};
		const k = 1 - Math.exp(-dt * 10);
		for (const key in target) current[key] += (target[key] - current[key]) * k;
		for (const mesh of morphMeshes) {
			for (const key in current) {
				const i = mesh.morphTargetDictionary[key];
				if (i !== undefined) mesh.morphTargetInfluences[i] = current[key];
			}
		}
	});
</script>

{#if scene}
	<T is={scene} onclick={hit} />
{/if}
