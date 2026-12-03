const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const DATA = { baseUrl: import.meta.env.BASE_URL };
let driveManifestPromise;
function getDriveManifest() {
    if (!driveManifestPromise) {
        driveManifestPromise = fetch(DATA.baseUrl + 'drive-manifest.json')
            .then(response => {
                if (!response.ok) throw new Error('Drive manifest unavailable');
                return response.json();
            });
    }
    return driveManifestPromise;
}
const windowsRoot = $('#windows');
const desktop = $('#desktop');
let zIndex = 20;
let activeWindow = null;
let windowSequence = 0;
const windowRegistry = new Map();
const recentFiles = [];

const ICONS = {
    'explorer-c': '▣', 'explorer-d': '📁', notepad: '▤', settings: '⚙',
    terminal: '›_', calculator: '＋', about: 'ⓘ', recycle: '♲'
};
const TITLES = {
    'explorer-c': 'File Explorer', 'explorer-d': 'File Explorer', notepad: 'Notepad',
    settings: 'Settings', terminal: 'Windows Terminal', calculator: 'Calculator',
    about: 'About yanderOS', recycle: 'Recycle Bin'
};

function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

function focusWindow(win) {
    if (!win) return;
    $$('.os-window').forEach(node => node.classList.remove('is-active'));
    win.classList.add('is-active');
    win.style.zIndex = String(++zIndex);
    activeWindow = win;
    renderTaskbar();
}

function renderTaskbar() {
    const host = $('#taskbar-running');
    host.innerHTML = '';
    windowRegistry.forEach((win, id) => {
        const button = document.createElement('button');
        button.className = 'taskbar-button running-button' + (win === activeWindow ? ' is-active' : '');
        button.title = win.dataset.title;
        button.innerHTML = '<span class="task-icon">' + escapeHtml(win.dataset.icon || '▣') + '</span>';
        button.addEventListener('click', () => {
            if (win.hidden || win.classList.contains('is-minimized')) restoreWindow(win);
            else if (win === activeWindow) minimizeWindow(win);
            else focusWindow(win);
        });
        host.appendChild(button);
    });
}

function minimizeWindow(win) {
    win.classList.add('is-minimized');
    win.hidden = true;
    if (activeWindow === win) activeWindow = null;
    renderTaskbar();
}

function restoreWindow(win) {
    win.hidden = false;
    win.classList.remove('is-minimized');
    focusWindow(win);
}

function closeWindow(win) {
    if (!win) return;
    windowRegistry.delete(win.dataset.id);
    if (win === activeWindow) activeWindow = null;
    win.remove();
    const next = [...windowRegistry.values()].filter(node => !node.hidden).sort((a,b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
    if (next) focusWindow(next);
    renderTaskbar();
}

function makeWindow({ id, title, icon, width = 820, height = 560, content, className = '' }) {
    const win = document.createElement('section');
    const key = id + '-' + (++windowSequence);
    win.className = 'os-window ' + className;
    win.dataset.id = key;
    win.dataset.app = id;
    win.dataset.title = title;
    win.dataset.icon = icon || ICONS[id] || '▣';
    win.style.width = Math.min(width, innerWidth - 32) + 'px';
    win.style.height = Math.min(height, innerHeight - 110) + 'px';
    win.style.left = Math.max(12, (innerWidth - Math.min(width, innerWidth - 32)) / 2 + (windowSequence % 5) * 22) + 'px';
    win.style.top = Math.max(12, (innerHeight - Math.min(height, innerHeight - 110)) / 2 - 28 + (windowSequence % 5) * 18) + 'px';
    win.style.zIndex = String(++zIndex);
    win.innerHTML = `
        <header class="window-titlebar">
            <div class="window-app-icon">${escapeHtml(win.dataset.icon)}</div>
            <span class="window-title">${escapeHtml(title)}</span>
            <div class="window-controls">
                <button data-win="minimize" aria-label="Minimize">−</button>
                <button data-win="maximize" aria-label="Maximize">□</button>
                <button data-win="close" class="close-control" aria-label="Close">×</button>
            </div>
        </header>
        <div class="window-content">${content}</div>
        <div class="resize-corner" aria-hidden="true"></div>`;
    windowsRoot.appendChild(win);
    windowRegistry.set(key, win);
    focusWindow(win);
    setupWindowControls(win);
    return win;
}

function setupWindowControls(win) {
    win.addEventListener('pointerdown', () => focusWindow(win));
    $('[data-win="close"]', win).addEventListener('click', () => closeWindow(win));
    $('[data-win="minimize"]', win).addEventListener('click', () => minimizeWindow(win));
    $('[data-win="maximize"]', win).addEventListener('click', () => {
        if (win.classList.contains('is-maximized')) {
            win.classList.remove('is-maximized');
            win.style.left = win.dataset.oldLeft || '80px';
            win.style.top = win.dataset.oldTop || '50px';
            win.style.width = win.dataset.oldWidth || '820px';
            win.style.height = win.dataset.oldHeight || '560px';
        } else {
            win.dataset.oldLeft = win.style.left; win.dataset.oldTop = win.style.top;
            win.dataset.oldWidth = win.style.width; win.dataset.oldHeight = win.style.height;
            win.classList.add('is-maximized');
        }
    });
    const bar = $('.window-titlebar', win);
    bar.addEventListener('dblclick', event => {
        if (!event.target.closest('.window-controls')) $('[data-win="maximize"]', win).click();
    });
    bar.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('.window-controls') || win.classList.contains('is-maximized')) return;
        const startX = event.clientX, startY = event.clientY;
        const rect = win.getBoundingClientRect();
        const move = e => {
            win.style.left = Math.max(0, Math.min(innerWidth - 100, rect.left + e.clientX - startX)) + 'px';
            win.style.top = Math.max(0, Math.min(innerHeight - 80, rect.top + e.clientY - startY)) + 'px';
        };
        const stop = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop, { once: true });
    });
    const corner = $('.resize-corner', win);
    corner.addEventListener('pointerdown', event => {
        event.preventDefault();
        const startX = event.clientX, startY = event.clientY;
        const rect = win.getBoundingClientRect();
        const move = e => {
            win.style.width = Math.max(420, rect.width + e.clientX - startX) + 'px';
            win.style.height = Math.max(280, rect.height + e.clientY - startY) + 'px';
        };
        const stop = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', stop); };
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', stop, { once: true });
    });
}

function closeFlyouts(except = null) {
    ['start-menu', 'search-panel', 'quick-panel'].forEach(id => {
        const node = $('#' + id);
        if (node !== except) node.hidden = true;
    });
}
function toggleFlyout(id) {
    const node = $('#' + id), shouldOpen = node.hidden;
    closeFlyouts(node);
    node.hidden = !shouldOpen;
    if (shouldOpen) {
        const input = $('input', node);
        if (input) setTimeout(() => input.focus(), 30);
    }
}

function openApp(id, options = {}) {
    closeFlyouts();
    if (id === 'explorer-c' || id === 'explorer-d') return openExplorer(id, options.path || '');
    if (id === 'recycle') return makeWindow({ id, title: TITLES[id], width: 560, height: 360, content: '<div class="empty-state"><span>♲</span><h2>Recycle Bin is empty</h2><p>Deleted items will appear here.</p></div>' });
    if (id === 'notepad') return openNotepad(options.text || '');
    if (id === 'settings') return openSettings();
    if (id === 'terminal') return openTerminal();
    if (id === 'calculator') return openCalculator();
    if (id === 'about') return makeWindow({ id, title: TITLES[id], width: 520, height: 430, content: '<div class="about-app"><div class="about-logo">▦</div><h1>yanderOS</h1><p class="muted">A browser-based desktop experience.</p><dl><div><dt>Edition</dt><dd>Windows 11 inspired</dd></div><div><dt>Version</dt><dd>1.0.0</dd></div><div><dt>Runtime</dt><dd>Static web app</dd></div><div><dt>App packages</dt><dd>.exe.html</dd></div></dl><p class="muted">Built for exploration. Not an actual Windows installation.</p></div>' });
}

function openExplorer(id, path = '') {
    const drive = id === 'explorer-c' ? 'C:' : 'D:';
    const win = makeWindow({ id, title: drive, icon: '📁', width: 940, height: 620, className: 'explorer-window', content: `
        <div class="explorer-toolbar"><button class="explorer-up" title="Up one level">↑</button><div class="explorer-address">💻 <span>${drive}</span><b id="path-label">\\</b></div><input class="explorer-filter" type="search" placeholder="Search this folder"></div>
        <div class="explorer-layout"><aside class="explorer-nav"><button class="nav-entry selected" data-root>▣&nbsp; ${drive}</button><button class="nav-entry" data-open-settings>⚙&nbsp; Settings</button></aside><div class="file-area"><div class="file-grid"></div><div class="file-empty" hidden>This folder is empty.</div></div></div>
        <div class="explorer-status"><span class="item-count">Loading…</span><span class="selected-name"></span></div>` });
    const grid = $('.file-grid', win), empty = $('.file-empty', win), label = $('#path-label', win);
    const count = $('.item-count', win), selectedName = $('.selected-name', win), filter = $('.explorer-filter', win);
    let currentPath = path, items = [];
    const load = async nextPath => {
        currentPath = nextPath;
        grid.innerHTML = '<div class="loading-files">Loading folder…</div>';
        try {
            const manifest = await getDriveManifest();
            const driveKey = id === 'explorer-c' ? 'c' : 'd';
            items = (manifest[driveKey] || [])
                .filter(item => {
                    const parent = item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/')) : '';
                    return parent === currentPath;
                })
                .map(item => ({ ...item, url: item.url ? DATA.baseUrl + item.url : '' }));
            label.textContent = currentPath ? '\\' + currentPath.replaceAll('/', '\\') : '\\';
            render();
        } catch (error) {
            grid.innerHTML = '<div class="file-error">Could not load this drive. Refresh the page and try again.</div>';
            count.textContent = 'Unavailable';
        }
    };
    const displayName = item => item.name.toLowerCase().endsWith('.exe.html') ? item.name.slice(0, -5) : item.name;
    const render = () => {
        const query = filter.value.trim().toLowerCase();
        const shown = items.filter(item => displayName(item).toLowerCase().includes(query));
        grid.innerHTML = '';
        empty.hidden = shown.length > 0;
        shown.forEach(item => {
            const button = document.createElement('button');
            const appFile = item.type === 'file' && item.name.toLowerCase().endsWith('.exe.html');
            button.className = 'file-item' + (item.type === 'dir' ? ' is-folder' : '');
            button.innerHTML = '<span class="file-art">' + (item.type === 'dir' ? '📁' : appFile ? '▣' : fileGlyph(item.extension)) + '</span><span class="file-label"></span><small>' + (item.type === 'dir' ? 'File folder' : appFile ? 'Application' : escapeHtml(item.extension.toUpperCase() + ' file')) + '</small>';
            $('.file-label', button).textContent = displayName(item);
            button.addEventListener('click', () => {
                $$('.file-item.selected', grid).forEach(node => node.classList.remove('selected'));
                button.classList.add('selected'); selectedName.textContent = displayName(item);
            });
            button.addEventListener('dblclick', () => {
                if (item.type === 'dir') load(item.path);
                else openFile(item);
            });
            button.addEventListener('keydown', event => { if (event.key === 'Enter') item.type === 'dir' ? load(item.path) : openFile(item); });
            button.addEventListener('contextmenu', event => {
                event.preventDefault(); showFileContext(event.clientX, event.clientY, item, id);
            });
            grid.appendChild(button);
        });
        count.textContent = shown.length + (shown.length === 1 ? ' item' : ' items');
        selectedName.textContent = '';
    };
    function fileGlyph(ext) {
        if (['png','jpg','jpeg','gif','webp','svg','bmp'].includes(ext)) return '▧';
        if (['mp4','webm','mov','mkv'].includes(ext)) return '▶';
        if (['txt','md','json','log','ini','xml','csv'].includes(ext)) return '▤';
        return '📄';
    }
    function openFile(item) {
        const lower = item.name.toLowerCase();
        recentFiles.unshift({ name: displayName(item), url: item.url });
        if (lower.endsWith('.exe.html')) {
            openHtmlApp(item);
        } else if (['txt','md','json','log','ini','xml','csv','html','css','js'].includes(item.extension)) {
            fetch(item.url).then(r => { if (!r.ok) throw new Error(); return r.text(); })
                .then(text => openNotepad(text, item.name))
                .catch(() => showToast('Could not read ' + item.name));
        } else if (['png','jpg','jpeg','gif','webp','svg','bmp','mp4','webm'].includes(item.extension)) {
            const isVideo = ['mp4','webm'].includes(item.extension);
            const media = isVideo ? '<video controls autoplay src="' + escapeHtml(item.url) + '"></video>' : '<img src="' + escapeHtml(item.url) + '" alt="">';
            makeWindow({ id: 'media', title: displayName(item), width: 760, height: 560, content: '<div class="media-viewer">' + media + '</div>' });
        } else {
            window.open(item.url, '_blank', 'noopener,noreferrer');
        }
    }
    load(path);
    $('.explorer-up', win).addEventListener('click', () => load(currentPath.split('/').slice(0, -1).join('/')));
    $('[data-root]', win).addEventListener('click', () => load(''));
    $('[data-open-settings]', win).addEventListener('click', () => openApp('settings'));
    filter.addEventListener('input', render);
    return win;
}

function openHtmlApp(item) {
    const title = item.name.slice(0, -5);
    const win = makeWindow({
        id: 'html-app', title, icon: '▣', width: 980, height: 680, className: 'html-app-window',
        content: '<div class="app-frame-toolbar"><span class="app-origin">▣&nbsp; ' + escapeHtml(title) + '</span><button class="reload-app">↻ Reload</button></div><iframe class="app-frame" title="' + escapeHtml(title) + '" sandbox="allow-scripts allow-forms allow-modals allow-downloads" referrerpolicy="no-referrer"></iframe>'
    });
    const frame = $('.app-frame', win);
    frame.src = item.url;
    $('.reload-app', win).addEventListener('click', () => { frame.src = item.url; });
}

function showFileContext(x, y, item, driveId) {
    const menu = $('#context-menu');
    menu.innerHTML = '<button data-action="open">↗&nbsp; Open</button><button data-action="rename" disabled>✎&nbsp; Rename</button><hr><button data-action="properties">ⓘ&nbsp; Properties</button>';
    menu.hidden = false; menu.style.left = Math.min(x, innerWidth - 190) + 'px'; menu.style.top = Math.min(y, innerHeight - 160) + 'px';
    $('[data-action="open"]', menu).onclick = () => { menu.hidden = true; item.type === 'dir' ? openApp(driveId, { path: item.path }) : (item.name.toLowerCase().endsWith('.exe.html') ? openHtmlApp(item) : window.open(item.url, '_blank', 'noopener')); };
    $('[data-action="properties"]', menu).onclick = () => { menu.hidden = true; showToast(item.name + ' · ' + (item.type === 'dir' ? 'Folder' : formatBytes(item.size))); };
}

function formatBytes(bytes = 0) {
    if (!bytes) return '0 bytes';
    const units = ['bytes','KB','MB','GB']; const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 3);
    return (bytes / Math.pow(1024, index)).toFixed(index ? 1 : 0) + ' ' + units[index];
}

function openNotepad(initial = '', filename = 'Untitled') {
    const win = makeWindow({ id: 'notepad', title: filename === 'Untitled' ? 'Notepad' : filename + ' - Notepad', icon: '▤', width: 760, height: 560, content: `
        <div class="notepad-toolbar"><span>File&nbsp;&nbsp; Edit&nbsp;&nbsp; View</span><button class="save-note">Save as .txt</button></div>
        <textarea class="notepad-editor" spellcheck="false" aria-label="Text editor"></textarea>
        <div class="notepad-status"><span>Ln 1, Col 1</span><span>UTF-8</span></div>` });
    const editor = $('.notepad-editor', win); editor.value = initial; editor.focus();
    $('.save-note', win).addEventListener('click', () => {
        const blob = new Blob([editor.value], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename === 'Untitled' ? 'Untitled.txt' : filename; a.click(); URL.revokeObjectURL(url);
    });
    return win;
}

function openSettings() {
    const win = makeWindow({ id: 'settings', title: 'Settings', icon: '⚙', width: 900, height: 620, content: `
        <div class="settings-layout"><aside class="settings-nav"><div class="settings-user"><span class="user-avatar">F</span><div><b>Fariz</b><small>Local account</small></div></div>
            <button class="settings-link active">▣&nbsp; System</button><button class="settings-link">◈&nbsp; Bluetooth & devices</button><button class="settings-link">▤&nbsp; Network & internet</button><button class="settings-link">◐&nbsp; Personalization</button><button class="settings-link">♿&nbsp; Accessibility</button><button class="settings-link">ⓘ&nbsp; About</button></aside>
            <div class="settings-content"><h1>System</h1><p class="muted">Manage your device preferences.</p>
                <button class="setting-card"><span class="setting-symbol">▣</span><span><b>Display</b><small>Brightness, night light, display profile</small></span><span>›</span></button>
                <button class="setting-card"><span class="setting-symbol">♫</span><span><b>Sound</b><small>Volume, output, input</small></span><span>›</span></button>
                <button class="setting-card"><span class="setting-symbol">◉</span><span><b>Notifications</b><small>Alerts from apps and system</small></span><span>›</span></button>
                <button class="setting-card"><span class="setting-symbol">⚡</span><span><b>Power</b><small>Sleep, battery, power mode</small></span><span>›</span></button>
                <button class="setting-card" data-about><span class="setting-symbol">ⓘ</span><span><b>About</b><small>Device specifications and yanderOS version</small></span><span>›</span></button>
                <div class="settings-personal"><h2>Personalization</h2><p>Choose your desktop appearance.</p><div class="theme-swatches"><button data-theme="blue" aria-label="Blue theme"></button><button data-theme="purple" aria-label="Purple theme"></button><button data-theme="dark" aria-label="Dark theme"></button></div></div>
            </div></div>` });
    $$('[data-theme]', win).forEach(button => button.addEventListener('click', () => document.body.dataset.theme = button.dataset.theme));
    $('[data-about]', win).addEventListener('click', () => openApp('about'));
    return win;
}

function openTerminal() {
    const win = makeWindow({ id: 'terminal', title: 'Windows Terminal', icon: '›_', width: 720, height: 460, content: '<div class="terminal-app"><div class="terminal-output">Windows PowerShell<br>Copyright (C) Microsoft Corporation.<br><br>PS C:\Users\Fariz&gt; <span class="terminal-caret">_</span></div><form class="terminal-form"><span>PS &gt;</span><input autocomplete="off" spellcheck="false" aria-label="Terminal command"></form></div>' });
    const form = $('.terminal-form', win), input = $('input', form), output = $('.terminal-output', win);
    form.addEventListener('submit', event => {
        event.preventDefault(); const command = input.value.trim(); if (!command) return;
        const line = document.createElement('div'); line.textContent = 'PS C:\Users\Fariz> ' + command; output.appendChild(line);
        const result = document.createElement('div');
        if (command === 'help') result.textContent = 'Available commands: help, cls, ver, whoami, date, echo [text]';
        else if (command === 'cls') { output.innerHTML = ''; input.value = ''; return; }
        else if (command === 'ver') result.textContent = 'Microsoft Windows [Version 10.0.22631.1] · yanderOS web shell 1.0';
        else if (command === 'whoami') result.textContent = 'fariz';
        else if (command === 'date') result.textContent = new Date().toString();
        else if (command.startsWith('echo ')) result.textContent = command.slice(5);
        else result.textContent = "'" + command + "' is not recognized in this simulated shell.";
        output.appendChild(result); input.value = ''; output.scrollTop = output.scrollHeight;
    });
    input.focus(); return win;
}

function openCalculator() {
    const win = makeWindow({ id: 'calculator', title: 'Calculator', icon: '＋', width: 340, height: 500, content: '<div class="calculator"><input class="calc-display" value="0" readonly><div class="calc-keys">' + ['%','CE','C','⌫','1/x','x²','√','÷','7','8','9','×','4','5','6','−','1','2','3','＋','±','0','.','='].map(key => '<button>' + key + '</button>').join('') + '</div></div>' });
    const display = $('.calc-display', win); let expression = '';
    $$('.calc-keys button', win).forEach(button => button.addEventListener('click', () => {
        const key = button.textContent;
        if (key === 'C' || key === 'CE') { expression = ''; display.value = '0'; }
        else if (key === '⌫') { expression = expression.slice(0, -1); display.value = expression || '0'; }
        else if (key === '=') { try { const safe = expression.replaceAll('×','*').replaceAll('÷','/').replaceAll('＋','+').replaceAll('−','-'); if (!/^[0-9+*/(). %*-]+$/.test(safe)) throw Error(); display.value = String(Function('"use strict";return (' + safe + ')')()); expression = display.value; } catch { display.value = 'Error'; expression = ''; } }
        else { expression += key; display.value = expression; }
    }));
    return win;
}

function showToast(message) {
    const toast = document.createElement('div'); toast.className = 'os-toast'; toast.textContent = message;
    desktop.appendChild(toast); setTimeout(() => toast.remove(), 2600);
}

function updateClock() {
    const now = new Date();
    $('#clock-time').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    $('#clock-date').textContent = now.toLocaleDateString([], { month: 'numeric', day: 'numeric', year: 'numeric' });
}
function refreshDesktop() { showToast('Desktop refreshed'); }

// Delegate launches from the document so desktop, Start, and taskbar shortcuts all work reliably.
document.addEventListener('click', event => {
    const launcher = event.target.closest('[data-launch]');
    if (launcher) openApp(launcher.dataset.launch);
});
$('#start-button').addEventListener('click', () => toggleFlyout('start-menu'));
$('#search-button').addEventListener('click', () => toggleFlyout('search-panel'));
$('#tray-expand').addEventListener('click', () => toggleFlyout('quick-panel'));
$('#quick-settings').addEventListener('click', () => { closeFlyouts(); openApp('settings'); });
$('#all-apps').addEventListener('click', () => { $('#all-apps-list').hidden = !$('#all-apps-list').hidden; });
$$('[data-toggle]').forEach(button => button.addEventListener('click', () => button.classList.toggle('active')));
$('#power-button').addEventListener('click', () => showToast('This is a browser-based desktop. Close the tab to exit.'));
$('#notifications-button').addEventListener('click', () => showToast('You are all caught up.'));
$('#context-menu').addEventListener('click', event => {
    const action = event.target.closest('[data-context]')?.dataset.context;
    $('#context-menu').hidden = true;
    if (action === 'refresh') refreshDesktop();
    if (action === 'settings') openApp('settings');
    if (action === 'about') openApp('about');
});
desktop.addEventListener('contextmenu', event => {
    if (event.target.closest('.os-window, .taskbar, .flyout, .desktop-icon')) return;
    event.preventDefault(); const menu = $('#context-menu'); menu.hidden = false;
    menu.style.left = Math.min(event.clientX, innerWidth - 190) + 'px';
    menu.style.top = Math.min(event.clientY, innerHeight - 150) + 'px';
});
document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.context-menu')) $('#context-menu').hidden = true;
    if (!event.target.closest('.flyout, #start-button, #search-button, #tray-expand')) closeFlyouts();
});
$('#start-search-input').addEventListener('input', event => {
    const query = event.target.value.toLowerCase();
    $$('.pinned-grid button').forEach(button => button.hidden = !button.textContent.toLowerCase().includes(query));
    $('#recommended-list').innerHTML = query ? '<p>Search files in File Explorer to find matching documents.</p>' : '<p>Your recent files will appear here.</p>';
});
$('#global-search').addEventListener('keydown', event => {
    if (event.key === 'Enter') { closeFlyouts(); openApp('explorer-c'); }
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeFlyouts(); $('#context-menu').hidden = true; }
    if (event.altKey && event.key === 'F4' && activeWindow) { event.preventDefault(); closeWindow(activeWindow); }
    if (event.key === 'F5' && !event.target.matches('input,textarea')) refreshDesktop();
    if (event.key === 'Tab' && event.altKey) {
        const visible = [...windowRegistry.values()].filter(win => !win.hidden);
        if (visible.length > 1) { event.preventDefault(); const next = visible[(visible.indexOf(activeWindow) + 1) % visible.length]; focusWindow(next); }
    }
});
window.addEventListener('resize', () => {
    $$('.os-window.is-maximized').forEach(win => { win.style.width = ''; win.style.height = ''; });
});
window.yanderOSReady = true;
updateClock(); setInterval(updateClock, 15000);
setTimeout(() => {
    $('#boot-screen').classList.add('boot-done');
    document.body.classList.remove('os-booting');
    setTimeout(() => $('#boot-screen').remove(), 600);
}, 850);
