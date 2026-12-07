/* yanderOS 10 - browser desktop, application runtime and file associations. */
import {
    clearUserData, exportBackup, getMeta, importBackup, listApps, listFiles, makeId, parseYdrPackage,
    removeApp, removeFile, removeMeta, requestPersistentStorage, resetStorage, saveApp, saveFile, saveFiles, setMeta,
    storageEstimate, storagePersisted,
} from './storage.js';
import { createGdiEngine, RGB, RGBA } from './gdi.js';
import { createYdsRunner } from './yds.js';
import {
    BYTEBEAT_DEFAULT_EXPRESSION, BYTEBEAT_PRESETS, getBytebeatState, playBytebeat, playSamples,
    randomBytebeatExpression, renderBytebeat, setBytebeatVolume, stopBytebeat,
} from './bytebeat.js';
import { renderMonoxideSequence } from './audio-sequences.js';
import { initKazusa } from './kazusa.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const BASE = import.meta.env.BASE_URL;

const ICON_FILES = {
    explorer: 'explorer.svg', folder: 'folder.svg', notepad: 'notepad.svg',
    settings: 'settings.svg', terminal: 'terminal.svg', calculator: 'calculator.svg',
    about: 'info.svg', recycle: 'recycle.svg', exe: 'exe.svg', text: 'text.svg',
    image: 'image.svg', video: 'video.svg', audio: 'audio.svg', browser: 'browser.svg',
    app: 'app.svg', trash: 'trash.svg', script: 'script.svg', bytebeat: 'bytebeat.svg',
    'explorer-c': 'explorer.svg', 'explorer-d': 'folder.svg', media: 'video.svg',
    'html-app': 'exe.svg', kazusa: 'kazusa.svg',
};

const BUILTIN_APPS = {
    'explorer-c': { title: 'File Explorer', icon: 'explorer' },
    'explorer-d': { title: 'File Explorer', icon: 'folder' },
    notepad: { title: 'Notepad', icon: 'notepad' },
    browser: { title: 'Web Browser', icon: 'browser' },
    settings: { title: 'Settings', icon: 'settings' },
    terminal: { title: 'Command Prompt', icon: 'terminal' },
    calculator: { title: 'Calculator', icon: 'calculator' },
    about: { title: 'About yanderOS 10', icon: 'about' },
    recycle: { title: 'Recycle Bin', icon: 'recycle' },
    yds: { title: 'YDS Script Host', icon: 'script' },
    bytebeat: { title: 'Bytebeat Studio', icon: 'bytebeat' },
    image: { title: 'Photos', icon: 'image' },
    media: { title: 'Media Player', icon: 'video' },
    audio: { title: 'Groove Music', icon: 'audio' },
    kazusa: { title: 'Kazusa.exe', icon: 'kazusa' },
    'html-app': { title: 'Application', icon: 'exe' },
};

const START_APPS = [
    { id: 'explorer-c', color: 'blue' },
    { id: 'notepad', color: 'amber' },
    { id: 'browser', color: 'teal' },
    { id: 'settings', color: 'slate' },
    { id: 'terminal', color: 'charcoal' },
    { id: 'calculator', color: 'blue' },
    { id: 'yds', color: 'purple' },
    { id: 'bytebeat', color: 'teal' },
    { id: 'kazusa', color: 'red' },
    { id: 'about', color: 'purple' },
];

const BUILTIN_ASSOCIATIONS = {
    txt: 'notepad', text: 'notepad', md: 'notepad', markdown: 'notepad', log: 'notepad',
    ini: 'notepad', cfg: 'notepad', conf: 'notepad', json: 'notepad', xml: 'notepad',
    csv: 'notepad', yaml: 'notepad', yml: 'notepad', js: 'notepad', mjs: 'notepad',
    ts: 'notepad', css: 'notepad', scss: 'notepad', less: 'notepad', bat: 'notepad',
    cmd: 'notepad', sh: 'notepad', ps1: 'notepad', html: 'browser', htm: 'browser',
    yds: 'yds', ydscript: 'yds', bb: 'bytebeat', bytebeat: 'bytebeat',
    png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', bmp: 'image',
    ico: 'image', svg: 'image', avif: 'image',
    mp4: 'media', webm: 'media', ogv: 'media', mov: 'media', m4v: 'media',
    mp3: 'audio', wav: 'audio', ogg: 'audio', m4a: 'audio', flac: 'audio',
};

const TEXT_EXTENSIONS = new Set([
    'txt', 'text', 'md', 'markdown', 'log', 'ini', 'cfg', 'conf', 'json', 'xml', 'csv',
    'yaml', 'yml', 'js', 'mjs', 'ts', 'css', 'scss', 'less', 'bat', 'cmd', 'sh', 'ps1',
    'html', 'htm', 'svg', 'welcome', 'note', 'ynote', 'yds', 'bb', 'bytebeat',
]);

const windowsRoot = $('#windows');
const desktop = $('#desktop');
const gdi = createGdiEngine({ host: desktop });
const pointerState = { x: Math.round(innerWidth / 2), y: Math.round(innerHeight / 2) };

/*
 * Windows-style invalidation for the GDI surface. Drawing with the screen DC
 * stays on top of the desktop, but when part of the desktop repaints (a window
 * is opened, moved, resized or closed, an icon is selected) that rectangle is
 * erased. Everything outside the updated area is kept, exactly like a real
 * screen DC.
 */
function invalidateGdiRect(rect, padding = 0) {
    if (!rect || !gdi) return;
    const left = Math.floor(Number(rect.left) - padding);
    const top = Math.floor(Number(rect.top) - padding);
    const right = Math.ceil(Number(rect.right) + padding);
    const bottom = Math.ceil(Number(rect.bottom) + padding);
    if (![left, top, right, bottom].every(Number.isFinite) || right <= left || bottom <= top) return;
    gdi.InvalidateRect({ left, top, right, bottom });
}

function invalidateGdiElement(element, padding = 0) {
    if (!element || !element.isConnected) return;
    invalidateGdiRect(element.getBoundingClientRect(), padding);
}

function unionRects(a, b) {
    if (!a) return b;
    if (!b) return a;
    return {
        left: Math.min(a.left, b.left),
        top: Math.min(a.top, b.top),
        right: Math.max(a.right, b.right),
        bottom: Math.max(a.bottom, b.bottom),
    };
}
document.addEventListener('pointermove', event => {
    pointerState.x = Math.round(event.clientX);
    pointerState.y = Math.round(event.clientY);
}, { passive: true });

let kazusaController = null;
let simulatedCursor = null;
function ensureSimulatedCursor() {
    if (simulatedCursor) return simulatedCursor;
    simulatedCursor = document.createElement('div');
    simulatedCursor.className = 'simulated-cursor';
    simulatedCursor.hidden = true;
    simulatedCursor.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l7 20 2.4-7.6L20 12z" fill="#ffffff" stroke="#111111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    desktop.appendChild(simulatedCursor);
    return simulatedCursor;
}
function moveSimulatedCursor(x, y) {
    const cursor = ensureSimulatedCursor();
    pointerState.x = Math.round(Number(x) || 0);
    pointerState.y = Math.round(Number(y) || 0);
    cursor.style.left = pointerState.x + 'px';
    cursor.style.top = pointerState.y + 'px';
    return cursor;
}
const DEFAULT_PINS = [
    { kind: 'builtin', id: 'explorer-c' },
    { kind: 'builtin', id: 'notepad' },
    { kind: 'builtin', id: 'browser' },
];
const FS_OPS_KEY = 'yanderos.fsOps';
const SHORTCUTS_KEY = 'yanderos.desktopShortcuts';
const DESKTOP_ICONS_KEY = 'yanderos.desktopIcons';
const CLIPBOARD_KEY = 'yanderos.clipboard';
const PREFERENCES_KEY = 'yanderos.preferences';
const ACCENT_COLORS = {
    blue: '#0078d7', teal: '#038387', purple: '#8764b8',
    red: '#e81123', orange: '#ca5010', green: '#107c10',
};
const WALLPAPERS = ['windows', 'sunset', 'ocean', 'forest', 'solid'];
const DEFAULT_PREFERENCES = {
    userName: 'Fariz',
    brightness: 100,
    nightLight: false,
    volume: 65,
    muted: false,
    notifications: true,
    powerMode: 'balanced',
    resolution: '1920 × 1080',
    outputDevice: 'Speakers',
    bluetooth: true,
    touchpad: true,
    wifi: true,
    airplaneMode: false,
    accent: 'blue',
    wallpaper: 'windows',
    transparency: true,
    showDesktopIcons: true,
    signInRequired: true,
    syncSettings: true,
    clock24: false,
    showSeconds: false,
    dateFormat: 'system',
    language: 'en',
    gameBar: true,
    gameMode: true,
    backgroundRecording: false,
    reduceMotion: false,
    highContrast: false,
    location: true,
    camera: false,
    microphone: false,
    diagnostics: false,
    developerMode: false,
    firewall: true,
    lastUpdateCheck: null,
};
const state = {
    zIndex: 20,
    activeWindow: null,
    windowSequence: 0,
    windows: new Map(),
    manifestPromise: null,
    manifest: null,
    serverManifest: { c: [], d: [] },
    installedApps: [],
    userApps: [],
    userFiles: [],
    appIconUrls: new Map(),
    fileBlobUrls: new Map(),
    pinned: loadPinned(),
    defaults: loadDefaults(),
    recentFiles: [],
    fsOps: loadFsOps(),
    shortcuts: loadDesktopShortcuts(),
    desktopIcons: loadDesktopIcons(),
    clipboard: loadClipboard(),
    prefs: loadPreferences(),
    scriptRunners: new Set(),
};

function loadPinned() {
    try {
        const value = JSON.parse(localStorage.getItem('yanderos.pinned') || 'null');
        if (Array.isArray(value)) return value.filter(pin => pin && typeof pin.id === 'string');
    } catch { /* ignore */ }
    return DEFAULT_PINS.map(pin => ({ ...pin }));
}

function savePinned() {
    try { localStorage.setItem('yanderos.pinned', JSON.stringify(state.pinned)); } catch { /* ignore */ }
}

/* Virtual file operations on read-only drive files: deleted paths are hidden
 * and moved/renamed/copied files become small manifest overlays. Uploaded
 * files are stored in IndexedDB and are modified in place instead. */
function readStoredJson(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || 'null');
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

function writeStoredJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

function loadFsOps() {
    const value = readStoredJson(FS_OPS_KEY, null);
    return {
        hidden: Array.isArray(value?.hidden)
            ? value.hidden.filter(entry => entry && (entry.drive === 'c' || entry.drive === 'd') && typeof entry.path === 'string')
            : [],
        virtual: Array.isArray(value?.virtual)
            ? value.virtual.filter(entry => entry && (entry.drive === 'c' || entry.drive === 'd') && typeof entry.path === 'string' && entry.path)
            : [],
    };
}

function saveFsOps() {
    writeStoredJson(FS_OPS_KEY, state.fsOps);
}

function loadDesktopShortcuts() {
    const value = readStoredJson(SHORTCUTS_KEY, null);
    if (!Array.isArray(value)) return [];
    return value.filter(entry => entry && (entry.drive === 'c' || entry.drive === 'd') && typeof entry.path === 'string' && entry.path);
}

function saveDesktopShortcuts() {
    writeStoredJson(SHORTCUTS_KEY, state.shortcuts);
}

function loadDesktopIcons() {
    const value = readStoredJson(DESKTOP_ICONS_KEY, null);
    if (!Array.isArray(value)) return [];
    return value.filter(entry => entry && typeof entry.id === 'string' && typeof entry.label === 'string' && entry.label).slice(0, 64);
}

function saveDesktopIcons() {
    writeStoredJson(DESKTOP_ICONS_KEY, state.desktopIcons);
}

function loadClipboard() {
    const value = readStoredJson(CLIPBOARD_KEY, null);
    if (!value || !['copy', 'cut'].includes(value.mode) || !Array.isArray(value.items)) return null;
    const items = value.items.filter(entry => entry && (entry.drive === 'c' || entry.drive === 'd') && typeof entry.path === 'string' && entry.path);
    return items.length ? { mode: value.mode, items } : null;
}

function saveClipboard() {
    if (state.clipboard) writeStoredJson(CLIPBOARD_KEY, state.clipboard);
    else { try { localStorage.removeItem(CLIPBOARD_KEY); } catch { /* ignore */ } }
}

function loadPreferences() {
    const stored = readStoredJson(PREFERENCES_KEY, null);
    const prefs = { ...DEFAULT_PREFERENCES };
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
        Object.keys(DEFAULT_PREFERENCES).forEach(key => {
            if (Object.prototype.hasOwnProperty.call(stored, key)) prefs[key] = stored[key];
        });
    }
    prefs.brightness = Math.min(100, Math.max(20, Number(prefs.brightness) || 100));
    prefs.volume = Math.min(100, Math.max(0, Number(prefs.volume) || 0));
    prefs.userName = String(prefs.userName || 'Fariz').trim().slice(0, 24) || 'Fariz';
    if (!ACCENT_COLORS[prefs.accent]) prefs.accent = 'blue';
    if (!WALLPAPERS.includes(prefs.wallpaper)) prefs.wallpaper = 'windows';
    return prefs;
}

function savePreferences() {
    writeStoredJson(PREFERENCES_KEY, state.prefs);
}

function preferenceLocale() {
    return { en: 'en-US', id: 'id-ID', de: 'de-DE' }[state.prefs.language] || undefined;
}

function applyPreferences() {
    const prefs = state.prefs;
    document.documentElement.style.setProperty('--accent', ACCENT_COLORS[prefs.accent] || ACCENT_COLORS.blue);
    document.body.dataset.wallpaper = prefs.wallpaper;
    document.body.dataset.contrast = prefs.highContrast ? 'high' : 'normal';
    document.body.classList.toggle('reduce-motion', Boolean(prefs.reduceMotion));
    document.body.classList.toggle('no-transparency', !prefs.transparency);
    const dimmer = $('#screen-dimmer');
    if (dimmer) dimmer.style.opacity = String(((100 - prefs.brightness) / 100) * 0.68);
    const tint = $('#screen-tint');
    if (tint) tint.hidden = !prefs.nightLight;
    const icons = $('.desktop-icons');
    if (icons) icons.hidden = !prefs.showDesktopIcons;
    const initial = prefs.userName.charAt(0).toUpperCase();
    $$('.user-avatar, .rail-profile').forEach(node => {
        node.textContent = initial;
        if (node.classList.contains('rail-profile')) node.title = prefs.userName;
    });
    $$('.settings-user').forEach(node => {
        const nameNode = $('b', node);
        if (nameNode) nameNode.textContent = prefs.userName;
    });
    const volume = $('#tray-volume');
    if (volume) {
        volume.textContent = prefs.muted ? '◖×' : '◖))';
        volume.title = prefs.muted ? 'Volume muted' : 'Volume ' + prefs.volume + '%';
    }
    const network = $('#tray-network');
    if (network) {
        network.textContent = prefs.airplaneMode ? '✈' : prefs.wifi ? '◉' : '◌';
        network.title = prefs.airplaneMode ? 'Airplane mode' : prefs.wifi ? 'Network connected' : 'No network connection';
    }
    updateClock();
    syncQuickPanel();
}

function syncQuickPanel() {
    $$('.quick-tile[data-toggle]').forEach(button => {
        const key = button.dataset.toggle;
        let active;
        if (key === 'wifi') active = state.prefs.wifi && !state.prefs.airplaneMode;
        else if (key === 'bluetooth') active = state.prefs.bluetooth;
        else if (key === 'airplane') active = state.prefs.airplaneMode;
        else if (key === 'battery') active = state.prefs.powerMode === 'saver';
        else return;
        button.classList.toggle('active', Boolean(active));
        const label = $('small', button);
        if (label) label.textContent = active ? 'On' : 'Off';
    });
    const sliders = $$('.quick-slider input');
    if (sliders[0]) sliders[0].value = String(state.prefs.brightness);
    if (sliders[1]) sliders[1].value = String(state.prefs.volume);
}

function parentPath(path = '') {
    const index = path.lastIndexOf('/');
    return index === -1 ? '' : path.slice(0, index);
}

function baseName(path = '') {
    return path.split('/').pop() || '';
}

function pathIsUnder(path, parent) {
    return path === parent || (Boolean(parent) && path.startsWith(parent + '/'));
}

function pathKey(drive, path) {
    return drive + ':' + path;
}

function isServerPathHidden(drive, path) {
    return state.fsOps.hidden.some(entry => entry.drive === drive && pathIsUnder(path, entry.path));
}

function serverPathExists(drive, path) {
    return (state.serverManifest[drive] || []).some(item => item.path === path);
}

function hideServerPath(drive, path) {
    if (!state.fsOps.hidden.some(entry => entry.drive === drive && entry.path === path)) {
        state.fsOps.hidden.push({ drive, path });
    }
}

function addVirtualEntry(entry) {
    const drive = entry.drive === 'c' ? 'c' : 'd';
    state.fsOps.virtual = state.fsOps.virtual.filter(item => !(item.drive === drive && item.path === entry.path));
    state.fsOps.virtual.push({ ...entry, drive });
    let parent = parentPath(entry.path);
    while (parent) {
        const inManifest = (state.serverManifest[drive] || [])
            .some(item => item.type === 'dir' && item.path === parent && !isServerPathHidden(drive, parent));
        const inVirtual = state.fsOps.virtual.some(item => item.type === 'dir' && item.drive === drive && item.path === parent);
        if (!inManifest && !inVirtual) {
            state.fsOps.virtual.push({ drive, path: parent, name: baseName(parent), type: 'dir', source: 'virtual' });
        }
        parent = parentPath(parent);
    }
}

function removeVirtualUnder(drive, path) {
    state.fsOps.virtual = state.fsOps.virtual.filter(item => !(item.drive === drive && pathIsUnder(item.path, path)));
}

function virtualClone(item, name = baseName(item.path)) {
    const { drive, userFileId, userAppId, blobUrl, ...rest } = item;
    const clone = { ...rest, name, extension: extensionOfName(name), source: 'virtual' };
    if (clone.kind === 'executable' || name.toLowerCase().endsWith('.exe.html')) {
        clone.kind = 'executable';
        clone.displayName = name.toLowerCase().endsWith('.exe.html') ? name.slice(0, -5) : name;
    }
    return clone;
}

function uniqueDestinationPath(basePath, taken, isDir = false) {
    if (!taken.has(basePath)) return basePath;
    const slash = basePath.lastIndexOf('/');
    const dot = basePath.lastIndexOf('.');
    let stem = basePath;
    let suffix = '';
    if (!isDir && dot > slash) {
        stem = basePath.slice(0, dot);
        suffix = basePath.slice(dot);
    }
    let counter = 2;
    while (taken.has(stem + ' (' + counter + ')' + suffix)) counter += 1;
    return stem + ' (' + counter + ')' + suffix;
}

function allPathKeys() {
    return new Set(flattenManifest().map(item => pathKey(item.drive, item.path)));
}

function subtreeItems(item) {
    return flattenManifest().filter(entry => entry.drive === item.drive && pathIsUnder(entry.path, item.path));
}

function updateShortcutPaths(oldDrive, oldPath, newDrive, newPath) {
    let changed = false;
    state.shortcuts.forEach(shortcut => {
        if (shortcut.drive === oldDrive && pathIsUnder(shortcut.path, oldPath)) {
            shortcut.drive = newDrive;
            shortcut.path = newPath + shortcut.path.slice(oldPath.length);
            changed = true;
        }
    });
    if (changed) saveDesktopShortcuts();
}

function removeShortcutsUnder(drive, path) {
    state.shortcuts = state.shortcuts.filter(shortcut => !(shortcut.drive === drive && pathIsUnder(shortcut.path, path)));
    saveDesktopShortcuts();
}

const DRIVE_LABELS = { c: 'Local Disk (C:)', d: 'Data (D:)' };

function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[char]);
}

function asset(path) {
    return BASE + path;
}

function iconUrl(name) {
    const value = String(name || '');
    if (/^(data:|blob:)/i.test(value)) return value;
    return asset('icons/' + (ICON_FILES[value] || ICON_FILES.app));
}

function cachedObjectUrl(cache, key, blob) {
    if (!blob) return '';
    const existing = cache.get(key);
    if (existing && existing.blob && existing.blob.size === blob.size && existing.blob.type === blob.type
        && (existing.blob.lastModified || 0) === (blob.lastModified || 0)) {
        return existing.url;
    }
    if (existing) {
        try { URL.revokeObjectURL(existing.url); } catch { /* ignore */ }
    }
    let url;
    try {
        url = URL.createObjectURL(blob);
    } catch {
        return '';
    }
    cache.set(key, { url, blob });
    return url;
}

function releaseCachedUrl(cache, key) {
    const existing = cache.get(key);
    if (!existing) return;
    try { URL.revokeObjectURL(existing.url); } catch { /* ignore */ }
    cache.delete(key);
}

function releaseAllObjectUrls() {
    [state.appIconUrls, state.fileBlobUrls].forEach(cache => {
        cache.forEach(entry => {
            try { URL.revokeObjectURL(entry.url); } catch { /* ignore */ }
        });
        cache.clear();
    });
}

function iconImg(name, className = '') {
    return '<img class="app-img ' + className + '" src="' + escapeHtml(iconUrl(name)) + '" alt="">';
}

function loadDefaults() {
    try {
        const value = JSON.parse(localStorage.getItem('yanderos.defaultApps') || '{}');
        return value && typeof value === 'object' ? value : {};
    } catch {
        return {};
    }
}

function saveDefaults() {
    try {
        localStorage.setItem('yanderos.defaultApps', JSON.stringify(state.defaults));
    } catch { /* private mode */ }
}

function restoreTheme() {
    try {
        document.body.dataset.theme = localStorage.getItem('yanderos.theme') || 'light';
    } catch {
        document.body.dataset.theme = 'light';
    }
}

function setTheme(theme) {
    document.body.dataset.theme = theme;
    try { localStorage.setItem('yanderos.theme', theme); } catch { /* ignore */ }
}

function formatBytes(bytes = 0) {
    if (!bytes) return '0 bytes';
    const units = ['bytes', 'KB', 'MB', 'GB'];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return (bytes / Math.pow(1024, index)).toFixed(index ? 1 : 0) + ' ' + units[index];
}

function formatDate(timestamp) {
    if (!timestamp) return 'Unknown';
    return new Date(timestamp * 1000).toLocaleString();
}

function extensionOf(item) {
    return String(item.extension || '').replace(/^\./, '').toLowerCase();
}

function isExecutable(item) {
    return item && (item.kind === 'executable' || String(item.name || '').toLowerCase().endsWith('.exe.html'));
}

function appDisplayName(item) {
    if (item.displayName) return item.displayName;
    const name = String(item.name || 'Application');
    return name.toLowerCase().endsWith('.exe.html') ? name.slice(0, -5) : name;
}

function fileDisplayName(item) {
    return isExecutable(item) ? appDisplayName(item) : item.name;
}

function appKey(item) {
    return item.drive + ':' + item.path;
}

function fileUrl(item) {
    if (item?.blobUrl) return item.blobUrl;
    return new URL(BASE + item.url, location.origin).href;
}

function isTextFile(item) {
    return TEXT_EXTENSIONS.has(extensionOf(item));
}

/* ------------------------------------------------------------------ */
/* Drive manifest, installed applications and file associations        */
/* ------------------------------------------------------------------ */

function flattenManifest(manifest = state.manifest) {
    const result = [];
    ['c', 'd'].forEach(drive => {
        (manifest?.[drive] || []).forEach(item => result.push({ ...item, drive }));
    });
    return result;
}

function mergeUserData(manifest) {
    const merged = {
        c: [...(manifest.c || [])].filter(item => !isServerPathHidden('c', item.path)),
        d: [...(manifest.d || [])].filter(item => !isServerPathHidden('d', item.path)),
    };
    const folders = new Set();

    // IndexedDB-backed files (the factory seed, uploads, copies and edits)
    // replace the read-only manifest entry at the same drive/path. This makes
    // the persistent copy authoritative while keeping unused factory files on
    // the manifest until they are seeded.
    const userPaths = new Set();
    state.userFiles.forEach(file => {
        userPaths.add((file.drive === 'c' ? 'c' : 'd') + ':' + file.path);
    });
    ['c', 'd'].forEach(drive => {
        merged[drive] = merged[drive].filter(item => !userPaths.has(drive + ':' + item.path));
    });

    state.userApps.forEach(app => {
        const folder = 'Apps/' + app.id;
        const entry = String(app.entry || 'app.exe.html').replace(/^\/+/, '');
        const path = folder + '/' + entry;
        folders.add(folder);
        merged.c = merged.c.filter(item => item.path !== path);
        merged.c.push({
            name: entry.split('/').pop(), path, type: 'file', extension: 'html', kind: 'executable',
            displayName: app.name, fileTypes: app.fileTypes || [], iconUrl: app.iconUrl || '',
            size: app.size || 0, modified_at: app.installedAt ? Math.floor(new Date(app.installedAt).getTime() / 1000) : 0,
            userAppId: app.id, html: app.html, source: 'user', url: '',
        });
    });

    folders.forEach(folder => {
        if (!merged.c.some(item => item.type === 'dir' && item.path === folder)) {
            merged.c.push({ name: folder.split('/').pop(), path: folder, type: 'dir' });
        }
    });

    const directories = { c: new Set(), d: new Set(['Uploads']) };
    state.userFiles.forEach(file => {
        const drive = file.drive === 'c' ? 'c' : 'd';
        let parent = file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/')) : '';
        while (parent) {
            directories[drive].add(parent);
            parent = parent.includes('/') ? parent.slice(0, parent.lastIndexOf('/')) : '';
        }
        const original = (manifest[drive] || []).find(item => item.type === 'file' && item.path === file.path);
        merged[drive].push({
            name: file.name, path: file.path, type: 'file', extension: file.extension,
            size: file.size, modified_at: file.modifiedAt, blobUrl: file.blobUrl,
            mime: file.type, userFileId: file.id, source: 'user', url: '',
            kind: file.kind || original?.kind || '',
            displayName: file.displayName || original?.displayName || '',
            fileTypes: file.fileTypes || original?.fileTypes || [],
            factory: Boolean(file.factory),
        });
    });

    ['c', 'd'].forEach(drive => {
        directories[drive].forEach(path => {
            if (!merged[drive].some(item => item.type === 'dir' && item.path === path)) {
                merged[drive].push({ name: path.split('/').pop(), path, type: 'dir' });
            }
        });
    });

    state.fsOps.virtual.forEach(entry => {
        const drive = entry.drive === 'c' ? 'c' : 'd';
        const { drive: _drive, ...rest } = entry;
        merged[drive].push(rest);
    });

    // Copies and moved files can overlap derived folders; keep the first entry
    // per path so Explorer never shows duplicates.
    ['c', 'd'].forEach(driveKey => {
        const seen = new Set();
        merged[driveKey] = merged[driveKey].filter(item => {
            if (!item || !item.path || seen.has(item.path)) return false;
            seen.add(item.path);
            return true;
        });
    });

    return merged;
}

async function loadUserData() {
    try {
        const [apps, files] = await Promise.all([listApps(), listFiles()]);
        state.userApps = apps
            .map(app => ({ ...app, iconUrl: cachedObjectUrl(state.appIconUrls, app.id, app.icon) }))
            .sort((a, b) => String(a.name).localeCompare(String(b.name)));
        state.userFiles = files
            .map(file => ({ ...file, blobUrl: cachedObjectUrl(state.fileBlobUrls, file.id, file.blob) }))
            .sort((a, b) => String(a.path).localeCompare(String(b.path), undefined, { numeric: true }));
    } catch {
        state.userApps = [];
        state.userFiles = [];
    }
}

const FACTORY_SEED_KEY = 'factorySeed';
const FACTORY_SEED_VERSION = 2;

// Plain-text formats that must never start with an HTML document. If they do,
// a static host (or Vite's SPA fallback) served the desktop's index.html
// instead of the requested file, so the copy is corrupt and must be repaired.
// `.ynote` files are HTML by design, so they are deliberately excluded.
const TEXT_SNIFF_EXTENSIONS = new Set([
    'yds', 'txt', 'md', 'markdown', 'json', 'bb', 'welcome',
    'css', 'js', 'csv', 'log', 'ini', 'cfg', 'xml',
]);

const FALLBACK_MIME = {
    html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript',
    json: 'application/json', txt: 'text/plain', md: 'text/markdown',
    svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
    gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', ico: 'image/x-icon',
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac',
    mp4: 'video/mp4', webm: 'video/webm', ydr: 'application/zip', yds: 'text/plain',
};

function mimeForFile(item) {
    return FALLBACK_MIME[String(item.extension || '').toLowerCase()] || 'application/octet-stream';
}

function isHtmlFallbackText(text) {
    const value = String(text || '');
    if (!/^\s*(?:<!doctype\s+html\b|<html[\s>])/i.test(value)) return false;
    // Only treat it as the desktop's SPA fallback if the document actually
    // contains the yanderOS shell, so legitimate HTML content in a text file
    // is not overwritten.
    return /yanderOS|id=["']desktop["']|wallpaper-logo/i.test(value.slice(0, 8192));
}

async function isHtmlFallbackBlob(blob, extension) {
    if (!blob || !TEXT_SNIFF_EXTENSIONS.has(String(extension || '').toLowerCase())) return false;
    try {
        return isHtmlFallbackText(await blob.slice(0, 8192).text());
    } catch {
        return false;
    }
}

/**
 * First launch (and the first launch after a factory reset) copies the
 * read-only factory C: and D: files into IndexedDB. From then on the drive
 * listing is backed by the persistent copies instead of the static manifest,
 * so renames, deletes, edits and uploads survive reloads in one place.
 *
 * The marker lives in IndexedDB, which `resetStorage()` deletes, so a reset
 * naturally seeds a fresh set of factory files on the next boot.
 */
async function seedFactoryDrives(server) {
    // If the manifest could not be fetched (for example offline), leave the
    // seed marker unset so the next launch can try again.
    const hasManifestFiles = ['c', 'd'].some(drive => (server[drive] || []).some(item => item?.type === 'file'));
    if (!hasManifestFiles) return;

    let marker = null;
    try { marker = await getMeta(FACTORY_SEED_KEY); } catch { /* storage unavailable */ }

    const existingByPath = new Map();
    try {
        (await listFiles()).forEach(file => {
            existingByPath.set((file.drive === 'c' ? 'c' : 'd') + ':' + file.path, file);
        });
    } catch { /* ignore */ }

    const pending = [];
    ['c', 'd'].forEach(drive => {
        (server[drive] || []).forEach(item => {
            if (!item || item.type !== 'file' || !item.url) return;
            if (isServerPathHidden(drive, item.path)) return;
            const existing = existingByPath.get(drive + ':' + item.path);
            // A non-factory file at the same path belongs to the user and must
            // win over the factory copy.
            if (existing && !existing.factory) return;
            pending.push({ drive, item, existing: existing || null });
        });
    });

    // Re-check existing factory text files on every boot. This repairs copies
    // that were accidentally seeded from an SPA fallback (index.html) when a
    // static host could not find the real file.
    const toFetch = [];
    for (const entry of pending) {
        if (entry.existing && !(await isHtmlFallbackBlob(entry.existing.blob, entry.existing.extension))) continue;
        toFetch.push(entry);
    }

    if (marker?.version === FACTORY_SEED_VERSION && toFetch.length === 0) return;

    const records = [];
    const corrupt = [];
    await Promise.all(toFetch.map(async ({ drive, item, existing }) => {
        try {
            const response = await fetch(fileUrl(item), { cache: 'no-cache' });
            if (!response.ok) return;
            const blob = await response.blob();
            if (await isHtmlFallbackBlob(blob, item.extension)) {
                // The server returned the desktop page instead of this file.
                // Drop the corrupt persistent copy and retry on a later boot.
                if (existing) corrupt.push(existing.id);
                return;
            }
            records.push({
                id: existing?.id || makeId('file'),
                name: item.name,
                path: item.path,
                drive,
                extension: item.extension,
                type: blob.type || mimeForFile(item),
                size: blob.size || item.size || 0,
                modifiedAt: item.modified_at || Math.floor(Date.now() / 1000),
                blob,
                factory: true,
                kind: item.kind || '',
                displayName: item.displayName || '',
                fileTypes: item.fileTypes || [],
            });
        } catch { /* skip files that cannot be fetched right now */ }
    }));

    try {
        for (const id of corrupt) {
            try { await removeFile(id); } catch { /* ignore */ }
        }
        if (records.length) await saveFiles(records);
        // Retry on the next launch if any file could not be fetched; already
        // seeded paths are skipped, so this only fills in the gaps.
        if (records.length + corrupt.length === toFetch.length) {
            await setMeta(FACTORY_SEED_KEY, {
                version: FACTORY_SEED_VERSION,
                seededAt: Date.now(),
                count: existingByPath.size + records.length,
            });
        }
    } catch { /* keep using the static manifest if IndexedDB is unavailable */ }
}

async function reloadDrives() {
    state.manifestPromise = null;
    return getDriveManifest();
}

function getDriveManifest() {
    if (!state.manifestPromise) {
        state.manifestPromise = (async () => {
            let server = { c: [], d: [] };
            try {
                const response = await fetch(asset('drive-manifest.json'), { cache: 'no-store' });
                if (response.ok) {
                    const manifest = await response.json();
                    server = { c: manifest.c || [], d: manifest.d || [] };
                }
            } catch { /* offline or first run */ }
            state.serverManifest = server;
            await seedFactoryDrives(server);
            await loadUserData();
            state.manifest = mergeUserData(server);
            state.installedApps = flattenManifest(state.manifest).filter(isExecutable);
            renderStartMenu();
            renderPinned();
            renderDesktopShortcuts();
            return state.manifest;
        })();
    }
    return state.manifestPromise;
}

function findFile(drive, path) {
    return flattenManifest().find(item => item.drive === drive && item.path === path) || null;
}

function findExecutable(key) {
    return state.installedApps.find(app => appKey(app) === key) || null;
}

function findExecutableForFile(item) {
    const ext = extensionOf(item);
    return state.installedApps.find(app => (app.fileTypes || []).includes(ext)) || null;
}

function builtinAssociation(ext) {
    const id = BUILTIN_ASSOCIATIONS[ext];
    return id ? { kind: 'builtin', appId: id, title: BUILTIN_APPS[id]?.title || 'Application' } : null;
}

function resolveAssociation(item) {
    const ext = extensionOf(item);
    if (!ext) return null;

    const override = state.defaults[ext];
    if (override) {
        if (BUILTIN_APPS[override]) {
            return { kind: 'builtin', appId: override, title: BUILTIN_APPS[override].title };
        }
        const executable = findExecutable(override);
        if (executable) {
            return { kind: 'executable', app: executable, title: appDisplayName(executable) };
        }
    }

    // A package .exe.html can claim extensions with
    // <meta name="yanderos-file-types" content=".foo,.bar">.
    const custom = findExecutableForFile(item);
    if (custom) {
        return { kind: 'executable', app: custom, title: appDisplayName(custom) };
    }

    return builtinAssociation(ext);
}

function associationName(item) {
    const association = resolveAssociation(item);
    return association ? association.title : 'Not associated';
}

/* ------------------------------------------------------------------ */
/* Windows, taskbar, flyouts and desktop behaviour                     */
/* ------------------------------------------------------------------ */

function focusWindow(win) {
    if (!win) return;
    $$('.os-window').forEach(node => node.classList.remove('is-active'));
    win.classList.add('is-active');
    win.style.zIndex = String(++state.zIndex);
    state.activeWindow = win;
    renderTaskbar();
}

function renderTaskbar() {
    const host = $('#taskbar-running');
    host.innerHTML = '';
    state.windows.forEach(win => {
        const button = document.createElement('button');
        button.className = 'taskbar-button running-button' + (win === state.activeWindow ? ' is-active' : '');
        button.title = win.dataset.title;
        button.innerHTML = iconImg(win.dataset.icon || 'app') + '<span class="running-dot"></span>';
        button.addEventListener('click', () => {
            if (win.hidden || win.classList.contains('is-minimized')) restoreWindow(win);
            else if (win === state.activeWindow) minimizeWindow(win);
            else focusWindow(win);
        });
        button.addEventListener('contextmenu', event => {
            event.preventDefault();
            event.stopPropagation();
            showWindowContext(win, event.clientX, event.clientY);
        });
        host.appendChild(button);
    });
}

function minimizeWindow(win) {
    if (!win) return;
    const rect = win.getBoundingClientRect();
    win.classList.add('is-minimized');
    win.hidden = true;
    if (state.activeWindow === win) state.activeWindow = null;
    invalidateGdiRect(rect);
    renderTaskbar();
}

function restoreWindow(win) {
    if (!win) return;
    win.hidden = false;
    win.classList.remove('is-minimized');
    focusWindow(win);
    invalidateGdiElement(win);
}

function closeWindow(win) {
    if (!win) return;
    const rect = win.getBoundingClientRect();
    if (typeof win._onClose === 'function') {
        const onClose = win._onClose;
        win._onClose = null;
        try { onClose(); } catch { /* ignore */ }
    }
    const frame = $('iframe', win);
    if (frame) frame.remove();
    if (win.dataset.appBlob) {
        try { URL.revokeObjectURL(win.dataset.appBlob); } catch { /* ignore */ }
    }
    if (win.dataset.tempIconUrl) {
        try { URL.revokeObjectURL(win.dataset.tempIconUrl); } catch { /* ignore */ }
    }
    state.windows.delete(win.dataset.id);
    if (win === state.activeWindow) state.activeWindow = null;
    win.remove();
    invalidateGdiRect(rect);
    const next = [...state.windows.values()]
        .filter(node => !node.hidden)
        .sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
    if (next) focusWindow(next);
    renderTaskbar();
}

function setWindowTitle(win, title) {
    win.dataset.title = title;
    const node = $('.window-title', win);
    if (node) node.textContent = title;
}

function makeWindow({ id, title, icon, width = 820, height = 560, content, className = '' }) {
    const win = document.createElement('section');
    const key = id + '-' + (++state.windowSequence);
    win.className = 'os-window ' + className;
    win.dataset.id = key;
    win.dataset.app = id;
    win.dataset.title = title;
    const iconValue = icon || id;
    win.dataset.icon = ICON_FILES[iconValue] ? iconValue : (/^(data:|blob:)/i.test(String(iconValue)) ? String(iconValue) : 'app');
    win.style.width = Math.min(width, innerWidth - 32) + 'px';
    win.style.height = Math.min(height, innerHeight - 110) + 'px';
    win.style.left = Math.max(12, (innerWidth - Math.min(width, innerWidth - 32)) / 2 + (state.windowSequence % 5) * 22) + 'px';
    win.style.top = Math.max(12, (innerHeight - Math.min(height, innerHeight - 110)) / 2 - 28 + (state.windowSequence % 5) * 18) + 'px';
    win.style.zIndex = String(++state.zIndex);
    win.innerHTML = `
        <header class="window-titlebar">
            <div class="window-app-icon">${iconImg(win.dataset.icon)}</div>
            <span class="window-title">${escapeHtml(title)}</span>
            <div class="window-controls">
                <button data-win="minimize" aria-label="Minimize">−</button>
                <button data-win="maximize" aria-label="Maximize">□</button>
                <button data-win="close" class="close-control" aria-label="Close">×</button>
            </div>
        </header>
        <div class="window-content">${content}</div>
        <div class="resize-handle" data-resize="n"></div>
        <div class="resize-handle" data-resize="s"></div>
        <div class="resize-handle" data-resize="e"></div>
        <div class="resize-handle" data-resize="w"></div>
        <div class="resize-handle" data-resize="se"></div>
        <div class="resize-handle" data-resize="sw"></div>`;
    windowsRoot.appendChild(win);
    state.windows.set(key, win);
    focusWindow(win);
    setupWindowControls(win);
    // A newly opened window repaints its own area over any screen-DC drawing.
    invalidateGdiElement(win);
    return win;
}

function toggleMaximize(win) {
    const before = win.getBoundingClientRect();
    const button = $('[data-win="maximize"]', win);
    if (win.classList.contains('is-maximized')) {
        win.classList.remove('is-maximized', 'is-snapped-left', 'is-snapped-right');
        win.style.left = win.dataset.oldLeft || '80px';
        win.style.top = win.dataset.oldTop || '50px';
        win.style.width = win.dataset.oldWidth || '820px';
        win.style.height = win.dataset.oldHeight || '560px';
        if (button) {
            button.textContent = '□';
            button.title = 'Maximize';
            button.setAttribute('aria-label', 'Maximize');
        }
    } else {
        rememberWindowBounds(win);
        win.classList.remove('is-snapped-left', 'is-snapped-right');
        win.classList.add('is-maximized');
        // Clear inline geometry so the maximized CSS fills the desktop.
        win.style.left = '0';
        win.style.top = '0';
        win.style.width = '';
        win.style.height = '';
        if (button) {
            button.textContent = '❐';
            button.title = 'Restore down';
            button.setAttribute('aria-label', 'Restore down');
        }
    }
    invalidateGdiRect(unionRects(before, win.getBoundingClientRect()));
}

function rememberWindowBounds(win) {
    if (win.classList.contains('is-maximized') || win.classList.contains('is-snapped-left') || win.classList.contains('is-snapped-right')) return;
    win.dataset.oldLeft = win.style.left;
    win.dataset.oldTop = win.style.top;
    win.dataset.oldWidth = win.style.width;
    win.dataset.oldHeight = win.style.height;
}

function snapWindow(win, side) {
    const before = win.getBoundingClientRect();
    rememberWindowBounds(win);
    win.classList.remove('is-maximized', 'is-snapped-left', 'is-snapped-right');
    win.classList.add(side === 'left' ? 'is-snapped-left' : 'is-snapped-right');
    win.style.left = '';
    win.style.top = '';
    win.style.width = '';
    win.style.height = '';
    invalidateGdiRect(unionRects(before, win.getBoundingClientRect()));
}

function setupWindowControls(win) {
    win.addEventListener('pointerdown', () => focusWindow(win));
    $('[data-win="close"]', win).addEventListener('click', () => closeWindow(win));
    $('[data-win="minimize"]', win).addEventListener('click', () => minimizeWindow(win));
    $('[data-win="maximize"]', win).addEventListener('click', () => toggleMaximize(win));

    const bar = $('.window-titlebar', win);
    bar.addEventListener('dblclick', event => {
        if (!event.target.closest('.window-controls')) toggleMaximize(win);
    });
    bar.addEventListener('contextmenu', event => {
        if (event.target.closest('.window-controls')) return;
        event.preventDefault();
        showWindowContext(win, event.clientX, event.clientY);
    });

    bar.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('.window-controls')) return;
        event.preventDefault();
        try { bar.setPointerCapture(event.pointerId); } catch { /* pointer capture is optional */ }

        const wasSnapped = win.classList.contains('is-maximized') || win.classList.contains('is-snapped-left') || win.classList.contains('is-snapped-right');
        if (wasSnapped) {
            if (win.classList.contains('is-maximized') || win.classList.contains('is-snapped-left') || win.classList.contains('is-snapped-right')) {
                win.classList.remove('is-maximized', 'is-snapped-left', 'is-snapped-right');
                const oldWidth = Number.parseFloat(win.dataset.oldWidth) || 820;
                const oldHeight = Number.parseFloat(win.dataset.oldHeight) || 560;
                win.style.width = oldWidth + 'px';
                win.style.height = oldHeight + 'px';
                win.style.left = Math.max(0, event.clientX - oldWidth / 2) + 'px';
                win.style.top = Math.max(0, event.clientY - 21) + 'px';
                const maximizeButton = $('[data-win="maximize"]', win);
                if (maximizeButton) {
                    maximizeButton.textContent = '□';
                    maximizeButton.title = 'Maximize';
                    maximizeButton.setAttribute('aria-label', 'Maximize');
                }
            }
        }

        const startX = event.clientX, startY = event.clientY;
        const rect = win.getBoundingClientRect();
        let lastRect = rect;
        let moved = false;
        const move = e => {
            if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 3) moved = true;
            win.style.left = Math.max(-rect.width + 80, Math.min(innerWidth - 80, rect.left + e.clientX - startX)) + 'px';
            win.style.top = Math.max(0, Math.min(innerHeight - 60, rect.top + e.clientY - startY)) + 'px';
            const nextRect = win.getBoundingClientRect();
            invalidateGdiRect(unionRects(lastRect, nextRect));
            lastRect = nextRect;
        };
        const stop = e => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            try { bar.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
            if (!moved) return;
            if (e.clientY <= 4) toggleMaximize(win);
            else if (e.clientX <= 4) snapWindow(win, 'left');
            else if (e.clientX >= innerWidth - 4) snapWindow(win, 'right');
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop, { once: true });
    });

    $$('.resize-handle', win).forEach(handle => setupResize(win, handle));
}

function setupResize(win, handle) {
    handle.addEventListener('pointerdown', event => {
        event.preventDefault();
        event.stopPropagation();
        if (win.classList.contains('is-maximized') || win.classList.contains('is-snapped-left') || win.classList.contains('is-snapped-right')) return;
        focusWindow(win);
        try { handle.setPointerCapture(event.pointerId); } catch { /* optional */ }
        const direction = handle.dataset.resize;
        const startX = event.clientX, startY = event.clientY;
        const rect = win.getBoundingClientRect();
        let lastRect = rect;
        const move = e => {
            const dx = e.clientX - startX, dy = e.clientY - startY;
            if (direction.includes('e')) win.style.width = Math.max(320, rect.width + dx) + 'px';
            if (direction.includes('s')) win.style.height = Math.max(200, rect.height + dy) + 'px';
            if (direction.includes('w')) {
                const width = Math.max(320, rect.width - dx);
                win.style.width = width + 'px';
                win.style.left = rect.right - width + 'px';
            }
            if (direction.includes('n')) {
                const height = Math.max(200, rect.height - dy);
                win.style.height = height + 'px';
                win.style.top = rect.bottom - height + 'px';
            }
            const nextRect = win.getBoundingClientRect();
            invalidateGdiRect(unionRects(lastRect, nextRect));
            lastRect = nextRect;
        };
        const stop = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            try { handle.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop, { once: true });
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

/* ------------------------------------------------------------------ */
/* Start menu and search                                              */
/* ------------------------------------------------------------------ */

function startAppEntries() {
    const builtins = START_APPS.map(entry => ({
        id: entry.id, title: BUILTIN_APPS[entry.id].title, icon: BUILTIN_APPS[entry.id].icon,
        kind: 'builtin', color: entry.color,
    }));
    const installed = state.installedApps.map(app => ({
        id: appKey(app), title: appDisplayName(app), icon: app.iconUrl || 'exe', kind: 'executable', app,
        color: ['blue', 'teal', 'purple', 'amber', 'slate'][state.installedApps.indexOf(app) % 5],
    }));
    return [...builtins, ...installed];
}

function renderStartMenu() {
    const tileHost = $('#start-tiles');
    const listHost = $('#start-app-list');
    if (!tileHost || !listHost) return;

    const apps = startAppEntries();
    tileHost.innerHTML = apps.map(app => {
        const attribute = app.kind === 'executable' ? 'data-exe="' + escapeHtml(app.id) + '"' : 'data-launch="' + escapeHtml(app.id) + '"';
        return '<button class="start-tile tile-' + escapeHtml(app.color) + '" ' + attribute + '><span class="tile-icon">' + iconImg(app.icon) + '</span><span class="tile-name">' + escapeHtml(app.title) + '</span></button>';
    }).join('');

    listHost.innerHTML = apps.map(app => {
        const attribute = app.kind === 'executable' ? 'data-exe="' + escapeHtml(app.id) + '"' : 'data-launch="' + escapeHtml(app.id) + '"';
        return '<button class="start-app-item" ' + attribute + '><span class="start-app-icon">' + iconImg(app.icon) + '</span><span>' + escapeHtml(app.title) + '</span><small>' + (app.kind === 'executable' ? 'Application' : 'App') + '</small></button>';
    }).join('');
}

function filterStartApps(query) {
    const value = query.trim().toLowerCase();
    $$('#start-app-list .start-app-item, #start-tiles .start-tile').forEach(node => {
        node.hidden = value && !node.textContent.toLowerCase().includes(value);
    });
}

function searchableFiles(query) {
    const value = query.trim().toLowerCase();
    if (!value) return [];
    return flattenManifest().filter(item => fileDisplayName(item).toLowerCase().includes(value)).slice(0, 16);
}

function renderSearchResults(query) {
    const host = $('#search-results');
    const value = query.trim().toLowerCase();
    if (!value) {
        host.innerHTML = '<p>Type to search installed apps and files on your drives.</p>';
        return;
    }
    const apps = startAppEntries().filter(app => app.title.toLowerCase().includes(value)).slice(0, 8);
    const files = searchableFiles(value);
    const parts = [];
    if (apps.length) {
        parts.push('<div class="search-group-title">Apps</div>');
        parts.push(apps.map(app => {
            const attribute = app.kind === 'executable' ? 'data-exe="' + escapeHtml(app.id) + '"' : 'data-launch="' + escapeHtml(app.id) + '"';
            return '<button class="search-result" ' + attribute + '>' + iconImg(app.icon) + '<span><b>' + escapeHtml(app.title) + '</b><small>' + (app.kind === 'executable' ? 'Application package' : 'Built-in app') + '</small></span></button>';
        }).join(''));
    }
    if (files.length) {
        parts.push('<div class="search-group-title">Files</div>');
        parts.push(files.map(item => '<button class="search-result" data-search-drive="' + item.drive + '" data-search-path="' + escapeHtml(item.path) + '">' + iconImg(fileIcon(item)) + '<span><b>' + escapeHtml(fileDisplayName(item)) + '</b><small>' + DRIVE_LABELS[item.drive].replace('Local Disk ', '').replace('Data ', '') + '\\' + escapeHtml(item.path.replaceAll('/', '\\')) + '</small></span></button>').join(''));
    }
    host.innerHTML = parts.length ? parts.join('') : '<p>No results for “' + escapeHtml(query) + '”.</p>';
}

function fileIcon(item) {
    if (item.iconUrl) return item.iconUrl;
    if (item.type === 'dir') return 'folder';
    if (isExecutable(item)) return 'exe';
    const ext = extensionOf(item);
    if (ext === 'ydr') return 'exe';
    if (ext === 'yds') return 'script';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'].includes(ext)) return 'image';
    if (['mp4', 'webm', 'mov', 'mkv', 'ogv', 'm4v'].includes(ext)) return 'video';
    if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(ext)) return 'audio';
    if (['html', 'htm'].includes(ext)) return 'browser';
    if (TEXT_EXTENSIONS.has(ext)) return 'text';
    return 'app';
}

/* ------------------------------------------------------------------ */
/* Applications                                                       */
/* ------------------------------------------------------------------ */

function openApp(id, options = {}) {
    closeFlyouts();
    if (id === 'explorer-c' || id === 'explorer-d') return openExplorer(id, options.path || '');
    if (id === 'recycle') return openRecycle();
    if (id === 'notepad') return openNotepad(options.text || '', options.filename || 'Untitled');
    if (id === 'browser') return openBrowser();
    if (id === 'settings') return openSettings(options.page || 'system');
    if (id === 'terminal') return openTerminal();
    if (id === 'calculator') return openCalculator();
    if (id === 'yds') return openYds(options.file || null);
    if (id === 'bytebeat') return openBytebeat(options);
    if (id === 'kazusa') return kazusaController ? kazusaController.launch() : null;
    if (id === 'about') return openAbout();
    return null;
}

function injectLaunchConfig(html, config, baseHref = '') {
    const json = JSON.stringify(config).replace(/</g, '\\u003c');
    const baseTag = baseHref
        ? '<base href="' + String(baseHref).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '">'
        : '';
    const script = baseTag + '<script>window.__YANDEROS_LAUNCH__ = ' + json + ';<\/script>' + YANDEROS_BRIDGE_SCRIPT;
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, match => match + script);
    if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, match => match + '<head>' + script + '</head>');
    return '<!doctype html><html><head>' + script + '</head><body>' + html + '</body></html>';
}

async function launchExecutable(app, file = null) {
    const title = appDisplayName(app);
    const fileTitle = file ? fileDisplayName(file) : '';
    const userApp = Boolean(app.userAppId && app.html);
    const launchConfig = {
        app: { name: title, key: appKey(app), version: app.version || '' },
        file: file ? {
            name: file.name, displayName: fileDisplayName(file), extension: extensionOf(file),
            path: file.path, drive: file.drive, url: file.source === 'user' ? '' : fileUrl(file),
            size: file.size, modified_at: file.modified_at,
        } : null,
    };
    const win = makeWindow({
        id: 'html-app',
        title: file ? title + ' - ' + fileTitle : title,
        icon: app.iconUrl || 'exe',
        width: 1000,
        height: 700,
        className: 'html-app-window',
        content: `
            <div class="app-frame-toolbar">
                <span class="app-origin">${iconImg(app.iconUrl || 'exe')}<b>${escapeHtml(title)}</b><small>${file ? escapeHtml(fileTitle) : userApp ? 'Installed .ydr package' : 'Application package (.exe.html)'}</small></span>
                <span class="app-toolbar-actions"><button class="reload-app" title="Reload">↻ Reload</button><button class="close-app" title="Close">Close</button></span>
            </div>
            <iframe class="app-frame" title="${escapeHtml(title)}" sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-popups" referrerpolicy="no-referrer"></iframe>`,
    });
    win.dataset.exeKey = appKey(app);
    const frame = $('.app-frame', win);

    // Every package runs in a sandboxed iframe (opaque origin). Chrome cannot
    // fetch a parent-created blob: URL from an opaque origin, so installed
    // packages load with srcdoc. Repository .exe.html apps are also fetched and
    // injected so they receive the same YanderOS bridge, with src as fallback.
    let launchSrc = '';
    let launchDocument = '';
    if (userApp) {
        launchDocument = injectLaunchConfig(app.html, launchConfig);
        frame.srcdoc = launchDocument;
    } else {
        // Persistent (IndexedDB) applications use a blob: URL, while repository
        // packages use an http(s) URL. Query-string launch hints only make
        // sense for the http(s) form; blob URLs are fetched directly.
        const packageSrc = app.source === 'user' && app.blobUrl ? app.blobUrl : fileUrl(app);
        const isHttp = /^https?:/i.test(packageSrc);
        if (isHttp) {
            const target = new URL(packageSrc);
            target.searchParams.set('yanderos-app', '1');
            if (file) {
                target.searchParams.set('yanderos-file', file.name);
                target.searchParams.set('yanderos-file-url', fileUrl(file));
                target.searchParams.set('yanderos-file-type', extensionOf(file));
                target.searchParams.set('yanderos-file-path', file.drive + ':' + file.path);
            }
            launchSrc = target.href;
        } else {
            launchSrc = packageSrc;
        }
        // Repository packages get the same sandboxed bridge as installed apps.
        // Fetching and injecting keeps the query string out of the document but
        // preserves relative assets through a <base> tag. Fall back to src if
        // the document cannot be read.
        try {
            const response = await fetch(packageSrc);
            if (response.ok) {
                const html = await response.text();
                if (/<(?:!doctype|html)\b/i.test(html) && /<head[^>]*>/i.test(html)) {
                    launchDocument = injectLaunchConfig(html, launchConfig, isHttp ? packageSrc : '');
                    frame.srcdoc = launchDocument;
                }
            }
        } catch { /* fall back to src */ }
        if (!launchDocument) frame.src = launchSrc;
    }

    const sendLaunchMessage = async () => {
        const payload = file ? await getFilePayload(file) : null;
        try {
            frame.contentWindow?.postMessage({
                type: 'yanderos:launch',
                app: { name: title, key: appKey(app), version: app.version || '' },
                file: payload,
            }, '*');
            if (payload) frame.contentWindow?.postMessage({ type: 'yanderos:open-file', file: payload }, '*');
        } catch { /* frame not available */ }
    };
    frame.addEventListener('load', sendLaunchMessage);

    $('.reload-app', win).addEventListener('click', () => {
        if (launchDocument) {
            frame.srcdoc = '';
            requestAnimationFrame(() => { frame.srcdoc = launchDocument; });
        } else {
            frame.src = launchSrc;
        }
    });
    $('.close-app', win).addEventListener('click', () => closeWindow(win));
    return win;
}

function launchExecutableByKey(key, file = null) {
    const app = findExecutable(key);
    if (app) launchExecutable(app, file);
}

function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('Could not read file'));
        reader.readAsDataURL(blob);
    });
}

async function getFilePayload(item) {
    const payload = {
        name: item.name,
        displayName: fileDisplayName(item),
        extension: extensionOf(item),
        path: item.path,
        drive: item.drive,
        url: fileUrl(item),
        size: item.size,
        modified_at: item.modified_at,
    };

    // Uploaded files use blob: URLs. A sandboxed iframe has an opaque origin,
    // which some browsers refuse to let load a parent-origin blob URL. Send a
    // data URL instead so apps can still display images/audio/video.
    if (item.userFileId && item.blobUrl) {
        try {
            const blob = await (await fetch(item.blobUrl)).blob();
            if (blob.size <= 20_000_000) {
                try {
                    payload.dataUrl = await blobToDataUrl(blob);
                    payload.url = payload.dataUrl;
                } catch { /* keep blob URL */ }
            }
            if (isTextFile(item) && blob.size < 2_000_000) {
                try { payload.content = await blob.text(); } catch { /* ignore */ }
            }
            return payload;
        } catch { /* fall back to blob URL */ }
    }

    if (isTextFile(item) && item.size < 2_000_000) {
        try {
            const response = await fetch(fileUrl(item));
            if (response.ok) payload.content = await response.text();
        } catch { /* leave content undefined */ }
    }
    return payload;
}

async function openFile(item) {
    if (!item || item.type === 'dir') return;
    state.recentFiles.unshift(item);
    state.recentFiles = state.recentFiles.slice(0, 12);

    if (isExecutable(item)) return launchExecutable(item);
    if (extensionOf(item) === 'ydr') return installYdrFile(item);

    const association = resolveAssociation(item);
    if (!association) return openWithDialog(item);
    if (association.kind === 'executable') return launchExecutable(association.app, item);
    return openWithBuiltin(item, association.appId);
}

async function openWithBuiltin(item, appId) {
    if (appId === 'notepad') {
        try {
            const response = await fetch(fileUrl(item));
            if (!response.ok) throw new Error();
            const text = await response.text();
            return openNotepad(text, item.name);
        } catch {
            showToast('Could not read ' + item.name);
            return null;
        }
    }
    if (appId === 'browser') return openBrowser(item);
    if (appId === 'image' || appId === 'media' || appId === 'audio') return openMedia(item, appId);
    if (appId === 'yds') return runYdsFileInBackground(item);
    if (appId === 'bytebeat') {
        try {
            const response = await fetch(fileUrl(item));
            if (!response.ok) throw new Error();
            return openBytebeat({ expression: (await response.text()).trim() || BYTEBEAT_DEFAULT_EXPRESSION });
        } catch {
            showToast('Could not read ' + item.name);
            return null;
        }
    }
    return openWithDialog(item);
}

function openWith(item, choice) {
    if (!choice) return;
    if (choice.kind === 'executable') return launchExecutable(choice.app, item);
    return openWithBuiltin(item, choice.id);
}

function openWithDialog(item) {
    const choices = [
        { kind: 'builtin', id: 'notepad', title: 'Notepad', icon: 'notepad', description: 'Open the file as plain text' },
        { kind: 'builtin', id: 'browser', title: 'Web Browser', icon: 'browser', description: 'Open the file in the browser' },
        { kind: 'builtin', id: 'image', title: 'Photos', icon: 'image', description: 'Try to open the file as an image' },
        ...state.installedApps.map(app => ({ kind: 'executable', app, title: appDisplayName(app), icon: app.iconUrl || 'exe', description: app.userAppId ? 'Installed .ydr package' : 'Application package' })),
    ];
    const win = makeWindow({
        id: 'open-with', title: 'Open with', icon: 'app', width: 580, height: 560,
        content: `
            <div class="openwith-dialog">
                <p class="openwith-intro">How do you want to open this file?</p>
                <div class="file-summary">${iconImg(fileIcon(item))}<span><b>${escapeHtml(fileDisplayName(item))}</b><small>${escapeHtml((extensionOf(item) || 'unknown').toUpperCase())} file · ${formatBytes(item.size)}</small></span></div>
                <div class="openwith-list">
                    ${choices.map((choice, index) => `<button class="openwith-choice${index === 0 ? ' selected' : ''}" data-choice="${index}">${iconImg(choice.icon)}<span><b>${escapeHtml(choice.title)}</b><small>${escapeHtml(choice.description)}</small></span><i>◉</i></button>`).join('')}
                </div>
                <label class="openwith-always"><input type="checkbox" id="openwith-always"> Always use this app to open <b>.${escapeHtml(extensionOf(item))}</b> files</label>
                <footer class="dialog-footer"><button class="dialog-secondary" data-cancel>Cancel</button><button class="dialog-primary" data-open>OK</button></footer>
            </div>`,
    });
    let selected = choices[0];
    $$('.openwith-choice', win).forEach(button => button.addEventListener('click', () => {
        $$('.openwith-choice', win).forEach(node => node.classList.remove('selected'));
        button.classList.add('selected');
        selected = choices[Number(button.dataset.choice)];
    }));
    $('[data-cancel]', win).addEventListener('click', () => closeWindow(win));
    $('[data-open]', win).addEventListener('click', () => {
        if ($('#openwith-always', win).checked && extensionOf(item)) {
            state.defaults[extensionOf(item)] = selected.kind === 'executable' ? appKey(selected.app) : selected.id;
            saveDefaults();
        }
        closeWindow(win);
        openWith(item, selected);
    });
    return win;
}

function openExplorer(id, path = '') {
    let driveKey = id === 'explorer-c' ? 'c' : 'd';
    let currentPath = path;
    const history = [];
    let historyIndex = -1;

    const win = makeWindow({
        id, title: DRIVE_LABELS[driveKey], icon: driveKey === 'c' ? 'explorer' : 'folder',
        width: 1000, height: 660, className: 'explorer-window', content: `
            <div class="explorer-toolbar">
                <div class="explorer-nav-buttons">
                    <button class="explorer-back" title="Back">←</button>
                    <button class="explorer-forward" title="Forward">→</button>
                    <button class="explorer-up" title="Up one level">↑</button>
                </div>
                <div class="explorer-address">${iconImg('explorer')}<div class="breadcrumb"></div></div>
                <label class="explorer-filter"><span>⌕</span><input type="search" placeholder="Search this folder" aria-label="Search this folder"></label>
                <button class="explorer-upload" title="Upload files to D:\\Uploads">↑ Upload</button>
                <input class="explorer-file-input" type="file" multiple hidden>
            </div>
            <div class="explorer-layout">
                <aside class="explorer-nav">
                    <div class="nav-section-title">Quick access</div>
                    <button class="nav-entry" data-nav-drive="c" data-nav-path="">${iconImg('explorer')}<span>Local Disk (C:)</span></button>
                    <button class="nav-entry" data-nav-drive="d" data-nav-path="">${iconImg('folder')}<span>Data (D:)</span></button>
                    <button class="nav-entry" data-open-settings>${iconImg('settings')}<span>Settings</span></button>
                    <div class="nav-section-title">This PC</div>
                    <button class="nav-entry" data-nav-drive="c" data-nav-path="Apps">${iconImg('folder')}<span>Apps</span></button>
                    <button class="nav-entry" data-nav-drive="c" data-nav-path="Documents">${iconImg('folder')}<span>Documents</span></button>
                    <button class="nav-entry" data-nav-drive="d" data-nav-path="Documents">${iconImg('folder')}<span>D:\Documents</span></button>
                </aside>
                <div class="file-area">
                    <div class="file-grid"></div>
                    <div class="file-empty" hidden>This folder is empty.</div>
                </div>
            </div>
            <div class="explorer-status"><span class="item-count">Loading…</span><span class="selected-name"></span></div>`,
    });

    const grid = $('.file-grid', win);
    const empty = $('.file-empty', win);
    const breadcrumb = $('.breadcrumb', win);
    const count = $('.item-count', win);
    const selectedName = $('.selected-name', win);
    const filter = $('.explorer-filter input', win);
    const back = $('.explorer-back', win);
    const forward = $('.explorer-forward', win);
    let items = [];

    const updateTitle = () => {
        const label = currentPath ? currentPath.split('/').pop() : DRIVE_LABELS[driveKey];
        setWindowTitle(win, currentPath ? label + ' - File Explorer' : DRIVE_LABELS[driveKey]);
        win.dataset.icon = driveKey === 'c' ? 'explorer' : 'folder';
    };

    const render = () => {
        const query = filter.value.trim().toLowerCase();
        const shown = items.filter(item => fileDisplayName(item).toLowerCase().includes(query));
        grid.innerHTML = '';
        empty.hidden = shown.length > 0;
        shown.forEach(item => {
            const button = document.createElement('button');
            const executable = isExecutable(item);
            button.className = 'file-item' + (item.type === 'dir' ? ' is-folder' : '') + (executable ? ' is-executable' : '');
            button.innerHTML = '<span class="file-art">' + iconImg(fileIcon(item)) + '</span><span class="file-label"></span><small>' + escapeHtml(item.type === 'dir' ? 'File folder' : executable ? 'Application (.exe)' : (extensionOf(item).toUpperCase() || 'FILE') + ' file') + '</small>';
            $('.file-label', button).textContent = fileDisplayName(item);
            button.addEventListener('click', () => {
                $$('.file-item.selected', grid).forEach(node => node.classList.remove('selected'));
                button.classList.add('selected');
                selectedName.textContent = fileDisplayName(item);
            });
            button.addEventListener('dblclick', () => {
                if (item.type === 'dir') load(item.path, item.drive);
                else openFile(item);
            });
            button.addEventListener('keydown', event => {
                if (event.key === 'Enter') item.type === 'dir' ? load(item.path, item.drive) : openFile(item);
            });
            button.addEventListener('contextmenu', event => {
                event.preventDefault();
                $$('.file-item.selected', grid).forEach(node => node.classList.remove('selected'));
                button.classList.add('selected');
                selectedName.textContent = fileDisplayName(item);
                showFileContext(event.clientX, event.clientY, item);
            });
            grid.appendChild(button);
        });
        count.textContent = shown.length + (shown.length === 1 ? ' item' : ' items');
        selectedName.textContent = '';
    };

    const load = async (nextPath = '', nextDrive = driveKey, pushHistory = true) => {
        driveKey = nextDrive;
        currentPath = nextPath || '';
        grid.innerHTML = '<div class="loading-files">Loading folder…</div>';
        try {
            const manifest = await getDriveManifest();
            items = (manifest[driveKey] || [])
                .filter(item => {
                    const parent = item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/')) : '';
                    return parent === currentPath;
                })
                .map(item => ({ ...item, drive: driveKey }))
                .sort((a, b) => {
                    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
                    return fileDisplayName(a).localeCompare(fileDisplayName(b), undefined, { numeric: true, sensitivity: 'base' });
                });
            if (pushHistory) {
                history.splice(historyIndex + 1);
                history.push({ drive: driveKey, path: currentPath });
                historyIndex = history.length - 1;
            }
            back.disabled = historyIndex <= 0;
            forward.disabled = historyIndex >= history.length - 1;
            breadcrumb.innerHTML = '<button data-breadcrumb-root>' + escapeHtml(DRIVE_LABELS[driveKey]) + '</button>' + currentPath.split('/').filter(Boolean).map((part, index, all) => {
                const path = all.slice(0, index + 1).join('/');
                return '<span class="crumb-sep">›</span><button data-breadcrumb="' + escapeHtml(path) + '">' + escapeHtml(part) + '</button>';
            }).join('');
            updateTitle();
            render();
        } catch {
            grid.innerHTML = '<div class="file-error">Could not load this drive. Refresh the page and try again.</div>';
            count.textContent = 'Unavailable';
        }
    };

    $('.explorer-up', win).addEventListener('click', () => {
        if (!currentPath) return;
        load(currentPath.split('/').slice(0, -1).join('/'), driveKey);
    });
    back.addEventListener('click', () => {
        if (historyIndex <= 0) return;
        historyIndex -= 1;
        const entry = history[historyIndex];
        load(entry.path, entry.drive, false);
    });
    forward.addEventListener('click', () => {
        if (historyIndex >= history.length - 1) return;
        historyIndex += 1;
        const entry = history[historyIndex];
        load(entry.path, entry.drive, false);
    });
    $$('[data-nav-drive]', win).forEach(button => button.addEventListener('click', () => {
        load(button.dataset.navPath || '', button.dataset.navDrive);
    }));
    $('[data-open-settings]', win).addEventListener('click', () => openApp('settings'));
    breadcrumb.addEventListener('click', event => {
        if (event.target.closest('[data-breadcrumb-root]')) load('', driveKey);
        const crumb = event.target.closest('[data-breadcrumb]');
        if (crumb) load(crumb.dataset.breadcrumb, driveKey);
    });
    filter.addEventListener('input', render);
    const uploadInput = $('.explorer-file-input', win);
    $('.explorer-upload', win).addEventListener('click', () => uploadInput.click());
    uploadInput.addEventListener('change', async () => {
        const files = [...(uploadInput.files || [])];
        uploadInput.value = '';
        if (!files.length) return;
        const uploaded = await uploadFiles(files);
        if (uploaded) load('Uploads', 'd');
    });
    // Right-click on empty space to paste into this folder.
    grid.addEventListener('contextmenu', event => {
        if (event.target.closest('.file-item')) return;
        event.preventDefault();
        event.stopPropagation();
        showFolderContext(event.clientX, event.clientY, driveKey, currentPath);
    });
    win._refresh = () => load(currentPath, driveKey, false);
    load(path, driveKey);
    return win;
}

function showFileContext(x, y, item, options = {}) {
    const menu = $('#context-menu');
    const ext = extensionOf(item);
    const installedApp = Boolean(item.userAppId);
    const canModify = !installedApp;
    const hasClipboard = Boolean(state.clipboard?.items?.length);
    const shortcutExists = state.shortcuts.some(shortcut => shortcut.drive === item.drive && shortcut.path === item.path);
    const shortcutButton = options.shortcutIndex !== undefined
        ? '<button data-file-action="remove-shortcut">✖&nbsp; Remove shortcut</button>'
        : '<button data-file-action="shortcut"' + (shortcutExists ? ' disabled' : '') + '>⇗&nbsp; ' + (shortcutExists ? 'Shortcut on desktop' : 'Create shortcut on desktop') + '</button>';
    menu.innerHTML = `
        <div class="context-heading">${escapeHtml(fileDisplayName(item))}</div>
        <button data-file-action="open">↗&nbsp; ${ext === 'yds' ? 'Run in background' : 'Open'}</button>
        ${ext === 'yds' ? '<button data-file-action="edit-script">✎&nbsp; Edit with YDS Script Host</button>' : ''}
        ${item.type === 'file' ? '<button data-file-action="openwith">⇄&nbsp; Open with…</button>' : ''}
        ${item.type === 'file' && ext ? '<button data-file-action="default">★&nbsp; Set default app</button>' : ''}
        <hr>
        ${canModify ? '<button data-file-action="cut">✂&nbsp; Cut</button>' : ''}
        ${canModify ? '<button data-file-action="copy">⧉&nbsp; Copy</button>' : ''}
        ${item.type === 'dir' && hasClipboard ? '<button data-file-action="paste">📋&nbsp; Paste</button>' : ''}
        ${shortcutButton}
        ${canModify ? '<button data-file-action="rename">✎&nbsp; Rename</button>' : ''}
        <hr>
        <button data-file-action="copypath">⌘&nbsp; Copy path</button>
        <button data-file-action="properties">ⓘ&nbsp; Properties</button>
        <hr>
        <button class="menu-danger" data-file-action="${installedApp ? 'uninstall' : 'delete'}">🗑&nbsp; ${installedApp ? 'Uninstall' : 'Delete'}</button>`;
    positionContextMenu(menu, x, y, 520);
    const action = async name => {
        menu.hidden = true;
        if (name === 'open') {
            if (item.type === 'dir') openApp(item.drive === 'c' ? 'explorer-c' : 'explorer-d', { path: item.path });
            else openFile(item);
        }
        if (name === 'edit-script') openYds(item);
        if (name === 'openwith') openWithDialog(item);
        if (name === 'default') openDefaultAppPicker(item);
        if (name === 'cut' || name === 'copy') {
            state.clipboard = { mode: name, items: [{ drive: item.drive, path: item.path }] };
            saveClipboard();
            showToast((name === 'cut' ? 'Cut ' : 'Copied ') + fileDisplayName(item));
        }
        if (name === 'paste') await pasteClipboard(item.drive, item.path);
        if (name === 'shortcut') createDesktopShortcut(item);
        if (name === 'remove-shortcut') removeDesktopShortcut(options.shortcutIndex);
        if (name === 'rename') openRenameDialog(item);
        if (name === 'delete') await deleteFileItem(item);
        if (name === 'uninstall') uninstallUserApp(item.userAppId);
        if (name === 'copypath') {
            navigator.clipboard?.writeText(item.drive.toUpperCase() + ':\\' + item.path.replaceAll('/', '\\')).then(() => showToast('Path copied')).catch(() => showToast('Could not copy path'));
        }
        if (name === 'properties') showProperties(item);
    };
    $$('[data-file-action]', menu).forEach(button => button.addEventListener('click', () => { void action(button.dataset.fileAction); }));
}

function openDefaultAppPicker(item) {
    const ext = extensionOf(item);
    const win = makeWindow({
        id: 'default-app', title: 'Set default application', icon: 'settings', width: 500, height: 330,
        content: `<div class="dialog-body"><h2>.${escapeHtml(ext)} files</h2><p>Choose the application that should open <b>.${escapeHtml(ext)}</b> files by default.</p><select class="default-select" id="default-picker">${defaultAppOptions(state.defaults[ext])}</select><p class="muted">This preference is saved in this browser.</p><footer class="dialog-footer"><button class="dialog-secondary" data-cancel>Cancel</button><button class="dialog-primary" data-save>Save</button></footer></div>`,
    });
    $('[data-cancel]', win).addEventListener('click', () => closeWindow(win));
    $('[data-save]', win).addEventListener('click', () => {
        const value = $('#default-picker', win).value;
        if (value) state.defaults[ext] = value;
        else delete state.defaults[ext];
        saveDefaults();
        showToast(value ? 'Default app updated for .' + ext : 'Default app reset for .' + ext);
        closeWindow(win);
    });
}

function defaultAppOptions(current = '') {
    const builtins = ['notepad', 'browser', 'image', 'media', 'audio', 'yds', 'bytebeat'].map(id => '<option value="' + id + '"' + (current === id ? ' selected' : '') + '>' + escapeHtml(BUILTIN_APPS[id].title) + '</option>').join('');
    const exes = state.installedApps.map(app => '<option value="' + escapeHtml(appKey(app)) + '"' + (current === appKey(app) ? ' selected' : '') + '>' + escapeHtml(appDisplayName(app)) + '</option>').join('');
    return '<option value="">Choose an app…</option>' + builtins + (exes ? '<optgroup label="Installed applications">' + exes + '</optgroup>' : '');
}

function showProperties(item) {
    const association = item.type === 'file' ? associationName(item) : 'File folder';
    const windows = makeWindow({
        id: 'properties', title: fileDisplayName(item) + ' Properties', icon: fileIcon(item), width: 470, height: 430,
        content: `<div class="properties-dialog"><div class="properties-heading">${iconImg(fileIcon(item))}<div><h2>${escapeHtml(fileDisplayName(item))}</h2><p>${escapeHtml(item.type === 'dir' ? 'File folder' : isExecutable(item) ? 'Application (.exe)' : 'File')}</p></div></div>
            <dl><div><dt>Type</dt><dd>${escapeHtml(item.type === 'dir' ? 'File folder' : (extensionOf(item).toUpperCase() || 'File') + ' file')}${isExecutable(item) ? ' · Application package' : ''}</dd></div>
            <div><dt>Location</dt><dd>${escapeHtml(item.drive.toUpperCase() + ':\\' + (item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/')).replaceAll('/', '\\') : ''))}</dd></div>
            <div><dt>Size</dt><dd>${item.type === 'dir' ? '—' : formatBytes(item.size)}</dd></div>
            <div><dt>Opens with</dt><dd>${escapeHtml(association)}</dd></div>
            <div><dt>Modified</dt><dd>${escapeHtml(formatDate(item.modified_at))}</dd></div></dl>
            <footer class="dialog-footer"><button class="dialog-primary" data-ok>OK</button></footer></div>`,
    });
    $('[data-ok]', windows).addEventListener('click', () => closeWindow(windows));
}

/* ------------------------------------------------------------------ */
/* File operations: clipboard, rename, delete and desktop shortcuts    */
/* ------------------------------------------------------------------ */

function refreshOpenExplorers() {
    state.windows.forEach(win => {
        if (typeof win._refresh === 'function') win._refresh();
    });
}

function renderDesktopShortcuts() {
    const host = $('.desktop-icons');
    if (!host) return;
    $$('.desktop-shortcut', host).forEach(node => node.remove());
    state.shortcuts.forEach((shortcut, index) => {
        const item = findFile(shortcut.drive, shortcut.path);
        if (!item) return;
        const button = document.createElement('button');
        button.className = 'desktop-icon desktop-shortcut';
        button.dataset.shortcutIndex = String(index);
        button.title = fileDisplayName(item) + (item.type === 'dir' ? ' (shortcut)' : '');
        button.innerHTML = '<span class="desktop-icon-art">' + iconImg(fileIcon(item)) + '<span class="shortcut-arrow">↗</span></span><span></span>';
        button.lastElementChild.textContent = fileDisplayName(item);
        const open = () => {
            if (item.type === 'dir') openApp(item.drive === 'c' ? 'explorer-c' : 'explorer-d', { path: item.path });
            else openFile(item);
        };
        button.addEventListener('dblclick', open);
        button.addEventListener('keydown', event => {
            if (event.key === 'Enter') open();
        });
        button.addEventListener('contextmenu', event => {
            event.preventDefault();
            event.stopPropagation();
            showFileContext(event.clientX, event.clientY, item, { shortcutIndex: index });
        });
        host.appendChild(button);
    });
    renderCustomDesktopIcons();
}

function openDesktopIconTarget(icon) {
    if (icon.drive && icon.path) {
        const item = findFile(icon.drive, icon.path);
        if (item) {
            if (item.type === 'dir') openApp(item.drive === 'c' ? 'explorer-c' : 'explorer-d', { path: item.path });
            else openFile(item);
            return;
        }
    }
    if (icon.exeKey && findExecutable(icon.exeKey)) {
        launchExecutableByKey(icon.exeKey);
        return;
    }
    if (icon.url) {
        openBrowser(null, { url: icon.url });
        return;
    }
    if (icon.app && BUILTIN_APPS[icon.app]) {
        openApp(icon.app);
        return;
    }
    void showMessageBox({ text: 'This desktop icon has no target.', title: icon.label, type: 48 });
}

function renderCustomDesktopIcons() {
    const host = $('.desktop-icons');
    if (!host) return;
    $$('.custom-desktop-icon', host).forEach(node => node.remove());
    state.desktopIcons.forEach(icon => {
        const button = document.createElement('button');
        button.className = 'desktop-icon custom-desktop-icon';
        button.dataset.desktopIcon = icon.id;
        button.title = icon.label;
        button.innerHTML = '<span class="desktop-icon-art">' + iconImg(icon.icon || 'app') + '</span><span></span>';
        button.lastElementChild.textContent = icon.label;
        const open = () => openDesktopIconTarget(icon);
        button.addEventListener('dblclick', open);
        button.addEventListener('keydown', event => {
            if (event.key === 'Enter') open();
            if (event.key === 'Delete') {
                event.preventDefault();
                deleteDesktopIcon(icon.id);
            }
        });
        button.addEventListener('contextmenu', event => {
            event.preventDefault();
            event.stopPropagation();
            showCustomIconContext(event.clientX, event.clientY, icon);
        });
        host.appendChild(button);
    });
}

function showCustomIconContext(x, y, icon) {
    const menu = $('#context-menu');
    menu.innerHTML = `
        <button data-custom-action="open">Open</button>
        <button data-custom-action="properties">Properties</button>
        <hr>
        <button class="menu-danger" data-custom-action="delete">Delete icon</button>`;
    menu.hidden = false;
    menu.style.left = Math.min(x, innerWidth - 216) + 'px';
    menu.style.top = Math.min(y, innerHeight - 170) + 'px';
    const handler = event => {
        const action = event.target.closest('[data-custom-action]')?.dataset.customAction;
        if (!action) return;
        event.stopPropagation();
        menu.hidden = true;
        menu.removeEventListener('click', handler, true);
        if (action === 'open') openDesktopIconTarget(icon);
        if (action === 'delete') deleteDesktopIcon(icon.id);
        if (action === 'properties') {
            void showMessageBox({
                title: icon.label + ' - Properties',
                text: 'Type: Desktop icon\nIcon: ' + (icon.icon || 'app') + '\nTarget: ' + (icon.drive && icon.path ? icon.drive.toUpperCase() + ':\\' + icon.path : icon.app || icon.exeKey || icon.url || 'None') + '\nCreated by: ' + (icon.createdBy || 'YDS'),
                type: 64,
            });
        }
    };
    menu.addEventListener('click', handler, true);
}

function createCustomDesktopIcon(options = {}) {
    const label = String(options.label || options.name || 'Shortcut').trim().slice(0, 40) || 'Shortcut';
    const icon = typeof options.icon === 'string' && options.icon ? options.icon : 'app';
    const entry = {
        id: makeId('icon'),
        label,
        icon,
        app: options.app ? String(options.app) : '',
        exeKey: options.exeKey ? String(options.exeKey) : '',
        drive: options.drive === 'c' || options.drive === 'd' ? options.drive : '',
        path: typeof options.path === 'string' ? options.path : '',
        url: typeof options.url === 'string' ? options.url : '',
        createdBy: options.createdBy || 'YDS',
        createdAt: Date.now(),
    };
    if (!entry.app && !entry.exeKey && !entry.url && !(entry.drive && entry.path)) entry.app = 'terminal';
    state.desktopIcons.push(entry);
    saveDesktopIcons();
    renderCustomDesktopIcons();
    showToast('Desktop icon “' + label + '” created');
    return entry.id;
}

function deleteDesktopIcon(idOrLabel) {
    const index = state.desktopIcons.findIndex(icon => icon.id === idOrLabel || icon.label.toLowerCase() === String(idOrLabel || '').toLowerCase());
    if (index === -1) return false;
    const [removed] = state.desktopIcons.splice(index, 1);
    saveDesktopIcons();
    renderCustomDesktopIcons();
    showToast('Desktop icon “' + removed.label + '” removed');
    return true;
}

function createDesktopShortcut(item) {
    if (state.shortcuts.some(shortcut => shortcut.drive === item.drive && shortcut.path === item.path)) {
        showToast('A shortcut to this item is already on the desktop');
        return;
    }
    state.shortcuts.push({ drive: item.drive, path: item.path });
    saveDesktopShortcuts();
    renderDesktopShortcuts();
    showToast('Shortcut created on the desktop');
}

function removeDesktopShortcut(index) {
    const shortcut = state.shortcuts[index];
    if (!shortcut) return;
    state.shortcuts.splice(index, 1);
    saveDesktopShortcuts();
    renderDesktopShortcuts();
    showToast('Shortcut removed from the desktop');
}

function userFileRecord(file, overrides = {}) {
    const { blobUrl, ...record } = file;
    return { ...record, ...overrides };
}

async function copyOneItem(source, destDrive, destPath) {
    if (source.userAppId) return false;
    const name = baseName(destPath);
    const extension = extensionOfName(name);
    if (source.userFileId) {
        const file = state.userFiles.find(entry => entry.id === source.userFileId);
        if (!file) return false;
        await saveFile(userFileRecord(file, {
            id: makeId('file'), name, path: destPath, extension, drive: destDrive,
        }));
        return true;
    }
    if (source.type === 'dir') {
        addVirtualEntry({ drive: destDrive, path: destPath, name, type: 'dir', source: 'virtual' });
        return true;
    }
    // Copies of repository files become real uploads on D: so they appear in
    // Settings → Storage and in backups. Executables stay as manifest overlays
    // to keep their launcher metadata.
    if (destDrive === 'd' && !isExecutable(source)) {
        try {
            const response = await fetch(fileUrl(source));
            if (!response.ok) throw new Error('Could not read the source file');
            const blob = await response.blob();
            await saveFile({
                id: makeId('file'), name, path: destPath, extension,
                type: blob.type || source.mime || 'application/octet-stream',
                size: blob.size, modifiedAt: Math.floor(Date.now() / 1000), blob,
            });
            return true;
        } catch { /* fall back to a lightweight overlay */ }
    }
    addVirtualEntry({ ...virtualClone(source, name), drive: destDrive, path: destPath });
    return true;
}

async function copyItemTo(item, destDrive, destPath) {
    const items = subtreeItems(item);
    if (items.some(entry => entry.userAppId)) return false;
    for (const source of items) {
        const relative = source.path === item.path ? '' : source.path.slice(item.path.length);
        await copyOneItem(source, destDrive, destPath + relative);
    }
    return true;
}

async function moveItemTo(item, destDrive, destPath) {
    const items = subtreeItems(item);
    if (items.some(entry => entry.userAppId)) return false;
    removeVirtualUnder(item.drive, item.path);
    // Hide the factory manifest copy of every moved path, including paths that
    // now have an IndexedDB-backed copy; otherwise the read-only original would
    // reappear after a reload.
    for (const source of items) {
        if (serverPathExists(source.drive, source.path)) hideServerPath(source.drive, source.path);
    }
    for (const source of items) {
        const relative = source.path === item.path ? '' : source.path.slice(item.path.length);
        const targetPath = destPath + relative;
        const name = baseName(targetPath);
        if (source.userFileId) {
            const file = state.userFiles.find(entry => entry.id === source.userFileId);
            if (!file) continue;
            await saveFile(userFileRecord(file, { name, path: targetPath, extension: extensionOfName(name), drive: destDrive }));
        } else if (source.type === 'dir') {
            addVirtualEntry({ drive: destDrive, path: targetPath, name, type: 'dir', source: 'virtual' });
        } else {
            addVirtualEntry({ ...virtualClone(source, name), drive: destDrive, path: targetPath });
        }
    }
    saveFsOps();
    updateShortcutPaths(item.drive, item.path, destDrive, destPath);
    return true;
}

async function pasteClipboard(drive, folder) {
    const clipboard = state.clipboard;
    if (!clipboard?.items?.length) {
        showToast('Nothing to paste');
        return;
    }
    const taken = allPathKeys();
    let pasted = 0;
    let skipped = 0;
    for (const reference of clipboard.items) {
        const item = findFile(reference.drive, reference.path);
        if (!item) { skipped += 1; continue; }
        if (clipboard.mode === 'cut' && item.drive === drive && parentPath(item.path) === folder) continue;
        const base = folder ? folder + '/' + item.name : item.name;
        const destPath = uniqueDestinationPath(base, taken, item.type === 'dir');
        const moved = clipboard.mode === 'cut';
        const ok = moved ? await moveItemTo(item, drive, destPath) : await copyItemTo(item, drive, destPath);
        if (!ok) { skipped += 1; continue; }
        taken.add(pathKey(drive, destPath));
        pasted += 1;
    }
    if (clipboard.mode === 'cut' && pasted) {
        state.clipboard = null;
        saveClipboard();
    }
    saveFsOps();
    await reloadDrives();
    refreshStorageViews();
    refreshOpenExplorers();
    if (pasted) showToast((clipboard.mode === 'cut' ? 'Moved ' : 'Pasted ') + pasted + (pasted === 1 ? ' item' : ' items'));
    else showToast(skipped ? 'Could not paste that item here' : 'Nothing to paste');
}

function validateFileName(name) {
    if (!name) return 'Enter a name.';
    if (/[\\/:*?"<>|]/.test(name)) return 'A name cannot contain \\ / : * ? " < > |';
    if (name === '.' || name === '..') return 'That name is reserved.';
    if (name.length > 120) return 'The name is too long.';
    return '';
}

function openRenameDialog(item) {
    if (item.userAppId) {
        showToast('Installed applications cannot be renamed');
        return;
    }
    const win = makeWindow({
        id: 'rename-dialog', title: 'Rename', icon: fileIcon(item), width: 440, height: 280,
        content: `<div class="dialog-body">
            <h2>Rename ${item.type === 'dir' ? 'folder' : 'file'}</h2>
            <p>Enter a new name for <b>${escapeHtml(fileDisplayName(item))}</b>.</p>
            <input class="rename-input" type="text" autocomplete="off" spellcheck="false" aria-label="New name">
            <p class="rename-error" hidden></p>
            <footer class="dialog-footer"><button class="dialog-secondary" data-cancel>Cancel</button><button class="dialog-primary" data-save>Rename</button></footer>
        </div>`,
    });
    const input = $('.rename-input', win);
    const error = $('.rename-error', win);
    input.value = item.name;
    input.focus();
    if (item.type === 'file') {
        const dot = item.name.lastIndexOf('.');
        if (dot > 0) input.setSelectionRange(0, dot);
        else input.select();
    } else {
        input.select();
    }
    const submit = async () => {
        const name = input.value.trim();
        const message = validateFileName(name);
        if (message) {
            error.textContent = message;
            error.hidden = false;
            input.focus();
            return;
        }
        if (name === item.name) { closeWindow(win); return; }
        const parent = parentPath(item.path);
        const nextPath = parent ? parent + '/' + name : name;
        if (findFile(item.drive, nextPath)) {
            error.textContent = 'An item with that name already exists.';
            error.hidden = false;
            return;
        }
        const ok = await moveItemTo(item, item.drive, nextPath);
        if (!ok) {
            error.textContent = 'This item cannot be renamed.';
            error.hidden = false;
            return;
        }
        saveFsOps();
        closeWindow(win);
        await reloadDrives();
        refreshStorageViews();
        refreshOpenExplorers();
        showToast('Renamed to ' + name);
    };
    $('[data-cancel]', win).addEventListener('click', () => closeWindow(win));
    $('[data-save]', win).addEventListener('click', submit);
    input.addEventListener('keydown', event => {
        if (event.key === 'Enter') submit();
        if (event.key === 'Escape') closeWindow(win);
    });
    return win;
}

async function deleteFileItem(item) {
    if (item.userAppId) {
        uninstallUserApp(item.userAppId);
        return;
    }
    const items = subtreeItems(item);
    if (items.some(entry => entry.userAppId)) {
        showToast('Uninstall the installed applications in this folder first');
        return;
    }
    const label = fileDisplayName(item);
    const detail = item.type === 'dir' ? ' This folder and everything inside it will be removed.' : '';
    if (!confirm('Delete "' + label + '"?' + detail)) return;
    try {
        for (const source of items) {
            if (source.userFileId) {
                await removeFile(source.userFileId);
                releaseCachedUrl(state.fileBlobUrls, source.userFileId);
            }
            if (serverPathExists(source.drive, source.path)) hideServerPath(source.drive, source.path);
        }
        removeVirtualUnder(item.drive, item.path);
        removeShortcutsUnder(item.drive, item.path);
        saveFsOps();
        await reloadDrives();
        refreshStorageViews();
        refreshOpenExplorers();
        showToast('Deleted ' + label);
    } catch {
        showToast('Could not delete the item');
    }
}

function showFolderContext(x, y, drive, path) {
    const menu = $('#context-menu');
    const hasClipboard = Boolean(state.clipboard?.items?.length);
    menu.innerHTML = `
        <div class="context-heading">${escapeHtml(path ? baseName(path) : DRIVE_LABELS[drive])}</div>
        ${hasClipboard ? '<button data-folder-action="paste">📋&nbsp; Paste</button>' : ''}
        <button data-folder-action="upload">↑&nbsp; Upload files…</button>
        <hr>
        <button data-folder-action="properties">ⓘ&nbsp; Properties</button>`;
    positionContextMenu(menu, x, y, 240);
    $$('[data-folder-action]', menu).forEach(button => button.addEventListener('click', async () => {
        menu.hidden = true;
        const action = button.dataset.folderAction;
        if (action === 'paste') await pasteClipboard(drive, path);
        if (action === 'upload') $('#upload-input')?.click();
        if (action === 'properties') {
            const folder = findFile(drive, path) || { name: baseName(path) || DRIVE_LABELS[drive], path, type: 'dir', drive };
            showProperties(folder);
        }
    }));
}

/* ------------------------------------------------------------------ */
/* User storage: uploads, .ydr packages, pins and app context menus    */
/* ------------------------------------------------------------------ */

function extensionOfName(name = '') {
    const clean = String(name).split('?')[0];
    const index = clean.lastIndexOf('.');
    return index === -1 ? '' : clean.slice(index + 1).toLowerCase();
}

function uniquePath(basePath, taken) {
    let candidate = basePath;
    let counter = 2;
    while (taken.has(candidate)) {
        const slash = basePath.lastIndexOf('/');
        const dot = basePath.lastIndexOf('.');
        candidate = dot > slash
            ? basePath.slice(0, dot) + ' (' + counter + ')' + basePath.slice(dot)
            : basePath + ' (' + counter + ')';
        counter += 1;
    }
    return candidate;
}

async function uploadFiles(fileList) {
    const files = [...fileList];
    if (!files.length) return 0;
    try {
        const existing = new Set((await listFiles()).map(file => file.path));
        const records = [];
        for (const file of files) {
            const relative = String(file.webkitRelativePath || file.name || 'file').replaceAll('\\', '/').replace(/^\/+/, '');
            const safe = relative.split('/').map(part => {
                const clean = part.replace(/[\u0000-\u001f<>:"|?*]/g, '_').trim();
                return !clean || clean === '.' || clean === '..' ? 'file' : clean;
            }).join('/');
            const path = uniquePath('Uploads/' + safe, existing);
            existing.add(path);
            const name = path.split('/').pop();
            records.push({
                id: makeId('file'),
                name,
                path,
                drive: 'd',
                extension: extensionOfName(name),
                type: file.type || 'application/octet-stream',
                size: file.size,
                modifiedAt: Math.floor(Date.now() / 1000),
                blob: file,
            });
        }
        await saveFiles(records);
        await reloadDrives();
        showToast('Uploaded ' + records.length + (records.length === 1 ? ' file' : ' files') + ' to D:\\Uploads');
        return records.length;
    } catch (error) {
        showToast('Upload failed: ' + (error?.message || 'storage unavailable'));
        return 0;
    }
}

async function deleteUserFile(id) {
    if (!confirm('Delete this uploaded file from this browser?')) return;
    try {
        const file = state.userFiles.find(item => item.id === id);
        await removeFile(id);
        releaseCachedUrl(state.fileBlobUrls, id);
        if (file) {
            state.shortcuts = state.shortcuts.filter(shortcut => !(shortcut.drive === 'd' && shortcut.path === file.path));
            saveDesktopShortcuts();
        }
        await reloadDrives();
        refreshStorageViews();
        refreshOpenExplorers();
        showToast('File deleted');
    } catch {
        showToast('Could not delete the file');
    }
}

async function uninstallUserApp(id) {
    const app = state.userApps.find(item => item.id === id)
        || state.installedApps.find(item => item.userAppId === id);
    const name = app ? appDisplayName(app) : 'this application';
    if (!confirm('Uninstall ' + name + '? The package will be removed from this browser.')) return;
    try {
        await removeApp(id);
        releaseCachedUrl(state.appIconUrls, id);
        const keys = new Set(state.installedApps.filter(item => item.userAppId === id).map(appKey));
        state.pinned = state.pinned.filter(pin => !(pin.kind === 'exe' && keys.has(pin.id)));
        savePinned();
        [...state.windows.values()].forEach(win => {
            if (win.dataset.exeKey && keys.has(win.dataset.exeKey)) closeWindow(win);
        });
        Object.keys(state.defaults).forEach(ext => {
            if (keys.has(state.defaults[ext])) delete state.defaults[ext];
        });
        saveDefaults();
        removeShortcutsUnder('c', 'Apps/' + id);
        await reloadDrives();
        refreshStorageViews();
        refreshOpenExplorers();
        showToast('Uninstalled ' + name);
    } catch {
        showToast('Could not uninstall this package');
    }
}

async function installYdrFile(item) {
    try {
        const response = await fetch(fileUrl(item));
        if (!response.ok) throw new Error('Could not read the package file');
        return showInstallDialog(parseYdrPackage(await response.arrayBuffer()), item.name);
    } catch (error) {
        showToast(error?.message || 'Could not install the package');
        return null;
    }
}

async function installYdrFromBlob(file) {
    try {
        return showInstallDialog(parseYdrPackage(await file.arrayBuffer()), file.name);
    } catch (error) {
        showToast(error?.message || 'Could not install the package');
        return null;
    }
}

function showInstallDialog(pkg, sourceName = '') {
    const previewUrl = pkg.iconBlob ? URL.createObjectURL(pkg.iconBlob) : '';
    const win = makeWindow({
        id: 'install-package', title: 'Install package', icon: 'app', width: 580, height: 540,
        content: `<div class="install-dialog">
            <div class="install-heading">
                ${previewUrl ? '<img class="app-img install-icon" src="' + escapeHtml(previewUrl) + '" alt="">' : iconImg('app', 'install-icon')}
                <div><h2>${escapeHtml(pkg.name)}</h2><p>Version ${escapeHtml(pkg.version)}${pkg.author ? ' · ' + escapeHtml(pkg.author) : ''}</p></div>
            </div>
            ${pkg.description ? '<p class="install-description">' + escapeHtml(pkg.description) + '</p>' : ''}
            <dl class="install-meta">
                <div><dt>Package</dt><dd>${escapeHtml(sourceName || pkg.entryName)}</dd></div>
                <div><dt>Entry</dt><dd>${escapeHtml(pkg.entryName)}</dd></div>
                <div><dt>Contents</dt><dd>${pkg.fileCount} file${pkg.fileCount === 1 ? '' : 's'} · ${formatBytes(pkg.size)}</dd></div>
                <div><dt>Opens</dt><dd>${pkg.fileTypes.length ? pkg.fileTypes.map(ext => '.' + escapeHtml(ext)).join(', ') : 'No registered file types'}</dd></div>
            </dl>
            <p class="muted">The package is installed into <b>C:\\Apps</b> and stored only in this browser. It never runs with access to your real files.</p>
            <footer class="dialog-footer"><button class="dialog-secondary" data-cancel>Cancel</button><button class="dialog-primary" data-install>Install</button></footer>
        </div>`,
    });
    if (previewUrl) win.dataset.tempIconUrl = previewUrl;

    const dismiss = () => closeWindow(win);
    $('[data-cancel]', win).addEventListener('click', dismiss);
    $('[data-install]', win).addEventListener('click', async () => {
        const button = $('[data-install]', win);
        button.disabled = true;
        button.textContent = 'Installing…';
        try {
            const existing = state.userApps.some(app => app.id === pkg.id);
            await saveApp({
                id: pkg.id,
                name: pkg.name,
                version: pkg.version,
                author: pkg.author,
                description: pkg.description,
                entry: pkg.entryName,
                fileTypes: pkg.fileTypes,
                html: pkg.html,
                icon: pkg.iconBlob,
                iconType: pkg.iconType,
                size: pkg.size,
                installedAt: new Date().toISOString(),
            });
            releaseCachedUrl(state.appIconUrls, pkg.id);
            await reloadDrives();
            refreshStorageViews();
            dismiss();
            showToast((existing ? 'Updated ' : 'Installed ') + pkg.name);
        } catch (error) {
            button.disabled = false;
            button.textContent = 'Install';
            showToast('Install failed: ' + (error?.message || 'storage unavailable'));
        }
    });
    return win;
}

function isPinned(kind, id) {
    return state.pinned.some(pin => pin.kind === kind && pin.id === id);
}

function pinEntry(kind, id) {
    if (!isPinned(kind, id)) {
        state.pinned.push({ kind, id });
        savePinned();
        renderPinned();
        showToast('Pinned to taskbar');
    }
}

function unpinEntry(kind, id) {
    state.pinned = state.pinned.filter(pin => !(pin.kind === kind && pin.id === id));
    savePinned();
    renderPinned();
    showToast('Unpinned from taskbar');
}

function renderPinned() {
    const host = $('#taskbar-pinned');
    if (!host) return;
    host.innerHTML = '';
    state.pinned.forEach(pin => {
        let title = '';
        let icon = 'app';
        if (pin.kind === 'builtin') {
            const app = BUILTIN_APPS[pin.id];
            if (!app) return;
            title = app.title;
            icon = app.icon;
        } else if (pin.kind === 'exe') {
            const app = findExecutable(pin.id);
            if (!app) return;
            title = appDisplayName(app);
            icon = app.iconUrl || 'exe';
        } else {
            return;
        }
        const button = document.createElement('button');
        button.className = 'taskbar-button pinned-task';
        button.title = title;
        button.innerHTML = iconImg(icon);
        button.addEventListener('click', () => {
            if (pin.kind === 'exe') launchExecutableByKey(pin.id);
            else openApp(pin.id);
        });
        button.addEventListener('contextmenu', event => {
            event.preventDefault();
            event.stopPropagation();
            showAppContext(event.clientX, event.clientY, pin.kind, pin.id);
        });
        host.appendChild(button);
    });
}

function positionContextMenu(menu, x, y, maxHeight = 280) {
    menu.hidden = false;
    menu.style.left = Math.max(4, Math.min(x, innerWidth - 216)) + 'px';
    menu.style.top = Math.max(4, Math.min(y, innerHeight - maxHeight)) + 'px';
}

function appEntryFor(kind, id) {
    if (kind === 'builtin') {
        const app = BUILTIN_APPS[id];
        return app ? { kind, id, title: app.title, icon: app.icon, app: null } : null;
    }
    const app = findExecutable(id);
    return app ? { kind: 'exe', id, title: appDisplayName(app), icon: app.iconUrl || 'exe', app } : null;
}

function showAppContext(x, y, kind, id) {
    const entry = appEntryFor(kind, id);
    if (!entry) return;
    const menu = $('#context-menu');
    const pinned = isPinned(kind, id);
    const userApp = entry.kind === 'exe' && entry.app?.userAppId;
    menu.innerHTML = `
        <div class="context-heading">${escapeHtml(entry.title)}</div>
        <button data-app-action="open">↗&nbsp; Open</button>
        <button data-app-action="pin">▤&nbsp; ${pinned ? 'Unpin from taskbar' : 'Pin to taskbar'}</button>
        ${userApp ? '<button data-app-action="uninstall" class="menu-danger">🗑&nbsp; Uninstall</button>' : ''}
        <hr>
        <button data-app-action="properties">ⓘ&nbsp; Properties</button>`;
    positionContextMenu(menu, x, y, userApp ? 300 : 250);
    const action = name => {
        menu.hidden = true;
        if (name === 'open') {
            if (entry.kind === 'exe') launchExecutableByKey(entry.id);
            else openApp(entry.id);
        }
        if (name === 'pin') pinned ? unpinEntry(kind, id) : pinEntry(kind, id);
        if (name === 'uninstall') uninstallUserApp(entry.app.userAppId);
        if (name === 'properties') showAppProperties(entry);
    };
    $$('[data-app-action]', menu).forEach(button => button.addEventListener('click', () => action(button.dataset.appAction)));
}

function showAppProperties(entry) {
    const app = entry.app;
    if (!app) {
        showToast(entry.title + ' is a built-in yanderOS application');
        return;
    }
    const win = makeWindow({
        id: 'app-properties', title: entry.title + ' Properties', icon: entry.icon, width: 500, height: 470,
        content: `<div class="properties-dialog">
            <div class="properties-heading">${iconImg(entry.icon)}<div><h2>${escapeHtml(entry.title)}</h2><p>${app.userAppId ? 'Installed .ydr package' : 'Application package (.exe.html)'}</p></div></div>
            <dl>
                <div><dt>Version</dt><dd>${escapeHtml(app.version || '—')}</dd></div>
                <div><dt>Publisher</dt><dd>${escapeHtml(app.author || 'Unknown')}</dd></div>
                <div><dt>Location</dt><dd>${escapeHtml(app.drive.toUpperCase() + ':\\' + app.path.replaceAll('/', '\\'))}</dd></div>
                <div><dt>Size</dt><dd>${formatBytes(app.size)}</dd></div>
                <div><dt>Opens</dt><dd>${app.fileTypes?.length ? app.fileTypes.map(ext => '.' + escapeHtml(ext)).join(', ') : 'No registered file types'}</dd></div>
            </dl>
            <footer class="dialog-footer"><button class="dialog-primary" data-ok>OK</button></footer>
        </div>`,
    });
    $('[data-ok]', win).addEventListener('click', () => closeWindow(win));
}

function showWindowContext(win, x, y) {
    const menu = $('#context-menu');
    const minimized = win.hidden || win.classList.contains('is-minimized');
    menu.innerHTML = `
        <div class="context-heading">${escapeHtml(win.dataset.title || 'Window')}</div>
        <button data-win-action="restore">${minimized ? '▢&nbsp; Restore' : '▁&nbsp; Minimize'}</button>
        <button data-win-action="maximize">${win.classList.contains('is-maximized') ? '❐&nbsp; Restore down' : '□&nbsp; Maximize'}</button>
        <hr>
        <button data-win-action="close">×&nbsp; Close</button>`;
    positionContextMenu(menu, x, y, 200);
    $$('[data-win-action]', menu).forEach(button => button.addEventListener('click', () => {
        menu.hidden = true;
        const action = button.dataset.winAction;
        if (action === 'close') closeWindow(win);
        else if (action === 'maximize') toggleMaximize(win);
        else if (action === 'restore') minimized ? restoreWindow(win) : minimizeWindow(win);
    }));
}

async function downloadBackup() {
    try {
        const { blob, filename } = await exportBackup();
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast('Backup downloaded');
    } catch (error) {
        showToast('Backup failed: ' + (error?.message || 'storage unavailable'));
    }
}

async function importBackupFile(file) {
    try {
        const result = await importBackup(await file.text());
        releaseAllObjectUrls();
        await reloadDrives();
        showToast('Imported ' + result.apps + ' app' + (result.apps === 1 ? '' : 's') + ' and ' + result.files + ' file' + (result.files === 1 ? '' : 's'));
        refreshStorageViews();
    } catch (error) {
        showToast('Import failed: ' + (error?.message || 'invalid backup'));
    }
}

function refreshStorageViews() {
    $$('.os-window[data-app="settings"]').forEach(win => {
        const active = $('.settings-link.active', win)?.dataset.settingsPage;
        if (active === 'storage' || active === 'apps') {
            $('[data-settings-page="' + active + '"]', win)?.click();
        }
    });
}

async function renderStoragePage(content, show) {
    const [estimate, persisted] = await Promise.all([storageEstimate(), storagePersisted()]);
    const settingsWindow = content.closest('.os-window');
    if (!content.isConnected || $('.settings-link.active', settingsWindow)?.dataset.settingsPage !== 'storage') return;

    const usage = estimate?.usage || 0;
    const quota = estimate?.quota || 0;
    const percent = quota ? Math.max(1, Math.min(100, (usage / quota) * 100)) : 0;
    const files = state.userFiles;
    const apps = state.userApps;

    content.innerHTML = `<h1>Storage</h1>
        <p class="muted">Uploaded files and installed .ydr packages stay in this browser using IndexedDB. Nothing is uploaded to a server, so this works on GitHub Pages.</p>
        <div class="storage-card">
            <div class="storage-head"><b>Browser storage</b><span>${formatBytes(usage)}${quota ? ' of ' + formatBytes(quota) : ''}${persisted ? ' · persistent' : ''}</span></div>
            <div class="storage-meter"><i style="width:${percent}%"></i></div>
        </div>
        <div class="storage-actions">
            <button class="settings-reset" data-storage-action="upload">↑ Upload files</button>
            <button class="settings-reset" data-storage-action="install">⊕ Install .ydr package</button>
            <button class="settings-reset" data-storage-action="export">⇩ Export backup</button>
            <button class="settings-reset" data-storage-action="import">⇧ Import backup</button>
            <button class="settings-reset" data-storage-action="persist">🛡 Keep storage</button>
            <button class="settings-reset menu-danger" data-storage-action="clear">🗑 Clear user data</button>
        </div>
        <h2>Uploaded files (${files.length})</h2>
        <div class="storage-list">
            ${files.length ? files.map(file => `<div class="storage-row">${iconImg(fileIcon({ name: file.name, extension: file.extension, type: 'file' }))}<span><b>${escapeHtml(file.name)}</b><small>${file.drive === 'c' ? 'C' : 'D'}:\\${escapeHtml(file.path.replaceAll('/', '\\'))}${file.factory ? ' · factory copy' : ''} · ${formatBytes(file.size)}</small></span><button data-storage-delete-file="${escapeHtml(file.id)}">Delete</button></div>`).join('') : '<p class="settings-empty">No uploaded files yet. Use Upload files, the Explorer upload button, or drop files onto the desktop.</p>'}
        </div>
        <h2>Installed .ydr packages (${apps.length})</h2>
        <div class="storage-list">
            ${apps.length ? apps.map(app => `<div class="storage-row">${iconImg(app.iconUrl || 'exe')}<span><b>${escapeHtml(app.name)}</b><small>v${escapeHtml(app.version || '1.0.0')}${app.author ? ' · ' + escapeHtml(app.author) : ''} · ${formatBytes(app.size)} · ${app.fileTypes?.length ? app.fileTypes.map(ext => '.' + escapeHtml(ext)).join(', ') : 'no file types'}</small></span><button data-storage-uninstall="${escapeHtml(app.id)}">Uninstall</button></div>`).join('') : '<p class="settings-empty">No .ydr packages installed in this browser. Install a ZIP containing manifest.json, an .exe.html file and an optional icon.</p>'}
        </div>
        <p class="muted">Browser storage can be cleared by the browser or the user. Export a backup regularly. GitHub Pages cannot store files server-side.</p>`;

    $$('[data-storage-action]', content).forEach(button => button.addEventListener('click', async () => {
        const action = button.dataset.storageAction;
        if (action === 'upload') $('#upload-input')?.click();
        if (action === 'install') $('#package-input')?.click();
        if (action === 'export') downloadBackup();
        if (action === 'import') $('#backup-input')?.click();
        if (action === 'persist') {
            const granted = await requestPersistentStorage();
            showToast(granted ? 'Browser storage is now persistent' : 'The browser did not grant persistent storage');
            show('storage');
        }
        if (action === 'clear') {
            if (!confirm('Delete all uploaded files and installed .ydr packages from this browser?')) return;
            try {
                await clearUserData();
                try { await removeMeta(FACTORY_SEED_KEY); } catch { /* ignore */ }
                releaseAllObjectUrls();
                await reloadDrives();
                show('storage');
                showToast('User data cleared; factory files restored');
            } catch (error) {
                showToast('Could not clear storage: ' + (error?.message || 'unknown error'));
            }
        }
    }));

    $$('[data-storage-delete-file]', content).forEach(button => button.addEventListener('click', async () => {
        await deleteUserFile(button.dataset.storageDeleteFile);
        show('storage');
    }));

    $$('[data-storage-uninstall]', content).forEach(button => button.addEventListener('click', async () => {
        await uninstallUserApp(button.dataset.storageUninstall);
        if ($('.settings-link.active', settingsWindow)?.dataset.settingsPage === 'storage') show('storage');
    }));
}


function openNotepad(initial = '', filename = 'Untitled') {
    const win = makeWindow({
        id: 'notepad', title: filename === 'Untitled' ? 'Untitled - Notepad' : filename + ' - Notepad',
        icon: 'notepad', width: 800, height: 580, className: 'notepad-window',
        content: `
            <div class="notepad-toolbar">
                <span class="notepad-menu">File&nbsp;&nbsp; Edit&nbsp;&nbsp; Format&nbsp;&nbsp; View&nbsp;&nbsp; Help</span>
                <span class="notepad-actions"><button class="open-note">Open…</button><button class="save-note">Save as…</button></span>
            </div>
            <textarea class="notepad-editor" spellcheck="false" aria-label="Text editor"></textarea>
            <input class="notepad-file-input" type="file" hidden>
            <div class="notepad-status"><span class="notepad-position">Ln 1, Col 1</span><span>UTF-8</span><span>Windows (CRLF)</span></div>`,
    });
    const editor = $('.notepad-editor', win);
    const fileInput = $('.notepad-file-input', win);
    let currentName = filename;
    editor.value = initial;
    editor.focus();

    const updateTitle = name => {
        currentName = name || 'Untitled';
        setWindowTitle(win, currentName + ' - Notepad');
    };
    const updatePosition = () => {
        const position = editor.selectionStart;
        const before = editor.value.slice(0, position);
        const line = before.split('\n').length;
        const column = position - before.lastIndexOf('\n');
        $('.notepad-position', win).textContent = 'Ln ' + line + ', Col ' + column;
    };
    editor.addEventListener('input', updatePosition);
    editor.addEventListener('keyup', updatePosition);
    editor.addEventListener('click', updatePosition);

    $('.open-note', win).addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        editor.value = await file.text();
        updateTitle(file.name);
        updatePosition();
        fileInput.value = '';
        showToast('Opened ' + file.name);
    });
    $('.save-note', win).addEventListener('click', () => {
        const name = currentName === 'Untitled' ? 'Untitled.txt' : currentName;
        const blob = new Blob([editor.value], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = name;
        anchor.click();
        URL.revokeObjectURL(url);
        showToast('Downloaded ' + name);
    });
    return win;
}

const GOOGLE_SEARCH = query => 'https://www.google.com/search?igu=1&q=' + encodeURIComponent(query);

function normalizeBrowserUrl(value) {
    const input = String(value || '').trim();
    if (!input) return '';
    if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(input)) {
        return 'http://' + input;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(input)) {
        return /^https?:/i.test(input) ? input : GOOGLE_SEARCH(input);
    }
    if (/^[^\s/]+\.[^\s/]{2,}(\/.*)?$/.test(input)) {
        return 'https://' + input;
    }
    return GOOGLE_SEARCH(input);
}

function browserPageTitle(url) {
    try {
        const parsed = new URL(url);
        if (parsed.hostname.endsWith('google.com')) return 'Google';
        return parsed.hostname.replace(/^www\./, '');
    } catch {
        return 'New tab';
    }
}

function buildLocalBrowserDocument(html, baseUrl) {
    const bridgeScript = '<script data-yanderos-browser-bridge>(function(){' +
        'var base=document.baseURI;' +
        'function send(href){try{parent.postMessage({type:"yanderos:browser-open",url:new URL(href,base).href},"*");}catch(e){}}' +
        'document.addEventListener("click",function(event){' +
        'var link=event.target&&event.target.closest?event.target.closest("a[href],area[href]"):null;' +
        'if(!link)return;' +
        'var target=(link.getAttribute("target")||"").toLowerCase();' +
        'if(target==="_blank"||target==="_new"||event.ctrlKey||event.metaKey){event.preventDefault();send(link.href||link.getAttribute("href"));}' +
        '});' +
        'window.open=function(url){if(url)send(url);return null;};' +
        'window.yanderOSOpenInNewWindow=send;' +
        '})();<\/script>';
    const baseTag = '<base href="' + escapeHtml(baseUrl) + '">';
    const injection = baseTag + bridgeScript;
    const source = String(html || '');

    if (/<head[^>]*>/i.test(source)) return source.replace(/<head([^>]*)>/i, '<head$1>' + injection);
    if (/<body[^>]*>/i.test(source)) return source.replace(/<body([^>]*)>/i, '<body$1>' + injection);
    return injection + source;
}

function browserStartMarkup() {
    return `
        <div class="browser-start">
            <div class="browser-start-inner">
                <div class="browser-start-logo" aria-hidden="true"><span>G</span><span>o</span><span>o</span><span>g</span><span>l</span><span>e</span></div>
                <form class="browser-start-form">
                    <input class="browser-start-input" spellcheck="false" autocomplete="off" aria-label="Search Google or type a URL" placeholder="Search Google or type a URL">
                    <button type="submit" class="browser-start-submit">Google Search</button>
                </form>
                <p class="browser-start-note">Search results open inside this window. Some sites block being embedded — use <b>↗</b> to open them in a real tab.</p>
            </div>
        </div>`;
}

function openBrowser(item = null, options = {}) {
    const initialUrl = options.url || '';
    const title = item ? fileDisplayName(item) : (initialUrl ? browserPageTitle(initialUrl) : 'New tab') + ' - Web Browser';
    const win = makeWindow({
        id: 'browser', title, icon: 'browser', width: 1040, height: 720, className: 'browser-window',
        content: `
            <div class="browser-toolbar">
                <span class="browser-nav-buttons">
                    <button class="browser-back" title="Back" aria-label="Back">←</button>
                    <button class="browser-forward" title="Forward" aria-label="Forward">→</button>
                    <button class="browser-reload" title="Reload" aria-label="Reload">↻</button>
                    <button class="browser-home" title="Home" aria-label="Home">⌂</button>
                </span>
                <div class="browser-address"><span class="browser-lock">▣</span><input class="browser-input" spellcheck="false" aria-label="Address" placeholder="Enter a URL or search Google"></div>
                <form class="browser-search-form">
                    <span class="browser-google">G</span>
                    <input class="browser-search-input" spellcheck="false" aria-label="Search Google" placeholder="Search Google">
                    <button class="browser-search-button" type="submit">Search</button>
                </form>
                <button class="browser-external" title="Open in a real browser tab" aria-label="Open in a real browser tab">↗</button>
            </div>
            ${browserStartMarkup()}
            <iframe class="browser-frame" title="Web Browser" sandbox="allow-scripts allow-forms allow-modals allow-downloads" referrerpolicy="no-referrer"></iframe>
            <div class="browser-statusbar"><span class="browser-status">Ready</span><span class="browser-secure">yanderOS Browser</span></div>`,
    });
    const frame = $('.browser-frame', win);
    const address = $('.browser-input', win);
    const search = $('.browser-search-input', win);
    const startInput = $('.browser-start-input', win);
    const status = $('.browser-status', win);
    const history = [];
    let historyIndex = -1;
    let currentDocument = null;
    let currentUrl = '';

    const updateNavigation = () => {
        $('.browser-back', win).disabled = historyIndex <= 0;
        $('.browser-forward', win).disabled = historyIndex >= history.length - 1;
    };

    const showStart = () => {
        currentUrl = '';
        currentDocument = null;
        win.classList.add('browser-showing-start');
        frame.removeAttribute('src');
        frame.removeAttribute('srcdoc');
        address.value = '';
        status.textContent = 'New tab';
        setWindowTitle(win, 'New tab - Web Browser');
    };

    const navigate = (value, pushHistory = true) => {
        const url = normalizeBrowserUrl(value);
        if (!url) {
            showStart();
            return;
        }
        currentUrl = url;
        currentDocument = null;
        win.classList.remove('browser-showing-start');
        frame.removeAttribute('srcdoc');
        frame.src = url;
        address.value = url;
        status.textContent = 'Loading ' + browserPageTitle(url) + '…';
        setWindowTitle(win, browserPageTitle(url) + ' - Web Browser');
        if (pushHistory) {
            history.splice(historyIndex + 1);
            history.push(url);
            historyIndex = history.length - 1;
        }
        updateNavigation();
    };

    const loadLocalDocument = async file => {
        status.textContent = 'Loading ' + fileDisplayName(file) + '…';
        try {
            const response = await fetch(fileUrl(file));
            if (!response.ok) throw new Error('Unable to load file');
            currentDocument = buildLocalBrowserDocument(await response.text(), fileUrl(file));
            currentUrl = fileUrl(file);
            win.classList.remove('browser-showing-start');
            frame.removeAttribute('src');
            frame.srcdoc = currentDocument;
            address.value = fileDisplayName(file);
            status.textContent = 'Local document';
            setWindowTitle(win, fileDisplayName(file) + ' - Web Browser');
        } catch {
            status.textContent = 'Could not open ' + fileDisplayName(file);
            win.classList.remove('browser-showing-start');
            frame.srcdoc = '<!doctype html><html><body style="font-family:Segoe UI,sans-serif;padding:30px;color:#445"><h2>Cannot open this file</h2><p>' + escapeHtml(fileDisplayName(file)) + '</p></body></html>';
        }
    };

    if (item) {
        loadLocalDocument(item);
    } else if (initialUrl) {
        navigate(initialUrl);
    } else {
        showStart();
    }

    $('.browser-back', win).addEventListener('click', () => {
        if (historyIndex <= 0) return;
        historyIndex -= 1;
        navigate(history[historyIndex], false);
    });
    $('.browser-forward', win).addEventListener('click', () => {
        if (historyIndex >= history.length - 1) return;
        historyIndex += 1;
        navigate(history[historyIndex], false);
    });
    $('.browser-reload', win).addEventListener('click', () => {
        if (currentDocument) frame.srcdoc = currentDocument;
        else if (currentUrl) frame.src = currentUrl;
    });
    $('.browser-home', win).addEventListener('click', showStart);
    $('.browser-external', win).addEventListener('click', () => {
        const target = currentUrl || (item ? fileUrl(item) : '');
        if (!target) {
            showToast('Nothing to open yet');
            return;
        }
        window.open(target, '_blank', 'noopener,noreferrer');
    });
    address.addEventListener('keydown', event => {
        if (event.key === 'Enter') navigate(address.value);
    });
    $('.browser-search-form', win).addEventListener('submit', event => {
        event.preventDefault();
        const query = search.value.trim();
        if (query) navigate(GOOGLE_SEARCH(query));
    });
    $('.browser-start-form', win).addEventListener('submit', event => {
        event.preventDefault();
        const query = startInput.value.trim();
        if (!query) return;
        if (/^[a-z][a-z0-9+.-]*:\/\//i.test(query) || /^[^\s/]+\.[^\s/]{2,}(\/.*)?$/.test(query)) navigate(query);
        else navigate(GOOGLE_SEARCH(query));
    });
    frame.addEventListener('load', () => {
        if (win.classList.contains('browser-showing-start')) return;
        if (currentDocument) {
            status.textContent = 'Local document · new-tab links open a new browser window';
            return;
        }
        status.textContent = browserPageTitle(frame.src) + ' — if this page is blank or refused to connect, use ↗';
    });
    return win;
}

function openMedia(item, appId = 'media') {
    const isVideo = ['mp4', 'webm', 'mov', 'mkv', 'ogv', 'm4v'].includes(extensionOf(item));
    const isAudio = appId === 'audio' || ['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(extensionOf(item));
    const src = escapeHtml(fileUrl(item));
    let body;
    if (isAudio) body = '<audio controls autoplay src="' + src + '"></audio>';
    else if (isVideo) body = '<video controls autoplay src="' + src + '"></video>';
    else body = '<img src="' + src + '" alt="' + escapeHtml(fileDisplayName(item)) + '">';
    makeWindow({
        id: 'media', title: fileDisplayName(item) + (isAudio ? ' - Groove Music' : ' - Media Player'),
        icon: isAudio ? 'audio' : isVideo ? 'video' : 'image', width: 780, height: 580,
        content: '<div class="media-viewer">' + body + '</div>',
    });
}

function openRecycle() {
    return makeWindow({
        id: 'recycle', title: 'Recycle Bin', icon: 'recycle', width: 620, height: 420,
        content: '<div class="empty-state">' + iconImg('recycle') + '<h2>Recycle Bin is empty</h2><p>Deleted items will appear here.</p></div>',
    });
}

function openAbout() {
    return makeWindow({
        id: 'about', title: 'About yanderOS 10', icon: 'about', width: 580, height: 520,
        content: `<div class="about-app"><div class="about-logo">${iconImg('about')}</div><h1>yanderOS <em>10</em></h1>
            <p class="muted">A Windows 10 inspired desktop that runs in your browser.</p>
            <dl><div><dt>Edition</dt><dd>yanderOS 10 Pro</dd></div><div><dt>Version</dt><dd>2.0.0 (By FarizGD)</dd></div>`,
    });
}

/* ------------------------------------------------------------------ */
/* Settings, terminal and calculator                                  */
/* ------------------------------------------------------------------ */

const SETTINGS_PAGES = [
    ['system', '▣', 'System'],
    ['devices', '⌨', 'Devices'],
    ['network', '◉', 'Network & Internet'],
    ['personalize', '◐', 'Personalization'],
    ['apps', '▤', 'Apps'],
    ['accounts', '♟', 'Accounts'],
    ['time', '◷', 'Time & Language'],
    ['gaming', '▷', 'Gaming'],
    ['privacy', '◈', 'Privacy'],
    ['update', '⛨', 'Update & Security'],
    ['defaults', '◈', 'Default apps'],
    ['storage', '▥', 'Storage'],
    ['about', 'ⓘ', 'About'],
];
const SETTINGS_PARENT = { display: 'system', sound: 'system', notifications: 'system', power: 'system', recovery: 'update' };
const SETTINGS_TITLES = {
    system: 'System', devices: 'Devices', network: 'Network & Internet', personalize: 'Personalization',
    apps: 'Apps', accounts: 'Accounts', time: 'Time & Language', gaming: 'Gaming', privacy: 'Privacy',
    update: 'Update & Security', defaults: 'Default apps', storage: 'Storage', about: 'About',
    display: 'Display', sound: 'Sound', notifications: 'Notifications', power: 'Power', recovery: 'Recovery',
};

function prefToggle(key, title, description = '') {
    return `<label class="pref-row"><span class="pref-text"><b>${title}</b>${description ? `<small>${description}</small>` : ''}</span><input type="checkbox" class="pref-switch" data-pref-toggle="${key}"${state.prefs[key] ? ' checked' : ''}></label>`;
}

function prefRange(key, title, description, min, max, suffix = '%') {
    return `<label class="pref-row"><span class="pref-text"><b>${title}</b><small>${description}</small></span><span class="pref-range"><input type="range" min="${min}" max="${max}" value="${state.prefs[key]}" data-pref-range="${key}" data-suffix="${suffix}" aria-label="${title}"><output data-pref-value="${key}">${state.prefs[key]}${suffix}</output></span></label>`;
}

function prefSelect(key, title, description, options) {
    return `<label class="pref-row"><span class="pref-text"><b>${title}</b><small>${description}</small></span><select class="pref-select" data-pref-select="${key}">${options.map(([value, label]) => `<option value="${value}"${state.prefs[key] === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label>`;
}

function settingsBack(parent) {
    return `<button class="settings-back" data-settings-page="${parent}">← ${escapeHtml(SETTINGS_TITLES[parent] || 'Back')}</button>`;
}

function refreshOpenSettings() {
    state.windows.forEach(win => {
        if (typeof win._settingsRefresh === 'function') win._settingsRefresh();
    });
}

function openFactoryResetDialog() {
    if ($('#factory-reset-overlay')) return;
    const win = makeWindow({
        id: 'reset-pc', title: 'Reset this PC', icon: 'settings', width: 560, height: 455,
        className: 'reset-pc-window',
        content: `<div class="reset-pc-dialog">
            <div class="reset-pc-heading"><span class="reset-pc-glyph" aria-hidden="true">⟲</span><div><h1>Reset this PC</h1><p>Start over with a clean yanderOS installation.</p></div></div>
            <div class="reset-pc-warning"><b>Warning:</b> this permanently removes everything stored by yanderOS in this browser. It cannot be undone.</div>
            <ul class="reset-pc-list"><li>All uploaded files and folders in <b>D:</b></li><li>Installed <b>.ydr</b> packages and their file associations</li><li>Desktop shortcuts, custom desktop icons, and copied files</li><li>Theme, wallpaper, accent color, and every Settings preference</li></ul>
            <label class="reset-pc-ack"><input type="checkbox" data-reset-ack> I understand that all files, apps, and settings will be deleted.</label>
            <footer class="dialog-footer"><button class="dialog-secondary" data-reset-cancel>Cancel</button><button class="dialog-primary reset-danger" data-reset-confirm disabled>Reset PC</button></footer>
        </div>`,
    });
    const ack = $('[data-reset-ack]', win);
    const confirm = $('[data-reset-confirm]', win);
    ack.addEventListener('change', () => { confirm.disabled = !ack.checked; });
    $('[data-reset-cancel]', win).addEventListener('click', () => closeWindow(win));
    confirm.addEventListener('click', () => {
        if (!ack.checked) return;
        confirm.disabled = true;
        closeWindow(win);
        void performFactoryReset();
    });
    setTimeout(() => ack.focus(), 50);
    return win;
}

async function performFactoryReset() {
    if ($('#factory-reset-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'factory-reset-overlay';
    overlay.className = 'factory-reset-overlay';
    overlay.innerHTML = `<div class="factory-reset-box">
        <div class="factory-reset-ring" aria-hidden="true"></div>
        <h1>Resetting this PC</h1>
        <p data-reset-step>Preparing to remove files, apps, and settings…</p>
        <small>Do not close this tab. yanderOS will restart automatically.</small>
    </div>`;
    document.body.appendChild(overlay);
    closeFlyouts();
    [...state.windows.values()].forEach(win => closeWindow(win));
    const step = $('[data-reset-step]', overlay);

    try {
        await new Promise(resolve => setTimeout(resolve, 650));
        step.textContent = 'Removing uploaded files and installed applications…';
        await resetStorage();
        step.textContent = 'Restoring factory settings…';
        try {
            Object.keys(localStorage).forEach(key => {
                if (key.startsWith('yanderos.')) localStorage.removeItem(key);
            });
        } catch { /* storage may be unavailable */ }
        try { sessionStorage.clear(); } catch { /* ignore */ }
        if (globalThis.caches?.keys) {
            try {
                const keys = await globalThis.caches.keys();
                await Promise.all(keys.map(key => globalThis.caches.delete(key)));
            } catch { /* optional cache cleanup */ }
        }
        step.textContent = 'Factory settings restored. Restarting yanderOS…';
        await new Promise(resolve => setTimeout(resolve, 1100));
        location.reload();
    } catch (error) {
        step.textContent = 'Reset failed: ' + (error?.message || 'storage could not be cleared');
        const retry = document.createElement('button');
        retry.className = 'factory-reset-retry';
        retry.textContent = 'Reload yanderOS';
        retry.addEventListener('click', () => location.reload());
        $('.factory-reset-box', overlay)?.appendChild(retry);
    }
}

function openSettings(page = 'system') {
    const win = makeWindow({
        id: 'settings', title: 'Settings', icon: 'settings', width: 980, height: 680,
        content: `<div class="settings-layout">
            <aside class="settings-nav">
                <div class="settings-user"><span class="user-avatar">${escapeHtml(state.prefs.userName.charAt(0).toUpperCase())}</span><div><b>${escapeHtml(state.prefs.userName)}</b><small>Local account</small></div></div>
                ${SETTINGS_PAGES.map(([id, glyph, label]) => `<button class="settings-link" data-settings-page="${id}">${glyph}&nbsp; ${label}</button>`).join('')}
            </aside>
            <div class="settings-content"></div>
        </div>`,
    });
    const content = $('.settings-content', win);
    let current = SETTINGS_TITLES[page] ? page : 'system';
    $$('.settings-link', win).forEach(link => link.addEventListener('click', () => show(link.dataset.settingsPage)));

    const bindPreferenceControls = () => {
        $$('[data-pref-toggle]', content).forEach(input => input.addEventListener('change', () => {
            state.prefs[input.dataset.prefToggle] = input.checked;
            savePreferences();
            applyPreferences();
        }));
        $$('[data-pref-range]', content).forEach(input => {
            const key = input.dataset.prefRange;
            const output = $('[data-pref-value="' + key + '"]', content);
            input.addEventListener('input', () => {
                const value = Number(input.value);
                state.prefs[key] = value;
                if (output) output.textContent = value + (input.dataset.suffix || '');
                savePreferences();
                applyPreferences();
            });
        });
        $$('[data-pref-select]', content).forEach(select => select.addEventListener('change', () => {
            state.prefs[select.dataset.prefSelect] = select.value;
            savePreferences();
            applyPreferences();
        }));
        $$('[data-pref-text]', content).forEach(input => input.addEventListener('change', () => {
            const key = input.dataset.prefText;
            const value = input.value.trim().slice(0, 24) || DEFAULT_PREFERENCES[key];
            state.prefs[key] = value;
            input.value = value;
            savePreferences();
            applyPreferences();
        }));
    };

    const show = name => {
        if (!SETTINGS_TITLES[name]) name = 'system';
        current = name;
        const parent = SETTINGS_PARENT[name] || name;
        $$('.settings-link', win).forEach(link => link.classList.toggle('active', link.dataset.settingsPage === parent));
        content.scrollTop = 0;

        if (name === 'system') {
            content.innerHTML = `<h1>System</h1><p class="muted">Manage your device, display, sound, notifications, and power preferences.</p>
                <div class="settings-device"><span class="settings-device-icon">${iconImg('about')}</span><span><b>yanderOS 10 Desktop</b><small>${escapeHtml(state.prefs.userName)} · Local account · This browser</small></span></div>
                <button class="setting-card" data-settings-page="display"><span class="setting-symbol">▣</span><span><b>Display</b><small>Brightness, night light, resolution</small></span><span>›</span></button>
                <button class="setting-card" data-settings-page="sound"><span class="setting-symbol">♫</span><span><b>Sound</b><small>Volume, output device, mute</small></span><span>›</span></button>
                <button class="setting-card" data-settings-page="notifications"><span class="setting-symbol">◉</span><span><b>Notifications</b><small>Alerts from apps and system</small></span><span>›</span></button>
                <button class="setting-card" data-settings-page="power"><span class="setting-symbol">⚡</span><span><b>Power</b><small>Power mode and battery saver</small></span><span>›</span></button>
                <button class="setting-card" data-settings-page="about"><span class="setting-symbol">ⓘ</span><span><b>About</b><small>Device specifications and yanderOS version</small></span><span>›</span></button>
                <h2>Reset</h2>
                <p class="muted">Restore every appearance, sound, and privacy preference to its default value. Uploaded files and installed apps are not affected.</p>
                <button class="settings-reset menu-danger" data-reset-preferences>Reset all settings</button>
                <h2>Reset this PC</h2>
                <p class="muted">Remove all uploaded files, installed apps, desktop icons, shortcuts, and settings, then restart yanderOS with factory defaults.</p>
                <button class="settings-reset menu-danger" data-reset-pc>Reset PC</button>`;
        }

        if (name === 'display') {
            content.innerHTML = `${settingsBack('system')}<h1>Display</h1><p class="muted">Adjust how the desktop looks. Brightness and night light are applied instantly.</p>
                <h2>Brightness &amp; color</h2>
                ${prefRange('brightness', 'Brightness', 'Dim the entire desktop, including windows and the taskbar.', 20, 100)}
                ${prefToggle('nightLight', 'Night light', 'Warm the screen to reduce blue light in the evening.')}
                <h2>Display</h2>
                ${prefSelect('resolution', 'Display resolution', 'Simulated resolution for this static desktop.', [['1920 × 1080', '1920 × 1080 (Recommended)'], ['1600 × 900', '1600 × 900'], ['1366 × 768', '1366 × 768'], ['1280 × 720', '1280 × 720']])}
                ${prefToggle('showDesktopIcons', 'Show desktop icons', 'Display shortcuts and this PC icons on the desktop.')}`;
        }

        if (name === 'sound') {
            content.innerHTML = `${settingsBack('system')}<h1>Sound</h1><p class="muted">Choose your output device and volume.</p>
                <h2>Output</h2>
                ${prefSelect('outputDevice', 'Output device', 'Playback device used by yanderOS applications.', [['Speakers', 'Speakers (High Definition Audio)'], ['Headphones', 'Headphones'], ['HDMI', 'HDMI display'], ['Bluetooth', 'Bluetooth audio']])}
                ${prefRange('volume', 'Volume', 'Master volume for system sounds and media.', 0, 100)}
                ${prefToggle('muted', 'Mute all sounds', 'Silence notifications and media playback.')}
                <h2>Input</h2>
                ${prefToggle('microphone', 'Microphone access', 'Allow applications to request the microphone.')}
                <p class="muted">Audio in yanderOS is simulated; the volume value is shown in the taskbar and Action Center.</p>`;
        }

        if (name === 'notifications') {
            content.innerHTML = `${settingsBack('system')}<h1>Notifications</h1><p class="muted">Control alerts from applications and the system.</p>
                ${prefToggle('notifications', 'Notifications', 'Show toast alerts and update the Action Center badge.')}
                <h2>Quick actions</h2>
                ${prefToggle('wifi', 'Wi-Fi', 'Show Wi-Fi in the Action Center quick actions.')}
                ${prefToggle('bluetooth', 'Bluetooth', 'Show Bluetooth in the Action Center quick actions.')}
                <p class="muted">Notifications are delivered by installed .exe.html packages through postMessage.</p>`;
        }

        if (name === 'power') {
            content.innerHTML = `${settingsBack('system')}<h1>Power</h1><p class="muted">Balance performance and energy use for this browser tab.</p>
                ${prefSelect('powerMode', 'Power mode', 'Best performance uses more CPU; battery saver reduces animations.', [['balanced', 'Balanced (Recommended)'], ['saver', 'Battery saver'], ['performance', 'Best performance']])}
                ${prefToggle('reduceMotion', 'Reduce motion', 'Turn off window and flyout animations.')}
                <h2>Battery</h2>
                <div class="settings-info-card"><b>Battery status</b><small>This desktop is powered by the host device. Battery reporting is not available in the browser.</small></div>`;
        }

        if (name === 'devices') {
            content.innerHTML = `<h1>Devices</h1><p class="muted">Bluetooth, touchpad, audio, and connected devices.</p>
                <h2>Bluetooth &amp; other devices</h2>
                ${prefToggle('bluetooth', 'Bluetooth', 'Allow nearby Bluetooth devices to connect.')}
                ${prefSelect('outputDevice', 'Audio output', 'Choose where sound is played.', [['Speakers', 'Speakers'], ['Headphones', 'Headphones'], ['HDMI', 'HDMI display'], ['Bluetooth', 'Bluetooth audio']])}
                <h2>Touchpad</h2>
                ${prefToggle('touchpad', 'Touchpad', 'Enable tap-to-click and two-finger scrolling.')}
                <div class="settings-info-card"><b>Printers &amp; scanners</b><small>No printers are connected. Add a device is simulated in yanderOS 10.</small></div>`;
        }

        if (name === 'network') {
            const networkText = state.prefs.airplaneMode ? 'Airplane mode is on' : state.prefs.wifi ? 'Connected to the internet' : 'Not connected';
            content.innerHTML = `<h1>Network &amp; Internet</h1><p class="muted">Manage Wi-Fi and airplane mode.</p>
                <div class="settings-info-card network-status"><span class="network-dot${state.prefs.wifi && !state.prefs.airplaneMode ? ' online' : ''}"></span><span><b>${escapeHtml(networkText)}</b><small>${state.prefs.wifi && !state.prefs.airplaneMode ? 'yanderOS Network · Simulated connection' : 'Turn on Wi-Fi to browse with the built-in browser.'}</small></span></div>
                <h2>Wi-Fi</h2>
                ${prefToggle('wifi', 'Wi-Fi', 'Connect to the simulated yanderOS Network.')}
                <h2>Airplane mode</h2>
                ${prefToggle('airplaneMode', 'Airplane mode', 'Stop all wireless communication and turn off Wi-Fi.')}
                ${prefToggle('syncSettings', 'Sync settings', 'Keep preferences in this browser profile.')}`;
        }

        if (name === 'personalize') {
            const theme = document.body.dataset.theme || 'light';
            content.innerHTML = `<h1>Personalization</h1><p class="muted">Choose the theme, wallpaper, accent color, and motion settings.</p>
                <h2>Theme</h2><div class="theme-swatches"><button data-theme-choice="light" class="${theme === 'light' ? 'active' : ''}" aria-label="Light theme">Light</button><button data-theme-choice="dark" class="${theme === 'dark' ? 'active' : ''}" aria-label="Dark theme">Dark</button><button data-theme-choice="blue" class="${theme === 'blue' ? 'active' : ''}" aria-label="Classic blue theme">Blue</button></div>
                <h2>Background</h2><div class="wallpaper-swatches">${WALLPAPERS.map(name => `<button class="wallpaper-swatch wallpaper-${name}${state.prefs.wallpaper === name ? ' active' : ''}" data-wallpaper-choice="${name}" aria-label="${name} wallpaper"><span>${name.charAt(0).toUpperCase() + name.slice(1)}</span></button>`).join('')}</div>
                <h2>Accent color</h2><div class="accent-swatches">${Object.entries(ACCENT_COLORS).map(([name, color]) => `<button class="accent-swatch${state.prefs.accent === name ? ' active' : ''}" data-accent-choice="${name}" style="--swatch:${color}" aria-label="${name} accent"></button>`).join('')}</div>
                <h2>Effects</h2>
                ${prefToggle('transparency', 'Transparency effects', 'Use translucent taskbar and flyouts.')}
                ${prefToggle('showDesktopIcons', 'Show desktop icons', 'Show shortcuts and built-in icons on the desktop.')}
                ${prefToggle('reduceMotion', 'Reduce motion', 'Disable animations and transitions.')}
                ${prefToggle('highContrast', 'High contrast', 'Increase border and text contrast.')}`;
        }

        if (name === 'apps') {
            content.innerHTML = `<h1>Apps</h1><p class="muted">Packages on your C: and D: drives, plus .ydr packages installed in this browser.</p>
                <div class="storage-actions"><button class="settings-reset" data-install-package>⊕ Install .ydr package</button><button class="settings-reset" data-settings-page="defaults">◈ Default apps</button><button class="settings-reset" data-settings-page="storage">▥ Storage</button></div>
                ${state.installedApps.length ? state.installedApps.map(app => `<div class="installed-app"><span>${iconImg(app.iconUrl || 'exe')}</span><div><b>${escapeHtml(appDisplayName(app))}</b><small>${app.drive.toUpperCase()}:\\${escapeHtml(app.path.replaceAll('/', '\\'))}${app.userAppId ? ' · installed .ydr' : ''}</small><small>${app.version ? 'v' + escapeHtml(app.version) + ' · ' : ''}Opens: ${app.fileTypes?.length ? app.fileTypes.map(ext => '.' + escapeHtml(ext)).join(', ') : 'No registered file types'}</small></div><span class="installed-actions"><button data-exe="${escapeHtml(appKey(app))}">Open</button>${app.userAppId ? '<button class="menu-danger" data-uninstall="' + escapeHtml(app.userAppId) + '">Uninstall</button>' : ''}</span></div>`).join('') : '<div class="settings-empty">No application packages found. Install a <b>.ydr</b> package or add a <b>.exe.html</b> file to <code>storage/app/public/c/Apps/</code>.</div>'}`;
        }

        if (name === 'accounts') {
            content.innerHTML = `<h1>Accounts</h1><p class="muted">Your local profile is stored in this browser.</p>
                <div class="account-card"><span class="user-avatar account-avatar">${escapeHtml(state.prefs.userName.charAt(0).toUpperCase())}</span><div><b>${escapeHtml(state.prefs.userName)}</b><small>Local account · Administrator</small></div></div>
                <h2>Your info</h2>
                <label class="pref-row"><span class="pref-text"><b>User name</b><small>Shown on the Start menu, Settings, and Command Prompt.</small></span><input class="pref-text-input" type="text" maxlength="24" value="${escapeHtml(state.prefs.userName)}" data-pref-text="userName"></label>
                <h2>Sign-in options</h2>
                ${prefToggle('signInRequired', 'Require sign-in', 'Ask for a local account on startup (simulated).')}
                ${prefToggle('syncSettings', 'Sync settings', 'Remember preferences in this browser profile.')}`;
        }

        if (name === 'time') {
            content.innerHTML = `<h1>Time &amp; Language</h1><p class="muted">Choose how the taskbar clock and dates are displayed.</p>
                <h2>Date &amp; time</h2>
                ${prefToggle('clock24', '24-hour clock', 'Show the time in 24-hour format.')}
                ${prefToggle('showSeconds', 'Show seconds', 'Include seconds in the taskbar clock.')}
                ${prefSelect('dateFormat', 'Date format', 'Choose how the taskbar date is written.', [['system', 'System default'], ['long', 'Long date (December 5, 2026)'], ['iso', 'ISO (2026-12-05)']])}
                <h2>Language</h2>
                ${prefSelect('language', 'Display language', 'Locale used for dates and times.', [['en', 'English (United States)'], ['id', 'Bahasa Indonesia'], ['de', 'Deutsch (Deutschland)']])}
                <div class="settings-info-card"><b>Current time</b><small>${escapeHtml($('#clock-time').textContent)} · ${escapeHtml($('#clock-date').textContent)}</small></div>`;
        }

        if (name === 'gaming') {
            content.innerHTML = `<h1>Gaming</h1><p class="muted">Game Bar, game mode, and capture preferences.</p>
                ${prefToggle('gameBar', 'Game Bar', 'Open the Game Bar overlay with Win+G (simulated).')}
                ${prefToggle('gameMode', 'Game Mode', 'Prioritize the focused application for smoother play.')}
                ${prefToggle('backgroundRecording', 'Background recording', 'Allow background capture while playing.')}
                <p class="muted">Gaming features are simulated and do not capture your screen.</p>`;
        }

        if (name === 'privacy') {
            content.innerHTML = `<h1>Privacy</h1><p class="muted">Control what applications can access. All permissions are simulated.</p>
                <h2>App permissions</h2>
                ${prefToggle('location', 'Location', 'Allow apps to request your location.')}
                ${prefToggle('camera', 'Camera', 'Allow apps to request the camera.')}
                ${prefToggle('microphone', 'Microphone', 'Allow apps to request the microphone.')}
                <h2>Diagnostics</h2>
                ${prefToggle('diagnostics', 'Send optional diagnostic data', 'Share anonymous usage data with yanderOS.')}
                ${prefToggle('developerMode', 'Developer mode', 'Enable package debugging and extra settings.')}
                <div class="settings-info-card"><b>Data stored in this browser</b><small>Uploaded files and installed .ydr packages are kept in IndexedDB. Clear them from Settings → Storage or by clearing site data.</small></div>`;
        }

        if (name === 'update') {
            const lastCheck = state.prefs.lastUpdateCheck ? new Date(state.prefs.lastUpdateCheck).toLocaleString(preferenceLocale()) : 'Never';
            content.innerHTML = `<h1>Update &amp; Security</h1><p class="muted">Keep yanderOS up to date and review security options.</p>
                <div class="settings-info-card update-card"><span class="setting-symbol">⛨</span><span><b>yanderOS 10 is up to date</b><small>Version 2.0.0 · Last checked: ${escapeHtml(lastCheck)}</small></span></div>
                <div class="storage-actions"><button class="settings-reset" data-update-check>↻ Check for updates</button></div>
                <h2>Windows Security</h2>
                ${prefToggle('firewall', 'Firewall', 'Block unauthorized network access for installed apps.')}
                ${prefToggle('diagnostics', 'Security diagnostics', 'Include security events in diagnostic reports.')}
                <h2>Recovery</h2>
                <button class="setting-card" data-settings-page="recovery"><span class="setting-symbol">⟲</span><span><b>Reset this PC</b><small>Remove all files, apps, and settings and return to factory defaults</small></span><span>›</span></button>
                <p class="muted">Export a backup from <button class="settings-inline-link" data-settings-page="storage">Storage</button> before resetting; a factory reset permanently deletes browser-stored files and applications.</p>`;
        }

        if (name === 'recovery') {
            content.innerHTML = `${settingsBack('update')}<h1>Recovery</h1><p class="muted">Reset yanderOS when it is not running the way you expect, or when you are ready to start fresh.</p>
                <div class="settings-info-card reset-recovery-card"><span class="setting-symbol">⟲</span><span><b>Reset this PC</b><small>Removes uploaded files, installed .ydr packages, desktop icons, shortcuts, and all preferences. yanderOS restarts with factory defaults.</small></span></div>
                <div class="storage-actions"><button class="settings-reset menu-danger" data-reset-pc>Get started</button></div>
                <h2>What will be removed</h2>
                <ul class="reset-list"><li>Files and folders uploaded into browser storage</li><li>Installed .ydr applications and their file associations</li><li>Desktop shortcuts and icons created by you or by scripts</li><li>Theme, wallpaper, accent color, and every Settings preference</li></ul>
                <h2>Advanced startup</h2>
                <p class="muted">Advanced recovery tools are not available in this browser-based desktop. A reset recreates the built-in drives exactly as they ship.</p>`;
        }

        if (name === 'defaults') {
            const extensions = [...new Set([...Object.keys(BUILTIN_ASSOCIATIONS), ...state.installedApps.flatMap(app => app.fileTypes || [])])].sort();
            content.innerHTML = `<h1>Default apps</h1><p class="muted">Choose which application opens each file extension. Installed .exe.html packages can register extensions with a meta tag.</p>
                <div class="settings-table"><div class="settings-table-head"><span>Extension</span><span>Default app</span><span>Currently opens with</span></div>
                ${extensions.map(ext => `<label class="settings-row"><code>.${escapeHtml(ext)}</code><select data-default-ext="${escapeHtml(ext)}">${defaultAppOptions(state.defaults[ext] || '')}</select><span>${escapeHtml(associationName({ extension: ext, name: 'file.' + ext, type: 'file' }))}</span></label>`).join('')}</div>
                <button class="settings-reset" id="reset-defaults">Reset all defaults</button>`;
            $$('[data-default-ext]', content).forEach(select => select.addEventListener('change', () => {
                const ext = select.dataset.defaultExt;
                if (select.value) state.defaults[ext] = select.value;
                else delete state.defaults[ext];
                saveDefaults();
                show('defaults');
            }));
            $('#reset-defaults', content).addEventListener('click', () => {
                state.defaults = {};
                saveDefaults();
                show('defaults');
                showToast('Default apps reset');
            });
        }

        if (name === 'storage') {
            renderStoragePage(content, show);
        }

        if (name === 'about') {
            content.innerHTML = `<h1>About</h1><div class="about-settings"><div class="about-logo">${iconImg('about')}</div><h2>yanderOS 10</h2><p class="muted">Version 2.0.0</p>
                <dl><div><dt>Processor</dt><dd>Your browser</dd></div><div><dt>Installed RAM</dt><dd>As much as the tab allows</dd></div>
                <div><dt>System type</dt><dd>Static web desktop</dd></div><div><dt>App packages</dt><dd>.exe.html and .ydr</dd></div>
                <div><dt>User</dt><dd>${escapeHtml(state.prefs.userName)}</dd></div></dl>
                <p class="muted">yanderOS runs entirely in your browser. Uploaded files and installed .ydr packages are stored in this browser with IndexedDB, so they work on static hosting like GitHub Pages. Export a backup from Settings → Storage before clearing browser data.</p></div>`;
        }

        $$('[data-settings-page]', content).forEach(button => button.addEventListener('click', () => show(button.dataset.settingsPage)));
        $$('[data-reset-pc]', content).forEach(button => button.addEventListener('click', () => openFactoryResetDialog()));
        $$('[data-exe]', content).forEach(button => button.addEventListener('click', () => launchExecutableByKey(button.dataset.exe)));
        $$('[data-install-package]', content).forEach(button => button.addEventListener('click', () => $('#package-input')?.click()));
        $$('[data-uninstall]', content).forEach(button => button.addEventListener('click', () => uninstallUserApp(button.dataset.uninstall)));
        bindPreferenceControls();

        if (name === 'personalize') {
            $$('[data-theme-choice]', content).forEach(button => button.addEventListener('click', () => {
                setTheme(button.dataset.themeChoice);
                applyPreferences();
                show('personalize');
                showToast('Theme changed to ' + button.dataset.themeChoice);
            }));
            $$('[data-wallpaper-choice]', content).forEach(button => button.addEventListener('click', () => {
                state.prefs.wallpaper = button.dataset.wallpaperChoice;
                savePreferences();
                applyPreferences();
                show('personalize');
            }));
            $$('[data-accent-choice]', content).forEach(button => button.addEventListener('click', () => {
                state.prefs.accent = button.dataset.accentChoice;
                savePreferences();
                applyPreferences();
                show('personalize');
            }));
        }
        if (name === 'update') {
            $('[data-update-check]', content)?.addEventListener('click', () => {
                state.prefs.lastUpdateCheck = Date.now();
                savePreferences();
                show('update');
                showToast('You are up to date');
            });
        }
        if (name === 'system') {
            $('[data-reset-preferences]', content)?.addEventListener('click', () => {
                if (!confirm('Reset all yanderOS settings to their defaults?')) return;
                state.prefs = { ...DEFAULT_PREFERENCES };
                savePreferences();
                applyPreferences();
                show('system');
                showToast('Settings reset to defaults');
            });
        }
    };

    win._settingsRefresh = () => {
        if (!win.isConnected) return;
        show(current);
    };
    show(current);
    return win;
}

const YDS_EXAMPLES = [
    {
        id: 'hello', label: 'Hello, MessageBox',
        code: [
            '// YDS runs in a safe sandbox. Only yanderOS APIs are available.',
            'let answer = MessageBox(0, "Hello from a .yds script!\\n\\nThis is a simulated Windows message box.", "YDS Script Host", 64);',
            'Print("MessageBox returned " + answer);',
            'let dc = GetDC(0);',
            'SetTextColor(dc, RGB(255, 255, 255));',
            'SetBkMode(dc, 1);',
            'let font = CreateFont(30, 700, false, "Segoe UI");',
            'SelectObject(dc, font);',
            'TextOut(dc, 34, 110, "YDS is alive", 12);',
            '// Create an icon you can double-click on the desktop.',
            'CreateDesktopIcon("YDS Script Host", "script", "yds");',
        ].join('\n'),
    },
    {
        id: 'draw', label: 'GDI screen scribble',
        code: [
            '// Draw 1,200 random pixels on the GDI overlay.',
            'let dc = GetDC(0);',
            'let i = 0;',
            'while (i < 1200) {',
            '    SetPixel(dc, random(0, GetSystemMetrics(0)), random(0, GetSystemMetrics(1)), RGB(random(0,255), random(0,255), random(0,255)));',
            '    i = i + 1;',
            '}',
            'StartCursorTrail(22);',
            'MessageBox(0, "Drawing complete. Move the mouse for a cursor trail.\\n\\nPress Ctrl+Shift+Esc to stop everything.", "YDS GDI", 64);',
        ].join('\n'),
    },
    {
        id: 'windows', label: 'Move a window (user32)',
        code: [
            '// Open Notepad, then move and rename its window with user32.',
            'Run("notepad");',
            'sleep(350);',
            'MoveWindow("Notepad", 90, 100, 620, 380, 1);',
            'SetWindowText("Notepad", "Moved by YDS");',
            'MessageBox(0, "The Notepad window was moved with MoveWindow.", "YDS user32", 64);',
        ].join('\n'),
    },
    {
        id: 'icons', label: 'Create desktop icons',
        code: [
            '// Create launchable desktop icons. Right-click one to delete it.',
            'CreateDesktopIcon("YDS Script Host", "script", "yds");',
            'CreateDesktopIcon("Notepad", "notepad", "notepad");',
            'MessageBox(0, "Two desktop icons were created.", "YDS desktop", 64);',
        ].join('\n'),
    },
    {
        id: 'prank', label: 'Safe visual prank',
        code: [
            '// A harmless MEMZ-style demo: glitch bars, cursor trail and a moved window.',
            '// Nothing leaves the yanderOS sandbox.',
            'Run("notepad");',
            'sleep(300);',
            'MoveWindow("Notepad", 140, 120, 620, 380, 1);',
            'StartGlitch(0.2, 4000);',
            'StartCursorTrail(20);',
            'ShakeScreen(1200);',
            'MessageBox(0, "This is a harmless yanderOS visual prank.\\n\\nCtrl+Shift+Esc stops everything.", "YDS", 48);',
        ].join('\n'),
    },
    {
        id: 'bytebeat', label: 'Bytebeat audio',
        code: [
            '// Bytebeat turns a math expression into sound, one sample at a time.',
            '// t = sample index, sr = sample rate. Output is masked to 0-255.',
            'PlayBytebeat("t*(t>>5|t>>8)>>(t>>16)", { sampleRate: 8000, duration: 8, loop: false, volume: 0.2 });',
            'Print("Playing bytebeat at 8000 Hz for 8 seconds...");',
            'sleep(8200);',
            'StopBytebeat();',
            'Print("Bytebeat stopped.");',
        ].join('\n'),
    },
    {
        id: 'monoxide-audio', label: 'Monoxide audio sequences',
        code: [
            '// Monoxide ships 16 synth/bytebeat audio sequences plus a final one.',
            '// index 1-16, or 25 for the final sequence. Samples are synthesised',
            '// in the browser, never read from or written to real audio devices.',
            'PlayMonoxideSequence(2, { seconds: 10, volume: 0.22 });',
            'Print("Playing Monoxide audio sequence 2...");',
            'sleep(3000);',
            'StopBytebeat();',
        ].join('\n'),
    },
];

function openBytebeat(options = {}) {
    const win = makeWindow({
        id: 'bytebeat', title: 'Bytebeat Studio', icon: 'bytebeat', width: 860, height: 660,
        className: 'bytebeat-window',
        content: `<div class="bytebeat-app">
            <div class="bytebeat-head">
                <span class="bytebeat-title">Bytebeat Studio</span>
                <select data-bb-preset aria-label="Preset">${BYTEBEAT_PRESETS.map((preset, index) => `<option value="${index}">${escapeHtml(preset.name)}</option>`).join('')}</select>
                <span class="bytebeat-live">procedural audio · sandboxed</span>
            </div>
            <textarea class="bytebeat-expression" data-bb-expression spellcheck="false" aria-label="Bytebeat expression"></textarea>
            <div class="bytebeat-controls">
                <label>Rate <select data-bb-rate><option value="8000" selected>8000 Hz</option><option value="11025">11025 Hz</option><option value="16000">16000 Hz</option><option value="22050">22050 Hz</option><option value="32000">32000 Hz</option><option value="44100">44100 Hz</option></select></label>
                <label>Mode <select data-bb-mode><option value="byte" selected>Byte 0-255</option><option value="signed">Signed</option></select></label>
                <label>Seconds <input type="number" data-bb-duration min="0.5" max="60" step="0.5" value="8"></label>
                <label class="bytebeat-volume">Volume <input type="range" data-bb-volume min="0" max="50" value="18"><output data-bb-volume-value>18%</output></label>
                <label class="bytebeat-loop"><input type="checkbox" data-bb-loop checked> Loop</label>
            </div>
            <div class="bytebeat-actions">
                <button class="bytebeat-play" data-bb-play>▶ Play</button>
                <button class="bytebeat-stop" data-bb-stop disabled>■ Stop</button>
                <button data-bb-copy>⧉ Copy expression</button>
                <span class="bytebeat-status" data-bb-status>Ready. t = sample index, sr = sample rate.</span>
            </div>
            <canvas class="bytebeat-visualizer" data-bb-canvas aria-label="Waveform preview"></canvas>
            <p class="bytebeat-help">Classic formulas use <code>t</code> and bitwise shifts. Examples: <code>t*(t>>5|t>>8)>>(t>>16)</code>, <code>t&t>>8</code>. Audio stays inside this browser tab; press Ctrl+Shift+Esc to stop every script and sound.</p>
        </div>`,
    });
    const expression = $('[data-bb-expression]', win);
    const preset = $('[data-bb-preset]', win);
    const rate = $('[data-bb-rate]', win);
    const mode = $('[data-bb-mode]', win);
    const duration = $('[data-bb-duration]', win);
    const volume = $('[data-bb-volume]', win);
    const volumeOutput = $('[data-bb-volume-value]', win);
    const loop = $('[data-bb-loop]', win);
    const playButton = $('[data-bb-play]', win);
    const stopButton = $('[data-bb-stop]', win);
    const status = $('[data-bb-status]', win);
    const canvas = $('[data-bb-canvas]', win);
    expression.value = String(options.expression || BYTEBEAT_DEFAULT_EXPRESSION);
    let playing = false;

    const drawWave = samples => {
        if (!canvas) return;
        let ctx = null;
        try { ctx = canvas.getContext('2d'); } catch { ctx = null; }
        if (!ctx) return;
        const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
        const width = Math.max(320, canvas.clientWidth || 760);
        const height = 150;
        canvas.width = Math.floor(width * ratio);
        canvas.height = Math.floor(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#101820';
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = '#18b6a4';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const step = samples.length / width;
        for (let x = 0; x < width; x++) {
            let min = 1;
            let max = -1;
            const start = Math.floor(x * step);
            const end = Math.min(samples.length, Math.max(start + 1, Math.floor((x + 1) * step)));
            for (let index = start; index < end; index++) {
                min = Math.min(min, samples[index]);
                max = Math.max(max, samples[index]);
            }
            ctx.moveTo(x + 0.5, (1 - min) * (height / 2));
            ctx.lineTo(x + 0.5, (1 - max) * (height / 2));
        }
        ctx.stroke();
    };

    const stop = () => {
        stopBytebeat();
        playing = false;
        playButton.disabled = false;
        stopButton.disabled = true;
        status.textContent = 'Stopped.';
    };

    const play = () => {
        try {
            const info = playBytebeat(expression.value, {
                sampleRate: Number(rate.value) || 8000,
                duration: Number(duration.value) || 8,
                mode: mode.value,
                loop: loop.checked,
                volume: Number(volume.value) / 100,
            });
            playing = true;
            playButton.disabled = false;
            stopButton.disabled = false;
            status.textContent = 'Playing ' + info.sampleRate + ' Hz · ' + info.duration.toFixed(1) + 's' + (info.loop ? ' loop' : '') + '.';
            drawWave(info.samples);
        } catch (error) {
            playing = false;
            stopButton.disabled = true;
            status.textContent = 'Error: ' + (error?.message || 'could not play');
        }
    };

    preset.addEventListener('change', () => {
        const chosen = BYTEBEAT_PRESETS[Number(preset.value)];
        if (!chosen) return;
        expression.value = chosen.expression;
        status.textContent = 'Loaded preset: ' + chosen.name;
    });
    volume.addEventListener('input', () => {
        volumeOutput.textContent = volume.value + '%';
        setBytebeatVolume(Number(volume.value) / 100);
    });
    playButton.addEventListener('click', play);
    stopButton.addEventListener('click', stop);
    $('[data-bb-copy]', win).addEventListener('click', async () => {
        try {
            if (!window.navigator?.clipboard?.writeText) throw new Error('unavailable');
            await window.navigator.clipboard.writeText(expression.value);
            status.textContent = 'Expression copied.';
        } catch {
            status.textContent = 'Could not copy the expression.';
        }
    });
    expression.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            play();
        }
    });
    win._onClose = () => stopBytebeat();
    playButton.focus();
    return win;
}

async function runYdsFileInBackground(item) {
    if (!item || item.type === 'dir') return null;
    try {
        const response = await fetch(fileUrl(item));
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const source = await response.text();
        if (isHtmlFallbackText(source)) {
            throw new Error('the server returned the desktop page instead of the script. Rebuild or redeploy the site and reload.');
        }
        let reportedError = false;
        const runner = createYdsRunner(source, getDesktopApi(), {
            onLog: text => console.debug('[YDS] ' + item.name + ': ' + text),
            onError: text => {
                reportedError = true;
                showToast('YDS error in ' + item.name + ': ' + text);
            },
        });
        state.scriptRunners.add(runner);
        showToast('Running ' + item.name + ' in the background');
        const result = await runner.promise;
        state.scriptRunners.delete(runner);
        if (result.ok) showToast('Script finished: ' + item.name);
        else if (result.stopped) showToast('Script stopped: ' + item.name);
        else if (!reportedError) showToast('Script failed: ' + item.name);
        return result;
    } catch (error) {
        showToast('Could not run ' + item.name + ': ' + (error?.message || 'unknown error'));
        return null;
    }
}

async function openYds(file = null) {
    let item = file;
    const win = makeWindow({
        id: 'yds', title: file ? 'YDS Script Host - ' + file.name : 'YDS Script Host', icon: 'script',
        width: 1040, height: 720, className: 'yds-window',
        content: `<div class="yds-app">
            <div class="yds-toolbar">
                <button class="yds-run" data-yds-run>▶ Run</button>
                <button class="yds-stop" data-yds-stop disabled>■ Stop</button>
                <button data-yds-clear>Clear screen</button>
                <button data-yds-copy title="Copy all console logs">⧉ Copy logs</button>
                <button data-yds-save>Save</button>
                <button data-yds-new>New</button>
                <select data-yds-example aria-label="Load example">${YDS_EXAMPLES.map(example => `<option value="${example.id}">${example.label}</option>`).join('')}</select>
                <span class="yds-live">YDS · sandboxed</span>
            </div>
            <div class="yds-body">
                <textarea class="yds-editor" spellcheck="false" wrap="off" aria-label="YDS script editor"></textarea>
                <div class="yds-side"><div class="yds-console" aria-live="polite"></div><div class="yds-status">Ready.</div></div>
            </div>
        </div>`,
    });
    const editor = $('.yds-editor', win);
    const consoleHost = $('.yds-console', win);
    const status = $('.yds-status', win);
    const runButton = $('[data-yds-run]', win);
    const stopButton = $('[data-yds-stop]', win);
    let runner = null;
    let running = false;
    const logEntries = [];

    const log = (text, kind = '') => {
        logEntries.push(text);
        const line = document.createElement('div');
        line.className = 'yds-log' + (kind ? ' yds-' + kind : '');
        line.textContent = text;
        consoleHost.appendChild(line);
        consoleHost.scrollTop = consoleHost.scrollHeight;
    };
    const setStatus = text => { status.textContent = text; };

    const stop = () => {
        if (runner) runner.stop();
        state.scriptRunners.delete(runner);
        if (simulatedCursor) simulatedCursor.hidden = true;
        gdi.StopAllEffects();
        gdi.Clear();
        running = false;
        runButton.disabled = false;
        stopButton.disabled = true;
        setStatus('Stopped.');
        log('■ Stopped and cleared screen effects.', 'warn');
    };

    const run = async () => {
        if (running) return;
        running = true;
        runButton.disabled = true;
        stopButton.disabled = false;
        consoleHost.innerHTML = '';
        logEntries.length = 0;
        setStatus('Running…');
        log('▶ ' + (item ? item.name : 'untitled.yds'), 'run');
        runner = createYdsRunner(editor.value, getDesktopApi(), {
            onLog: text => log(text),
            onError: text => log('Error: ' + text, 'error'),
        });
        state.scriptRunners.add(runner);
        const result = await runner.promise;
        state.scriptRunners.delete(runner);
        running = false;
        runButton.disabled = false;
        stopButton.disabled = true;
        if (result.stopped) setStatus('Stopped.');
        else if (result.ok) { setStatus('Finished.'); log('■ Finished.', 'ok'); }
        else setStatus('Error.');
    };

    const save = async () => {
        const text = editor.value;
        const fileName = item?.name || 'untitled.yds';
        try {
            const saveDrive = item?.drive === 'c' ? 'c' : 'd';
            const existing = new Set((await listFiles()).filter(entry => (entry.drive || 'd') === saveDrive).map(entry => entry.path));
            const path = item?.userFileId ? item.path : uniquePath('Scripts/' + fileName, existing);
            const name = path.split('/').pop();
            await saveFile({
                id: item?.userFileId || makeId('file'),
                name,
                path,
                drive: saveDrive,
                extension: extensionOfName(name),
                type: 'text/plain',
                size: new Blob([text]).size,
                modifiedAt: Math.floor(Date.now() / 1000),
                blob: new Blob([text], { type: 'text/plain' }),
            });
            await reloadDrives();
            refreshStorageViews();
            item = findFile(saveDrive, path) || item;
            setStatus('Saved to ' + saveDrive.toUpperCase() + ':\\' + path.replaceAll('/', '\\'));
            showToast('Saved ' + name + ' to ' + saveDrive.toUpperCase() + ':');
        } catch (error) {
            setStatus('Save failed.');
            log('Save failed: ' + (error?.message || 'storage unavailable'), 'error');
        }
    };

    const loadFile = async () => {
        if (!item) {
            editor.value = YDS_EXAMPLES[0].code;
            setStatus('New script · press Run or Ctrl+Enter.');
            return;
        }
        try {
            const response = await fetch(fileUrl(item));
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const text = await response.text();
            if (isHtmlFallbackText(text)) {
                throw new Error('the server returned the desktop page instead of the script. Rebuild or redeploy the site and reload.');
            }
            editor.value = text;
            setStatus('Loaded ' + item.name + ' · press Run or Ctrl+Enter.');
        } catch (error) {
            editor.value = '// Could not read this script.\n// ' + (error?.message || 'unknown error');
            setStatus('Could not read ' + item.name + '.');
        }
    };

    $('[data-yds-run]', win).addEventListener('click', run);
    $('[data-yds-stop]', win).addEventListener('click', stop);
    $('[data-yds-clear]', win).addEventListener('click', () => { gdi.Clear(); log('Canvas cleared.'); });
    const copyLogs = async () => {
        const text = (logEntries.length ? logEntries.join('\n') : String(consoleHost.innerText || consoleHost.textContent || '')).trim();
        if (!text) {
            showToast('No logs to copy');
            return;
        }
        try {
            if (!window.navigator?.clipboard?.writeText) throw new Error('Clipboard API unavailable');
            await window.navigator.clipboard.writeText(text);
            showToast('Logs copied to clipboard');
            return;
        } catch { /* fall back to a temporary textarea */ }
        try {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            const copied = document.execCommand('copy');
            area.remove();
            showToast(copied ? 'Logs copied to clipboard' : 'Could not copy logs');
        } catch {
            showToast('Could not copy logs');
        }
    };
    $('[data-yds-copy]', win).addEventListener('click', copyLogs);
    $('[data-yds-save]', win).addEventListener('click', save);
    $('[data-yds-new]', win).addEventListener('click', () => {
        if (runner) runner.stop();
        item = null;
        consoleHost.innerHTML = '';
        logEntries.length = 0;
        editor.value = YDS_EXAMPLES[0].code;
        setWindowTitle(win, 'YDS Script Host');
        setStatus('New script.');
    });
    $('[data-yds-example]', win).addEventListener('change', event => {
        const example = YDS_EXAMPLES.find(entry => entry.id === event.target.value);
        if (!example) return;
        editor.value = example.code;
        setStatus('Example: ' + example.label);
    });
    editor.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            void run();
        }
    });
    win._onClose = () => {
        if (runner) runner.stop();
        state.scriptRunners.delete(runner);
    };
    runButton.focus();
    await loadFile();
    return win;
}

function openTerminal() {
    const win = makeWindow({
        id: 'terminal', title: 'Command Prompt', icon: 'terminal', width: 780, height: 500,
        content: `<div class="terminal-app"><div class="terminal-output"></div><form class="terminal-form"><span class="terminal-prompt">C:\\Users\\${escapeHtml(state.prefs.userName)}&gt;</span><input autocomplete="off" spellcheck="false" aria-label="Command prompt"></form></div>`,
    });
    const form = $('.terminal-form', win);
    const input = $('input', form);
    const output = $('.terminal-output', win);
    let drive = 'c';
    let path = '';

    const print = (text, className = '') => {
        const line = document.createElement('div');
        if (className) line.className = className;
        line.textContent = text;
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
    };
    const promptText = () => drive.toUpperCase() + ':\\' + path.replaceAll('/', '\\');
    const updatePrompt = () => {
        $('.terminal-prompt', form).textContent = promptText() + '>';
    };

    print('Microsoft Windows [Version 10.0.19045.2]');
    print('(c) yanderOS 10. All rights reserved.');
    print('');
    updatePrompt();

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const raw = input.value.trim();
        if (!raw) return;
        print(promptText() + '>' + raw);
        input.value = '';
        const [command, ...args] = raw.split(/\s+/);
        const argument = args.join(' ');
        const cmd = command.toLowerCase();

        if (cmd === 'help') {
            print('Available commands:');
            print('  help                 Show this help');
            print('  cls                  Clear the screen');
            print('  ver                  Show the version');
            print('  whoami               Show the current user');
            print('  date                 Show the current date');
            print('  echo <text>          Print text');
            print('  dir [path]           List files and folders');
            print('  cd <path>            Change directory (.. for parent)');
            print('  type <file>          Print a text file');
            print('  start <file|app>     Open a file or built-in app');
            print('  yds <file.yds>       Open a script in YDS Script Host');
            print('  bytebeat             Open Bytebeat Studio');
            print('  assoc                List file associations');
        } else if (cmd === 'cls') {
            output.innerHTML = '';
        } else if (cmd === 'ver') {
            print('Microsoft Windows [Version 10.0.19045.2] · yanderOS 10 web shell');
        } else if (cmd === 'whoami') {
            print('yanderos\\' + state.prefs.userName.toLowerCase().replace(/\s+/g, ''));
        } else if (cmd === 'date') {
            print(new Date().toString());
        } else if (cmd === 'echo') {
            print(argument);
        } else if (cmd === 'cd') {
            let next = path;
            if (!argument) next = '';
            else if (argument === '..') next = path.split('/').slice(0, -1).join('/');
            else if (/^[cd]:$/i.test(argument)) { drive = argument[0].toLowerCase(); next = ''; }
            else next = argument.replace(/^[\\/]+|[\\/]+$/g, '').replaceAll('\\', '/');
            path = next;
            updatePrompt();
        } else if (cmd === 'dir' || cmd === 'ls') {
            const manifest = await getDriveManifest();
            const target = (argument || path).replace(/^[\\/]+|[\\/]+$/g, '').replaceAll('\\', '/');
            const entries = (manifest[drive] || []).filter(item => {
                const parent = item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/')) : '';
                return parent === target;
            });
            print(' Directory of ' + drive.toUpperCase() + ':\\' + target.replaceAll('/', '\\'));
            print('');
            entries.forEach(item => print(item.type === 'dir' ? '  <DIR>          ' + item.name : '  ' + String(formatBytes(item.size)).padEnd(15) + item.name));
            if (!entries.length) print('  File Not Found');
        } else if (cmd === 'type') {
            const item = await resolveTerminalFile(argument);
            if (!item) print('The system cannot find the file specified.');
            else if (!isTextFile(item)) print('This file type cannot be printed as text.');
            else {
                const response = await fetch(fileUrl(item));
                print(await response.text());
            }
        } else if (cmd === 'start' || cmd === 'open') {
            if (['notepad', 'explorer', 'explorer-c', 'settings', 'calculator', 'terminal', 'browser', 'about', 'yds', 'bytebeat'].includes(argument.toLowerCase())) {
                openApp(argument.toLowerCase() === 'explorer' ? 'explorer-c' : argument.toLowerCase());
            } else {
                const item = await resolveTerminalFile(argument);
                if (item) openFile(item);
                else print('The system cannot find the file specified.');
            }
        } else if (cmd === 'yds' || cmd === 'run') {
            const item = await resolveTerminalFile(argument);
            if (!item) print('The system cannot find the file specified.');
            else if (extensionOf(item) === 'yds') openYds(item);
            else print('This command runs .yds scripts only.');
        } else if (cmd === 'bytebeat') {
            openBytebeat();
        } else if (cmd === 'assoc') {
            const extensions = [...new Set([...Object.keys(BUILTIN_ASSOCIATIONS), ...state.installedApps.flatMap(app => app.fileTypes || [])])].sort();
            extensions.forEach(ext => print('.' + ext + '=' + associationName({ extension: ext, name: 'file.' + ext, type: 'file' })));
        } else {
            print("'" + command + "' is not recognized as an internal or external command.");
        }
        output.scrollTop = output.scrollHeight;
    });

    async function resolveTerminalFile(name) {
        if (!name) return null;
        const manifest = await getDriveManifest();
        const clean = name.replaceAll('\\', '/');
        const targetPath = clean.includes('/') ? clean.replace(/^[\\/]+/, '') : (path ? path + '/' + clean : clean);
        return flattenManifest(manifest).find(item => item.drive === drive && item.path === targetPath) || null;
    }

    input.focus();
    return win;
}

function openCalculator() {
    const win = makeWindow({
        id: 'calculator', title: 'Calculator', icon: 'calculator', width: 350, height: 520,
        content: '<div class="calculator"><input class="calc-display" value="0" readonly aria-label="Calculator display"><div class="calc-keys">' + ['%', 'CE', 'C', '⌫', '1/x', 'x²', '√', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '＋', '±', '0', '.', '='].map(key => '<button>' + key + '</button>').join('') + '</div></div>',
    });
    const display = $('.calc-display', win);
    let expression = '';
    $$('.calc-keys button', win).forEach(button => button.addEventListener('click', () => {
        const key = button.textContent;
        if (key === 'C' || key === 'CE') { expression = ''; display.value = '0'; }
        else if (key === '⌫') { expression = expression.slice(0, -1); display.value = expression || '0'; }
        else if (key === '=') {
            try {
                const safe = expression.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('＋', '+').replaceAll('−', '-');
                if (!/^[0-9+*/(). %-]+$/.test(safe)) throw new Error('Invalid expression');
                display.value = String(Function('"use strict";return (' + safe + ')')());
                expression = display.value;
            } catch {
                display.value = 'Error';
                expression = '';
            }
        } else { expression += key; display.value = expression; }
    }));
    return win;
}

/* ------------------------------------------------------------------ */
/* Win32-style API: MessageBox, user32, GDI and safe desktop effects   */
/* ------------------------------------------------------------------ */

const MB_OK = 1;
const MB_CANCEL = 2;
const MB_ABORT = 3;
const MB_RETRY = 4;
const MB_IGNORE = 5;
const MB_YES = 6;
const MB_NO = 7;
const MB_TRYAGAIN = 10;
const MB_CONTINUE = 11;

function messageBoxButtons(type) {
    switch (Number(type) & 0x0f) {
        case 1: return [[MB_OK, 'OK', true], [MB_CANCEL, 'Cancel']];
        case 2: return [[MB_ABORT, 'Abort'], [MB_RETRY, 'Retry'], [MB_IGNORE, 'Ignore']];
        case 3: return [[MB_YES, 'Yes', true], [MB_NO, 'No'], [MB_CANCEL, 'Cancel']];
        case 4: return [[MB_YES, 'Yes', true], [MB_NO, 'No']];
        case 5: return [[MB_RETRY, 'Retry', true], [MB_CANCEL, 'Cancel']];
        case 6: return [[MB_CANCEL, 'Cancel'], [MB_TRYAGAIN, 'Try Again', true], [MB_CONTINUE, 'Continue']];
        default: return [[MB_OK, 'OK', true]];
    }
}

function messageBoxIcon(type) {
    const flag = Number(type) & 0xf0;
    if (flag === 0x10) return { glyph: '⛔', className: 'msgbox-error', label: 'Error' };
    if (flag === 0x20) return { glyph: '?', className: 'msgbox-question', label: 'Question' };
    if (flag === 0x30) return { glyph: '⚠', className: 'msgbox-warning', label: 'Warning' };
    if (flag === 0x40) return { glyph: 'ⓘ', className: 'msgbox-info', label: 'Information' };
    return { glyph: 'ⓘ', className: 'msgbox-info', label: 'Message' };
}

function showMessageBox(options = {}) {
    const config = typeof options === 'string' ? { text: options } : options;
    const text = String(config.text ?? config.message ?? '');
    const title = String(config.title ?? config.caption ?? 'yanderOS');
    const type = Number(config.type ?? config.uType ?? 0) || 0;
    const buttons = messageBoxButtons(type);
    const icon = messageBoxIcon(type);
    return new Promise(resolve => {
        const win = makeWindow({
            id: 'msgbox', title, icon: 'about', width: 470, height: 245, className: 'message-box-window',
            content: `<div class="msgbox-body"><span class="msgbox-glyph ${icon.className}" aria-hidden="true">${icon.glyph}</span><div class="msgbox-text" role="alertdialog"></div></div>
                <footer class="msgbox-buttons">${buttons.map(([value, label, primary]) => `<button data-msgbox-result="${value}" class="${primary ? 'dialog-primary' : 'dialog-secondary'}">${label}</button>`).join('')}</footer>`,
        });
        $('.msgbox-text', win).textContent = text;
        let finished = false;
        const finish = value => {
            if (finished) return;
            finished = true;
            win._onClose = null;
            resolve(value);
            if (win.isConnected) closeWindow(win);
        };
        win._onClose = () => finish(MB_CANCEL);
        $$('[data-msgbox-result]', win).forEach(button => button.addEventListener('click', () => finish(Number(button.dataset.msgboxResult))));
        const primary = $('[data-msgbox-result].dialog-primary', win) || $('[data-msgbox-result]', win);
        setTimeout(() => primary?.focus(), 40);
    });
}

function winMessageBox(...args) {
    if (args.length === 0) return showMessageBox({ text: '' });
    if (typeof args[0] === 'string') {
        return showMessageBox({ text: args[0], title: args[1], type: args[2] });
    }
    return showMessageBox({ text: args[1] ?? '', title: args[2] ?? 'yanderOS', type: args[3] });
}

function resolveWindowHandle(handle) {
    if (handle == null || handle === 0 || handle === '' || handle === 'desktop') return null;
    if (handle && typeof handle === 'object') {
        if (handle.win && handle.win.classList) return handle.win;
        if (handle.id) handle = handle.id;
    }
    const key = String(handle);
    if (state.windows.has(key)) return state.windows.get(key);
    const lower = key.toLowerCase();
    const windows = [...state.windows.values()];
    return windows.find(win => String(win.dataset.title || '').toLowerCase() === lower)
        || windows.find(win => String(win.dataset.title || '').toLowerCase().includes(lower))
        || null;
}

function windowRect(win) {
    if (win) {
        const rect = win.getBoundingClientRect();
        if (!rect.width && !rect.height) {
            const left = parseFloat(win.style.left) || 0;
            const top = parseFloat(win.style.top) || 0;
            const width = parseFloat(win.style.width) || 0;
            const height = parseFloat(win.style.height) || 0;
            return { left, top, right: left + width, bottom: top + height, width, height };
        }
        return {
            left: Math.round(rect.left), top: Math.round(rect.top),
            right: Math.round(rect.right), bottom: Math.round(rect.bottom),
            width: Math.round(rect.width), height: Math.round(rect.height),
        };
    }
    return { left: 0, top: 0, right: innerWidth, bottom: innerHeight - 48, width: innerWidth, height: innerHeight - 48 };
}

function createDesktopApi() {
    let shakeTimer = null;
    let invertTimer = null;

    const screenEffect = (name, duration, cleanup) => {
        document.body.classList.add(name);
        if (name === 'effect-shake') {
            clearTimeout(shakeTimer);
            shakeTimer = setTimeout(() => document.body.classList.remove(name), Math.max(100, duration));
        } else if (name === 'effect-invert') {
            clearTimeout(invertTimer);
            invertTimer = setTimeout(() => document.body.classList.remove(name), Math.max(100, duration));
        } else if (cleanup) {
            cleanup();
        }
        return 1;
    };

    const startBytebeat = (expression, options = {}) => {
        try {
            const played = playBytebeat(expression ?? BYTEBEAT_DEFAULT_EXPRESSION, options);
            showToast('Bytebeat playing at ' + played.sampleRate + ' Hz');
            return 1;
        } catch (error) {
            showToast('Bytebeat error: ' + (error?.message || 'could not play'));
            return 0;
        }
    };

    const startRandomBytebeat = (options = {}) => {
        try {
            const expression = randomBytebeatExpression();
            const played = playBytebeat(expression, options);
            showToast('Random bytebeat: ' + expression);
            return 1;
        } catch (error) {
            showToast('Random bytebeat error: ' + (error?.message || 'could not play'));
            return 0;
        }
    };

    const startMonoxideSequence = (index, options = {}) => {
        try {
            const rendered = renderMonoxideSequence(index, options);
            playSamples(rendered.samples, rendered.sampleRate, {
                loop: options.loop !== false,
                volume: options.volume,
                label: 'Monoxide sequence ' + index,
            });
            showToast('Monoxide audio ' + index);
            return 1;
        } catch (error) {
            showToast('Monoxide audio error: ' + (error?.message || 'could not play'));
            return 0;
        }
    };

    const api = {
        ...gdi,
        PlayBytebeat: startBytebeat,
        StartBytebeat: startBytebeat,
        Bytebeat: startBytebeat,
        PlayRandomBytebeat: startRandomBytebeat,
        RandomBytebeat: startRandomBytebeat,
        RandomizeBytebeat: startRandomBytebeat,
        PlayMonoxideSequence: startMonoxideSequence,
        StartMonoxideSequence: startMonoxideSequence,
        StopBytebeat: () => { stopBytebeat(); return 1; },
        SetBytebeatVolume: value => (setBytebeatVolume(value) ? 1 : 0),
        GetBytebeat: () => getBytebeatState(),
        IsBytebeatPlaying: () => Boolean(getBytebeatState()),
        OpenBytebeat: () => { openBytebeat(); return 1; },
        MessageBox: winMessageBox,
        MessageBoxA: winMessageBox,
        MessageBoxW: winMessageBox,
        MessageBoxAsync: (...args) => { void winMessageBox(...args); return 1; },
        MsgBox: (...args) => showMessageBox({ text: args[0], title: args[1] || 'yanderOS', type: args[2] || 0 }),
        messageBox: winMessageBox,
        OpenURL(url) {
            const value = String(url ?? '').trim();
            if (!/^https?:\/\//i.test(value)) return 0;
            openBrowser(null, { url: value });
            return 1;
        },
        OpenWebsite: url => api.OpenURL(url),
        TypeText(text) {
            const value = String(text ?? '');
            if (!value) return 0;
            let target = document.activeElement;
            const isField = element => element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') && 'value' in element;
            if (!isField(target) && !target?.isContentEditable) {
                target = $('.notepad-editor') || $('.browser-input') || $('.browser-search-input');
            }
            if (!target) return 0;
            if (isField(target)) {
                const start = Number.isFinite(target.selectionStart) ? target.selectionStart : target.value.length;
                const end = Number.isFinite(target.selectionEnd) ? target.selectionEnd : start;
                target.setRangeText(value, start, end, 'end');
                target.dispatchEvent(new Event('input', { bubbles: true }));
                return 1;
            }
            if (target.isContentEditable) {
                target.focus();
                document.execCommand('insertText', false, value);
                return 1;
            }
            return 0;
        },
        SendKeys: text => api.TypeText(text),
        findWindow: (className, title) => api.FindWindow(className, title),
        FindWindow(className, title) {
            const wanted = title == null ? String(className ?? '') : String(title);
            const lower = wanted.toLowerCase();
            const windows = [...state.windows.values()];
            const match = windows.find(win => String(win.dataset.title || '').toLowerCase() === lower)
                || windows.find(win => String(win.dataset.title || '').toLowerCase().includes(lower))
                || (className != null ? windows.find(win => String(win.dataset.app || '').toLowerCase() === String(className).toLowerCase()) : null);
            return match ? match.dataset.id : 0;
        },
        GetForegroundWindow: () => state.activeWindow?.dataset.id || 0,
        SetForegroundWindow(handle) {
            const win = resolveWindowHandle(handle);
            if (!win) return 0;
            restoreWindow(win);
            return 1;
        },
        IsWindow: handle => Boolean(resolveWindowHandle(handle)),
        GetWindows: () => [...state.windows.values()].map(win => ({
            handle: win.dataset.id,
            title: win.dataset.title || '',
            app: win.dataset.app || '',
            visible: !win.hidden && !win.classList.contains('is-minimized'),
            minimized: win.classList.contains('is-minimized'),
            maximized: win.classList.contains('is-maximized'),
            rect: windowRect(win),
        })),
        ShowWindow(handle, command) {
            const win = resolveWindowHandle(handle);
            if (!win) return 0;
            const cmd = Number(command);
            if (cmd === 0) minimizeWindow(win);
            else if (cmd === 6) minimizeWindow(win);
            else if (cmd === 3) { if (!win.classList.contains('is-maximized')) toggleMaximize(win); }
            else if (cmd === 9 || cmd === 5 || cmd === 1) restoreWindow(win);
            else restoreWindow(win);
            return 1;
        },
        MoveWindow(handle, x, y, width, height) {
            const win = resolveWindowHandle(handle);
            if (!win) return 0;
            win.classList.remove('is-maximized', 'is-snapped-left', 'is-snapped-right');
            win.hidden = false;
            win.classList.remove('is-minimized');
            if (Number.isFinite(Number(width))) win.style.width = Math.max(160, Number(width)) + 'px';
            if (Number.isFinite(Number(height))) win.style.height = Math.max(120, Number(height)) + 'px';
            if (Number.isFinite(Number(x))) win.style.left = Number(x) + 'px';
            if (Number.isFinite(Number(y))) win.style.top = Number(y) + 'px';
            focusWindow(win);
            return 1;
        },
        SetWindowPos(handle, insertAfter, x, y, width, height, flags) {
            const win = resolveWindowHandle(handle);
            if (!win) return 0;
            const options = Number(flags) || 0;
            if (!(options & 1)) {
                win.classList.remove('is-maximized', 'is-snapped-left', 'is-snapped-right');
                if (Number.isFinite(Number(width))) win.style.width = Math.max(120, Number(width)) + 'px';
                if (Number.isFinite(Number(height))) win.style.height = Math.max(80, Number(height)) + 'px';
            }
            if (!(options & 2)) {
                if (Number.isFinite(Number(x))) win.style.left = Number(x) + 'px';
                if (Number.isFinite(Number(y))) win.style.top = Number(y) + 'px';
            }
            if (!(options & 4) && Number(insertAfter) === -1) focusWindow(win);
            if (options & 64) restoreWindow(win);
            if (options & 128) minimizeWindow(win);
            return 1;
        },
        GetWindowRect: handle => windowRect(handle === 'desktop' ? null : resolveWindowHandle(handle)),
        GetClientRect(handle) {
            if (handle === 'desktop' || handle == null) return { left: 0, top: 0, right: innerWidth, bottom: innerHeight - 48, width: innerWidth, height: innerHeight - 48 };
            const win = resolveWindowHandle(handle);
            if (!win) return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
            const rect = windowRect(win);
            const title = $('.window-titlebar', win)?.getBoundingClientRect().height || 0;
            return { left: 0, top: 0, right: rect.width, bottom: Math.max(0, rect.height - title), width: rect.width, height: Math.max(0, rect.height - title) };
        },
        GetWindowText(handle) {
            const win = resolveWindowHandle(handle);
            return win ? win.dataset.title || '' : '';
        },
        SetWindowText(handle, title) {
            const win = resolveWindowHandle(handle);
            if (!win) return 0;
            setWindowTitle(win, String(title ?? ''));
            renderTaskbar();
            return 1;
        },
        CloseWindow(handle) {
            const win = resolveWindowHandle(handle);
            if (!win) return 0;
            closeWindow(win);
            return 1;
        },
        GetDesktopWindow: () => 'desktop',
        GetSystemMetrics(index) {
            switch (Number(index)) {
                case 0: return innerWidth;
                case 1: return innerHeight;
                case 16: return innerWidth;
                case 17: return innerHeight - 48;
                case 20: return 12;
                case 47: return 3;
                default: return 0;
            }
        },
        GetCursorPos: () => ({ x: pointerState.x, y: pointerState.y }),
        SetCursorPos(x, y) {
            pointerState.x = Math.round(Number(x) || 0);
            pointerState.y = Math.round(Number(y) || 0);
            if (simulatedCursor && !simulatedCursor.hidden) moveSimulatedCursor(pointerState.x, pointerState.y);
            return 1;
        },
        ShowCursor() {
            const cursor = moveSimulatedCursor(pointerState.x, pointerState.y);
            cursor.hidden = false;
            return 1;
        },
        MoveCursor(x, y) {
            moveSimulatedCursor(x, y);
            return 1;
        },
        HideCursor() {
            if (simulatedCursor) simulatedCursor.hidden = true;
            return 1;
        },
        ShowFakeCursor: () => api.ShowCursor(),
        MoveFakeCursor: (x, y) => api.MoveCursor(x, y),
        HideFakeCursor: () => api.HideCursor(),
        ClickAt(x, y, button = 0) {
            const px = Math.round(Number(x) || 0);
            const py = Math.round(Number(y) || 0);
            const target = document.elementFromPoint(px, py);
            if (!target) return 0;
            const options = { bubbles: true, cancelable: true, clientX: px, clientY: py, button: Number(button) || 0 };
            target.dispatchEvent(new MouseEvent('mousedown', options));
            target.dispatchEvent(new MouseEvent('mouseup', options));
            target.dispatchEvent(new MouseEvent('click', options));
            return 1;
        },
        mouse_event(flags, x, y) {
            const flag = Number(flags) || 0;
            if (flag === 2 || flag === 8 || flag === 4 || flag === 16) {
                return api.ClickAt(pointerState.x + (Number(x) || 0), pointerState.y + (Number(y) || 0), (flag === 8 || flag === 16) ? 2 : 0);
            }
            return 1;
        },
        GetCursorInfo() {
            return { hCursor: 1, ptScreenPos: { x: pointerState.x, y: pointerState.y }, flags: 1 };
        },
        RedrawWindow(handle, rect, region, flags) {
            if (rect && (typeof rect === 'object' || Array.isArray(rect))) {
                const box = Array.isArray(rect)
                    ? { left: rect[0], top: rect[1], right: rect[2], bottom: rect[3] }
                    : {
                        left: rect.left ?? rect.x ?? 0,
                        top: rect.top ?? rect.y ?? 0,
                        right: rect.right ?? ((rect.left ?? rect.x ?? 0) + (rect.width ?? rect.w ?? 0)),
                        bottom: rect.bottom ?? ((rect.top ?? rect.y ?? 0) + (rect.height ?? rect.h ?? 0)),
                    };
                invalidateGdiRect(box);
                return 1;
            }
            // RedrawWindow(NULL, NULL, NULL, ...) invalidates the whole desktop.
            if (handle == null || handle === 0 || handle === '' || handle === 'desktop') {
                gdi.InvalidateRect();
                return 1;
            }
            const win = resolveWindowHandle(handle);
            if (!win) return 0;
            invalidateGdiElement(win);
            return 1;
        },
        BeepEx(waveIndex, duration, frequency = 440) {
            return api.Beep(frequency, duration);
        },
        GetTickCount: () => Math.round(performance.now()),
        Sleep(ms) { return new Promise(resolve => setTimeout(resolve, Math.min(60000, Math.max(0, Number(ms) || 0)))); },
        // Keep this independent of `this`: YDS and the iframe bridge call the
        // function unbound after spreading the API into their own objects.
        sleep(ms) { return new Promise(resolve => setTimeout(resolve, Math.min(60000, Math.max(0, Number(ms) || 0)))); },
        MessageBeep: (type = 0) => {
            const value = Number(type) || 0;
            if (value === 16 || value === 0x10) return api.Beep(180, 200);
            if (value === 32 || value === 0x20) return api.Beep(660, 130);
            if (value === 48 || value === 0x30) return api.Beep(990, 120);
            return api.Beep(880, 90);
        },
        Beep(frequency = 880, duration = 120) {
            try {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (!AudioContextClass) return 0;
                const context = new AudioContextClass();
                const oscillator = context.createOscillator();
                const gain = context.createGain();
                oscillator.type = 'square';
                oscillator.frequency.value = Math.min(5000, Math.max(40, Number(frequency) || 880));
                gain.gain.value = 0.025;
                oscillator.connect(gain);
                gain.connect(context.destination);
                oscillator.start();
                oscillator.stop(context.currentTime + Math.min(1, Math.max(0.02, Number(duration) / 1000)));
                oscillator.addEventListener('ended', () => context.close().catch(() => {}));
                return 1;
            } catch { return 0; }
        },
        Run(target) {
            const value = String(target ?? '');
            if (BUILTIN_APPS[value]) { openApp(value); return 1; }
            if (findExecutable(value)) { launchExecutableByKey(value); return 1; }
            return 0;
        },
        OpenApp: id => api.Run(id),
        OpenFile(drive, path) {
            const item = findFile(String(drive || '').toLowerCase(), String(path || '').replace(/^[\\/]+/, '').replaceAll('\\', '/'));
            if (!item) return 0;
            openFile(item);
            return 1;
        },
        CreateDesktopIcon(label, icon, target) {
            if (label && typeof label === 'object') {
                const options = { ...label };
                if (options.target && !options.app && !options.exeKey && !options.url) {
                    const value = String(options.target);
                    if (BUILTIN_APPS[value]) options.app = value;
                    else if (findExecutable(value)) options.exeKey = value;
                    else if (/^https?:/i.test(value)) options.url = value;
                }
                return createCustomDesktopIcon(options);
            }
            const options = { label, icon: icon || 'app' };
            if (target && typeof target === 'object') {
                Object.assign(options, target);
            } else if (typeof target === 'string' && target) {
                if (BUILTIN_APPS[target]) options.app = target;
                else if (findExecutable(target)) options.exeKey = target;
                else if (/^https?:/i.test(target)) options.url = target;
                else if (target.includes(':')) {
                    const [drive, ...rest] = target.split(':');
                    if (drive === 'c' || drive === 'd') {
                        options.drive = drive;
                        options.path = rest.join(':').replace(/^[\\/]+/, '').replaceAll('\\', '/');
                    }
                }
            }
            return createCustomDesktopIcon(options);
        },
        DeleteDesktopIcon: id => deleteDesktopIcon(id),
        CreateShortcut(drive, path) {
            const item = findFile(String(drive || '').toLowerCase(), String(path || '').replace(/^[\\/]+/, '').replaceAll('\\', '/'));
            if (!item) return 0;
            createDesktopShortcut(item);
            return 1;
        },
        RefreshDesktop() {
            renderStartMenu();
            renderDesktopShortcuts();
            renderCustomDesktopIcons();
            return 1;
        },
        SetTheme(theme) {
            if (!['light', 'dark', 'blue'].includes(String(theme))) return 0;
            setTheme(String(theme));
            return 1;
        },
        SetWallpaper(name) {
            const value = String(name || '');
            if (!WALLPAPERS.includes(value)) return 0;
            state.prefs.wallpaper = value;
            savePreferences();
            applyPreferences();
            return 1;
        },
        InvertScreen(duration = 1200) {
            return screenEffect('effect-invert', Number(duration) || 1200);
        },
        ShakeScreen(duration = 800) {
            return screenEffect('effect-shake', Number(duration) || 800);
        },
        StopAll() {
            state.scriptRunners.forEach(runner => { try { runner.stop(); } catch { /* ignore */ } });
            state.scriptRunners.clear();
            stopBytebeat();
            if (simulatedCursor) simulatedCursor.hidden = true;
            gdi.StopAllEffects();
            gdi.Clear();
            document.body.classList.remove('effect-invert', 'effect-shake');
            showToast('All YDS scripts, audio, and screen effects stopped');
            return 1;
        },
        GetScriptApiVersion: () => 'yds-1.0',
    };
    return api;
}

let cachedDesktopApi = null;
function getDesktopApi() {
    if (!cachedDesktopApi) cachedDesktopApi = createDesktopApi();
    return cachedDesktopApi;
}

const YANDEROS_BRIDGE_SCRIPT = `<script>
(function () {
    if (window.YanderOS) return;
    var pending = new Map();
    var sequence = 0;
    function invoke(method, args) {
        var requestId = 'yds-' + (++sequence) + '-' + Math.random().toString(36).slice(2);
        return new Promise(function (resolve, reject) {
            pending.set(requestId, { resolve: resolve, reject: reject });
            try {
                parent.postMessage({ type: 'yanderos:api', requestId: requestId, method: method, args: args }, '*');
            } catch (error) {
                pending.delete(requestId);
                reject(error);
            }
            setTimeout(function () {
                if (pending.has(requestId)) {
                    pending.delete(requestId);
                    reject(new Error('yanderOS API timeout: ' + method));
                }
            }, 120000);
        });
    }
    window.addEventListener('message', function (event) {
        var data = event.data;
        if (!data || data.type !== 'yanderos:api-result' || !pending.has(data.requestId)) return;
        var request = pending.get(data.requestId);
        pending.delete(data.requestId);
        if (data.error) request.reject(new Error(data.error));
        else request.resolve(data.result);
    });
    var api = new Proxy({}, {
        get: function (_target, name) {
            if (name === 'then' || typeof name !== 'string') return undefined;
            return function () { return invoke(name, Array.prototype.slice.call(arguments)); };
        }
    });
    window.YanderOS = api;
    window.yanderOS = api;
    window.gdi32 = api;
    window.user32 = api;
    window.RGB = function (r, g, b) { return ((b & 255) << 16) | ((g & 255) << 8) | (r & 255); };
    window.RGBA = function (r, g, b, a) { return 'rgba(' + (r & 255) + ',' + (g & 255) + ',' + (b & 255) + ',' + ((a == null ? 255 : a) / 255) + ')'; };
    window.MessageBox = function () { return invoke('MessageBox', Array.prototype.slice.call(arguments)); };
    window.MessageBoxA = window.MessageBox;
    window.MessageBoxW = window.MessageBox;
    window.MsgBox = function () { return invoke('MsgBox', Array.prototype.slice.call(arguments)); };
})();
<\/script>`;

/* ------------------------------------------------------------------ */
/* Desktop interactions                                               */
/* ------------------------------------------------------------------ */

function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'os-toast';
    toast.innerHTML = iconImg('about') + '<span>' + escapeHtml(message) + '</span>';
    desktop.appendChild(toast);
    setTimeout(() => toast.classList.add('toast-out'), 2300);
    setTimeout(() => toast.remove(), 2800);
}

function updateClock() {
    const now = new Date();
    const prefs = state.prefs;
    const timeOptions = { hour: '2-digit', minute: '2-digit' };
    if (prefs.clock24) timeOptions.hour12 = false;
    if (prefs.showSeconds) timeOptions.second = '2-digit';
    $('#clock-time').textContent = now.toLocaleTimeString(preferenceLocale(), timeOptions);
    let dateText;
    if (prefs.dateFormat === 'iso') {
        dateText = now.toISOString().slice(0, 10);
    } else if (prefs.dateFormat === 'long') {
        dateText = now.toLocaleDateString(preferenceLocale(), { month: 'long', day: 'numeric', year: 'numeric' });
    } else {
        dateText = now.toLocaleDateString(preferenceLocale(), { month: 'numeric', day: 'numeric', year: 'numeric' });
    }
    $('#clock-date').textContent = dateText;
}

function refreshDesktop() {
    showToast('Desktop refreshed');
    renderStartMenu();
}

function showDesktopMenu(x, y) {
    const menu = $('#context-menu');
    const hasClipboard = Boolean(state.clipboard?.items?.length);
    menu.innerHTML = `
        <button data-context="refresh">↻&nbsp; Refresh</button>
        <button data-context="view">▦&nbsp; View</button>
        <button data-context="personalize">◐&nbsp; Personalize</button>
        <hr>
        ${hasClipboard ? '<button data-context="paste">📋&nbsp; Paste to D:\\Uploads</button>' : ''}
        <button data-context="upload">↑&nbsp; Upload files…</button>
        <button data-context="install">⊕&nbsp; Install .ydr package…</button>
        <hr>
        <button data-context="terminal">›_&nbsp; Open Command Prompt</button>
        <button data-context="settings">⚙&nbsp; Display settings</button>
        <button data-context="about">ⓘ&nbsp; About yanderOS 10</button>`;
    menu.hidden = false;
    menu.style.left = Math.min(x, innerWidth - 216) + 'px';
    menu.style.top = Math.min(y, innerHeight - (hasClipboard ? 370 : 340)) + 'px';
}

document.addEventListener('click', event => {
    const exe = event.target.closest('[data-exe]');
    if (exe) {
        closeFlyouts();
        launchExecutableByKey(exe.dataset.exe);
        return;
    }
    const launcher = event.target.closest('[data-launch]');
    if (launcher) {
        openApp(launcher.dataset.launch);
        return;
    }
    const searchFile = event.target.closest('[data-search-drive][data-search-path]');
    if (searchFile) {
        closeFlyouts();
        const item = findFile(searchFile.dataset.searchDrive, searchFile.dataset.searchPath);
        if (item) openFile(item);
    }
});

$('#start-button').addEventListener('click', () => toggleFlyout('start-menu'));
$('#search-button').addEventListener('click', () => toggleFlyout('search-panel'));
$('#task-view').addEventListener('click', () => {
    const visible = [...state.windows.values()].filter(win => !win.hidden);
    if (!visible.length) return showToast('No open windows');
    showToast(visible.length + (visible.length === 1 ? ' window is open' : ' windows are open'));
});
$('#tray-expand').addEventListener('click', () => toggleFlyout('quick-panel'));
$('#notifications-button').addEventListener('click', () => toggleFlyout('quick-panel'));
$('#quick-settings').addEventListener('click', () => { closeFlyouts(); openApp('settings'); });
$('#rail-settings').addEventListener('click', () => { closeFlyouts(); openApp('settings'); });
$('#start-settings-shortcut').addEventListener('click', () => { closeFlyouts(); openApp('settings'); });
$('#rail-power').addEventListener('click', () => showToast('Power options are simulated. Close the tab to shut down yanderOS 10.'));
$$('[data-toggle]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.toggle;
    if (key === 'wifi') {
        state.prefs.wifi = !state.prefs.wifi;
        if (state.prefs.wifi) state.prefs.airplaneMode = false;
    }
    else if (key === 'bluetooth') state.prefs.bluetooth = !state.prefs.bluetooth;
    else if (key === 'airplane') {
        state.prefs.airplaneMode = !state.prefs.airplaneMode;
        if (state.prefs.airplaneMode) state.prefs.wifi = false;
    } else if (key === 'battery') {
        state.prefs.powerMode = state.prefs.powerMode === 'saver' ? 'balanced' : 'saver';
    } else {
        button.classList.toggle('active');
        return;
    }
    savePreferences();
    applyPreferences();
    refreshOpenSettings();
}));
$$('.quick-slider input').forEach((input, index) => input.addEventListener('input', () => {
    const value = Number(input.value);
    if (index === 0) state.prefs.brightness = value;
    else if (index === 1) state.prefs.volume = value;
    else return;
    if (index === 1) state.prefs.muted = false;
    savePreferences();
    applyPreferences();
    refreshOpenSettings();
}));

$('#context-menu').addEventListener('click', event => {
    const action = event.target.closest('[data-context]')?.dataset.context;
    $('#context-menu').hidden = true;
    if (action === 'refresh') refreshDesktop();
    if (action === 'view') showToast('Icons are arranged automatically');
    if (action === 'personalize') openApp('settings', { page: 'personalize' });
    if (action === 'paste') void pasteClipboard('d', 'Uploads');
    if (action === 'upload') $('#upload-input')?.click();
    if (action === 'install') $('#package-input')?.click();
    if (action === 'terminal') openApp('terminal');
    if (action === 'settings') openApp('settings', { page: 'system' });
    if (action === 'about') openApp('about');
});

/* Uploads / package install / backup inputs */
$('#upload-input').addEventListener('change', async event => {
    const input = event.currentTarget;
    const files = [...(input.files || [])];
    input.value = '';
    if (files.length) {
        await uploadFiles(files);
        refreshStorageViews();
    }
});
$('#package-input').addEventListener('change', async event => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (file) await installYdrFromBlob(file);
});
$('#backup-input').addEventListener('change', async event => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (file) await importBackupFile(file);
});

/* Right-click menus for start-menu apps, desktop icons and taskbar buttons */
$('#start-menu').addEventListener('contextmenu', event => {
    const item = event.target.closest('[data-exe], [data-launch]');
    if (!item) return;
    event.preventDefault();
    event.stopPropagation();
    if (item.dataset.exe) showAppContext(event.clientX, event.clientY, 'exe', item.dataset.exe);
    else showAppContext(event.clientX, event.clientY, 'builtin', item.dataset.launch);
});

$$('.desktop-icon').forEach(icon => icon.addEventListener('contextmenu', event => {
    if (!icon.dataset.launch) return;
    event.preventDefault();
    event.stopPropagation();
    showAppContext(event.clientX, event.clientY, 'builtin', icon.dataset.launch);
}));

desktop.addEventListener('dragover', event => {
    if (!event.dataTransfer?.types?.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
});
desktop.addEventListener('drop', async event => {
    const files = [...(event.dataTransfer?.files || [])];
    if (!files.length) return;
    event.preventDefault();
    const packages = files.filter(file => /\.(ydr|zip)$/i.test(file.name));
    const uploads = files.filter(file => !/\.(ydr|zip)$/i.test(file.name));
    for (const file of packages) await installYdrFromBlob(file);
    if (uploads.length) {
        await uploadFiles(uploads);
        refreshStorageViews();
    }
});

desktop.addEventListener('contextmenu', event => {
    if (event.target.closest('.os-window, .taskbar, .flyout, .desktop-icon')) return;
    event.preventDefault();
    showDesktopMenu(event.clientX, event.clientY);
});

document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.context-menu')) $('#context-menu').hidden = true;
    if (!event.target.closest('.flyout, #start-button, #search-button, #tray-expand, #notifications-button')) closeFlyouts();
});

// Selecting a desktop icon repaints that icon's cell, so a screen-DC drawing
// underneath it is erased only there. Capture phase runs before the icon opens.
desktop.addEventListener('pointerdown', event => {
    const icon = event.target.closest('.desktop-icon');
    if (icon) invalidateGdiElement(icon, 2);
}, true);
desktop.addEventListener('focusin', event => {
    const icon = event.target.closest('.desktop-icon');
    if (icon) invalidateGdiElement(icon, 2);
});

$('#start-search-input').addEventListener('input', event => filterStartApps(event.target.value));
$('#global-search').addEventListener('input', event => renderSearchResults(event.target.value));
$('#global-search').addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        const first = $('.search-result', $('#search-results'));
        if (first) first.click();
    }
});

window.addEventListener('message', async event => {
    const data = event.data;
    if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;

    if (data.type === 'yanderos:browser-open' && data.url) {
        openBrowser(null, { url: data.url });
        return;
    }

    if (data.type === 'yanderos:read-file') {
        const item = data.drive && data.path ? findFile(data.drive, data.path) : findFileFromUrl(data.url);
        if (!item) {
            event.source?.postMessage({ type: 'yanderos:file-error', requestId: data.requestId, message: 'File not found' }, '*');
            return;
        }
        const payload = await getFilePayload(item);
        event.source?.postMessage({ type: 'yanderos:file-content', requestId: data.requestId, file: payload }, '*');
    }
    if (data.type === 'yanderos:open') {
        const item = data.drive && data.path ? findFile(data.drive, data.path) : findFileFromUrl(data.url);
        if (item) openFile(item);
    }
    if (data.type === 'yanderos:notify') {
        showToast(String(data.message || 'Notification from application'));
    }
    if (data.type === 'yanderos:api') {
        const frames = $$('iframe.app-frame');
        if (!frames.some(frame => frame.contentWindow === event.source)) return;
        const method = String(data.method || '');
        const api = getDesktopApi();
        const reply = payload => event.source?.postMessage({ type: 'yanderos:api-result', requestId: data.requestId, ...payload }, '*');
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(method) || typeof api[method] !== 'function'
            || method.startsWith('_') || method === 'destroy' || method === 'getCanvas') {
            reply({ error: 'Unknown or forbidden API method: ' + method });
            return;
        }
        try {
            const args = Array.isArray(data.args) ? data.args : [];
            let result = await api[method](...args);
            if (result && typeof result.then === 'function') result = await result;
            if (typeof result === 'function' || typeof result === 'symbol') result = null;
            reply({ result: result ?? null });
        } catch (error) {
            reply({ error: error?.message || String(error) });
        }
    }
});

function findFileFromUrl(url) {
    if (!url) return null;
    return flattenManifest().find(item => fileUrl(item) === url || url.endsWith('/' + item.url)) || null;
}

document.addEventListener('keydown', event => {
    if (event.ctrlKey && event.shiftKey && event.key === 'Escape') {
        event.preventDefault();
        getDesktopApi().StopAll();
        return;
    }
    if (event.key === 'Escape') {
        closeFlyouts();
        $('#context-menu').hidden = true;
    }
    if (event.altKey && event.key === 'F4' && state.activeWindow) {
        event.preventDefault();
        closeWindow(state.activeWindow);
    }
    if (event.key === 'F5' && !event.target.matches('input,textarea')) {
        event.preventDefault();
        refreshDesktop();
    }
    if (event.key === 'Tab' && event.altKey) {
        const visible = [...state.windows.values()].filter(win => !win.hidden);
        if (visible.length > 1) {
            event.preventDefault();
            const next = visible[(visible.indexOf(state.activeWindow) + 1) % visible.length];
            focusWindow(next);
        }
    }
});

window.addEventListener('resize', () => {
    $$('.os-window.is-maximized').forEach(win => { win.style.width = ''; win.style.height = ''; });
});

restoreTheme();
applyPreferences();
const desktopApi = getDesktopApi();
window.yanderOS = desktopApi;
window.gdi32 = desktopApi;
window.user32 = desktopApi;
window.MsgBox = (...args) => desktopApi.MsgBox(...args);
kazusaController = initKazusa({
    api: desktopApi,
    makeWindow,
    closeWindow,
    showToast,
    showMessageBox,
    reset: () => performFactoryReset(),
    removeStateFile: id => removeFile(id),
});
window.yanderOSReady = true;
kazusaController.boot();
updateClock();
setInterval(updateClock, 15000);
setTheme(document.body.dataset.theme || 'light');
renderStartMenu();
renderPinned();
renderCustomDesktopIcons();
getDriveManifest();
setTimeout(() => {
    $('#boot-screen').classList.add('boot-done');
    document.body.classList.remove('os-booting');
    setTimeout(() => $('#boot-screen')?.remove(), 600);
}, 900);
