/* yanderOS 10 - YDS (yanderOS Script) interpreter.
 *
 * YDS is a small, sandboxed scripting language for the simulated desktop. It
 * deliberately has no access to window, document, localStorage, fetch, eval or
 * arbitrary JavaScript. Scripts can only call the functions passed in through
 * the API object. That keeps uploaded .yds files from touching the real page.
 */

const KEYWORDS = new Set([
    'let', 'var', 'const', 'if', 'else', 'while', 'for', 'repeat', 'break', 'continue',
    'return', 'function', 'fn', 'true', 'false', 'null', 'undefined',
]);

const MULTI_OPERATORS = [
    '===', '!==', '>>>', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>',
    '+=', '-=', '*=', '/=', '%=', '++', '--',
];

function tokenize(source) {
    const tokens = [];
    let index = 0;
    let line = 1;
    const length = source.length;
    const push = (type, value, tokenLine) => tokens.push({ type, value, line: tokenLine });

    while (index < length) {
        const char = source[index];
        const next = source[index + 1];

        if (char === '\n') { line++; index++; continue; }
        if (/\s/.test(char)) { index++; continue; }

        if (char === '#' || (char === '/' && next === '/')) {
            while (index < length && source[index] !== '\n') index++;
            continue;
        }
        if (char === '/' && next === '*') {
            index += 2;
            while (index < length && !(source[index] === '*' && source[index + 1] === '/')) {
                if (source[index] === '\n') line++;
                index++;
            }
            index += 2;
            continue;
        }

        if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(next))) {
            const start = index;
            if (char === '0' && /[xX]/.test(next)) {
                index += 2;
                while (index < length && /[0-9a-fA-F]/.test(source[index])) index++;
            } else {
                while (index < length && /[0-9]/.test(source[index])) index++;
                if (source[index] === '.') {
                    index++;
                    while (index < length && /[0-9]/.test(source[index])) index++;
                }
                if (/[eE]/.test(source[index])) {
                    index++;
                    if (/[+-]/.test(source[index])) index++;
                    while (index < length && /[0-9]/.test(source[index])) index++;
                }
            }
            push('number', source.slice(start, index), line);
            continue;
        }

        if (char === '"' || char === "'" || char === '`') {
            const quote = char;
            const startLine = line;
            let value = '';
            index++;
            while (index < length && source[index] !== quote) {
                let current = source[index];
                if (current === '\\') {
                    index++;
                    const escape = source[index];
                    if (escape === 'n') value += '\n';
                    else if (escape === 't') value += '\t';
                    else if (escape === 'r') value += '\r';
                    else if (escape === '0') value += '\0';
                    else if (escape === 'u') {
                        const hex = source.slice(index + 1, index + 5);
                        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
                            value += String.fromCharCode(parseInt(hex, 16));
                            index += 4;
                        }
                    } else if (escape == null) {
                        break;
                    } else {
                        value += escape;
                    }
                } else {
                    if (current === '\n') line++;
                    value += current;
                }
                index++;
            }
            if (source[index] !== quote) throw new Error('Unterminated string on line ' + startLine);
            index++;
            push('string', value, startLine);
            continue;
        }

        if (/[A-Za-z_$]/.test(char)) {
            const start = index;
            while (index < length && /[A-Za-z0-9_$]/.test(source[index])) index++;
            const value = source.slice(start, index);
            push(KEYWORDS.has(value) ? 'keyword' : 'identifier', value, line);
            continue;
        }

        const multi = MULTI_OPERATORS.find(operator => source.startsWith(operator, index));
        if (multi) {
            push('operator', multi, line);
            index += multi.length;
            continue;
        }

        if ('+-*/%=<>!?:,;.()[]{}|&^~'.includes(char)) {
            push('operator', char, line);
            index++;
            continue;
        }

        throw new Error('Unexpected character “' + char + '” on line ' + line);
    }

    push('eof', '', line);
    return tokens;
}

class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.position = 0;
    }

    peek(offset = 0) { return this.tokens[this.position + offset] || this.tokens[this.tokens.length - 1]; }
    next() { return this.tokens[this.position++]; }
    is(value) { return this.peek().value === value; }
    match(value) { if (this.is(value)) { this.position++; return true; } return false; }
    expect(value) {
        if (!this.match(value)) throw new Error('Expected “' + value + '” on line ' + this.peek().line + ', found “' + (this.peek().value || 'end of file') + '”');
    }
    skipSeparators() { while (this.is(';')) this.position++; }

    parseProgram() {
        const body = [];
        this.skipSeparators();
        while (this.peek().type !== 'eof') {
            body.push(this.parseStatement());
            this.skipSeparators();
        }
        return { type: 'Block', body, line: 1 };
    }

    parseBlock() {
        const line = this.peek().line;
        this.expect('{');
        const body = [];
        this.skipSeparators();
        while (!this.is('}')) {
            if (this.peek().type === 'eof') throw new Error('Missing } for block opened on line ' + line);
            body.push(this.parseStatement());
            this.skipSeparators();
        }
        this.expect('}');
        return { type: 'Block', body, line };
    }

    parseStatement() {
        this.skipSeparators();
        const token = this.peek();
        if (token.value === '{') return this.parseBlock();

        if (token.type === 'keyword') {
            if (token.value === 'let' || token.value === 'var' || token.value === 'const') return this.parseDeclaration();
            if (token.value === 'if') return this.parseIf();
            if (token.value === 'while') return this.parseWhile();
            if (token.value === 'repeat') return this.parseRepeat();
            if (token.value === 'for') return this.parseFor();
            if (token.value === 'function' || token.value === 'fn') return this.parseFunction();
            if (token.value === 'break') { this.next(); return { type: 'Break', line: token.line }; }
            if (token.value === 'continue') { this.next(); return { type: 'Continue', line: token.line }; }
            if (token.value === 'return') {
                this.next();
                const value = this.is(';') || this.is('}') ? null : this.parseExpression();
                return { type: 'Return', value, line: token.line };
            }
        }

        const expression = this.parseExpression();
        return { type: 'Expression', expression, line: token.line };
    }

    parseDeclaration() {
        const line = this.next().line;
        const declarations = [];
        do {
            const name = this.next();
            if (name.type !== 'identifier') throw new Error('Expected a variable name on line ' + name.line);
            let value = null;
            if (this.match('=')) value = this.parseExpression();
            declarations.push({ name: name.value, value });
        } while (this.match(','));
        return { type: 'Declare', declarations, line };
    }

    parseIf() {
        const line = this.next().line;
        this.expect('(');
        const test = this.parseExpression();
        this.expect(')');
        const consequent = this.parseStatement();
        let alternate = null;
        if (this.is('else')) {
            this.next();
            alternate = this.parseStatement();
        }
        return { type: 'If', test, consequent, alternate, line };
    }

    parseWhile() {
        const line = this.next().line;
        this.expect('(');
        const test = this.parseExpression();
        this.expect(')');
        return { type: 'While', test, body: this.parseStatement(), line };
    }

    parseRepeat() {
        const line = this.next().line;
        let count;
        if (this.match('(')) {
            count = this.parseExpression();
            this.expect(')');
        } else {
            count = this.parseExpression();
        }
        return { type: 'Repeat', count, body: this.parseStatement(), line };
    }

    parseFor() {
        const line = this.next().line;
        this.expect('(');
        let init = null;
        let test = null;
        let update = null;
        if (!this.is(';')) init = this.parseStatement();
        this.expect(';');
        if (!this.is(';')) test = this.parseExpression();
        this.expect(';');
        if (!this.is(')')) update = this.parseExpression();
        this.expect(')');
        return { type: 'For', init, test, update, body: this.parseStatement(), line };
    }

    parseFunction() {
        const line = this.next().line;
        const name = this.next();
        if (name.type !== 'identifier') throw new Error('Expected a function name on line ' + name.line);
        this.expect('(');
        const params = [];
        if (!this.is(')')) {
            do {
                const param = this.next();
                if (param.type !== 'identifier') throw new Error('Expected a parameter name on line ' + param.line);
                params.push(param.value);
            } while (this.match(','));
        }
        this.expect(')');
        const body = this.parseBlock();
        return { type: 'Function', name: name.value, params, body, line };
    }

    parseExpression() {
        const left = this.parseConditional();
        if (this.is('=') || this.is('+=') || this.is('-=') || this.is('*=') || this.is('/=') || this.is('%=')) {
            const operator = this.next().value;
            const value = this.parseExpression();
            return {
                type: 'Assign',
                operator,
                target: left,
                value: operator === '=' ? value : { type: 'Binary', operator: operator[0], left, right: value, line: left.line },
                line: left.line,
            };
        }
        return left;
    }

    parseConditional() {
        const test = this.parseOr();
        if (this.match('?')) {
            const consequent = this.parseExpression();
            this.expect(':');
            const alternate = this.parseExpression();
            return { type: 'Conditional', test, consequent, alternate, line: test.line };
        }
        return test;
    }

    parseOr() {
        let left = this.parseAnd();
        while (this.is('||')) {
            const operator = this.next().value;
            left = { type: 'Logical', operator, left, right: this.parseAnd(), line: left.line };
        }
        return left;
    }

    parseAnd() {
        let left = this.parseBitwiseOr();
        while (this.is('&&')) {
            const operator = this.next().value;
            left = { type: 'Logical', operator, left, right: this.parseBitwiseOr(), line: left.line };
        }
        return left;
    }

    parseBitwiseOr() {
        let left = this.parseBitwiseXor();
        while (this.is('|')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseBitwiseXor(), line: left.line };
        }
        return left;
    }

    parseBitwiseXor() {
        let left = this.parseBitwiseAnd();
        while (this.is('^')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseBitwiseAnd(), line: left.line };
        }
        return left;
    }

    parseBitwiseAnd() {
        let left = this.parseEquality();
        while (this.is('&')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseEquality(), line: left.line };
        }
        return left;
    }

    parseEquality() {
        let left = this.parseComparison();
        while (this.is('==') || this.is('!=') || this.is('===') || this.is('!==')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseComparison(), line: left.line };
        }
        return left;
    }

    parseComparison() {
        let left = this.parseShift();
        while (this.is('<') || this.is('>') || this.is('<=') || this.is('>=')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseShift(), line: left.line };
        }
        return left;
    }

    parseShift() {
        let left = this.parseAdditive();
        while (this.is('<<') || this.is('>>') || this.is('>>>')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseAdditive(), line: left.line };
        }
        return left;
    }

    parseAdditive() {
        let left = this.parseMultiplicative();
        while (this.is('+') || this.is('-')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseMultiplicative(), line: left.line };
        }
        return left;
    }

    parseMultiplicative() {
        let left = this.parseUnary();
        while (this.is('*') || this.is('/') || this.is('%')) {
            const operator = this.next().value;
            left = { type: 'Binary', operator, left, right: this.parseUnary(), line: left.line };
        }
        return left;
    }

    parseUnary() {
        if (this.is('!') || this.is('-') || this.is('+') || this.is('~')) {
            const operator = this.next().value;
            return { type: 'Unary', operator, argument: this.parseUnary(), line: this.peek().line };
        }
        if (this.is('++') || this.is('--')) {
            const operator = this.next().value;
            return { type: 'Update', operator, prefix: true, target: this.parseUnary(), line: this.peek().line };
        }
        return this.parsePostfix();
    }

    parsePostfix() {
        let expression = this.parsePrimary();
        while (this.is('[') || this.is('.') || this.is('(') || this.is('++') || this.is('--')) {
            if (this.match('[')) {
                const index = this.parseExpression();
                this.expect(']');
                expression = { type: 'Member', object: expression, index, line: expression.line };
            } else if (this.match('.')) {
                const property = this.next();
                if (property.type !== 'identifier') throw new Error('Expected a property name on line ' + property.line);
                expression = { type: 'Member', object: expression, property: property.value, line: expression.line };
            } else if (this.match('(')) {
                const args = [];
                if (!this.is(')')) {
                    do { args.push(this.parseExpression()); } while (this.match(','));
                }
                this.expect(')');
                expression = { type: 'Call', callee: expression, args, line: expression.line };
            } else {
                const operator = this.next().value;
                expression = { type: 'Update', operator, prefix: false, target: expression, line: expression.line };
            }
        }
        return expression;
    }

    parsePrimary() {
        const token = this.next();
        if (token.type === 'number') {
            const value = /^0x/i.test(token.value) ? parseInt(token.value, 16) : Number(token.value);
            return { type: 'Literal', value, line: token.line };
        }
        if (token.type === 'string') return { type: 'Literal', value: token.value, line: token.line };
        if (token.type === 'keyword') {
            if (token.value === 'true') return { type: 'Literal', value: true, line: token.line };
            if (token.value === 'false') return { type: 'Literal', value: false, line: token.line };
            if (token.value === 'null' || token.value === 'undefined') return { type: 'Literal', value: null, line: token.line };
        }
        if (token.type === 'identifier') {
            if (this.match('(')) {
                const args = [];
                if (!this.is(')')) {
                    do { args.push(this.parseExpression()); } while (this.match(','));
                }
                this.expect(')');
                return { type: 'Call', callee: { type: 'Identifier', name: token.value, line: token.line }, args, line: token.line };
            }
            return { type: 'Identifier', name: token.value, line: token.line };
        }
        if (token.value === '(') {
            const expression = this.parseExpression();
            this.expect(')');
            return expression;
        }
        if (token.value === '[') {
            const elements = [];
            if (!this.is(']')) {
                do { elements.push(this.parseExpression()); } while (this.match(','));
            }
            this.expect(']');
            return { type: 'Array', elements, line: token.line };
        }
        if (token.value === '{') {
            const properties = [];
            if (!this.is('}')) {
                do {
                    const key = this.next();
                    if (!['identifier', 'string', 'number'].includes(key.type)) {
                        throw new Error('Expected a property name on line ' + key.line);
                    }
                    const name = key.type === 'number' ? Number(key.value) : key.value;
                    this.expect(':');
                    properties.push({ name, value: this.parseExpression() });
                } while (this.match(','));
            }
            this.expect('}');
            return { type: 'Object', properties, line: token.line };
        }
        throw new Error('Unexpected token “' + (token.value || token.type) + '” on line ' + token.line);
    }
}

class Environment {
    constructor(parent = null) {
        this.parent = parent;
        this.values = new Map();
    }

    has(name) {
        return this.values.has(name) || Boolean(this.parent && this.parent.has(name));
    }

    get(name) {
        if (this.values.has(name)) return this.values.get(name);
        if (this.parent) return this.parent.get(name);
        return undefined;
    }

    set(name, value) {
        if (this.values.has(name)) this.values.set(name, value);
        else if (this.parent && this.parent.has(name)) this.parent.set(name, value);
        else this.values.set(name, value);
        return value;
    }

    declare(name, value) {
        this.values.set(name, value);
        return value;
    }
}

class StopSignal extends Error {}
class BreakSignal extends Error {}
class ContinueSignal extends Error {}
class ReturnSignal extends Error {
    constructor(value) {
        super('return');
        this.value = value;
    }
}

function isTruthy(value) {
    return Boolean(value);
}

function stringify(value) {
    if (typeof value === 'string') return value;
    if (value == null) return String(value);
    if (typeof value === 'object') {
        try { return JSON.stringify(value); } catch { return String(value); }
    }
    return String(value);
}

export function createYdsRunner(source, api = {}, options = {}) {
    const onLog = typeof options.onLog === 'function' ? options.onLog : () => {};
    const onError = typeof options.onError === 'function' ? options.onError : () => {};
    const sourceText = String(source ?? '');
    const directive = /@yds-max-steps\s+(\d+)/i.exec(sourceText);
    const maxSteps = Math.max(1000, Number(directive?.[1]) || Number(options.maxSteps) || 250000);
    let stopped = false;
    let steps = 0;
    const timers = new Set();
    let ast;
    try {
        ast = new Parser(tokenize(sourceText)).parseProgram();
    } catch (error) {
        const result = { ok: false, stopped: false, error: error.message };
        onError(error.message);
        return {
            promise: Promise.resolve(result),
            stop() {},
            get stopped() { return false; },
        };
    }

    const stopError = () => new StopSignal('Script stopped');
    const sleep = ms => new Promise(resolve => {
        if (stopped) return resolve();
        const wait = Math.min(60000, Math.max(0, Number(ms) || 0));
        const timer = setTimeout(() => { timers.delete(timer); resolve(); }, wait);
        timers.add(timer);
    });

    const checkStop = async () => {
        if (stopped) throw stopError();
        steps++;
        if (steps > maxSteps) throw new Error('Script exceeded ' + maxSteps + ' steps');
        if (steps % 400 === 0) {
            await new Promise(resolve => setTimeout(resolve, 0));
            if (stopped) throw stopError();
        }
    };

    const helpers = {
        Print: (...args) => { onLog(args.map(stringify).join(' ')); return 0; },
        print: (...args) => { onLog(args.map(stringify).join(' ')); return 0; },
        Log: (...args) => { onLog(args.map(stringify).join(' ')); return 0; },
        sleep,
        Sleep: sleep,
        wait: sleep,
        exit: () => { throw stopError(); },
        random: (min, max) => {
            if (min == null) return Math.random();
            if (max == null) return Math.random() * Number(min);
            const low = Math.ceil(Number(min));
            const high = Math.floor(Number(max));
            return Math.floor(Math.random() * (high - low + 1)) + low;
        },
        randomInt: (min, max) => {
            const low = Math.ceil(Number(min) || 0);
            const high = Math.floor(Number(max) || 0);
            return Math.floor(Math.random() * (high - low + 1)) + low;
        },
        round: value => Math.round(Number(value)),
        floor: value => Math.floor(Number(value)),
        ceil: value => Math.ceil(Number(value)),
        abs: value => Math.abs(Number(value)),
        min: (...values) => Math.min(...values.map(Number)),
        max: (...values) => Math.max(...values.map(Number)),
        sqrt: value => Math.sqrt(Number(value)),
        cbrt: value => Math.cbrt(Number(value)),
        pow: (base, exponent) => Math.pow(Number(base), Number(exponent)),
        sin: value => Math.sin(Number(value)),
        cos: value => Math.cos(Number(value)),
        tan: value => Math.tan(Number(value)),
        asin: value => Math.asin(Number(value)),
        acos: value => Math.acos(Number(value)),
        atan: value => Math.atan(Number(value)),
        atan2: (y, x) => Math.atan2(Number(y), Number(x)),
        sinh: value => Math.sinh(Number(value)),
        cosh: value => Math.cosh(Number(value)),
        tanh: value => Math.tanh(Number(value)),
        exp: value => Math.exp(Number(value)),
        expm1: value => Math.expm1(Number(value)),
        log: value => Math.log(Number(value)),
        log10: value => Math.log10(Number(value)),
        log2: value => Math.log2(Number(value)),
        hypot: (...values) => Math.hypot(...values.map(Number)),
        fmod: (left, right) => Number(left) % Number(right),
        ldexp: (value, exponent) => Number(value) * Math.pow(2, Number(exponent)),
        scalbn: (value, exponent) => Number(value) * Math.pow(2, Number(exponent)),
        trunc: value => Math.trunc(Number(value)),
        sign: value => Math.sign(Number(value)),
        clamp: (value, low, high) => Math.min(Number(high), Math.max(Number(low), Number(value))),
        lerp: (start, end, amount) => Number(start) + (Number(end) - Number(start)) * Number(amount),
        pi: () => Math.PI,
        now: () => Date.now(),
        len: value => value == null ? 0 : (typeof value === 'string' || Array.isArray(value)) ? value.length : Object.keys(value).length,
        str: stringify,
        num: value => Number(value) || 0,
        debug: value => { onLog('[debug] ' + stringify(value)); return value; },
    };

    const builtins = { ...helpers, ...api };

    async function evaluate(node, env) {
        await checkStop();
        switch (node.type) {
            case 'Literal':
                return node.value;
            case 'Identifier':
                if (env.has(node.name)) return env.get(node.name);
                if (Object.prototype.hasOwnProperty.call(builtins, node.name)) return builtins[node.name];
                throw new Error('Unknown name “' + node.name + '” on line ' + node.line);
            case 'Array':
                return Promise.all(node.elements.map(element => evaluate(element, env)));
            case 'Object': {
                const object = {};
                for (const property of node.properties) object[property.name] = await evaluate(property.value, env);
                return object;
            }
            case 'Conditional':
                return isTruthy(await evaluate(node.test, env))
                    ? evaluate(node.consequent, env)
                    : evaluate(node.alternate, env);
            case 'Function': {
                const declared = async (...args) => {
                    const scope = new Environment(env);
                    node.params.forEach((param, index) => scope.declare(param, args[index]));
                    try {
                        await execute(node.body, scope);
                    } catch (error) {
                        if (error instanceof ReturnSignal) return error.value;
                        throw error;
                    }
                    return null;
                };
                declared.ydsName = node.name;
                declared.ydsParams = node.params;
                return declared;
            }
            case 'Unary': {
                const value = await evaluate(node.argument, env);
                if (node.operator === '!') return !isTruthy(value);
                if (node.operator === '-') return -Number(value);
                if (node.operator === '~') return ~Number(value);
                return Number(value);
            }
            case 'Logical': {
                const left = await evaluate(node.left, env);
                if (node.operator === '&&') return isTruthy(left) ? evaluate(node.right, env) : left;
                return isTruthy(left) ? left : evaluate(node.right, env);
            }
            case 'Binary': {
                const left = await evaluate(node.left, env);
                const right = await evaluate(node.right, env);
                switch (node.operator) {
                    case '+':
                        if (typeof left === 'string' || typeof right === 'string') return stringify(left) + stringify(right);
                        return Number(left) + Number(right);
                    case '-': return Number(left) - Number(right);
                    case '*': return Number(left) * Number(right);
                    case '/': return Number(left) / Number(right);
                    case '%': return Number(left) % Number(right);
                    case '&': return Number(left) & Number(right);
                    case '|': return Number(left) | Number(right);
                    case '^': return Number(left) ^ Number(right);
                    case '<<': return Number(left) << Number(right);
                    case '>>': return Number(left) >> Number(right);
                    case '>>>': return Number(left) >>> Number(right);
                    case '==': return left == right; // eslint-disable-line eqeqeq
                    case '!=': return left != right; // eslint-disable-line eqeqeq
                    case '===': return left === right;
                    case '!==': return left !== right;
                    case '<': return left < right;
                    case '>': return left > right;
                    case '<=': return left <= right;
                    case '>=': return left >= right;
                    default: throw new Error('Unknown operator ' + node.operator);
                }
            }
            case 'Member': {
                const object = await evaluate(node.object, env);
                if (object == null) throw new Error('Cannot read a property of ' + object + ' on line ' + node.line);
                if (node.property === 'length') return object.length ?? 0;
                if (node.property != null) {
                    if (typeof object === 'string' || Array.isArray(object)) {
                        if (node.property === 'join') return (...joinArgs) => joinArgs[0] == null ? object.join(',') : object.join(joinArgs[0]);
                        if (node.property === 'slice') return (...sliceArgs) => object.slice(...sliceArgs);
                    }
                    return object[node.property];
                }
                const index = await evaluate(node.index, env);
                return object[index];
            }
            case 'Assign': {
                const value = await evaluate(node.value, env);
                if (node.target.type === 'Identifier') return env.set(node.target.name, value);
                if (node.target.type === 'Member') {
                    const object = await evaluate(node.target.object, env);
                    const key = node.target.property ?? await evaluate(node.target.index, env);
                    object[key] = value;
                    return value;
                }
                throw new Error('Invalid assignment on line ' + node.line);
            }
            case 'Update': {
                const previous = await evaluate(node.target, env);
                const value = Number(previous) + (node.operator === '++' ? 1 : -1);
                if (node.target.type === 'Identifier') env.set(node.target.name, value);
                else if (node.target.type === 'Member') {
                    const object = await evaluate(node.target.object, env);
                    const key = node.target.property ?? await evaluate(node.target.index, env);
                    object[key] = value;
                } else {
                    throw new Error('Invalid update on line ' + node.line);
                }
                return node.prefix ? value : previous;
            }
            case 'Call': {
                let fn;
                if (node.callee.type === 'Identifier') {
                    fn = env.has(node.callee.name) ? env.get(node.callee.name) : builtins[node.callee.name];
                } else {
                    fn = await evaluate(node.callee, env);
                }
                if (typeof fn !== 'function') throw new Error('“' + (node.callee.name || 'expression') + '” is not a function on line ' + node.line);
                const args = [];
                for (const argument of node.args) args.push(await evaluate(argument, env));
                return fn(...args);
            }
            default:
                throw new Error('Unknown expression ' + node.type);
        }
    }

    async function execute(node, env) {
        await checkStop();
        if (!node) return;
        switch (node.type) {
            case 'Block': {
                const scope = new Environment(env);
                for (const statement of node.body) await execute(statement, scope);
                return;
            }
            case 'Expression':
                await evaluate(node.expression, env);
                return;
            case 'Declare':
                for (const declaration of node.declarations) {
                    const value = declaration.value ? await evaluate(declaration.value, env) : null;
                    env.declare(declaration.name, value);
                }
                return;
            case 'Function':
                env.declare(node.name, await evaluate(node, env));
                return;
            case 'If':
                if (isTruthy(await evaluate(node.test, env))) await execute(node.consequent, env);
                else if (node.alternate) await execute(node.alternate, env);
                return;
            case 'While':
                while (isTruthy(await evaluate(node.test, env))) {
                    try { await execute(node.body, env); }
                    catch (error) {
                        if (error instanceof BreakSignal) break;
                        if (error instanceof ContinueSignal) continue;
                        throw error;
                    }
                }
                return;
            case 'Repeat': {
                const count = Math.max(0, Math.floor(Number(await evaluate(node.count, env)) || 0));
                for (let index = 0; index < count; index++) {
                    try { await execute(node.body, env); }
                    catch (error) {
                        if (error instanceof BreakSignal) break;
                        if (error instanceof ContinueSignal) continue;
                        throw error;
                    }
                }
                return;
            }
            case 'For': {
                const scope = new Environment(env);
                if (node.init) await execute(node.init, scope);
                while (node.test == null || isTruthy(await evaluate(node.test, scope))) {
                    try { await execute(node.body, scope); }
                    catch (error) {
                        if (error instanceof BreakSignal) break;
                        if (error instanceof ContinueSignal) { /* fall through to update */ }
                        else throw error;
                    }
                    if (node.update) await evaluate(node.update, scope);
                }
                return;
            }
            case 'Break': throw new BreakSignal();
            case 'Continue': throw new ContinueSignal();
            case 'Return': throw new ReturnSignal(node.value ? await evaluate(node.value, env) : null);
            default:
                throw new Error('Unknown statement ' + node.type);
        }
    }

    const promise = (async () => {
        try {
            await execute(ast, new Environment());
            if (stopped) return { ok: false, stopped: true };
            onLog('Script finished.');
            return { ok: true, stopped: false };
        } catch (error) {
            if (error instanceof StopSignal || stopped) {
                return { ok: false, stopped: true };
            }
            const message = error?.message || String(error);
            onError(message);
            return { ok: false, stopped: false, error: message };
        } finally {
            timers.forEach(timer => clearTimeout(timer));
            timers.clear();
        }
    })();

    return {
        promise,
        stop() {
            stopped = true;
            timers.forEach(timer => clearTimeout(timer));
            timers.clear();
        },
        get stopped() { return stopped; },
    };
}

export async function runYds(source, api = {}, options = {}) {
    return createYdsRunner(source, api, options).promise;
}
