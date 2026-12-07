/*
 * yanderOS 10 - sandboxed bytebeat audio.
 *
 * A bytebeat expression is a small math formula evaluated once per sample, for
 * example "t*(t>>5|t>>8)>>(t>>16)". Expressions come from .yds scripts and the
 * Bytebeat Studio, so they are parsed into a tiny AST and compiled from an
 * allowlist of variables, operators, and Math functions. No arbitrary
 * JavaScript is evaluated.
 */

const MAX_DURATION = 60;
const MAX_SAMPLE_RATE = 48000;
const MAX_VOLUME = 0.5;

const FUNCTIONS = new Set([
    'abs', 'acos', 'acosh', 'asin', 'asinh', 'atan', 'atan2', 'atanh', 'cbrt', 'ceil',
    'cos', 'cosh', 'exp', 'floor', 'fround', 'hypot', 'log', 'log10', 'log1p', 'log2',
    'max', 'min', 'pow', 'round', 'sign', 'sin', 'sinh', 'sqrt', 'tan', 'tanh', 'trunc',
]);

const CONSTANTS = { PI: 'Math.PI', E: 'Math.E', LN2: 'Math.LN2', LN10: 'Math.LN10' };

export const BYTEBEAT_PRESETS = [
    { name: 'Classic arpeggio', expression: 't*(t>>5|t>>8)>>(t>>16)' },
    { name: 'Sierpinski', expression: 't&t>>8' },
    { name: 'Funky rhythm', expression: '((t>>12)^(t>>8))&(t*5)' },
    { name: 'Melody', expression: 't*(42&t>>10)' },
    { name: 'Bassline', expression: '(t*5&t>>7)|(t*3&t>>10)' },
    { name: 'Alarm', expression: '(t>>4|t>>6)&(t>>8|t>>10)' },
    { name: 'Noise wash', expression: '(t*(t>>12))>>7' },
    { name: 'Laser sweep', expression: '((t>>8)*sin(t/700))*4' },
];

// Templates used to synthesise a fresh, always-valid bytebeat expression.
// Solaris 2.0 is documented as generating its soundtrack at random, so the
// port builds a new expression on demand instead of replaying a fixed track.
const RANDOM_TEMPLATES = [
    (a, b, c) => `t*(t>>${a}|t>>${b})>>(t>>${c})`,
    (a, b, c) => `(t*${a}&t>>${b})|(t*${c}&t>>${a + b})`,
    (a, b, c) => `((t>>${a})^((t>>${b})*${c}))&(t>>${c})`,
    (a, b, c) => `(t*(t>>${b})&(t>>${a}))|((t>>${c})*${a})`,
    (a, b, c) => `((t>>${a})|(t>>${b}))&(t*(t>>${c}))`,
    (a, b, c) => `(t&t>>${a})^(t*${b}&t>>${c})`,
    (a, b, c) => `((t>>${a})*${c})^(t>>${b})`,
    (a, b, c) => `(t*(t>>${a})>>${b})|(t*${c}&t>>${c})`,
    (a, b, c) => `t*(42&t>>${a})|(t>>${b})&(t*${c})`,
];

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomParams() {
    return [randomInt(2, 12), randomInt(3, 16), randomInt(2, 9)];
}

/** Build a random but syntactically valid bytebeat expression. */
export function randomBytebeatExpression() {
    const build = () => RANDOM_TEMPLATES[randomInt(0, RANDOM_TEMPLATES.length - 1)](...randomParams());
    let expression = build();
    if (Math.random() < 0.6) expression = '(' + expression + ')^(' + build() + ')';
    if (Math.random() < 0.35) expression = '(' + expression + ')|(' + build() + ')';
    return expression;
}

const MULTI_OPERATORS = ['>>>', '>>', '<<', '**', '<=', '>=', '==', '!=', '&&', '||'];

function tokenize(source) {
    const tokens = [];
    const text = String(source ?? '');
    let index = 0;

    while (index < text.length) {
        const char = text[index];
        const next = text[index + 1];

        if (/\s/.test(char)) { index++; continue; }

        const multi = MULTI_OPERATORS.find(operator => text.startsWith(operator, index));
        if (multi) {
            tokens.push({ type: 'operator', value: multi });
            index += multi.length;
            continue;
        }

        if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(next))) {
            const start = index;
            if (char === '0' && /[xX]/.test(next)) {
                index += 2;
                while (index < text.length && /[0-9a-fA-F]/.test(text[index])) index++;
            } else {
                while (index < text.length && /[0-9]/.test(text[index])) index++;
                if (text[index] === '.') {
                    index++;
                    while (index < text.length && /[0-9]/.test(text[index])) index++;
                }
                if (/[eE]/.test(text[index])) {
                    index++;
                    if (/[+-]/.test(text[index])) index++;
                    while (index < text.length && /[0-9]/.test(text[index])) index++;
                }
            }
            tokens.push({ type: 'number', value: text.slice(start, index) });
            continue;
        }

        if (/[A-Za-z_$]/.test(char)) {
            const start = index;
            while (index < text.length && /[A-Za-z0-9_$]/.test(text[index])) index++;
            tokens.push({ type: 'identifier', value: text.slice(start, index) });
            continue;
        }

        if ('+-*/%&|^~!<>?:(),'.includes(char)) {
            tokens.push({ type: 'operator', value: char });
            index++;
            continue;
        }

        throw new Error('Unexpected character “' + char + '” in bytebeat expression');
    }
    return tokens;
}

class BytebeatParser {
    constructor(tokens) {
        this.tokens = tokens;
        this.position = 0;
    }

    peek() { return this.tokens[this.position] || { type: 'eof', value: '' }; }
    next() { return this.tokens[this.position++] || { type: 'eof', value: '' }; }
    is(value) { return this.peek().value === value; }
    match(value) { if (this.is(value)) { this.position++; return true; } return false; }

    expect(value) {
        if (!this.match(value)) throw new Error('Expected “' + value + '” in bytebeat expression');
    }

    parse() {
        const expression = this.parseConditional();
        if (this.position < this.tokens.length) throw new Error('Unexpected “' + this.peek().value + '” after bytebeat expression');
        return expression;
    }

    parseConditional() {
        const test = this.parseLogicalOr();
        if (this.match('?')) {
            const consequent = this.parseConditional();
            this.expect(':');
            const alternate = this.parseConditional();
            return { type: 'Conditional', test, consequent, alternate };
        }
        return test;
    }

    parseLogicalOr() {
        let left = this.parseLogicalAnd();
        while (this.match('||')) left = { type: 'Logical', operator: '||', left, right: this.parseLogicalAnd() };
        return left;
    }

    parseLogicalAnd() {
        let left = this.parseBitwiseOr();
        while (this.match('&&')) left = { type: 'Logical', operator: '&&', left, right: this.parseBitwiseOr() };
        return left;
    }

    parseBitwiseOr() {
        let left = this.parseBitwiseXor();
        while (this.match('|')) left = { type: 'Binary', operator: '|', left, right: this.parseBitwiseXor() };
        return left;
    }

    parseBitwiseXor() {
        let left = this.parseBitwiseAnd();
        while (this.match('^')) left = { type: 'Binary', operator: '^', left, right: this.parseBitwiseAnd() };
        return left;
    }

    parseBitwiseAnd() {
        let left = this.parseEquality();
        while (this.match('&')) left = { type: 'Binary', operator: '&', left, right: this.parseEquality() };
        return left;
    }

    parseEquality() {
        let left = this.parseComparison();
        while (this.is('==') || this.is('!=')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseComparison() };
        }
        return left;
    }

    parseComparison() {
        let left = this.parseShift();
        while (this.is('<') || this.is('>') || this.is('<=') || this.is('>=')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseShift() };
        }
        return left;
    }

    parseShift() {
        let left = this.parseAdditive();
        while (this.is('<<') || this.is('>>') || this.is('>>>')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseAdditive() };
        }
        return left;
    }

    parseAdditive() {
        let left = this.parseMultiplicative();
        while (this.is('+') || this.is('-')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseMultiplicative() };
        }
        return left;
    }

    parseMultiplicative() {
        let left = this.parseExponent();
        while (this.is('*') || this.is('/') || this.is('%')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseExponent() };
        }
        return left;
    }

    parseExponent() {
        let left = this.parseUnary();
        if (this.match('**')) left = { type: 'Binary', operator: '**', left, right: this.parseExponent() };
        return left;
    }

    parseUnary() {
        if (this.is('~') || this.is('!') || this.is('-') || this.is('+')) {
            const operator = this.next().value;
            return { type: 'Unary', operator, argument: this.parseUnary() };
        }
        return this.parsePrimary();
    }

    parsePrimary() {
        const token = this.next();
        if (token.type === 'number') {
            const value = /^0x/i.test(token.value) ? parseInt(token.value, 16) : Number(token.value);
            if (!Number.isFinite(value)) throw new Error('Invalid number in bytebeat expression');
            return { type: 'Number', value };
        }
        if (token.type === 'identifier') {
            if (this.match('(')) {
                if (!FUNCTIONS.has(token.value)) throw new Error('Unsupported function “' + token.value + '”');
                const args = [];
                if (!this.is(')')) {
                    do { args.push(this.parseConditional()); } while (this.match(','));
                }
                this.expect(')');
                return { type: 'Call', name: token.value, args };
            }
            if (token.value === 't') return { type: 'Variable', name: 't' };
            if (token.value === 'sr' || token.value === 'sampleRate') return { type: 'Variable', name: 'sr' };
            if (CONSTANTS[token.value]) return { type: 'Constant', name: CONSTANTS[token.value] };
            throw new Error('Unknown name “' + token.value + '” in bytebeat expression');
        }
        if (token.value === '(') {
            const expression = this.parseConditional();
            this.expect(')');
            return expression;
        }
        throw new Error('Unexpected “' + (token.value || 'end') + '” in bytebeat expression');
    }
}

function toJs(node) {
    switch (node.type) {
        case 'Number': return '(' + node.value + ')';
        case 'Variable': return node.name;
        case 'Constant': return node.name;
        case 'Unary': return '(' + node.operator + toJs(node.argument) + ')';
        case 'Binary': return '(' + toJs(node.left) + node.operator + toJs(node.right) + ')';
        case 'Logical': return '(' + toJs(node.left) + node.operator + toJs(node.right) + ')';
        case 'Conditional': return '(' + toJs(node.test) + '?' + toJs(node.consequent) + ':' + toJs(node.alternate) + ')';
        case 'Call': return 'Math.' + node.name + '(' + node.args.map(toJs).join(',') + ')';
        default: throw new Error('Invalid bytebeat expression');
    }
}

export function compileBytebeat(expression) {
    const ast = new BytebeatParser(tokenize(expression)).parse();
    const source = '"use strict"; return function (t, sr) { return (' + toJs(ast) + '); };';
    try {
        return new Function(source)();
    } catch {
        throw new Error('Could not compile bytebeat expression');
    }
}

function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, number));
}

export function renderBytebeat(expression, options = {}) {
    const sampleRate = Math.round(clampNumber(options.sampleRate, 4000, MAX_SAMPLE_RATE, 8000));
    const duration = clampNumber(options.duration, 0.1, MAX_DURATION, 8);
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const signed = String(options.mode || 'byte') === 'signed';
    const evaluate = compileBytebeat(expression);
    const samples = new Float32Array(length);
    for (let index = 0; index < length; index++) {
        const byte = Number(evaluate(index, sampleRate)) & 255;
        samples[index] = signed ? (byte - 128) / 128 : (byte / 127.5) - 1;
    }
    return { samples, sampleRate, duration, mode: signed ? 'signed' : 'byte' };
}

let audioContext = null;
let active = null;

function ensureAudioContext() {
    if (!audioContext) {
        const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContextClass) throw new Error('Web Audio is not available in this browser');
        audioContext = new AudioContextClass();
    }
    if (audioContext.state === 'suspended') {
        try { audioContext.resume(); } catch { /* resume after a user gesture */ }
    }
    return audioContext;
}

export function stopBytebeat() {
    if (!active) return false;
    const { source, gain, onEnded } = active;
    active = null;
    try { source.onended = null; } catch { /* ignore */ }
    try { source.stop(); } catch { /* already stopped */ }
    try { source.disconnect(); } catch { /* ignore */ }
    try { gain.disconnect(); } catch { /* ignore */ }
    if (typeof onEnded === 'function') onEnded();
    return true;
}

export function playBytebeat(expression, options = {}) {
    const rendered = renderBytebeat(expression, options);
    const context = ensureAudioContext();
    stopBytebeat();
    const volume = clampNumber(options.volume, 0, MAX_VOLUME, 0.18);
    const loop = options.loop !== false;
    const buffer = context.createBuffer(1, rendered.samples.length, rendered.sampleRate);
    if (typeof buffer.copyToChannel === 'function') buffer.copyToChannel(rendered.samples, 0);
    else buffer.getChannelData(0).set(rendered.samples);
    const gain = context.createGain();
    gain.gain.value = volume;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain);
    gain.connect(context.destination);
    const state = {
        expression: String(expression),
        sampleRate: rendered.sampleRate,
        duration: rendered.duration,
        mode: rendered.mode,
        loop,
        volume,
        samples: rendered.samples,
        source,
        gain,
        startedAt: context.currentTime,
        get playing() { return active === state; },
    };
    active = state;
    source.onended = () => {
        if (active === state) active = null;
    };
    source.start();
    return state;
}

/**
 * Play a pre-rendered PCM buffer, reusing the same single active voice as the
 * bytebeat player. Used by the Monoxide audio-sequence port, which synthesises
 * 16-bit samples instead of bytebeat bytes.
 */
export function playSamples(samples, sampleRate, options = {}) {
    const context = ensureAudioContext();
    stopBytebeat();
    const volume = clampNumber(options.volume, 0, MAX_VOLUME, 0.18);
    const loop = options.loop !== false;
    const rate = Math.round(clampNumber(sampleRate, 4000, MAX_SAMPLE_RATE, 8000));
    const data = samples instanceof Float32Array ? samples : Float32Array.from(samples);
    const buffer = context.createBuffer(1, Math.max(1, data.length), rate);
    if (typeof buffer.copyToChannel === 'function') buffer.copyToChannel(data, 0);
    else buffer.getChannelData(0).set(data);
    const gain = context.createGain();
    gain.gain.value = volume;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain);
    gain.connect(context.destination);
    const state = {
        expression: String(options.label ?? 'samples'),
        sampleRate: rate,
        duration: data.length / rate,
        mode: 'pcm16',
        loop,
        volume,
        samples: data,
        source,
        gain,
        startedAt: context.currentTime,
        get playing() { return active === state; },
    };
    active = state;
    source.onended = () => {
        if (active === state) active = null;
    };
    source.start();
    return state;
}

export function setBytebeatVolume(value) {
    if (!active) return false;
    active.volume = clampNumber(value, 0, MAX_VOLUME, active.volume);
    try { active.gain.gain.value = active.volume; } catch { /* ignore */ }
    return true;
}

export function getBytebeatState() {
    if (!active) return null;
    return {
        expression: active.expression,
        sampleRate: active.sampleRate,
        duration: active.duration,
        mode: active.mode,
        loop: active.loop,
        volume: active.volume,
        playing: true,
    };
}

export const BYTEBEAT_DEFAULT_EXPRESSION = BYTEBEAT_PRESETS[0].expression;
