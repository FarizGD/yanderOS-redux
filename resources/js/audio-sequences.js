/*
 * yanderOS 10 - ported Monoxide audio sequences.
 *
 * These are direct ports of the 16 AudioSequence functions and the
 * FinalAudioSequence from Monoxide's payloads.c. The original writes 16-bit
 * PCM samples (or raw bytes into a short buffer for the bytebeat-style
 * sequences); this module reproduces that math in JavaScript and hands the
 * result to the Web Audio player.
 *
 * Nothing here is destructive. It only synthesises samples in memory.
 */

const TAU = Math.PI * 2;
const SHRT_MAX = 32767;

// Monoxide's FastSine is a 4096-entry lookup table (see math.c).
const SINE_TABLE = new Float32Array(4096);
for (let i = 0; i < SINE_TABLE.length; i++) {
    SINE_TABLE[i] = Math.sin((i / SINE_TABLE.length) * TAU);
}

function fastSine(value) {
    const index = Math.trunc((value / TAU) * SINE_TABLE.length);
    const wrapped = ((index % SINE_TABLE.length) + SINE_TABLE.length) % SINE_TABLE.length;
    return SINE_TABLE[wrapped];
}

function fastCosine(value) {
    return fastSine(value + Math.PI / 2);
}

let xsState = 0x9e3779b9;

function seedXorshift32(seed) {
    xsState = (Number(seed) >>> 0) || 0x9e3779b9;
}

function xorshift32() {
    let x = xsState >>> 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    xsState = x >>> 0;
    return xsState;
}

/** C cast to SHORT: truncate toward zero, then wrap to signed 16-bit. */
function toShort(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    const integer = Math.trunc(number);
    const wrapped = ((integer % 65536) + 65536) % 65536;
    return wrapped >= 32768 ? wrapped - 65536 : wrapped;
}

// The wave macros from payloads.h.
function sineWave(t, freq, sampleCount) {
    return fastSine(TAU * ((freq * t) / sampleCount));
}

function squareWave(t, freq, sampleCount) {
    const value = Math.trunc(2 * freq * (t / sampleCount));
    return value % 2 === 0 ? 1 : -1;
}

function triangleWave(t, freq, sampleCount) {
    const phase = t / (sampleCount / freq);
    return 4 * Math.abs(phase - Math.floor(phase) - 0.5) - 1;
}

function sawtoothWave(t, freq, sampleCount) {
    if (freq === 0) return 0;
    return ((t / sampleCount) % (1 / freq)) * freq * 2 - 1;
}

// --- Ported sequences -------------------------------------------------------

function audioSequence1(sr, count, samples) {
    for (let t = 0; t < count; t++) {
        const freq = Math.trunc(fastSine(t / 10) * 100 + 500);
        const sineOffset = fastSine(t / 10) * sr;
        const triangle = toShort(triangleWave(t, freq, sr * 5 + sineOffset) * SHRT_MAX * 0.1);
        const square = toShort(squareWave(t, freq, count) * SHRT_MAX * 0.2);
        samples[t] = toShort(triangle + square);
    }
}

function audioSequence2(sr, count, samples) {
    const bytes = new Uint8Array(samples.buffer);
    for (let t = 0; t < count * 2; t++) {
        bytes[t] = (
            (t | (t % 255) | (t % 257))
            + (t & (t >> 8))
            + (t * (42 & (t >> 10)))
            + ((t % (((t >> 8) | (t >> 16)) + 1)) ^ t)
        ) & 255;
    }
}

function audioSequence3(sr, count, samples) {
    const root = Math.trunc(Math.cbrt(count)) + 1;
    for (let z = 0; z < root; z++) {
        for (let y = 0; y < root; y++) {
            for (let x = 0; x < root; x++) {
                const index = z * root * root + y * root + x;
                if (index >= count) continue;
                const freq = Math.trunc((y & z & x) * fastSine((z * y * x) / 100));
                const a = toShort(squareWave(y + z * x, (freq % 500) + 1000, sr) * SHRT_MAX * 0.3);
                const b = toShort(sawtoothWave(x | z, (150 - Math.trunc((freq % 200) / 4)) + 800, sr) * SHRT_MAX * 0.3);
                const c = toShort(triangleWave(
                    (x & y & z) + squareWave(x + y, freq % 50, sr) * sr,
                    Math.trunc((freq % 50) / 10) + 50,
                    sr,
                ) * SHRT_MAX * 0.3);
                samples[index] = toShort(a + b + c);
            }
        }
    }
}

function audioSequence4(sr, count, samples) {
    for (let t = 0; t < count; t++) {
        const freq = Math.trunc(fastSine(t / (1000 - t / (count / 1000))) * 100 + 500);
        samples[t] = toShort(squareWave(t, freq, count) * SHRT_MAX * 0.1);
    }
}

function audioSequence5(sr, count, samples) {
    for (let t = 0; t < count; t++) {
        samples[t] = toShort(t * (t >> ((t >> 13) & t)));
    }
}

function audioSequence6(sr, count, samples) {
    const bytes = new Uint8Array(samples.buffer);
    for (let t = 0; t < count * 2; t++) {
        bytes[t] = (
            (t & ((t >> 18) + ((t >> 11) & t))) * t
            + ((((t >> 8) & t) - (((t >> 3) & (t >> 8)) | (t >> 16))) & 128)
        ) & 255;
    }
}

function audioSequence7(sr, count, samples) {
    const bytes = new Uint8Array(samples.buffer);
    for (let t = 0; t < count * 2; t++) {
        bytes[t] = ((((t >> 12) & (t >> 8)) >> ((t >> 20) & (t >> 12))) * t) & 255;
    }
}

function audioSequence8(sr, count, samples, seed) {
    seedXorshift32(seed);
    let rand = toShort(xorshift32());
    for (let t = 0; t < count; t++) {
        let divisor = Math.trunc((count - t * 2) / 512);
        if (divisor < 24) divisor = 24;
        if (xorshift32() % divisor === 0) rand = toShort(xorshift32());
        const a = toShort(sawtoothWave(t, rand, count) * SHRT_MAX * 0.1);
        const b = toShort(xorshift32() >> 12);
        const c = toShort(sineWave(xorshift32() % count, divisor ^ rand, count) * SHRT_MAX * 0.1);
        const d = toShort(triangleWave(t, 3000, count) * SHRT_MAX);
        samples[t] = toShort((a & ~rand) | (b + c + d));
    }
}

function audioSequence9(sr, count, samples) {
    const root = Math.trunc(Math.sqrt(count)) + 1;
    for (let y = 0; y < root; y++) {
        for (let x = 0; x < root; x++) {
            const index = y * root + x;
            if (index >= count) continue;
            const freq = Math.trunc((y | x) * fastSine((y * x) / 1000));
            samples[index] = toShort(squareWave(y & x, (freq % 500) + 1000, sr) * SHRT_MAX * 0.3);
        }
    }
}

function audioSequence10(sr, count, samples) {
    const bytes = new Uint8Array(samples.buffer);
    for (let t = 0; t < count * 2; t++) {
        const wave = Math.pow(2, (t >> 8) & (t >> 13));
        const waveByte = Math.trunc(wave) & 255;
        const value =
            (
                (t << (((t >> 1) | (t >> 8)) ^ (t >> 13)))
                | ((((t >> 8) & (t >> 16)) * t) >> 4)
            )
            + ((t * ((t >> 7) | (t >> 10))) >> ((t >> 18) & t))
            + Math.trunc((t * t) / (((t ^ (t >> 12)) + 1) || 1))
            + ((Math.trunc(128 / (waveByte + 1)) & t) > 1 ? waveByte * t : -waveByte * (t + 1));
        bytes[t] = value & 255;
    }
}

function audioSequence11(sr, count, samples) {
    const bytes = new Uint8Array(samples.buffer);
    for (let t = 0; t < count * 2; t++) {
        bytes[t] = (
            (t * (((t >> 8) & (t >> 3)) >> ((t >> 16) & t)))
            + ((t * ((t >> 8) & (t >> 3))) >> ((t >> 16) & t))
        ) & 255;
    }
}

function audioSequence12(sr, count, samples) {
    for (let t = 0; t < count; t++) {
        const first = toShort(triangleWave(xorshift32() % 8, 1500, count) * SHRT_MAX * 0.3);
        const second = toShort(squareWave(xorshift32() % 8, 1000, count) * SHRT_MAX * 0.3);
        samples[t] = toShort(first | (second + toShort(~t) + (toShort(t) >> 2)));
    }
}

function audioSequence13(sr, count, samples) {
    for (let t = 0; t < count; t++) {
        const a = toShort(sawtoothWave(xorshift32() % 1500, 1500, count) * SHRT_MAX * 0.3);
        const b = toShort(sawtoothWave(t % 10, t % 1000, count) * SHRT_MAX * 0.1) >> 8;
        samples[t] = toShort(a ^ b);
    }
}

function audioSequence14(sr, count, samples) {
    const root = Math.trunc(Math.sqrt(count)) + 1;
    for (let y = 0; y < root; y++) {
        for (let x = 0; x < root; x++) {
            const index = y * root + x;
            if (index >= count) continue;
            const freq = Math.trunc((y | x) * fastCosine((y & x) / 10));
            samples[index] = toShort(sineWave(y + x, (freq % 1000) + 1000, sr) * SHRT_MAX * 0.3);
        }
    }
}

function audioSequence15(sr, count, samples) {
    const root = Math.trunc(Math.sqrt(count)) + 1;
    for (let y = 0; y < root; y++) {
        for (let x = 0; x < root; x++) {
            const index = y * root + x;
            if (index >= count) continue;
            const freq = Math.trunc((y - x) * fastCosine((y * x) / 10));
            samples[index] = toShort(sineWave(y % (x + 1), (freq % 100) + 100, sr) * SHRT_MAX * 0.3);
        }
    }
}

function audioSequence16(sr, count, samples) {
    const root = Math.trunc(Math.sqrt(count)) + 1;
    for (let y = 0; y < root; y++) {
        for (let x = 0; x < root; x++) {
            const index = y * root + x;
            if (index >= count) continue;
            const freq = Math.trunc((y ^ x) * Math.exp(Math.cosh(Math.atan((y | x) / 10))) * 2);
            samples[index] = toShort(sineWave(y - (x % (y + 1)), (freq % 100) + 500, sr) * SHRT_MAX * 0.3);
        }
    }
}

function finalAudioSequence(sr, count, samples, counter) {
    const root = Math.trunc(Math.cbrt(count)) + 1;
    for (let z = 0; z < root; z++) {
        for (let y = 0; y < root; y++) {
            for (let x = 0; x < root; x++) {
                const index = z * root * root + y * root + x;
                if (index >= count) continue;
                const freq = Math.trunc((y & x) * Math.sin(z / root + x + counter * y) * 2);
                samples[index] = toShort(squareWave(index, freq, sr) * SHRT_MAX * 0.3);
            }
        }
    }
}

const SEQUENCES = {
    1: { sampleRate: 48000, render: audioSequence1 },
    2: { sampleRate: 8000, render: audioSequence2 },
    3: { sampleRate: 8000, render: audioSequence3 },
    4: { sampleRate: 16000, render: audioSequence4 },
    5: { sampleRate: 8000, render: audioSequence5 },
    6: { sampleRate: 8000, render: audioSequence6 },
    7: { sampleRate: 12000, render: audioSequence7 },
    8: { sampleRate: 48000, render: audioSequence8 },
    9: { sampleRate: 48000, render: audioSequence9 },
    10: { sampleRate: 8000, render: audioSequence10 },
    11: { sampleRate: 8000, render: audioSequence11 },
    12: { sampleRate: 8000, render: audioSequence12 },
    13: { sampleRate: 16000, render: audioSequence13 },
    14: { sampleRate: 48000, render: audioSequence14 },
    15: { sampleRate: 48000, render: audioSequence15 },
    16: { sampleRate: 48000, render: audioSequence16 },
    25: { sampleRate: 48000, render: finalAudioSequence },
};

/**
 * Render one of Monoxide's audio sequences.
 * @param {number} index 1-16, or 25 for the final sequence.
 * @param {{sampleRate?:number, seconds?:number, seed?:number, counter?:number}} options
 */
export function renderMonoxideSequence(index, options = {}) {
    const number = Number(index);
    const entry = SEQUENCES[number];
    if (!entry) throw new Error('Unknown Monoxide audio sequence ' + index);
    const sampleRate = Math.round(Number(options.sampleRate) || entry.sampleRate);
    const seconds = Math.min(60, Math.max(1, Number(options.seconds) || 30));
    const count = Math.max(1, Math.floor(sampleRate * seconds));
    const samples = new Int16Array(count);
    const seed = Number.isFinite(Number(options.seed)) ? Number(options.seed) : 0x9e3779b9;
    const counter = Number(options.counter) || 0;
    entry.render(sampleRate, count, samples, seed, counter);
    const output = new Float32Array(count);
    for (let i = 0; i < count; i++) output[i] = samples[i] / 32768;
    return { samples: output, sampleRate, duration: seconds };
}

export const MONOXIDE_SEQUENCE_COUNT = 16;
