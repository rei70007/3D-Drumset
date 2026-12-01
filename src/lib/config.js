// Alle Konfigurationsoptionen an einer Stelle.
// Die Namen (Shell, Hardware, BD_Groesse, Opt_Tom2 ...) müssen mit dem Blender-Modell übereinstimmen.

export const SHELL_COLORS = [
    { id: 'rot', label: 'Cherry Red', hex: '#9b0f16' },
    { id: 'schwarz', label: 'Piano Black', hex: '#101114' },
    { id: 'weiss', label: 'Pearl White', hex: '#e9e6df' },
    { id: 'blau', label: 'Ocean Blue', hex: '#0f3d7a' },
    { id: 'gruen', label: 'Emerald', hex: '#0e5a45' },
    { id: 'violett', label: 'Violet', hex: '#4b1f6e' },
    { id: 'orange', label: 'Sunburst', hex: '#c4561a' },
    { id: 'silber', label: 'Silver', hex: '#8f949c' }
];

export const SHELL_FINISHES = [
    { id: 'lack', label: 'High Gloss', price: 0 },
    { id: 'sparkle', label: 'Sparkle', price: 180 },
    { id: 'holz', label: 'Stained Wood', price: 240 },
    { id: 'matt', label: 'Satin Matte', price: 90 }
];

export const HARDWARE = [
    { id: 'chrom', label: 'Chrome', hex: '#dfe2e6', metalness: 1, roughness: 0.1, price: 0 },
    { id: 'schwarz', label: 'Black Nickel', hex: '#2a2b2e', metalness: 1, roughness: 0.25, price: 120 },
    { id: 'gold', label: 'Gold', hex: '#d9a640', metalness: 1, roughness: 0.18, price: 260 }
];

export const CYMBALS = [
    { id: 'brilliant', label: 'Brilliant', hex: '#e2b456', roughness: 0.12, groove: 0.35, price: 150 },
    { id: 'traditional', label: 'Traditional', hex: '#b9843c', roughness: 0.32, groove: 0.6, price: 0 },
    { id: 'dark', label: 'Dark Raw', hex: '#5e4426', roughness: 0.55, groove: 1, price: 210 }
];

export const HEADS = [
    { id: 'coated', label: 'Coated White', price: 0 },
    { id: 'clear', label: 'Clear', price: 0 },
    { id: 'schwarz', label: 'Black', price: 40 }
];

export const EXTRAS = [
    { id: 'tom2', node: 'Opt_Tom2', label: '2nd Rack Tom 12"', price: 290 },
    { id: 'crash2', node: 'Opt_Crash2', label: 'Crash 18" + Stand', price: 320 },
    { id: 'cowbell', node: 'Opt_Cowbell', label: 'Cowbell', price: 45 },
    { id: 'sticks', node: 'Sticks', label: 'Sticks 5A', price: 15 },
    { id: 'rug', node: 'Rug', label: 'Drum Rug', price: 60 }
];

export const CAMERAS = {
    gesamt: { label: 'Overview', pos: [-2.2, 1.65, 2.6], target: [0, 0.72, 0] },
    front: { label: 'Front', pos: [0, 1.05, 3.5], target: [0, 0.78, 0] },
    snare: { label: 'Snare Detail', pos: [0.15, 1.05, -0.9], target: [0.36, 0.66, -0.3] },
    drummer: { label: 'Drummer', pos: [0.02, 1.45, -1.4], target: [0, 0.72, 0.1] }
};

export const LIGHTS = [
    { id: 'studio', label: 'Studio' },
    { id: 'buehne', label: 'Stage' },
    { id: 'abend', label: 'Sunset' }
];

export const BASE_PRICE = 1490;

export function defaultConfig() {
    return {
        shellColor: '#9b0f16',
        finish: 'lack',
        hardware: 'chrom',
        cymbals: 'traditional',
        heads: 'coated',
        frontColor: '#101114',
        logo: '',
        bassSize: 22, // Zoll, 22–24  -> Morph Target BD_Groesse
        snareDepth: 5.5, // Zoll, 5.5–8 -> Morph Target SN_Tiefe
        cymbalSize: 0, // 0–1          -> Morph Target CY_Groesse
        extras: { tom2: true, crash2: true, cowbell: false, sticks: true, rug: true },
        light: 'studio'
    };
}

export function priceOf(c) {
    let p = BASE_PRICE;
    p += SHELL_FINISHES.find((f) => f.id === c.finish)?.price ?? 0;
    p += HARDWARE.find((h) => h.id === c.hardware)?.price ?? 0;
    p += CYMBALS.find((h) => h.id === c.cymbals)?.price ?? 0;
    p += HEADS.find((h) => h.id === c.heads)?.price ?? 0;
    if (c.bassSize > 22.9) p += 110;
    if (c.snareDepth > 6.4) p += 70;
    if (c.cymbalSize > 0.5) p += 140;
    for (const e of EXTRAS) if (c.extras[e.id]) p += e.price;
    return p;
}

// Konfiguration als teilbarer Link (#c=...)
export function encodeConfig(c) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(c))));
}
export function decodeConfig(s) {
    try {
        return { ...defaultConfig(), ...JSON.parse(decodeURIComponent(escape(atob(s)))) };
    } catch {
        return null;
    }
}
