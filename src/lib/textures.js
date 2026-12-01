// Prozedurale Texturen, die im Browser per <canvas> erzeugt werden
// (keine zusätzlichen Bilddateien nötig).
import * as THREE from 'three';

function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
}

function rand(seed) {
    let s = seed;
    return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Holzmaserung (Graustufen, wird mit der Kesselfarbe "gebeizt") */
export function woodTexture() {
    const [c, g] = canvas(1024, 512);
    const r = rand(7);
    g.fillStyle = '#c9a27a';
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 260; i++) {
        const y = r() * c.height;
        const amp = 4 + r() * 14;
        const freq = 0.002 + r() * 0.01;
        const ph = r() * 10;
        const dark = r() < 0.5;
        g.strokeStyle = dark ? `rgba(70,40,20,${0.05 + r() * 0.25})` : `rgba(255,235,200,${0.04 + r() * 0.12})`;
        g.lineWidth = 0.5 + r() * 3;
        g.beginPath();
        for (let x = 0; x <= c.width; x += 8) {
            const yy = y + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1) * amp * 0.25;
            x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
        }
        g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

/** Glitzer-Flakes für Sparkle-Finish (als Rauheits-/Normalvariation) */
export function sparkleTexture() {
    const [c, g] = canvas(512, 512);
    const r = rand(3);
    g.fillStyle = '#808080';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
        const v = Math.floor(r() * 255);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 2);
    return t;
}

/** Konzentrische Drehrillen für Becken (planare UVs aus Blender) */
export function cymbalGrooveTexture() {
    const [c, g] = canvas(1024, 1024);
    const r = rand(11);
    g.fillStyle = '#7a7a7a';
    g.fillRect(0, 0, 1024, 1024);
    for (let rad = 4; rad < 512; rad += 1.6) {
        const v = 90 + Math.floor(r() * 90);
        g.strokeStyle = `rgba(${v},${v},${v},0.9)`;
        g.lineWidth = 0.8;
        g.beginPath();
        g.arc(512, 512, rad, 0, Math.PI * 2);
        g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.flipY = false;
    t.anisotropy = 8;
    return t;
}

/** Bassdrum-Resonanzfell mit Logo-Text */
export function frontHeadTexture(bgHex, text, accentHex) {
    const [c, g] = canvas(1024, 1024);
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 1024, 1024);
    const light = new THREE.Color(bgHex).getHSL({ h: 0, s: 0, l: 0 }).l > 0.55;
    const ink = light ? '#15161a' : '#f2efe8';

    // Ring
    g.strokeStyle = accentHex;
    g.lineWidth = 14;
    g.beginPath();
    g.arc(512, 512, 430, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = ink;
    g.globalAlpha = 0.35;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(512, 512, 405, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;

    // Text, automatisch auf Breite skaliert
    const label = (text || '').toUpperCase().slice(0, 22);
    if (label) {
        let size = 150;
        g.font = `800 ${size}px "Archivo Black", "Arial Black", system-ui, sans-serif`;
        while (g.measureText(label).width > 700 && size > 40) {
            size -= 4;
            g.font = `800 ${size}px "Archivo Black", "Arial Black", system-ui, sans-serif`;
        }
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = ink;
        g.fillText(label, 512, 500);
        g.fillStyle = accentHex;
        g.fillRect(512 - 160, 500 + size * 0.62, 320, 8);
    }
    const t = new THREE.CanvasTexture(c);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}
