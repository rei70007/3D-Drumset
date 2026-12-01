// Schlagzeug-Sounds, direkt im Browser erzeugt (Web Audio API) + automatischer Beat
let ctx;
const ac = () => (ctx ??= new AudioContext());

function noise(dur) {
    const c = ac();
    const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource();
    s.buffer = b;
    return s;
}

function env(node, vol, dur, t) {
    const c = ac();
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    node.connect(g).connect(c.destination);
    return g;
}

/** Spielt einen Sound. t = Startzeit im AudioContext (leer = sofort) */
export function play(name, t = ac().currentTime) {
    const c = ac();
    if (name === 'BassDrum' || name.includes('Tom')) {
        const o = c.createOscillator();
        const f = name === 'BassDrum' ? 55 : name === 'FloorTom' ? 85 : name === 'Tom2' ? 120 : 150;
        o.frequency.setValueAtTime(f * 2.2, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
        env(o, name === 'BassDrum' ? 1.1 : 0.8, name === 'BassDrum' ? 0.45 : 0.6, t);
        o.start(t);
        o.stop(t + 0.7);
    } else if (name === 'Snare') {
        const n = noise(0.3);
        const bp = c.createBiquadFilter();
        bp.type = 'highpass';
        bp.frequency.value = 1500;
        n.connect(bp);
        env(bp, 0.8, 0.18, t);
        n.start(t);
        const o = c.createOscillator();
        o.frequency.setValueAtTime(190, t);
        env(o, 0.4, 0.08, t);
        o.start(t);
        o.stop(t + 0.1);
    } else {
        const hihat = name.startsWith('HiHat');
        const n = noise(2);
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = hihat ? 8000 : 5000;
        n.connect(hp);
        env(hp, hihat ? 0.25 : 0.35, hihat ? 0.06 : name === 'Ride' ? 0.9 : 1.6, t);
        n.start(t);
    }
}

// ---------- Automatischer Beat (16 Schritte pro Takt)
const x = 1, _ = 0;
const GROOVE = {
    HiHat_Top: [x, _, x, _, x, _, x, _, x, _, x, _, x, _, x, x],
    Snare: [_, _, _, _, x, _, _, _, _, _, _, _, x, _, _, _],
    BassDrum: [x, _, _, _, _, _, _, x, x, _, x, _, _, _, _, _]
};
// Fill im 4. Takt: über alle Toms runter
const FILL = {
    Snare: [_, _, _, _, x, _, _, _, x, x, _, _, _, _, _, _],
    Tom1: [_, _, _, _, _, _, _, _, _, _, x, x, _, _, _, _],
    Tom2: [_, _, _, _, _, _, _, _, _, _, _, _, x, x, _, _],
    FloorTom: [_, _, _, _, _, _, _, _, _, _, _, _, _, _, x, x],
    BassDrum: [x, _, _, _, _, _, _, x, _, _, _, _, _, _, _, _],
    HiHat_Top: [x, _, x, _, x, _, x, _, _, _, _, _, _, _, _, _]
};

let timer = null;
let step = 0;
let bar = 0;
let nextTime = 0;

/**
 * Startet den Beat.
 * onhit(name) wird genau dann aufgerufen, wenn der Schlag zu hören ist (für die Animation).
 * available(name) sagt, ob ein Instrument gerade sichtbar ist (z. B. Tom2 ausgeblendet).
 */
export function startBeat({ bpm = 100, onhit = () => { }, available = () => true } = {}) {
    stopBeat();
    const c = ac();
    c.resume();
    step = 0;
    bar = 0;
    nextTime = c.currentTime + 0.1;
    const stepDur = 60 / bpm / 4;

    timer = setInterval(() => {
        while (nextTime < c.currentTime + 0.12) {
            const pattern = bar % 4 === 3 ? FILL : GROOVE;
            const hits = Object.keys(pattern).filter((k) => pattern[k][step]);
            if (step === 0 && bar % 4 === 0) hits.push(available('Crash2') && bar % 8 === 4 ? 'Crash2' : 'Crash');
            if (bar % 4 === 1 && step % 4 === 0) hits.push('Ride');
            for (let name of hits) {
                if (!available(name)) name = name === 'Tom2' ? 'Tom1' : name;
                play(name, nextTime);
                const delay = Math.max(0, (nextTime - c.currentTime) * 1000);
                setTimeout(() => onhit(name), delay);
            }
            nextTime += stepDur;
            step = (step + 1) % 16;
            if (step === 0) bar++;
        }
    }, 25);
}

export function stopBeat() {
    clearInterval(timer);
    timer = null;
}

// Einfacher Ereignis-Kanal: wer hat gerade welche Trommel angeschlagen?
const listeners = new Set();
export function onHit(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}
export function emitHit(name) {
    for (const fn of listeners) fn(name);
}
