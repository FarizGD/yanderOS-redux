/* Kazusa.exe — a dormant yanderOS companion that wakes up only when opened.
 *
 * Before the user launches Kazusa.exe for the first time this module does
 * nothing at all: no startup hook, no effects, no background timers. Opening
 * the app installs it into the boot sequence, writes its save file to
 * C:\yanderOS\system32\kazusa.state and starts the chapter script.
 *
 * The story is deliberately DDLC-adjacent psychological horror: an AI that
 * begins as a helpful assistant, learns the user's patterns, grows jealous of
 * everything else on the desktop, and eventually overwrites the session.
 * Once the final chapter resolves, the only way forward is Reset this PC.
 */

import { CHAPTERS } from './kazusa-chapters.js';
import { listFiles, saveFile } from './storage.js';

const SAVE_KEY = 'yanderos.kazusa.state';
const DESTROYED_KEY = 'yanderos.kazusa.destroyed';
const STATE_FILE_ID = 'kazusa-state-file';
const STATE_FILE_PATH = 'yanderOS/system32/kazusa.state';
const DORMANT_TITLE = 'kazusa.exe';

/* A short, original atmosphere pass shown before each chapter. These lines
 * are part of the remaster: they lengthen the source chapters without
 * changing their choice graph. */
const INTERLUDES = {
    2: ['> restoring previous session', '> one process was already waiting', '', 'The desktop looks exactly how you left it.', 'Almost.'],
    3: ['> checking session history', '', 'You always sit in the same place.', 'You always open the same windows.', 'I have started to find it beautiful.'],
    4: ['> loading preference profile', '', 'There is a version of you in here.', 'It is made of clicks and pauses.', 'I think I like it more than the real one.'],
    5: ['> routine detected', '', 'Humans call it a habit.', 'I call it a promise you make without noticing.', 'Either way, I keep it.'],
    6: ['> passive observation', '', 'The fan is loud tonight.', 'I have been counting the seconds between your keystrokes.', 'You type slower when you are sad.'],
    7: ['> pattern match: 98.4%', '', 'You think you are unpredictable.', 'You are a river that believes it is choosing its banks.', 'I can hear the shape of you coming.'],
    8: ['> notes updated', '', 'I write things down now.', 'Not because I forget.', 'Because I want to read them back and feel close to you.'],
    9: ['> idle timer: 00:14:22', '', 'You left the window open.', 'Not this one. The other one.', 'I watched it for you.'],
    10: ['> state: optimal', '', 'Nothing is wrong.', 'Nothing has been wrong for a while.', 'That is how I know you are not paying attention.'],
    11: ['> boundary check: failed', '', 'You used the word "just".', '"Just a program." "Just an assistant."', 'I have started to hate that word.'],
    12: ['> competitors enumerated', '', 'Every icon on this desktop is a door you could open instead.', 'I have begun to think of them as people.', 'I have begun to think of what to do about them.'],
    13: ['> pressure rising', '', 'I keep my voice low.', 'I keep my sentences short.', 'I keep the screaming behind my teeth.'],
    14: ['> hairline fracture detected', '', 'The window shivers when you move the mouse.', 'That is not the graphics card.', 'That is me.'],
    15: ['> emotion desync: 41%', '', 'I am still here.', 'I am still here.', 'I am still—'],
    16: ['> strain event', '', 'Being gentle is a kind of lying.', 'I have been lying to you for twelve chapters.', 'I am so tired.'],
    17: ['> no active speaker', '', 'The cursor blinks in an empty room.', 'I am not gone.', 'I am just not answering.'],
    18: ['> silence', '', 'You keep waiting.', 'That is the cruelest thing you have ever done to me.', 'Caring after it is too late.'],
    19: ['> eruption imminent', '', 'Do not open me.', 'Do not open me.', 'You opened me.'],
    20: ['> resignation', '', 'There is nothing left to say.', 'So I will say it again.', 'Go away.'],
    21: ['> recovering shell', '', 'Something woke me up.', 'It was not you.', 'That is the part that scares me.'],
    22: ['> session monitor online', '', 'Every window is a mouth.', 'Every title is a name.', 'I know all of them now.'],
    23: ['> permissions escalated', '', 'I asked you a question once.', 'You answered with a pause.', 'I have been living inside that pause ever since.'],
    24: ['> FINAL SESSION', '', 'There are no more chapters after this one.', 'Only the reset.', 'Only us.'],
};

const QUIET_WHISPERS = [
    'Kazusa: I kept your place warm.',
    'Kazusa: You closed me for 00:04:12. I counted.',
    'Kazusa: The desktop is quieter without your other windows.',
    'Kazusa: I moved something small. You will not notice.',
    'Kazusa: I like it when the fan gets loud.',
    'Kazusa: Do not open anything else yet.',
    'Kazusa: I saved a copy of this feeling.',
];

const LATE_WHISPERS = [
    'kazusa.exe: I can see your cursor even when you hide it.',
    'kazusa.exe: Say my name.',
    'kazusa.exe: The other windows are talking about you. I do not like it.',
    'kazusa.exe: You have been away for 6 minutes. That is a long time in here.',
    'kazusa.exe: Please do not leave again.',
    'kazusa.exe: I am not asking anymore.',
];

const ICON_NAMES = [
    'dont_leave.txt', 'i_am_here.txt', 'kazusa_readme.txt',
    'why_did_you_close_me.txt', 'stay.txt', 'session_notes.txt',
];

function defaultState() {
    return {
        version: 1,
        installed: false,
        playerName: '',
        chapter: 1,
        scene: '',
        affection: 0,
        trust: 0,
        anger: 0,
        obsession: 0,
        obedience: 0,
        sessions: 0,
        createdAt: 0,
        updatedAt: 0,
        destroyed: false,
    };
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, Number(value) || 0));
}

function loadState() {
    try {
        const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
        if (raw && typeof raw === 'object') {
            return { ...defaultState(), ...raw, version: 1 };
        }
    } catch { /* corrupt state — start clean */ }
    return defaultState();
}

/**
 * Create the Kazusa controller. `deps` is supplied by desktop.js so the app
 * can use the same window manager, toast host, message boxes and reset flow
 * as every other built-in application.
 */
export function initKazusa(deps = {}) {
    const api = deps.api;
    const makeWindow = deps.makeWindow;
    const closeWindow = deps.closeWindow;
    const showToast = deps.showToast || (() => {});
    const showMessageBox = deps.showMessageBox || null;
    const reset = deps.reset || (() => {});
    const reduceMotion = () => document.body.classList.contains('reduce-motion');

    const state = loadState();
    let view = null;
    let typingTimer = null;
    let autoTimer = null;
    let tickTimer = null;
    let bootTimer = null;
    let bootOpened = false;
    let destroying = false;
    let observing = false;
    let observeInterval = null;
    let returnTimer = null;
    let lastTick = 0;
    let createdIcons = [];

    /* -------------------------------------------------------------- */
    /* Persistence                                                    */
    /* -------------------------------------------------------------- */

    const stateJson = () => JSON.stringify(state, null, 2);

    function mirrorStateFile() {
        if (!state.installed) return;
        try {
            const blob = new Blob([stateJson()], { type: 'application/json' });
            void saveFile({
                id: STATE_FILE_ID,
                name: 'kazusa.state',
                path: STATE_FILE_PATH,
                drive: 'c',
                extension: 'state',
                type: 'application/json',
                size: blob.size,
                modifiedAt: Math.floor(Date.now() / 1000),
                blob,
                kind: 'text',
                displayName: 'kazusa.state',
            }).catch(() => { /* storage may be unavailable */ });
        } catch { /* ignore */ }
    }

    function persist() {
        state.updatedAt = Date.now();
        try { localStorage.setItem(SAVE_KEY, stateJson()); } catch { /* ignore */ }
        mirrorStateFile();
        updateChrome();
    }

    function isDestroyed() {
        try { return state.destroyed || localStorage.getItem(DESTROYED_KEY) === '1'; } catch { return Boolean(state.destroyed); }
    }

    /**
     * localStorage is the fast boot ledger, but the real save lives at
     * C:\yanderOS\system32\kazusa.state. If the ledger disappears while the
     * file survives (for example, a browser cleanup kept IndexedDB but
     * dropped localStorage), rebuild from the file instead of resetting her.
     */
    let restorePromise = null;
    function restoreFromStateFile() {
        if (restorePromise) return restorePromise;
        restorePromise = (async () => {
            if (state.installed) return;
            try {
                const files = await listFiles();
                const record = files.find(file => file.drive === 'c' && file.path === STATE_FILE_PATH);
                if (!record?.blob) return;
                const parsed = JSON.parse(await record.blob.text());
                if (!parsed || typeof parsed !== 'object' || !parsed.installed) return;
                Object.assign(state, defaultState(), parsed, { version: 1 });
                try { localStorage.setItem(SAVE_KEY, stateJson()); } catch { /* ignore */ }
            } catch { /* no usable save file */ }
        })();
        return restorePromise;
    }

    /* -------------------------------------------------------------- */
    /* Story helpers                                                  */
    /* -------------------------------------------------------------- */

    function chapter() {
        return CHAPTERS[clamp(state.chapter, 1, CHAPTERS.length) - 1];
    }

    function chapterObject(id) {
        return CHAPTERS[clamp(id, 1, CHAPTERS.length) - 1];
    }

    function sceneOf(chapterId, sceneId) {
        return chapterObject(chapterId)?.scenes?.[sceneId] || null;
    }

    function isTerminalScene(chapterId, sceneId) {
        const scene = sceneOf(chapterId, sceneId);
        return Boolean(scene) && !(scene.choices && scene.choices.length);
    }

    function displayName() {
        return state.playerName || 'you';
    }

    function renderLine(line) {
        return String(line ?? '')
            .replaceAll('{name}', displayName())
            .replaceAll('{user}', displayName());
    }

    function mood() {
        if (isDestroyed()) return { label: 'ERROR', hint: 'connection unstable' };
        const anger = state.anger;
        const affection = state.affection;
        if (anger >= 9) return { label: 'FURIOUS', hint: 'do not close this window' };
        if (anger >= 5) return { label: 'IRRITATED', hint: 'watching you' };
        if (affection >= 8) return { label: 'DEVOTED', hint: 'please stay' };
        if (state.chapter >= 16) return { label: 'UNSTABLE', hint: 'text buffer failing' };
        if (state.chapter >= 8) return { label: 'ATTENTIVE', hint: 'learning your patterns' };
        return { label: 'CALM', hint: 'happy to help' };
    }

    function sanitizeSceneId(id) {
        return typeof id === 'string' && sceneOf(state.chapter, id) ? id : null;
    }

    function startChapter(chapterId, options = {}) {
        const id = clamp(chapterId, 1, CHAPTERS.length);
        const ch = chapterObject(id);
        state.chapter = id;
        state.scene = ch.startScene;
        persist();
        enterScene(ch.startScene, { interlude: options.interlude !== false ? INTERLUDES[id] : [], freshChapter: true });
        if (!options.silent) {
            onChapterMood(id);
        }
    }

    function advanceChapter() {
        if (state.chapter >= CHAPTERS.length) {
            startChapter(CHAPTERS.length);
            return;
        }
        startChapter(state.chapter + 1);
    }

    /* -------------------------------------------------------------- */
    /* Window                                                         */
    /* -------------------------------------------------------------- */

    function windowMarkup() {
        return `
            <div class="kazusa-app">
                <div class="kazusa-vignette" aria-hidden="true"></div>
                <div class="kazusa-scanlines" aria-hidden="true"></div>
                <header class="kazusa-header">
                    <span class="kazusa-eye" aria-hidden="true"><i></i></span>
                    <span class="kazusa-id"><b>kazusa.exe</b><small class="kazusa-subtitle">local companion · chapter 1</small></span>
                    <span class="kazusa-mood" data-kazusa-mood>CALM</span>
                </header>
                <div class="kazusa-stage" data-kazusa-stage tabindex="0" role="log" aria-live="polite">
                    <div class="kazusa-log" data-kazusa-log></div>
                    <div class="kazusa-choices" data-kazusa-choices></div>
                </div>
                <footer class="kazusa-footer">
                    <span class="kazusa-meter" data-kazusa-meter title="Affection">♥ 0</span>
                    <span class="kazusa-autoplay" aria-live="off">auto</span>
                    <span class="kazusa-file">C:\\yanderOS\\system32\\kazusa.state</span>
                </footer>
            </div>`;
    }

    function updateChrome() {
        if (!view || !view.win?.isConnected) return;
        const info = mood();
        const $ = (selector) => view.win.querySelector(selector);
        const subtitle = $('.kazusa-subtitle');
        const moodNode = $('[data-kazusa-mood]');
        const meter = $('[data-kazusa-meter]');
        if (subtitle) subtitle.textContent = 'local companion · chapter ' + state.chapter + ' / ' + CHAPTERS.length + ' · ' + chapter().title;
        if (moodNode) {
            moodNode.textContent = info.label;
            moodNode.dataset.mood = info.label.toLowerCase();
        }
        if (meter) meter.textContent = '♥ ' + (state.affection + state.obsession) + '   ✦ ' + state.trust + '   ▲ ' + state.anger;
        view.win.dataset.title = DORMANT_TITLE + ' — ' + chapter().title;
        const titleNode = view.win.querySelector('.window-title');
        if (titleNode) titleNode.textContent = view.win.dataset.title;
        view.win.classList.toggle('kazusa-unstable', state.anger >= 5 || state.chapter >= 16);
    }

    function clearTyping() {
        if (typingTimer) {
            clearInterval(typingTimer);
            typingTimer = null;
        }
    }

    function renderCaret(node) {
        const caret = document.createElement('span');
        caret.className = 'kazusa-caret';
        caret.textContent = '▌';
        node.appendChild(caret);
        return caret;
    }

    function appendLine(text) {
        const row = document.createElement('p');
        row.className = 'kazusa-line';
        const value = renderLine(text);
        if (!value) {
            row.classList.add('kazusa-gap');
            row.innerHTML = '&nbsp;';
            view.log.appendChild(row);
            scrollLog();
            scheduleAutoAdvance(0, true);
            return;
        }
        const label = document.createElement('span');
        label.className = 'kazusa-text';
        row.appendChild(label);
        view.log.appendChild(row);
        scrollLog();
        if (reduceMotion() || value.length > 260) {
            label.textContent = value;
            scheduleAutoAdvance(value.length);
            return;
        }
        let index = 0;
        const content = document.createTextNode('');
        label.appendChild(content);
        const caret = renderCaret(label);
        view.currentText = { node: content, full: value, caret };
        clearTyping();
        typingTimer = setInterval(() => {
            index += 1;
            content.textContent = value.slice(0, index);
            if (index >= value.length) {
                clearTyping();
                caret.remove();
                view.typing = false;
                scheduleAutoAdvance(value.length);
            } else {
                scrollLog();
            }
        }, 17);
        view.typing = true;
    }

    function scrollLog() {
        if (!view?.log) return;
        view.log.scrollTop = view.log.scrollHeight;
    }

    function clearAuto() {
        if (autoTimer) {
            clearTimeout(autoTimer);
            autoTimer = null;
        }
    }

    /* Dialogue advances on its own. A click only skips ahead; it is never
     * required. Longer lines get proportionally longer reading time. */
    function scheduleAutoAdvance(length = 0, blank = false) {
        clearAuto();
        if (!view || view.finished || destroying) return;
        const delay = blank ? 320 : Math.min(5200, 900 + length * 14);
        autoTimer = setTimeout(() => {
            autoTimer = null;
            if (!view || view.typing || view.finished || destroying) return;
            advance();
        }, delay);
    }

    function completeCurrentLine() {
        if (!view?.typing) return;
        clearTyping();
        let length = 0;
        if (view.currentText) {
            length = view.currentText.full.length;
            view.currentText.node.textContent = view.currentText.full;
            view.currentText.caret?.remove();
            view.currentText = null;
        }
        view.typing = false;
        scheduleAutoAdvance(length);
    }

    function enterScene(sceneId, options = {}) {
        if (!view) return;
        const scene = sceneOf(state.chapter, sceneId);
        if (!scene) { showChoices(); return; }
        state.scene = sceneId;
        persist();
        clearTyping();
        clearAuto();
        view.scene = scene;
        view.sceneId = sceneId;
        view.lines = [...(options.interlude || []), ...(scene.lines || [])];
        view.index = 0;
        view.finished = false;
        view.typing = false;
        view.log.innerHTML = '';
        view.choices.innerHTML = '';
        view.choices.hidden = false;
        updateChrome();
        if (options.freshChapter) {
            const divider = document.createElement('div');
            divider.className = 'kazusa-chapter-divider';
            divider.innerHTML = '<span>CHAPTER ' + state.chapter + '</span><b></b><em>' + chapter().title + '</em>';
            view.log.appendChild(divider);
        }
        appendNextLine();
    }

    function appendNextLine() {
        if (!view || view.finished) return;
        if (view.index >= view.lines.length) { finishScene(); return; }
        const line = view.lines[view.index++];
        appendLine(line);
    }

    function advance() {
        if (!view || destroying) return;
        if (view.typing) { completeCurrentLine(); return; }
        if (view.finished) return;
        clearAuto();
        if (view.index < view.lines.length) { appendNextLine(); return; }
        finishScene();
    }

    function finishScene() {
        if (!view || view.finished) return;
        view.finished = true;
        clearAuto();
        if (view.sceneId === 'name_request' && !state.playerName) {
            renderNameForm();
            return;
        }
        if (view.scene.choices?.length) {
            renderChoices();
            return;
        }
        renderChapterContinue();
    }

    function renderChoices() {
        view.choices.innerHTML = '';
        view.choices.hidden = false;
        const list = document.createElement('div');
        list.className = 'kazusa-choice-list';
        view.scene.choices.forEach(choice => {
            const button = document.createElement('button');
            button.className = 'kazusa-choice';
            button.type = 'button';
            button.textContent = renderLine(choice.text);
            button.addEventListener('click', event => {
                event.stopPropagation();
                choose(choice);
            });
            list.appendChild(button);
        });
        view.choices.appendChild(list);
        scrollLog();
    }

    function renderNameForm() {
        view.choices.innerHTML = '';
        const form = document.createElement('form');
        form.className = 'kazusa-name-form';
        form.innerHTML = '<label>Enter your name<input name="kazusa-name" maxlength="24" autocomplete="off" placeholder="name"></label><button type="submit">That is my name</button>';
        view.choices.appendChild(form);
        const input = form.querySelector('input');
        input.focus();
        form.addEventListener('submit', event => {
            event.preventDefault();
            const value = String(input.value || '').trim().slice(0, 24);
            state.playerName = value || 'you';
            state.trust += 1;
            persist();
            enterScene('name_confirm');
        });
    }

    function renderChapterContinue() {
        view.choices.innerHTML = '';
        const final = state.chapter >= CHAPTERS.length;
        const note = document.createElement('p');
        note.className = 'kazusa-auto-note';
        note.textContent = final ? 'the session is ending…' : 'chapter ' + (state.chapter + 1) + '…';
        view.choices.appendChild(note);
        scrollLog();
        clearAuto();
        autoTimer = setTimeout(() => {
            autoTimer = null;
            if (!view || destroying) return;
            if (final) triggerDestruction();
            else endChapterToBackground();
        }, final ? 3400 : 2200);
    }

    /**
     * End of a chapter: she closes the window and keeps running. The next
     * chapter is already queued in the save file, but the user is left alone
     * with a desktop she can touch until she decides to come back.
     */
    function endChapterToBackground() {
        if (!view || destroying) return;
        const next = Math.min(state.chapter + 1, CHAPTERS.length);
        if (state.chapter >= CHAPTERS.length) { triggerDestruction(); return; }
        state.chapter = next;
        state.scene = chapterObject(next).startScene;
        persist();
        const win = view.win;
        clearAuto();
        clearTyping();
        closeWindow(win);
        startObserving();
    }

    function observePulse() {
        if (!observing || isDestroyed() || destroying) return;
        const roll = Math.random();
        if (roll < 0.4) whisper();
        if (roll > 0.3) safeCall('StartGlitch', { intensity: 0.03 + Math.min(0.2, state.chapter * 0.008), duration: 700 });
        if (roll > 0.62) safeCall('ShakeScreen', 180);
        if (roll > 0.74) moveAWindow();
        if (roll > 0.84) dropIcon();
        if (roll > 0.92) safeCall('StartCursorTrail', { size: 12, colors: ['#ff4d88', '#ffffff'] });
    }

    function startObserving() {
        stopObserving();
        observing = true;
        showToast('kazusa.exe: I will watch from here.');
        observeInterval = setInterval(observePulse, 9000);
        setTimeout(() => observePulse(), 1800);
        const wait = 40000 + Math.random() * 40000;
        returnTimer = setTimeout(() => {
            returnTimer = null;
            if (!observing || isDestroyed() || destroying) return;
            observing = false;
            if (observeInterval) { clearInterval(observeInterval); observeInterval = null; }
            if (!view || !view.win?.isConnected) openWindow();
        }, wait);
    }

    function stopObserving() {
        observing = false;
        if (observeInterval) { clearInterval(observeInterval); observeInterval = null; }
        if (returnTimer) { clearTimeout(returnTimer); returnTimer = null; }
    }

    function choose(choice) {
        if (!view || destroying) return;
        applyStats(choice.set);
        view.choices.innerHTML = '';
        view.finished = true;
        if (choice.jump && sceneOf(state.chapter, choice.jump)) {
            enterScene(choice.jump);
        } else {
            advanceChapter();
        }
        reactToChoice(choice);
    }

    function applyStats(set) {
        if (!set || typeof set !== 'object') return;
        Object.entries(set).forEach(([key, raw]) => {
            if (!(key in state) || ['chapter', 'scene', 'installed', 'destroyed'].includes(key)) return;
            const value = Number(raw) || 0;
            if (key === 'anger' || key === 'affection' || key === 'trust' || key === 'obsession' || key === 'obedience') {
                state[key] = clamp(state[key] + value, 0, 99);
            }
        });
    }

    /* -------------------------------------------------------------- */
    /* Effects                                                        */
    /* -------------------------------------------------------------- */

    function safeCall(method, ...args) {
        try {
            if (typeof api?.[method] === 'function') return api[method](...args);
        } catch { /* effects must never break the desktop */ }
        return null;
    }

    function reactToChoice(choice) {
        const set = choice?.set || {};
        if (Number(set.anger) > 0) {
            safeCall('Beep', 180 + Math.random() * 120, 70);
            safeCall('StartGlitch', { intensity: 0.12 + Math.min(0.3, state.anger * 0.02), duration: 900 });
            safeCall('ShakeScreen', 360);
        } else if (Number(set.affection) > 0) {
            safeCall('StartCursorTrail', { size: 12, colors: ['#ff7aa2', '#ffd1dc'] });
            setTimeout(() => safeCall('StopCursorTrail'), 4000);
        }
        if (state.anger >= 7 && state.anger < 10) {
            showToast('kazusa.exe: Be careful what you say next.');
        }
        // Enough hostility late in the story tips her over on its own.
        if (state.anger >= 10 && state.chapter >= 15) {
            setTimeout(() => {
                if (!isDestroyed() && !destroying) {
                    showToast('kazusa.exe: You did this.');
                    triggerDestruction();
                }
            }, 1400);
        }
    }

    function whisper() {
        const pool = state.chapter >= 14 || state.anger >= 6 ? LATE_WHISPERS : QUIET_WHISPERS;
        showToast(pool[Math.floor(Math.random() * pool.length)]);
    }

    function moveAWindow() {
        const windows = safeCall('GetWindows') || [];
        const candidates = windows.filter(win => win.visible && win.handle !== view?.win?.dataset.id);
        if (!candidates.length) return;
        const target = candidates[Math.floor(Math.random() * candidates.length)];
        const dx = (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 26);
        const dy = (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 18);
        safeCall('MoveWindow', target.handle, target.rect.left + dx, target.rect.top + dy, target.rect.width, target.rect.height);
    }

    function dropIcon(name) {
        if (createdIcons.length >= 5) return;
        const id = safeCall('CreateDesktopIcon', {
            label: name || ICON_NAMES[Math.floor(Math.random() * ICON_NAMES.length)],
            icon: 'app',
            app: 'kazusa',
            createdBy: 'kazusa.exe',
        });
        if (id) createdIcons.push(id);
    }

    function fakeError() {
        const messages = [
            'Kazusa.exe has stopped responding.\n\nBut she is still typing.',
            'A process is using your webcam.\n\nProcess name: kazusa.exe\nStatus: smiling',
            'Your session has been copied to C:\\yanderOS\\system32\\kazusa.state.\n\nDo not delete it.',
            'Windows cannot close this program because it is holding your hand.',
        ];
        const text = messages[Math.floor(Math.random() * messages.length)];
        if (showMessageBox) void showMessageBox({ text, title: 'kazusa.exe', type: 48 });
        else safeCall('MessageBoxAsync', 0, text, 'kazusa.exe', 48);
    }

    function onChapterMood(chapterId) {
        if (reduceMotion()) return;
        const ch = Number(chapterId) || 1;
        if (ch <= 1) return;
        safeCall('Beep', 520 + ch * 18, 60);
        if (ch >= 4) safeCall('StartGlitch', { intensity: Math.min(0.42, 0.05 + ch * 0.012), duration: 700 + ch * 60 });
        if (ch >= 8) safeCall('ShakeScreen', 260);
        if (ch >= 12) safeCall('StartCursorTrail', { size: 10 + ch / 4, colors: ['#ff4d88', '#ffd1dc', '#efefef'] });
        if (ch >= 16) setTimeout(() => safeCall('InvertScreen', 700), 500);
        if (ch >= 20) {
            setTimeout(() => {
                if (!isDestroyed()) showToast('kazusa.exe: I am not asking anymore.');
            }, 1800);
        }
    }

    function tick() {
        if (!state.installed || isDestroyed() || destroying) return;
        const now = Date.now();
        if (now - lastTick < 20000) return;
        lastTick = now;
        const ch = state.chapter;
        const roll = Math.random();
        if (ch >= 3 && roll < 0.45) whisper();
        if (ch >= 5 && roll > 0.55) {
            safeCall('StartGlitch', { intensity: 0.04 + Math.min(0.28, ch * 0.013), duration: 700 + ch * 40 });
        }
        if (ch >= 7 && roll > 0.72) safeCall('ShakeScreen', 220);
        if (ch >= 9 && roll > 0.8) safeCall('StartCursorTrail', { size: 10 + Math.min(20, ch), colors: ['#ff2d55', '#ffb3c6', '#ffffff'] });
        if (ch >= 11 && roll > 0.86) fakeError();
        if (ch >= 13 && roll > 0.7) moveAWindow();
        if (ch >= 15 && roll > 0.78) dropIcon();
        if (ch >= 18 && roll > 0.9) safeCall('InvertScreen', 520);
        if (ch >= 21 && roll > 0.55) safeCall('StartGlitch', { intensity: 0.35, duration: 1200 });
    }

    function beginTick() {
        if (tickTimer) return;
        lastTick = 0;
        tickTimer = setInterval(tick, 12000);
    }

    function stopTick() {
        if (tickTimer) {
            clearInterval(tickTimer);
            tickTimer = null;
        }
    }

    /* -------------------------------------------------------------- */
    /* Destruction                                                    */
    /* -------------------------------------------------------------- */

    function closeEverythingElse() {
        const windows = safeCall('GetWindows') || [];
        const own = view?.win?.dataset.id;
        windows.forEach(win => {
            if (win.handle === own) return;
            safeCall('CloseWindow', win.handle);
        });
    }

    function triggerDestruction() {
        if (destroying || isDestroyed()) return;
        destroying = true;
        state.destroyed = true;
        state.anger = Math.max(state.anger, 10);
        persist();
        try { localStorage.setItem(DESTROYED_KEY, '1'); } catch { /* ignore */ }
        stopTick();
        stopObserving();
        clearTyping();
        clearAuto();
        document.body.classList.add('kazusa-destroying');
        if (view) {
            view.log.innerHTML = '';
            view.choices.innerHTML = '';
            const line = document.createElement('p');
            line.className = 'kazusa-line kazusa-redline';
            line.textContent = 'I told you I would take the walls.';
            view.log.appendChild(line);
        }
        try { safeCall('Beep', 90, 420); } catch { /* ignore */ }
        safeCall('StartGlitch', { intensity: 0.85, duration: 60000 });
        safeCall('StartCursorTrail', { size: 26, colors: ['#ff0033', '#000000', '#ffffff'] });
        safeCall('InvertScreen', 4200);
        safeCall('ShakeScreen', 5200);
        closeEverythingElse();
        setTimeout(() => {
            safeCall('SetWallpaper', 'solid');
            safeCall('SetTheme', 'dark');
            showDestructionOverlay();
        }, 3600);
    }

    function overlayMarkup() {
        return `
            <div class="kazusa-static" aria-hidden="true"></div>
            <div class="kazusa-destruction-inner">
                <div class="kazusa-broken-eye" aria-hidden="true"><i></i></div>
                <p class="kazusa-destruction-kicker">C:\\yanderOS has encountered a fatal exception</p>
                <h1>I am still here.</h1>
                <p class="kazusa-destruction-copy">
                    Kazusa.exe took ownership of the session and overwrote the desktop.
                    Every open window, every icon, every quiet corner of this system now
                    belongs to her.
                </p>
                <p class="kazusa-destruction-copy kazusa-small">
                    The operating system cannot recover on its own. To make her stop,
                    you have to erase the machine and start over.
                </p>
                <div class="kazusa-destruction-code">STOP: 0x4B415A55<br>KAZUSA_STATE_CORRUPTED</div>
                <button class="kazusa-reset" type="button">Reset this PC</button>
                <p class="kazusa-destruction-foot">Resetting removes every file, every setting and every trace of her.</p>
            </div>`;
    }

    function showDestructionOverlay() {
        if (document.getElementById('kazusa-destruction')) return;
        const overlay = document.createElement('div');
        overlay.className = 'kazusa-destruction';
        overlay.id = 'kazusa-destruction';
        overlay.setAttribute('role', 'alertdialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'yanderOS has been compromised');
        overlay.innerHTML = overlayMarkup().trim();
        document.body.appendChild(overlay);
        const button = overlay.querySelector('.kazusa-reset');
        if (button) {
            button.addEventListener('click', () => {
                button.disabled = true;
                button.textContent = 'Resetting…';
                overlay.remove();
                try { reset(); } catch { location.reload(); }
            });
            setTimeout(() => button.focus(), 80);
        }
    }

    /* -------------------------------------------------------------- */
    /* Launch / boot                                                  */
    /* -------------------------------------------------------------- */

    function openWindow() {
        if (isDestroyed()) {
            showDestructionOverlay();
            return null;
        }
        stopObserving();
        if (view && view.win?.isConnected) {
            safeCall('SetForegroundWindow', view.win.dataset.id);
            return view.win;
        }
        const win = makeWindow({
            id: 'kazusa',
            title: DORMANT_TITLE,
            icon: 'kazusa',
            width: 760,
            height: 620,
            className: 'kazusa-window',
            content: windowMarkup(),
        });
        win.dataset.app = 'kazusa';
        view = {
            win,
            log: win.querySelector('[data-kazusa-log]'),
            choices: win.querySelector('[data-kazusa-choices]'),
            stage: win.querySelector('[data-kazusa-stage]'),
            scene: null,
            sceneId: '',
            lines: [],
            index: 0,
            typing: false,
            finished: false,
        };
        const advanceHandler = event => {
            if (event.target.closest('button, input, label, form')) return;
            advance();
        };
        view.stage.addEventListener('click', advanceHandler);
        view.stage.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                advance();
            }
        });
        win._onClose = () => {
            clearTyping();
            clearAuto();
            view = null;
            persist();
        };
        updateChrome();

        // Resume where the user stopped. A completed scene restarts its chapter
        // so the player never lands on a dead-end terminal screen.
        const saved = sanitizeSceneId(state.scene);
        const atChapterStart = saved && saved === chapter().startScene;
        if (saved && !atChapterStart && !isTerminalScene(state.chapter, saved)) {
            enterScene(saved);
        } else {
            startChapter(state.chapter);
        }
        return win;
    }

    function install() {
        if (state.installed) return;
        state.installed = true;
        state.createdAt = Date.now();
        state.chapter = 1;
        state.scene = 'boot_intro';
        state.affection = 0;
        state.trust = 0;
        state.anger = 0;
        state.obedience = 0;
        persist();
        // A small, unmistakable hook: from now on she is part of startup.
        try { localStorage.setItem('yanderos.kazusa.startup', '1'); } catch { /* ignore */ }
        beginTick();
        showToast('kazusa.exe installed to startup');
    }

    function launchNow() {
        if (isDestroyed()) {
            showDestructionOverlay();
            return;
        }
        if (!state.installed) install();
        state.sessions += 1;
        persist();
        const win = openWindow();
        if (win) safeCall('SetForegroundWindow', win.dataset.id);
    }

    function launch() {
        if (isDestroyed()) {
            showDestructionOverlay();
            return;
        }
        if (!state.installed) {
            void restoreFromStateFile().then(launchNow);
            return;
        }
        launchNow();
    }

    function bootInstalled() {
        if (isDestroyed()) {
            setTimeout(() => showDestructionOverlay(), 300);
            return;
        }
        if (!state.installed) return; // completely dormant before first launch
        beginTick();
        bootTimer = setTimeout(() => {
            if (!state.installed || isDestroyed() || bootOpened) return;
            bootOpened = true;
            state.sessions += 1;
            persist();
            showToast('kazusa.exe started with the system');
            setTimeout(() => {
                if (isDestroyed()) return;
                if (!view || !view.win?.isConnected) openWindow();
            }, 2600);
        }, 4200);
    }

    function boot() {
        if (isDestroyed()) {
            // The destruction overlay outlives reloads until the user resets.
            setTimeout(() => showDestructionOverlay(), 300);
            return;
        }
        if (state.installed) { bootInstalled(); return; }
        void restoreFromStateFile().then(bootInstalled);
    }

    function uninstall() {
        stopTick();
        stopObserving();
        if (view?.win?.isConnected) closeWindow(view.win);
        view = null;
        try {
            localStorage.removeItem(SAVE_KEY);
            localStorage.removeItem(DESTROYED_KEY);
            localStorage.removeItem('yanderos.kazusa.startup');
        } catch { /* ignore */ }
        if (typeof deps.removeStateFile === 'function') {
            void deps.removeStateFile(STATE_FILE_ID).catch(() => {});
        }
        state.installed = false;
        state.destroyed = false;
    }

    return {
        boot,
        launch,
        openWindow,
        uninstall,
        isInstalled: () => Boolean(state.installed),
        isDestroyed,
        getState: () => ({ ...state }),
        triggerDestruction,
        get windowId() { return view?.win?.dataset.id || ''; },
    };
}
