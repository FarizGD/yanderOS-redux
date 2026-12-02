/* =========================================================================
   Galeri Sekolah OS — desktop environment
   ========================================================================= */

const DATA = JSON.parse(document.getElementById('app-data').textContent);
const APPS = DATA.apps;
const PHOTOS = DATA.photos;
const CATEGORIES = DATA.categories;
const SCHOOL = DATA.school;
const TEXTS = DATA.texts;
const PHOTO_BY_ID = new Map(PHOTOS.map((photo) => [photo.id, photo]));
const PHOTO_BY_FILE = new Map(PHOTOS.map((photo) => [photo.file, photo]));
const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((category) => [category.slug, category]));

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[char]));

const isVideo = (media) => media?.type === 'video';

const formatDuration = (seconds) => {
    if (! Number.isFinite(seconds) || seconds <= 0) return '';
    const total = Math.round(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const isCoarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches;

/* ------------------------------ storage ------------------------------ */

const store = {
    get(key, fallback = null) {
        try {
            const raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (error) {
            return fallback;
        }
    },
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            /* storage might be unavailable */
        }
    },
    remove(key) {
        try {
            localStorage.removeItem(key);
        } catch (error) {
            /* ignore */
        }
    },
};

/* ------------------------------ settings ------------------------------ */

const SETTINGS_KEY = 'gso:settings:v1';
const DEFAULT_SETTINGS = {
    wallpaper: 'dusk',
    accent: 'pink',
    scanlines: true,
    glow: true,
    sound: true,
};

let settings = { ...DEFAULT_SETTINGS, ...store.get(SETTINGS_KEY, {}) };

function applySettings(persist = false) {
    document.body.dataset.wallpaper = settings.wallpaper;
    document.body.dataset.accent = settings.accent;
    document.body.classList.toggle('no-scanlines', !settings.scanlines);
    document.body.classList.toggle('no-glow', !settings.glow);

    $$('#wallpaper-swatches .swatch').forEach((button) => {
        button.classList.toggle('is-on', button.dataset.wallpaper === settings.wallpaper);
    });
    $$('#accent-swatches .accent-dot').forEach((button) => {
        button.classList.toggle('is-on', button.dataset.accent === settings.accent);
    });

    const scanlines = $('#toggle-scanlines');
    const glow = $('#toggle-glow');
    const sound = $('#toggle-sound');
    if (scanlines) scanlines.checked = settings.scanlines;
    if (glow) glow.checked = settings.glow;
    if (sound) sound.checked = settings.sound;

    if (persist) store.set(SETTINGS_KEY, settings);
}

/* ------------------------------ sound ------------------------------ */

let audioContext = null;

function blip(frequency = 540, duration = 0.055, type = 'sine', volume = 0.035) {
    if (!settings.sound) return;
    try {
        audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') audioContext.resume();
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        gain.gain.setValueAtTime(volume, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
        /* ignore */
    }
}

/* =========================================================================
   Toast + dialogs + context menu
   ========================================================================= */

function toast(title, message = '', timeout = 3400) {
    const stack = $('#toast-stack');
    if (!stack) return;
    const node = document.createElement('div');
    node.className = 'toast';
    node.innerHTML = `<strong>${escapeHtml(title)}</strong>${message ? `<span>${escapeHtml(message)}</span>` : ''}`;
    stack.appendChild(node);
    window.setTimeout(() => {
        node.classList.add('leaving');
        window.setTimeout(() => node.remove(), 240);
    }, timeout);
}

let openDialogNode = null;

function closeDialog() {
    if (openDialogNode) {
        openDialogNode.remove();
        openDialogNode = null;
    }
}

function showDialog({ title, icon = APPS.gallery.icon_url, body = '', actions = [{ label: 'OK' }] }) {
    closeDialog();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
        <div class="dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
            <div class="dialog-titlebar">
                <img src="${escapeHtml(icon)}" alt="">
                <span>${escapeHtml(title)}</span>
            </div>
            <div class="dialog-body">${body}</div>
            <div class="dialog-footer"></div>
        </div>`;

    const footer = $('.dialog-footer', backdrop);
    actions.forEach((action) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `btn ${action.primary ? 'btn-primary' : 'btn-soft'}`;
        button.textContent = action.label;
        button.addEventListener('click', () => {
            if (typeof action.onClick === 'function') action.onClick();
            closeDialog();
        });
        footer.appendChild(button);
    });

    backdrop.addEventListener('pointerdown', (event) => {
        if (event.target === backdrop) closeDialog();
    });

    $('#modal-root').appendChild(backdrop);
    openDialogNode = backdrop;
    const first = $('.dialog-footer .btn', backdrop);
    if (first) first.focus({ preventScroll: true });
}

function showProperties(target) {
    const rows = [];
    let title = 'Properti';
    let thumb = '';

    if (target.kind === 'photo') {
        const photo = target.photo;
        title = 'Properti foto';
        thumb = isVideo(photo)
            ? `<video class="dialog-thumb" src="${escapeHtml(photo.src)}" poster="${escapeHtml(photo.poster || '')}" muted playsinline preload="metadata"></video>`
            : `<img class="dialog-thumb" src="${escapeHtml(photo.src)}" alt="">`;
        rows.push(['Nama', photo.title]);
        rows.push(['Jenis', isVideo(photo) ? 'Video' : 'Gambar']);
        rows.push(['Lokasi', `Galeri Sekolah \\ ${CATEGORY_BY_SLUG.get(photo.category)?.label ?? '—'}`]);
        rows.push(['Ukuran', photo.size]);
        if (isVideo(photo) && photo.duration) rows.push(['Durasi', photo.duration]);
        rows.push(['Dimensi', photo.dimensions]);
        rows.push(['Tanggal', photo.date]);
    } else if (target.kind === 'folder') {
        const category = target.category;
        title = 'Properti folder';
        rows.push(['Nama', category.label]);
        rows.push(['Jenis', 'Folder berkas']);
        rows.push(['Lokasi', 'Galeri Sekolah']);
        rows.push(['Isi', `${category.count} foto`]);
        rows.push(['Keterangan', category.desc]);
    } else if (target.kind === 'text') {
        title = 'Properti dokumen';
        rows.push(['Nama', target.name]);
        rows.push(['Jenis', 'Dokumen teks']);
        rows.push(['Lokasi', 'Galeri Sekolah']);
        rows.push(['Ukuran', `${target.text.length} byte`]);
    } else {
        const app = target.app;
        title = 'Properti aplikasi';
        rows.push(['Nama', app.title]);
        rows.push(['Jenis', 'Aplikasi desktop']);
        rows.push(['Versi', '1.0']);
        rows.push(['Penerbit', 'Galeri Sekolah OS']);
    }

    const body = `${thumb}<dl>${rows
        .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`)
        .join('')}</dl>`;

    showDialog({ title, body, actions: [{ label: 'Tutup', primary: true }] });
}

let openContextNode = null;

function closeContextMenu() {
    if (openContextNode) {
        openContextNode.remove();
        openContextNode = null;
    }
}

function openContextMenu(x, y, items) {
    closeContextMenu();
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.setAttribute('role', 'menu');

    items.forEach((item) => {
        if (item === '-' || item.separator) {
            const separator = document.createElement('div');
            separator.className = 'ctx-sep';
            menu.appendChild(separator);
            return;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `ctx-item${item.disabled ? ' disabled' : ''}`;
        button.innerHTML = `<span class="ctx-glyph">${escapeHtml(item.glyph || '')}</span><span>${escapeHtml(item.label)}</span>`;
        button.addEventListener('click', () => {
            closeContextMenu();
            if (typeof item.action === 'function') item.action();
        });
        menu.appendChild(button);
    });

    document.body.appendChild(menu);
    const rect = menu.getBoundingClientRect();
    menu.style.left = `${clamp(x, 6, window.innerWidth - rect.width - 6)}px`;
    menu.style.top = `${clamp(y, 6, window.innerHeight - rect.height - 6)}px`;
    openContextNode = menu;
}

/* =========================================================================
   Window manager
   ========================================================================= */

const desktop = $('#desktop');
const windowsLayer = $('#windows');
const taskbarApps = $('#taskbar-apps');
const winEls = new Map();
const taskButtons = new Map();
const openedOnce = new Set();
let openCounter = 0;
let zCounter = 20;
let activeWindow = null;

function focusWindow(win, silent = false) {
    if (!win || win.hidden) return;
    $$('.window', windowsLayer).forEach((other) => {
        if (other !== win) other.classList.remove('active');
    });
    win.classList.add('active');
    win.style.zIndex = String(++zCounter);
    activeWindow = win;
    if (!silent) syncTaskbar();
}

function defaultWindowRect(win) {
    const vw = windowsLayer.clientWidth;
    const vh = windowsLayer.clientHeight;
    const width = Math.min(Number(win.dataset.w) || 800, Math.max(320, vw - 28));
    const height = Math.min(Number(win.dataset.h) || 520, Math.max(220, vh - 28));
    const offset = (openCounter % 5) * 26;
    const left = clamp(Math.round((vw - width) / 2) + offset - 52, 8, Math.max(8, vw - width - 8));
    const top = clamp(Math.round((vh - height) / 2) - 18 + offset, 8, Math.max(8, vh - height - 8));
    return { left, top, width, height };
}

function placeWindow(win) {
    const rect = defaultWindowRect(win);
    win.style.left = `${rect.left}px`;
    win.style.top = `${rect.top}px`;
    win.style.width = `${rect.width}px`;
    win.style.height = `${rect.height}px`;
}

function isMaximized(win) {
    return win.classList.contains('maximized');
}

function maximizeWindow(win) {
    if (isMaximized(win)) return;
    win._restoreRect = {
        left: win.style.left,
        top: win.style.top,
        width: win.style.width,
        height: win.style.height,
    };
    win.classList.add('maximized');
}

function restoreWindow(win) {
    if (!isMaximized(win)) return;
    win.classList.remove('maximized');
    const rect = win._restoreRect;
    if (rect) {
        win.style.left = rect.left;
        win.style.top = rect.top;
        win.style.width = rect.width;
        win.style.height = rect.height;
    }
}

function toggleMaximize(win) {
    if (isMaximized(win)) restoreWindow(win);
    else maximizeWindow(win);
    blip(isMaximized(win) ? 620 : 440, 0.04);
}

function ensureTaskButton(appId) {
    if (taskButtons.has(appId)) return taskButtons.get(appId);
    const app = APPS[appId];
    if (!app) return null;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'task-button';
    button.dataset.app = appId;
    button.title = app.title;
    button.innerHTML = `<img src="${escapeHtml(app.icon_url)}" alt=""><span>${escapeHtml(app.title)}</span>`;
    button.addEventListener('click', () => {
        const win = winEls.get(appId);
        if (!win) return;
        if (!win.hidden && !win.classList.contains('minimized') && win.classList.contains('active')) {
            minimizeWindow(win);
        } else {
            openApp(appId);
        }
    });
    taskbarApps.appendChild(button);
    taskButtons.set(appId, button);
    return button;
}

function syncTaskbar() {
    Array.from(taskButtons.entries()).forEach(([appId, button]) => {
        const win = winEls.get(appId);
        if (!win || win.hidden) {
            button.remove();
            taskButtons.delete(appId);
            return;
        }
        button.classList.toggle('is-active', win.classList.contains('active') && !win.classList.contains('minimized'));
        button.classList.toggle('is-minimized', win.classList.contains('minimized'));
    });
}

function minimizeWindow(win) {
    win.classList.remove('active');
    win.classList.add('minimized');
    activeWindow = null;
    syncTaskbar();
    blip(360, 0.04);
}

function closeWindow(win) {
    if (win.dataset.app === 'viewer') $('#viewer-video')?.pause();
    win.hidden = true;
    win.classList.remove('active', 'minimized');
    if (activeWindow === win) activeWindow = null;
    syncTaskbar();
    blip(300, 0.05, 'triangle');
}

function openApp(appId) {
    const win = winEls.get(appId);
    if (!win) return;

    closeStartMenu();
    closeContextMenu();
    closeDialog();

    if (win.hidden) {
        if (!openedOnce.has(appId) || !win.style.left) {
            placeWindow(win);
            openedOnce.add(appId);
            openCounter += 1;
        }
        win.hidden = false;
    }
    win.classList.remove('minimized');
    ensureTaskButton(appId);

    if (window.innerWidth < 760 && !isMaximized(win)) {
        maximizeWindow(win);
    }

    focusWindow(win);
    blip(560, 0.05);
}

function setupWindow(win) {
    const appId = win.dataset.app;
    winEls.set(appId, win);

    win.addEventListener('pointerdown', () => focusWindow(win, false));

    $$('.win-btn', win).forEach((button) => {
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            const action = button.dataset.win;
            if (action === 'minimize') minimizeWindow(win);
            if (action === 'maximize') toggleMaximize(win);
            if (action === 'close') closeWindow(win);
        });
    });

    const titlebar = $('.window-titlebar', win);
    titlebar.addEventListener('dblclick', (event) => {
        if (event.target.closest('.window-controls')) return;
        toggleMaximize(win);
    });

    makeDraggable(win, titlebar);
    makeResizable(win);
}

function makeDraggable(win, handle) {
    handle.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        if (event.target.closest('.window-controls')) return;
        if (isMaximized(win)) return;

        focusWindow(win);

        const layerRect = windowsLayer.getBoundingClientRect();
        const rect = win.getBoundingClientRect();
        const startX = event.clientX;
        const startY = event.clientY;
        const startLeft = rect.left - layerRect.left;
        const startTop = rect.top - layerRect.top;
        let snapZone = null;
        let moved = false;

        win.style.left = `${startLeft}px`;
        win.style.top = `${startTop}px`;

        handle.setPointerCapture(event.pointerId);
        event.preventDefault();

        const onMove = (moveEvent) => {
            const dx = moveEvent.clientX - startX;
            const dy = moveEvent.clientY - startY;
            if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;

            const width = win.offsetWidth;
            const height = win.offsetHeight;
            const maxLeft = Math.max(0, layerRect.width - width);
            const maxTop = Math.max(0, layerRect.height - height);
            win.style.left = `${clamp(startLeft + dx, 0, maxLeft)}px`;
            win.style.top = `${clamp(startTop + dy, 0, maxTop)}px`;

            const localX = moveEvent.clientX - layerRect.left;
            const localY = moveEvent.clientY - layerRect.top;
            snapZone = null;
            if (localY <= 10) snapZone = 'top';
            else if (localX <= 10) snapZone = 'left';
            else if (localX >= layerRect.width - 10) snapZone = 'right';

            const preview = $('#snap-preview');
            if (snapZone) {
                const half = Math.round(layerRect.width / 2);
                preview.hidden = false;
                preview.style.left = `${snapZone === 'right' ? half : 0}px`;
                preview.style.top = '0px';
                preview.style.width = `${snapZone === 'top' ? layerRect.width : half}px`;
                preview.style.height = `${layerRect.height}px`;
            } else {
                preview.hidden = true;
            }
        };

        const onUp = () => {
            handle.removeEventListener('pointermove', onMove);
            handle.removeEventListener('pointerup', onUp);
            handle.removeEventListener('pointercancel', onUp);
            $('#snap-preview').hidden = true;

            if (!moved) return;

            if (snapZone === 'top') {
                maximizeWindow(win);
            } else if (snapZone === 'left' || snapZone === 'right') {
                const half = Math.round(layerRect.width / 2);
                win.style.left = `${snapZone === 'right' ? half : 0}px`;
                win.style.top = '0px';
                win.style.width = `${half}px`;
                win.style.height = `${layerRect.height}px`;
            }
        };

        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
    });
}

function makeResizable(win) {
    const minWidth = 300;
    const minHeight = 190;

    $$('[data-resize]', win).forEach((handle) => {
        handle.addEventListener('pointerdown', (event) => {
            if (event.button !== 0 || isMaximized(win)) return;
            event.preventDefault();
            event.stopPropagation();
            focusWindow(win);

            const direction = handle.dataset.resize;
            const layerRect = windowsLayer.getBoundingClientRect();
            const rect = win.getBoundingClientRect();
            const startX = event.clientX;
            const startY = event.clientY;
            const startLeft = rect.left - layerRect.left;
            const startTop = rect.top - layerRect.top;
            const startWidth = rect.width;
            const startHeight = rect.height;

            win.style.left = `${startLeft}px`;
            win.style.top = `${startTop}px`;
            win.style.width = `${startWidth}px`;
            win.style.height = `${startHeight}px`;

            handle.setPointerCapture(event.pointerId);

            const onMove = (moveEvent) => {
                const dx = moveEvent.clientX - startX;
                const dy = moveEvent.clientY - startY;
                let left = startLeft;
                let top = startTop;
                let width = startWidth;
                let height = startHeight;

                if (direction.includes('e')) width = clamp(startWidth + dx, minWidth, layerRect.width - startLeft);
                if (direction.includes('s')) height = clamp(startHeight + dy, minHeight, layerRect.height - startTop);
                if (direction.includes('w')) {
                    const newWidth = clamp(startWidth - dx, minWidth, startLeft + startWidth);
                    left = startLeft + (startWidth - newWidth);
                    width = newWidth;
                }
                if (direction.includes('n')) {
                    const newHeight = clamp(startHeight - dy, minHeight, startTop + startHeight);
                    top = startTop + (startHeight - newHeight);
                    height = newHeight;
                }

                win.style.left = `${left}px`;
                win.style.top = `${top}px`;
                win.style.width = `${width}px`;
                win.style.height = `${height}px`;
            };

            const onUp = () => {
                handle.removeEventListener('pointermove', onMove);
                handle.removeEventListener('pointerup', onUp);
                handle.removeEventListener('pointercancel', onUp);
            };

            handle.addEventListener('pointermove', onMove);
            handle.addEventListener('pointerup', onUp);
            handle.addEventListener('pointercancel', onUp);
        });
    });
}

/* =========================================================================
   Desktop icons + marquee
   ========================================================================= */

function clearIconSelection() {
    $$('.desk-icon.selected').forEach((icon) => icon.classList.remove('selected'));
}

function selectIcon(icon, additive = false) {
    if (!additive) clearIconSelection();
    icon.classList.add('selected');
}

function setupDesktopIcons() {
    $$('.desk-icon').forEach((icon) => {
        icon.addEventListener('click', (event) => {
            event.stopPropagation();
            selectIcon(icon, event.ctrlKey || event.metaKey);
            if (isCoarsePointer) openApp(icon.dataset.open);
        });

        icon.addEventListener('dblclick', (event) => {
            event.stopPropagation();
            openApp(icon.dataset.open);
        });

        icon.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openApp(icon.dataset.open);
            }
        });

        icon.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            event.stopPropagation();
            selectIcon(icon);
            const appId = icon.dataset.open;
            openContextMenu(event.clientX, event.clientY, [
                { label: 'Buka', glyph: '▸', action: () => openApp(appId) },
                '-',
                { label: 'Properti', glyph: 'i', action: () => showProperties({ kind: 'app', app: APPS[appId] }) },
            ]);
        });
    });

    desktop.addEventListener('click', (event) => {
        if (event.target.closest('.window, .taskbar, .start-menu, .desk-icon, .context-menu, .modal-backdrop, .toast')) {
            return;
        }
        clearIconSelection();
    });

    desktop.addEventListener('contextmenu', (event) => {
        if (event.target.closest('.window, .taskbar, .start-menu, .context-menu, .modal-backdrop, .desk-icon')) {
            return;
        }
        event.preventDefault();
        clearIconSelection();
        openContextMenu(event.clientX, event.clientY, [
            {
                label: 'Segarkan',
                glyph: '↻',
                action: () => {
                    tickClock();
                    blip(700, 0.04);
                    toast('Desktop disegarkan', 'Semua ikon sudah paling rapi.');
                },
            },
            {
                label: 'Ganti wallpaper…',
                glyph: '▣',
                action: () => openApp('settings'),
            },
            '-',
            { label: 'Tentang sistem', glyph: 'i', action: () => openApp('about') },
            {
                label: 'Properti desktop',
                glyph: '≡',
                action: () => showProperties({ kind: 'app', app: { title: 'Desktop Galeri Sekolah', icon_url: APPS.gallery.icon_url } }),
            },
        ]);
    });

    const marquee = $('#marquee');
    let marqueeStart = null;

    desktop.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        if (event.target.closest('.window, .taskbar, .start-menu, .desk-icon, .context-menu, .modal-backdrop, .toast')) {
            return;
        }
        const layerRect = desktop.getBoundingClientRect();
        marqueeStart = {
            x: event.clientX - layerRect.left,
            y: event.clientY - layerRect.top,
        };
        if (!event.shiftKey) clearIconSelection();
        marquee.hidden = true;
        desktop.setPointerCapture(event.pointerId);

        const onMove = (moveEvent) => {
            if (!marqueeStart) return;
            const x = moveEvent.clientX - layerRect.left;
            const y = moveEvent.clientY - layerRect.top;
            const left = Math.min(x, marqueeStart.x);
            const top = Math.min(y, marqueeStart.y);
            const width = Math.abs(x - marqueeStart.x);
            const height = Math.abs(y - marqueeStart.y);
            if (width < 4 && height < 4) return;

            marquee.hidden = false;
            marquee.style.left = `${left}px`;
            marquee.style.top = `${top}px`;
            marquee.style.width = `${width}px`;
            marquee.style.height = `${height}px`;

            $$('.desk-icon').forEach((icon) => {
                const rect = icon.getBoundingClientRect();
                const iconLeft = rect.left - layerRect.left;
                const iconTop = rect.top - layerRect.top;
                const intersects =
                    iconLeft < left + width &&
                    iconLeft + rect.width > left &&
                    iconTop < top + height &&
                    iconTop + rect.height > top;
                icon.classList.toggle('selected', intersects);
            });
        };

        const onUp = () => {
            marqueeStart = null;
            marquee.hidden = true;
            desktop.removeEventListener('pointermove', onMove);
            desktop.removeEventListener('pointerup', onUp);
            desktop.removeEventListener('pointercancel', onUp);
        };

        desktop.addEventListener('pointermove', onMove);
        desktop.addEventListener('pointerup', onUp);
        desktop.addEventListener('pointercancel', onUp);
    });
}

/* =========================================================================
   Explorer
   ========================================================================= */

const explorerState = {
    path: null,
    view: 'grid',
    query: '',
    selected: null,
    history: [null],
    historyIndex: 0,
};

const explorer = {
    items: $('#explorer-items'),
    empty: $('#explorer-empty'),
    crumbs: $('#explorer-crumbs'),
    address: $('#address-path'),
    count: $('#explorer-count'),
    selectedLabel: $('#explorer-selected'),
    details: $('#explorer-details'),
    search: $('#explorer-search'),
};

function setExplorerPath(slug, { push = true, keepQuery = false } = {}) {
    if (slug && !CATEGORY_BY_SLUG.has(slug)) slug = null;
    explorerState.path = slug;
    explorerState.selected = null;
    if (!keepQuery) {
        explorerState.query = '';
        if (explorer.search) explorer.search.value = '';
    }

    if (push) {
        explorerState.history = explorerState.history.slice(0, explorerState.historyIndex + 1);
        explorerState.history.push(slug);
        explorerState.historyIndex = explorerState.history.length - 1;
    }

    renderExplorer();
}

function currentFolderName() {
    return explorerState.path ? CATEGORY_BY_SLUG.get(explorerState.path)?.label ?? 'Galeri Sekolah' : 'Galeri Sekolah';
}

function rootItems() {
    const folders = CATEGORIES.map((category) => ({ kind: 'folder', category }));
    const files = [
        { kind: 'text', key: 'readme', name: 'Baca Saya.txt', text: TEXTS.readme },
        { kind: 'text', key: 'about', name: 'Tentang Sekolah.txt', text: TEXTS.about },
    ];
    return [...folders, ...files];
}

function folderItems() {
    return PHOTOS.filter((photo) => photo.category === explorerState.path).map((photo) => ({ kind: 'photo', photo }));
}

function visibleItems() {
    const items = explorerState.path ? folderItems() : rootItems();
    if (!explorerState.query) return items;
    const query = explorerState.query.toLowerCase();
    return items.filter((item) => {
        const name = item.kind === 'photo' ? item.photo.title : item.kind === 'folder' ? item.category.label : item.name;
        return name.toLowerCase().includes(query);
    });
}

function makeCrumb(label, action, current = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (current) button.classList.add('crumb-current');
    if (action) button.addEventListener('click', action);
    return button;
}

function buildBreadcrumbs(container, isAddress) {
    container.innerHTML = '';
    container.appendChild(makeCrumb('Galeri Sekolah', explorerState.path ? () => setExplorerPath(null) : null, !explorerState.path));
    if (explorerState.path) {
        const separator = document.createElement('span');
        separator.className = 'crumb-sep';
        separator.textContent = isAddress ? '›' : '/';
        container.appendChild(separator);
        container.appendChild(makeCrumb(currentFolderName(), null, true));
    }
}

function fileIconFor(item) {
    if (item.kind === 'photo') return item.photo.src;
    if (item.kind === 'folder') return APPS.gallery.icon_url;
    return '/icons/text.svg';
}

function showDetails(item) {
    if (!explorer.details) return;
    if (!item) {
        explorer.details.innerHTML = '<div class="details-placeholder"><span class="details-heart">❤</span><p>Pilih sebuah item untuk melihat detailnya.</p></div>';
        return;
    }

    if (item.kind === 'photo') {
        const photo = item.photo;
        const category = CATEGORY_BY_SLUG.get(photo.category);
        const thumb = isVideo(photo)
            ? `<video class="detail-thumb" src="${escapeHtml(photo.src)}" poster="${escapeHtml(photo.poster || '')}" muted playsinline preload="metadata"></video>`
            : `<img class="detail-thumb" src="${escapeHtml(photo.src)}" alt="">`;
        explorer.details.innerHTML = `
            ${thumb}
            <h3 class="detail-name">${escapeHtml(photo.title)}</h3>
            <p class="detail-type">${isVideo(photo) ? 'Video' : 'Gambar'} · ${escapeHtml(category?.label ?? '')}</p>
            <div class="detail-rows">
                <div><span>Tanggal</span><strong>${escapeHtml(photo.date)}</strong></div>
                ${isVideo(photo) && photo.duration ? `<div><span>Durasi</span><strong>${escapeHtml(photo.duration)}</strong></div>` : ''}
                <div><span>Ukuran</span><strong>${escapeHtml(photo.size)}</strong></div>
                <div><span>Dimensi</span><strong>${escapeHtml(photo.dimensions)}</strong></div>
            </div>
            <p class="detail-caption">${escapeHtml(photo.caption)}</p>`;
        return;
    }

    if (item.kind === 'folder') {
        const category = item.category;
        explorer.details.innerHTML = `
            <img class="detail-thumb" src="${escapeHtml(APPS.gallery.icon_url)}" alt="" style="object-fit:contain;padding:28px;background:var(--paper-3)">
            <h3 class="detail-name">${escapeHtml(category.label)}</h3>
            <p class="detail-type">Folder berkas</p>
            <div class="detail-rows">
                <div><span>Isi</span><strong>${category.count} media</strong></div>
                <div><span>Lokasi</span><strong>Galeri Sekolah</strong></div>
            </div>
            <p class="detail-caption">${escapeHtml(category.desc)}</p>`;
        return;
    }

    explorer.details.innerHTML = `
        <img class="detail-thumb" src="/icons/text.svg" alt="" style="object-fit:contain;padding:34px;background:var(--paper-3)">
        <h3 class="detail-name">${escapeHtml(item.name)}</h3>
        <p class="detail-type">Dokumen teks</p>
        <div class="detail-rows">
            <div><span>Ukuran</span><strong>${item.text.length} byte</strong></div>
            <div><span>Lokasi</span><strong>Galeri Sekolah</strong></div>
        </div>`;
}

function openItem(item) {
    if (item.kind === 'folder') {
        setExplorerPath(item.category.slug);
    } else if (item.kind === 'photo') {
        openViewer(item.photo.id);
    } else if (item.kind === 'text') {
        loadTextIntoNotepad(item.text);
        openApp('notepad');
        toast('Dokumen dibuka', item.name);
    }
}

function renderItems() {
    if (!explorer.items) return;

    const items = visibleItems();
    explorer.items.innerHTML = '';
    explorer.items.className = `explorer-items${explorerState.view === 'list' ? ' list-view' : ''}`;
    explorer.empty.hidden = items.length !== 0;

    items.forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'file-card';
        card.setAttribute('role', 'option');
        card.setAttribute('aria-selected', 'false');

        let name = '';
        let meta = '';

        if (item.kind === 'folder') {
            card.classList.add('is-folder');
            name = item.category.label;
            meta = `${item.category.count} media`;
            card.innerHTML = `
                <img class="file-thumb folder-thumb" src="${escapeHtml(APPS.gallery.icon_url)}" alt="">
                <span class="file-name">${escapeHtml(name)}</span>
                <span class="file-meta">${escapeHtml(meta)}</span>`;
        } else if (item.kind === 'photo') {
            const media = item.photo;
            name = media.title;
            meta = media.date;
            card.innerHTML = isVideo(media)
                ? `
                <video class="file-thumb file-thumb-video" src="${escapeHtml(media.src)}" poster="${escapeHtml(media.poster || '')}" muted playsinline preload="metadata"></video>
                <span class="file-play" aria-hidden="true">▶</span>
                <span class="file-name">${escapeHtml(name)}</span>
                <span class="file-meta">${escapeHtml(meta)}</span>`
                : `
                <img class="file-thumb" src="${escapeHtml(media.src)}" alt="" loading="lazy">
                <span class="file-name">${escapeHtml(name)}</span>
                <span class="file-meta">${escapeHtml(meta)}</span>`;
        } else {
            name = item.name;
            meta = 'Dokumen teks';
            card.innerHTML = `
                <img class="file-thumb" src="/icons/text.svg" alt="" style="object-fit:contain;padding:14px;background:#fffaf3">
                <span class="file-name">${escapeHtml(name)}</span>
                <span class="file-meta">${escapeHtml(meta)}</span>`;
        }

        card.addEventListener('click', (event) => {
            event.stopPropagation();
            selectExplorerItem(card, item, event.ctrlKey || event.metaKey);
            if (isCoarsePointer) {
                openItem(item);
            }
        });

        card.addEventListener('dblclick', (event) => {
            event.stopPropagation();
            openItem(item);
        });

        card.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                openItem(item);
            }
        });

        card.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            event.stopPropagation();
            selectExplorerItem(card, item, false);
            openContextMenu(event.clientX, event.clientY, [
                { label: 'Buka', glyph: '▸', action: () => openItem(item) },
                '-',
                {
                    label: 'Properti',
                    glyph: 'i',
                    action: () =>
                        showProperties(
                            item.kind === 'photo'
                                ? { kind: 'photo', photo: item.photo }
                                : item.kind === 'folder'
                                  ? { kind: 'folder', category: item.category }
                                  : { kind: 'text', name: item.name, text: item.text }
                        ),
                },
            ]);
        });

        explorer.items.appendChild(card);
    });

    explorer.count.textContent = `${items.length} item`;
    if (explorerState.query) {
        explorer.count.textContent = `${items.length} hasil untuk “${explorerState.query}”`;
    }
}

function selectExplorerItem(card, item, additive = false) {
    if (!additive) {
        $$('.file-card.selected', explorer.items).forEach((node) => {
            node.classList.remove('selected');
            node.setAttribute('aria-selected', 'false');
        });
    }
    card.classList.add('selected');
    card.setAttribute('aria-selected', 'true');
    explorerState.selected = item;

    const name = item.kind === 'photo' ? item.photo.title : item.kind === 'folder' ? item.category.label : item.name;
    explorer.selectedLabel.textContent = name;
    showDetails(item);
}

function renderExplorer() {
    if (!explorer.items) return;

    buildBreadcrumbs(explorer.address, true);
    buildBreadcrumbs(explorer.crumbs, false);
    renderItems();

    const win = winEls.get('gallery');
    if (win) {
        const title = win.querySelector('.window-title');
        if (title) title.textContent = explorerState.path ? `Galeri Sekolah › ${currentFolderName()}` : 'Galeri Sekolah';
    }

    $$('.side-item', winEls.get('gallery')).forEach((button) => {
        if (button.dataset.goto === undefined) return;
        const slug = button.dataset.goto === 'root' ? null : button.dataset.goto;
        button.classList.toggle('is-active', slug === explorerState.path);
    });

    const back = $('[data-nav="back"]');
    const forward = $('[data-nav="forward"]');
    const up = $('[data-nav="up"]');
    if (back) back.disabled = explorerState.historyIndex <= 0;
    if (forward) forward.disabled = explorerState.historyIndex >= explorerState.history.length - 1;
    if (up) up.disabled = !explorerState.path;

    $$('[data-view]').forEach((button) => {
        button.classList.toggle('is-on', button.dataset.view === explorerState.view);
    });

    showDetails(null);
    explorer.selectedLabel.textContent = '';
}

function setupExplorer() {
    $$('[data-nav]', winEls.get('gallery')).forEach((button) => {
        button.addEventListener('click', () => {
            const action = button.dataset.nav;
            if (action === 'back' && explorerState.historyIndex > 0) {
                explorerState.historyIndex -= 1;
                setExplorerPath(explorerState.history[explorerState.historyIndex], { push: false });
            }
            if (action === 'forward' && explorerState.historyIndex < explorerState.history.length - 1) {
                explorerState.historyIndex += 1;
                setExplorerPath(explorerState.history[explorerState.historyIndex], { push: false });
            }
            if (action === 'up' && explorerState.path) {
                setExplorerPath(null);
            }
        });
    });

    $$('[data-view]').forEach((button) => {
        button.addEventListener('click', () => {
            explorerState.view = button.dataset.view;
            renderExplorer();
        });
    });

    $$('.side-item[data-goto]').forEach((button) => {
        button.addEventListener('click', () => {
            setExplorerPath(button.dataset.goto === 'root' ? null : button.dataset.goto);
        });
    });

    explorer.search?.addEventListener('input', () => {
        explorerState.query = explorer.search.value.trim();
        renderItems();
    });

    explorer.items?.addEventListener('click', (event) => {
        if (event.target === explorer.items) {
            $$('.file-card.selected', explorer.items).forEach((node) => {
                node.classList.remove('selected');
                node.setAttribute('aria-selected', 'false');
            });
            explorer.selectedLabel.textContent = '';
            showDetails(null);
        }
    });

    renderExplorer();
}

/* =========================================================================
   Drive D: — virtual filesystem backed by storage/app/public
   ========================================================================= */

const ddriveState = {
    path: '',
    items: [],
    query: '',
    selected: null,
    view: 'grid',
    history: [''],
    historyIndex: 0,
};

const ddrive = {
    items: $('#ddrive-items'),
    empty: $('#ddrive-empty'),
    crumbs: $('#ddrive-crumbs'),
    address: $('#ddrive-address-path'),
    count: $('#ddrive-count'),
    selectedLabel: $('#ddrive-selected'),
    details: $('#ddrive-details'),
    search: $('#ddrive-search'),
};

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'ico']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'ogv', 'ogg', 'mov', 'm4v']);

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '—';
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
    if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${bytes} B`;
}

function ddriveDisplayPath(path) {
    if (!path) return 'D:\\';
    return `D:\\${path.replace(/\//g, '\\')}`;
}

function ddriveParentPath(path) {
    if (!path) return '';
    const parts = path.split('/').filter(Boolean);
    parts.pop();
    return parts.join('/');
}

async function loadDDrive(path = ddriveState.path) {
    try {
        const response = await fetch(`/d-drive?path=${encodeURIComponent(path)}`);
        if (!response.ok) throw new Error('Gagal memuat drive D:');
        const data = await response.json();
        ddriveState.path = data.path;
        ddriveState.items = data.items;
        renderDDrive();
    } catch (error) {
        toast('Drive D: tidak dapat dimuat', error.message);
    }
}

function setDDrivePath(path, { push = true, keepQuery = false } = {}) {
    if (!keepQuery) {
        ddriveState.query = '';
        if (ddrive.search) ddrive.search.value = '';
    }
    if (push) {
        ddriveState.history = ddriveState.history.slice(0, ddriveState.historyIndex + 1);
        ddriveState.history.push(path);
        ddriveState.historyIndex = ddriveState.history.length - 1;
    }
    loadDDrive(path);
}

function visibleDDriveItems() {
    if (!ddriveState.query) return ddriveState.items;
    const query = ddriveState.query.toLowerCase();
    return ddriveState.items.filter((item) => item.name.toLowerCase().includes(query));
}

function makeDDriveCrumb(label, path, current = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (current) button.classList.add('crumb-current');
    if (path !== null) button.addEventListener('click', () => setDDrivePath(path));
    return button;
}

function buildDDriveBreadcrumbs(container, isAddress) {
    container.innerHTML = '';
    container.appendChild(makeDDriveCrumb('D:', '', ddriveState.path === ''));
    if (ddriveState.path) {
        const parts = ddriveState.path.split('/').filter(Boolean);
        let current = '';
        parts.forEach((part, index) => {
            current = current ? `${current}/${part}` : part;
            const separator = document.createElement('span');
            separator.className = 'crumb-sep';
            separator.textContent = isAddress ? '›' : '\\';
            container.appendChild(separator);
            container.appendChild(makeDDriveCrumb(part, current, index === parts.length - 1));
        });
    }
}

function ddriveFileMeta(item) {
    if (item.type === 'dir') return 'Folder';
    if (VIDEO_EXTENSIONS.has(item.extension)) return 'Video';
    if (IMAGE_EXTENSIONS.has(item.extension)) return 'Gambar';
    return formatBytes(item.size);
}

function openDDriveItem(item) {
    if (item.type === 'dir') {
        setDDrivePath(item.path);
        return;
    }
    const photo = PHOTO_BY_FILE.get(item.path);
    if (photo) {
        openViewer(photo.id);
    } else {
        window.open(item.url, '_blank', 'noopener');
    }
}

function renderDDriveDetails(item) {
    if (!ddrive.details) return;
    if (!item) {
        ddrive.details.innerHTML = '<div class="details-placeholder"><span class="details-heart">❤</span><p>Pilih sebuah item untuk melihat detailnya.</p></div>';
        return;
    }

    const thumb = item.type === 'dir'
        ? `<img class="detail-thumb" src="${escapeHtml(APPS.gallery.icon_url)}" alt="" style="object-fit:contain;padding:28px;background:var(--paper-3)">`
        : IMAGE_EXTENSIONS.has(item.extension)
            ? `<img class="detail-thumb" src="${escapeHtml(item.url)}" alt="">`
            : VIDEO_EXTENSIONS.has(item.extension)
                ? `<video class="detail-thumb" src="${escapeHtml(item.url)}" muted playsinline preload="metadata"></video>`
                : `<img class="detail-thumb" src="/icons/text.svg" alt="" style="object-fit:contain;padding:34px;background:var(--paper-3)">`;

    const rows = item.type === 'dir'
        ? `<div><span>Jenis</span><strong>Folder</strong></div><div><span>Lokasi</span><strong>${escapeHtml(ddriveDisplayPath(ddriveState.path))}</strong></div>`
        : `<div><span>Jenis</span><strong>${escapeHtml(ddriveFileMeta(item))}</strong></div><div><span>Ukuran</span><strong>${escapeHtml(formatBytes(item.size))}</strong></div><div><span>Lokasi</span><strong>${escapeHtml(ddriveDisplayPath(ddriveState.path))}</strong></div>`;

    ddrive.details.innerHTML = `
        ${thumb}
        <h3 class="detail-name">${escapeHtml(item.name)}</h3>
        <p class="detail-type">${item.type === 'dir' ? 'Folder berkas' : escapeHtml(ddriveFileMeta(item))}</p>
        <div class="detail-rows">${rows}</div>`;
}

function selectDDriveItem(card, item, additive = false) {
    if (!additive) {
        $$('.file-card.selected', ddrive.items).forEach((node) => {
            node.classList.remove('selected');
            node.setAttribute('aria-selected', 'false');
        });
    }
    card.classList.add('selected');
    card.setAttribute('aria-selected', 'true');
    ddriveState.selected = item;
    ddrive.selectedLabel.textContent = item.name;
    renderDDriveDetails(item);
}

function renderDDriveItems() {
    if (!ddrive.items) return;
    const items = visibleDDriveItems();
    ddrive.items.innerHTML = '';
    ddrive.items.className = `explorer-items${ddriveState.view === 'list' ? ' list-view' : ''}`;
    ddrive.empty.hidden = items.length !== 0;

    items.forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'file-card';
        card.setAttribute('role', 'option');
        card.setAttribute('aria-selected', 'false');
        if (item.type === 'dir') card.classList.add('is-folder');

        const name = item.name;
        const meta = item.type === 'dir' ? 'Folder' : ddriveFileMeta(item);
        const thumb = item.type === 'dir'
            ? `<img class="file-thumb folder-thumb" src="${escapeHtml(APPS.gallery.icon_url)}" alt="">`
            : IMAGE_EXTENSIONS.has(item.extension)
                ? `<img class="file-thumb" src="${escapeHtml(item.url)}" alt="" loading="lazy">`
                : VIDEO_EXTENSIONS.has(item.extension)
                    ? `<video class="file-thumb file-thumb-video" src="${escapeHtml(item.url)}" muted playsinline preload="metadata"></video><span class="file-play" aria-hidden="true">▶</span>`
                    : `<img class="file-thumb" src="/icons/text.svg" alt="" style="object-fit:contain;padding:14px;background:#fffaf3">`;

        card.innerHTML = `${thumb}<span class="file-name">${escapeHtml(name)}</span><span class="file-meta">${escapeHtml(meta)}</span>`;

        card.addEventListener('click', (event) => {
            event.stopPropagation();
            selectDDriveItem(card, item, event.ctrlKey || event.metaKey);
            if (isCoarsePointer) openDDriveItem(item);
        });

        card.addEventListener('dblclick', (event) => {
            event.stopPropagation();
            openDDriveItem(item);
        });

        card.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                openDDriveItem(item);
            }
        });

        card.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            event.stopPropagation();
            selectDDriveItem(card, item, false);
            openContextMenu(event.clientX, event.clientY, [
                { label: 'Buka', glyph: '▸', action: () => openDDriveItem(item) },
                '-',
                {
                    label: 'Properti',
                    glyph: 'i',
                    action: () => showDDriveProperties(item),
                },
            ]);
        });

        ddrive.items.appendChild(card);
    });

    ddrive.count.textContent = `${items.length} item`;
    if (ddriveState.query) {
        ddrive.count.textContent = `${items.length} hasil untuk “${ddriveState.query}”`;
    }
}

function showDDriveProperties(item) {
    const rows = [];
    rows.push(['Nama', item.name]);
    rows.push(['Jenis', item.type === 'dir' ? 'Folder' : ddriveFileMeta(item)]);
    rows.push(['Lokasi', ddriveDisplayPath(ddriveState.path)]);
    if (item.type === 'file') {
        rows.push(['Ukuran', formatBytes(item.size)]);
    }
    const body = `<dl>${rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
    showDialog({ title: 'Properti berkas', icon: APPS.gallery.icon_url, body, actions: [{ label: 'Tutup', primary: true }] });
}

function renderDDrive() {
    if (!ddrive.items) return;
    buildDDriveBreadcrumbs(ddrive.address, true);
    buildDDriveBreadcrumbs(ddrive.crumbs, false);
    renderDDriveItems();

    const win = winEls.get('ddrive');
    if (win) {
        const title = win.querySelector('.window-title');
        if (title) title.textContent = ddriveState.path ? `D: › ${ddriveState.path.replace(/\//g, '\\')}` : 'D:';
    }

    $$('[data-dview]').forEach((button) => {
        button.classList.toggle('is-on', button.dataset.dview === ddriveState.view);
    });

    renderDDriveDetails(null);
    ddrive.selectedLabel.textContent = '';
}

function setupDDrive() {
    $$('[data-dnav]', winEls.get('ddrive')).forEach((button) => {
        button.addEventListener('click', () => {
            const action = button.dataset.dnav;
            if (action === 'back' && ddriveState.historyIndex > 0) {
                ddriveState.historyIndex -= 1;
                setDDrivePath(ddriveState.history[ddriveState.historyIndex], { push: false });
            }
            if (action === 'forward' && ddriveState.historyIndex < ddriveState.history.length - 1) {
                ddriveState.historyIndex += 1;
                setDDrivePath(ddriveState.history[ddriveState.historyIndex], { push: false });
            }
            if (action === 'up' && ddriveState.path) {
                setDDrivePath(ddriveParentPath(ddriveState.path));
            }
        });
    });

    $$('[data-dview]').forEach((button) => {
        button.addEventListener('click', () => {
            ddriveState.view = button.dataset.dview;
            renderDDrive();
        });
    });

    $$('[data-dgoto]').forEach((button) => {
        button.addEventListener('click', () => {
            setDDrivePath('');
        });
    });

    ddrive.search?.addEventListener('input', () => {
        ddriveState.query = ddrive.search.value.trim();
        renderDDriveItems();
    });

    ddrive.items?.addEventListener('click', (event) => {
        if (event.target === ddrive.items) {
            $$('.file-card.selected', ddrive.items).forEach((node) => {
                node.classList.remove('selected');
                node.setAttribute('aria-selected', 'false');
            });
            ddrive.selectedLabel.textContent = '';
            renderDDriveDetails(null);
        }
    });

    loadDDrive('');
}

/* =========================================================================
   Drive C: — virtual filesystem backed by storage/app/public/c
   ========================================================================= */

const cdriveState = {
    path: '',
    items: [],
    query: '',
    selected: null,
    view: 'grid',
    history: [''],
    historyIndex: 0,
};

const cdrive = {
    items: $('#cdrive-items'),
    empty: $('#cdrive-empty'),
    crumbs: $('#cdrive-crumbs'),
    address: $('#cdrive-address-path'),
    count: $('#cdrive-count'),
    selectedLabel: $('#cdrive-selected'),
    details: $('#cdrive-details'),
    search: $('#cdrive-search'),
};

const TEXT_EXTENSIONS = new Set(['txt', 'md', 'log', 'json', 'csv', 'ini', 'cfg', 'xml', 'yaml', 'yml', 'php', 'js', 'css', 'html']);

function cdriveDisplayPath(path) {
    if (!path) return 'C:\\';
    return `C:\\${path.replace(/\//g, '\\')}`;
}

function cdriveParentPath(path) {
    if (!path) return '';
    const parts = path.split('/').filter(Boolean);
    parts.pop();
    return parts.join('/');
}

async function loadCDrive(path = cdriveState.path) {
    try {
        const response = await fetch(`/c-drive?path=${encodeURIComponent(path)}`);
        if (!response.ok) throw new Error('Gagal memuat drive C:');
        const data = await response.json();
        cdriveState.path = data.path;
        cdriveState.items = data.items;
        renderCDrive();
    } catch (error) {
        toast('Drive C: tidak dapat dimuat', error.message);
    }
}

function setCDrivePath(path, { push = true, keepQuery = false } = {}) {
    if (!keepQuery) {
        cdriveState.query = '';
        if (cdrive.search) cdrive.search.value = '';
    }
    if (push) {
        cdriveState.history = cdriveState.history.slice(0, cdriveState.historyIndex + 1);
        cdriveState.history.push(path);
        cdriveState.historyIndex = cdriveState.history.length - 1;
    }
    loadCDrive(path);
}

function visibleCDriveItems() {
    if (!cdriveState.query) return cdriveState.items;
    const query = cdriveState.query.toLowerCase();
    return cdriveState.items.filter((item) => item.name.toLowerCase().includes(query));
}

function makeCDriveCrumb(label, path, current = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (current) button.classList.add('crumb-current');
    if (path !== null) button.addEventListener('click', () => setCDrivePath(path));
    return button;
}

function buildCDriveBreadcrumbs(container, isAddress) {
    container.innerHTML = '';
    container.appendChild(makeCDriveCrumb('C:', '', cdriveState.path === ''));
    if (cdriveState.path) {
        const parts = cdriveState.path.split('/').filter(Boolean);
        let current = '';
        parts.forEach((part, index) => {
            current = current ? `${current}/${part}` : part;
            const separator = document.createElement('span');
            separator.className = 'crumb-sep';
            separator.textContent = isAddress ? '›' : '\\';
            container.appendChild(separator);
            container.appendChild(makeCDriveCrumb(part, current, index === parts.length - 1));
        });
    }
}

function cdriveFileMeta(item) {
    if (item.type === 'dir') return 'Folder';
    if (VIDEO_EXTENSIONS.has(item.extension)) return 'Video';
    if (IMAGE_EXTENSIONS.has(item.extension)) return 'Gambar';
    if (TEXT_EXTENSIONS.has(item.extension)) return 'Teks';
    return formatBytes(item.size);
}

function openCDriveItem(item) {
    if (item.type === 'dir') {
        setCDrivePath(item.path);
        return;
    }
    if (TEXT_EXTENSIONS.has(item.extension)) {
        fetch(item.url)
            .then((response) => response.text())
            .then((text) => {
                loadTextIntoNotepad(text);
                openApp('notepad');
                toast('Dokumen dibuka', item.name);
            })
            .catch(() => toast('Berkas tidak dapat dibuka', item.name));
        return;
    }
    window.open(item.url, '_blank', 'noopener');
}

function renderCDriveDetails(item) {
    if (!cdrive.details) return;
    if (!item) {
        cdrive.details.innerHTML = '<div class="details-placeholder"><span class="details-heart">❤</span><p>Pilih sebuah item untuk melihat detailnya.</p></div>';
        return;
    }

    const thumb = item.type === 'dir'
        ? `<img class="detail-thumb" src="${escapeHtml(APPS.gallery.icon_url)}" alt="" style="object-fit:contain;padding:28px;background:var(--paper-3)">`
        : IMAGE_EXTENSIONS.has(item.extension)
            ? `<img class="detail-thumb" src="${escapeHtml(item.url)}" alt="">`
            : VIDEO_EXTENSIONS.has(item.extension)
                ? `<video class="detail-thumb" src="${escapeHtml(item.url)}" muted playsinline preload="metadata"></video>`
                : `<img class="detail-thumb" src="/icons/text.svg" alt="" style="object-fit:contain;padding:34px;background:var(--paper-3)">`;

    const rows = item.type === 'dir'
        ? `<div><span>Jenis</span><strong>Folder</strong></div><div><span>Lokasi</span><strong>${escapeHtml(cdriveDisplayPath(cdriveState.path))}</strong></div>`
        : `<div><span>Jenis</span><strong>${escapeHtml(cdriveFileMeta(item))}</strong></div><div><span>Ukuran</span><strong>${escapeHtml(formatBytes(item.size))}</strong></div><div><span>Lokasi</span><strong>${escapeHtml(cdriveDisplayPath(cdriveState.path))}</strong></div>`;

    cdrive.details.innerHTML = `
        ${thumb}
        <h3 class="detail-name">${escapeHtml(item.name)}</h3>
        <p class="detail-type">${item.type === 'dir' ? 'Folder berkas' : escapeHtml(cdriveFileMeta(item))}</p>
        <div class="detail-rows">${rows}</div>`;
}

function selectCDriveItem(card, item, additive = false) {
    if (!additive) {
        $$('.file-card.selected', cdrive.items).forEach((node) => {
            node.classList.remove('selected');
            node.setAttribute('aria-selected', 'false');
        });
    }
    card.classList.add('selected');
    card.setAttribute('aria-selected', 'true');
    cdriveState.selected = item;
    cdrive.selectedLabel.textContent = item.name;
    renderCDriveDetails(item);
}

function renderCDriveItems() {
    if (!cdrive.items) return;
    const items = visibleCDriveItems();
    cdrive.items.innerHTML = '';
    cdrive.items.className = `explorer-items${cdriveState.view === 'list' ? ' list-view' : ''}`;
    cdrive.empty.hidden = items.length !== 0;

    items.forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'file-card';
        card.setAttribute('role', 'option');
        card.setAttribute('aria-selected', 'false');
        if (item.type === 'dir') card.classList.add('is-folder');

        const name = item.name;
        const meta = item.type === 'dir' ? 'Folder' : cdriveFileMeta(item);
        const thumb = item.type === 'dir'
            ? `<img class="file-thumb folder-thumb" src="${escapeHtml(APPS.gallery.icon_url)}" alt="">`
            : IMAGE_EXTENSIONS.has(item.extension)
                ? `<img class="file-thumb" src="${escapeHtml(item.url)}" alt="" loading="lazy">`
                : VIDEO_EXTENSIONS.has(item.extension)
                    ? `<video class="file-thumb file-thumb-video" src="${escapeHtml(item.url)}" muted playsinline preload="metadata"></video><span class="file-play" aria-hidden="true">▶</span>`
                    : `<img class="file-thumb" src="/icons/text.svg" alt="" style="object-fit:contain;padding:14px;background:#fffaf3">`;

        card.innerHTML = `${thumb}<span class="file-name">${escapeHtml(name)}</span><span class="file-meta">${escapeHtml(meta)}</span>`;

        card.addEventListener('click', (event) => {
            event.stopPropagation();
            selectCDriveItem(card, item, event.ctrlKey || event.metaKey);
            if (isCoarsePointer) openCDriveItem(item);
        });

        card.addEventListener('dblclick', (event) => {
            event.stopPropagation();
            openCDriveItem(item);
        });

        card.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                openCDriveItem(item);
            }
        });

        card.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            event.stopPropagation();
            selectCDriveItem(card, item, false);
            openContextMenu(event.clientX, event.clientY, [
                { label: 'Buka', glyph: '▸', action: () => openCDriveItem(item) },
                '-',
                {
                    label: 'Properti',
                    glyph: 'i',
                    action: () => showCDriveProperties(item),
                },
            ]);
        });

        cdrive.items.appendChild(card);
    });

    cdrive.count.textContent = `${items.length} item`;
    if (cdriveState.query) {
        cdrive.count.textContent = `${items.length} hasil untuk “${cdriveState.query}”`;
    }
}

function showCDriveProperties(item) {
    const rows = [];
    rows.push(['Nama', item.name]);
    rows.push(['Jenis', item.type === 'dir' ? 'Folder' : cdriveFileMeta(item)]);
    rows.push(['Lokasi', cdriveDisplayPath(cdriveState.path)]);
    if (item.type === 'file') {
        rows.push(['Ukuran', formatBytes(item.size)]);
    }
    const body = `<dl>${rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
    showDialog({ title: 'Properti berkas', icon: APPS.gallery.icon_url, body, actions: [{ label: 'Tutup', primary: true }] });
}

function renderCDrive() {
    if (!cdrive.items) return;
    buildCDriveBreadcrumbs(cdrive.address, true);
    buildCDriveBreadcrumbs(cdrive.crumbs, false);
    renderCDriveItems();

    const win = winEls.get('cdrive');
    if (win) {
        const title = win.querySelector('.window-title');
        if (title) title.textContent = cdriveState.path ? `C: › ${cdriveState.path.replace(/\//g, '\\')}` : 'C:';
    }

    $$('[data-cview]').forEach((button) => {
        button.classList.toggle('is-on', button.dataset.cview === cdriveState.view);
    });

    renderCDriveDetails(null);
    cdrive.selectedLabel.textContent = '';
}

function setupCDrive() {
    $$('[data-cnav]', winEls.get('cdrive')).forEach((button) => {
        button.addEventListener('click', () => {
            const action = button.dataset.cnav;
            if (action === 'back' && cdriveState.historyIndex > 0) {
                cdriveState.historyIndex -= 1;
                setCDrivePath(cdriveState.history[cdriveState.historyIndex], { push: false });
            }
            if (action === 'forward' && cdriveState.historyIndex < cdriveState.history.length - 1) {
                cdriveState.historyIndex += 1;
                setCDrivePath(cdriveState.history[cdriveState.historyIndex], { push: false });
            }
            if (action === 'up' && cdriveState.path) {
                setCDrivePath(cdriveParentPath(cdriveState.path));
            }
        });
    });

    $$('[data-cview]').forEach((button) => {
        button.addEventListener('click', () => {
            cdriveState.view = button.dataset.cview;
            renderCDrive();
        });
    });

    $$('[data-cgoto]').forEach((button) => {
        button.addEventListener('click', () => {
            setCDrivePath('');
        });
    });

    cdrive.search?.addEventListener('input', () => {
        cdriveState.query = cdrive.search.value.trim();
        renderCDriveItems();
    });

    cdrive.items?.addEventListener('click', (event) => {
        if (event.target === cdrive.items) {
            $$('.file-card.selected', cdrive.items).forEach((node) => {
                node.classList.remove('selected');
                node.setAttribute('aria-selected', 'false');
            });
            cdrive.selectedLabel.textContent = '';
            renderCDriveDetails(null);
        }
    });

    loadCDrive('');
}
/* =========================================================================
   Image viewer
   ========================================================================= */

let viewerIndex = -1;
let likeBusy = false;
const CSRF = DATA.csrf || $('meta[name="csrf-token"]')?.content || '';
const COMMENT_NAME_KEY = 'gso:comment-name';
const COMMENT_IDLE = 'Terbuka untuk semua pengunjung ❤';

function setCommentStatus(text, state = '') {
    const status = $('#comment-status');
    if (!status) return;
    status.textContent = text;
    status.classList.toggle('is-error', state === 'error');
    status.classList.toggle('is-ok', state === 'ok');
}

function setSocialOpen(open) {
    const panel = $('#viewer-social');
    const toggle = $('#viewer-comments-toggle');
    if (!panel) return;
    panel.hidden = !open;
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
}

function renderComments(photo) {
    const list = $('#comment-list');
    if (!list || !photo) return;

    list.innerHTML = '';

    if (!photo.comments || photo.comments.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'comment-empty';
        empty.innerHTML = '<span>❤</span>Belum ada komentar.<br>Jadi yang pertama, yuk.';
        list.appendChild(empty);
    } else {
        photo.comments.forEach((comment) => {
            const item = document.createElement('article');
            item.className = 'comment-item';

            const avatar = document.createElement('span');
            avatar.className = 'comment-avatar';
            avatar.setAttribute('aria-hidden', 'true');
            avatar.textContent = (comment.name || 'T').trim().charAt(0);

            const main = document.createElement('div');
            main.className = 'comment-main';

            const head = document.createElement('div');
            head.className = 'comment-head';

            const name = document.createElement('span');
            name.className = 'comment-name';
            name.textContent = comment.name || 'Tamu';

            const time = document.createElement('time');
            time.className = 'comment-time';
            time.textContent = comment.created_at_human || '';

            const body = document.createElement('p');
            body.className = 'comment-body';
            body.textContent = comment.body;

            head.append(name, time);
            main.append(head, body);
            item.append(avatar, main);
            list.appendChild(item);
        });
    }

    updateSocial(photo);
}

function updateSocial(photo) {
    const likes = photo?.likes_count ?? 0;
    const comments = photo?.comments_count ?? 0;
    const liked = Boolean(photo?.liked);

    const likeBtn = $('#viewer-like');
    if (likeBtn) {
        likeBtn.classList.toggle('is-liked', liked);
        likeBtn.setAttribute('aria-pressed', String(liked));
        likeBtn.setAttribute('aria-label', liked ? 'Batalkan suka' : 'Sukai foto ini');
        const heart = likeBtn.querySelector('.viewer-like-heart');
        if (heart) heart.textContent = liked ? '♥' : '❤';
        const label = likeBtn.querySelector('span:not(.viewer-like-heart):not(.viewer-like-count)');
        if (label) label.textContent = liked ? 'Disukai' : 'Suka';
    }

    ['viewer-like-count', 'viewer-social-likes'].forEach((id) => {
        const node = document.getElementById(id);
        if (!node) return;
        if (id === 'viewer-social-likes') {
            node.textContent = `${likes} suka`;
        } else {
            node.textContent = String(likes);
        }
    });

    ['viewer-comment-count', 'viewer-social-comments'].forEach((id) => {
        const node = document.getElementById(id);
        if (!node) return;
        node.textContent = id === 'viewer-social-comments' ? `${comments} komentar` : String(comments);
    });
}

async function toggleLike() {
    const photo = PHOTOS[viewerIndex];
    const button = $('#viewer-like');
    if (!photo || !button || likeBusy) return;

    likeBusy = true;
    button.classList.add('is-busy');

    try {
        const response = await fetch(`/photos/${photo.id}/like`, {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': CSRF,
                Accept: 'application/json',
            },
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || 'Gagal menyimpan suka. Coba lagi.');
        }

        photo.liked = Boolean(data.liked);
        photo.likes_count = Number(data.likes_count) || 0;
        updateSocial(photo);

        if (photo.liked) {
            button.classList.remove('pop');
            void button.offsetWidth;
            button.classList.add('pop');
            blip(620, 0.03);
        } else {
            blip(380, 0.02);
        }
    } catch (error) {
        toast('Gagal menyukai', error.message);
    } finally {
        likeBusy = false;
        button.classList.remove('is-busy');
    }
}

async function submitComment(event) {
    event.preventDefault();

    const photo = PHOTOS[viewerIndex];
    const form = event.currentTarget;
    const bodyInput = $('#comment-body');
    const nameInput = $('#comment-name');
    const submit = $('#comment-submit');

    if (!photo || !bodyInput) return;

    const body = bodyInput.value.trim();
    const name = nameInput ? nameInput.value.trim() : '';

    if (body.length < 2) {
        setCommentStatus('Tulis komentar dulu ya (minimal 2 huruf).', 'error');
        bodyInput.focus();
        return;
    }

    if (submit) submit.disabled = true;
    setCommentStatus('Mengirim komentar…');

    try {
        const response = await fetch(`/photos/${photo.id}/comments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': CSRF,
                Accept: 'application/json',
            },
            body: JSON.stringify({ name, body }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const message = data.message
                || data.errors?.body?.[0]
                || data.errors?.name?.[0]
                || 'Komentar gagal dikirim. Coba lagi.';
            throw new Error(message);
        }

        if (name) store.set(COMMENT_NAME_KEY, name);

        photo.comments = [data.comment, ...(photo.comments || [])];
        photo.comments_count = Number(data.comments_count) || photo.comments.length;

        bodyInput.value = '';
        renderComments(photo);
        setCommentStatus('Komentar terkirim. Terima kasih ❤', 'ok');
        blip(680, 0.03);
    } catch (error) {
        setCommentStatus(error.message, 'error');
        toast('Komentar gagal', error.message);
    } finally {
        if (submit) submit.disabled = false;
    }
}

function fillViewer(photo) {
    if (!photo) return;
    const win = winEls.get('viewer');
    const image = $('#viewer-img');
    const video = $('#viewer-video');
    const durationRow = $('#viewer-duration-row');
    const videoMode = isVideo(photo);

    if (videoMode) {
        image.hidden = true;
        image.removeAttribute('src');
        video.hidden = false;
        video.poster = photo.poster || '';
        video.src = photo.src;
        video.load();
        video.onloadedmetadata = () => {
            const formatted = formatDuration(video.duration);
            if (formatted) {
                durationRow.hidden = false;
                $('#viewer-duration').textContent = formatted;
            }
        };
        $('#viewer-kind').textContent = 'Video';
        durationRow.hidden = !photo.duration;
        $('#viewer-duration').textContent = photo.duration || '—';
    } else {
        video.pause();
        video.hidden = true;
        video.removeAttribute('src');
        video.removeAttribute('poster');
        video.load();
        image.hidden = false;
        image.src = photo.src;
        image.alt = photo.title;
        $('#viewer-kind').textContent = 'Foto';
        durationRow.hidden = true;
    }

    $('#viewer-title').textContent = photo.title;
    $('#viewer-caption').textContent = photo.caption;
    $('#viewer-category').textContent = CATEGORY_BY_SLUG.get(photo.category)?.label ?? '—';
    $('#viewer-date').textContent = photo.date;
    $('#viewer-size').textContent = photo.size;
    $('#viewer-dimensions').textContent = photo.dimensions;
    if (win) {
        const title = win.querySelector('.window-title');
        if (title) title.textContent = `${photo.title} — Penampil Media`;
    }
    viewerIndex = PHOTOS.findIndex((item) => item.id === photo.id);
    const counter = $('#viewer-counter');
    if (counter) counter.textContent = `${viewerIndex + 1} / ${PHOTOS.length}`;

    updateSocial(photo);
    renderComments(photo);
    const bodyInput = $('#comment-body');
    if (bodyInput) bodyInput.value = '';
    setCommentStatus(COMMENT_IDLE);
}

function openViewer(photoId) {
    const photo = PHOTO_BY_ID.get(photoId);
    if (!photo) return;
    fillViewer(photo);
    openApp('viewer');
}

function stepViewer(direction) {
    if (viewerIndex < 0) return;
    viewerIndex = (viewerIndex + direction + PHOTOS.length) % PHOTOS.length;
    fillViewer(PHOTOS[viewerIndex]);
    blip(480, 0.03);
}

function setupViewer() {
    $('#viewer-prev').addEventListener('click', () => stepViewer(-1));
    $('#viewer-next').addEventListener('click', () => stepViewer(1));

    const nameInput = $('#comment-name');
    if (nameInput) nameInput.value = store.get(COMMENT_NAME_KEY, '');

    $('#viewer-like')?.addEventListener('click', toggleLike);

    $('#viewer-comments-toggle')?.addEventListener('click', () => {
        const panel = $('#viewer-social');
        const open = Boolean(panel?.hidden);
        setSocialOpen(open);
        if (open) {
            const photo = PHOTOS[viewerIndex];
            renderComments(photo);
            $('#comment-body')?.focus({ preventScroll: true });
        }
    });

    $('#viewer-social-close')?.addEventListener('click', () => setSocialOpen(false));

    $('#comment-form')?.addEventListener('submit', submitComment);

    $('#viewer-open-folder').addEventListener('click', () => {
        const photo = PHOTOS[viewerIndex];
        if (!photo) return;
        setExplorerPath(photo.category);
        openApp('gallery');
        window.setTimeout(() => {
            const cards = $$('.file-card', explorer.items);
            const target = cards.find((card) => card.querySelector('.file-name')?.textContent === photo.title);
            if (target) selectExplorerItem(target, { kind: 'photo', photo });
        }, 80);
    });
}

/* =========================================================================
   Notepad
   ========================================================================= */

const NOTE_KEY = 'gso:note:v1';
let noteSaveTimer = null;

function setNoteStatus(text) {
    const node = $('#notepad-save');
    if (node) node.textContent = text;
}

function noteStats() {
    const textarea = $('#notepad-text');
    if (!textarea) return;
    const value = textarea.value;
    const position = textarea.selectionStart || 0;
    const before = value.slice(0, position);
    const lines = before.split('\n');
    const line = lines.length;
    const column = lines[lines.length - 1].length + 1;
    $('#note-pos').textContent = `Ln ${line}, Col ${column}`;
    $('#note-count').textContent = `${value.length} karakter`;
}

function saveNote(showToast = false) {
    const textarea = $('#notepad-text');
    if (!textarea) return;
    store.set(NOTE_KEY, textarea.value);
    setNoteStatus('Tersimpan ✓');
    if (showToast) toast('Catatan disimpan', 'Tersimpan di peramban ini.');
}

function loadTextIntoNotepad(text) {
    const textarea = $('#notepad-text');
    if (!textarea) return;
    textarea.value = text;
    setNoteStatus('Dokumen dibaca');
    noteStats();
}

function setupNotepad() {
    const textarea = $('#notepad-text');
    if (!textarea) return;

    textarea.value = store.get(NOTE_KEY, TEXTS.welcome_note);
    noteStats();

    textarea.addEventListener('input', () => {
        noteStats();
        setNoteStatus('Menyimpan…');
        window.clearTimeout(noteSaveTimer);
        noteSaveTimer = window.setTimeout(() => saveNote(false), 450);
    });

    textarea.addEventListener('keyup', noteStats);
    textarea.addEventListener('click', noteStats);

    $$('[data-note]').forEach((button) => {
        button.addEventListener('click', () => {
            const action = button.dataset.note;
            if (action === 'new') {
                textarea.value = '';
                noteStats();
                saveNote(false);
                textarea.focus();
                toast('Catatan baru', 'Lembar kosong siap ditulis.');
            }
            if (action === 'save') {
                saveNote(true);
                blip(680, 0.05);
            }
            if (action === 'download') {
                const blob = new Blob([textarea.value], { type: 'text/plain;charset=utf-8' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = 'catatan-galeri.txt';
                link.click();
                URL.revokeObjectURL(link.href);
                toast('Catatan diunduh', 'catatan-galeri.txt');
            }
        });
    });
}

/* =========================================================================
   Guestbook
   ========================================================================= */

const GUEST_KEY = 'gso:guestbook:v1';
const GUEST_COLORS = ['#ff5fa2', '#7c5cff', '#38bdf8', '#f0b429', '#2dd4bf', '#c084fc'];
const seedGuestbook = [
    { name: 'Alya', message: 'Galeri-nya lucu banget! Suka sama foto atap sekolah ❤', time: '2026-11-28T10:30:00+07:00' },
    { name: 'Bagas', message: 'Fotonya bagus-bagus, tapi kok desktopnya bisa digeser-geser? Keren.', time: '2026-11-29T15:12:00+07:00' },
    { name: 'Bu Rina', message: 'Terima kasih sudah merawat arsip sekolah dengan rapi.', time: '2026-11-30T08:05:00+07:00' },
];

function guestAvatar(name) {
    const color = GUEST_COLORS[Math.abs(name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)) % GUEST_COLORS.length];
    const initials = name.trim().slice(0, 2).toUpperCase() || '?';
    return { color, initials };
}

function guestTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

let guestMessages = store.get(GUEST_KEY, seedGuestbook);

function renderGuestbook() {
    const list = $('#guest-list');
    if (!list) return;
    list.innerHTML = '';
    $('#guest-count').textContent = String(guestMessages.length);

    guestMessages.slice(0, 80).forEach((message) => {
        const avatar = guestAvatar(message.name);
        const node = document.createElement('article');
        node.className = 'guest-msg';
        node.innerHTML = `
            <span class="guest-avatar" style="background:${avatar.color}">${escapeHtml(avatar.initials)}</span>
            <div class="guest-body">
                <div class="guest-top">
                    <span class="guest-name">${escapeHtml(message.name)}</span>
                    <span class="guest-time">${escapeHtml(guestTime(message.time))}</span>
                </div>
                <p class="guest-text">${escapeHtml(message.message)}</p>
            </div>`;
        list.appendChild(node);
    });
}

function setupGuestbook() {
    renderGuestbook();

    const form = $('#guest-form');
    form?.addEventListener('submit', (event) => {
        event.preventDefault();
        const nameInput = $('#guest-name');
        const messageInput = $('#guest-message');
        const name = nameInput.value.trim();
        const message = messageInput.value.trim();
        if (!name || !message) return;

        guestMessages.unshift({ name, message, time: new Date().toISOString() });
        store.set(GUEST_KEY, guestMessages);
        nameInput.value = '';
        messageInput.value = '';
        renderGuestbook();
        toast('Pesan terkirim ❤', `Terima kasih, ${name}!`);
        blip(760, 0.06);
        const list = $('#guest-list');
        if (list) list.scrollTop = 0;
    });
}

/* =========================================================================
   Terminal
   ========================================================================= */

const term = {
    output: null,
    input: null,
    history: [],
    historyIndex: 0,
    ready: false,
};

function termPrint(text = '', className = '') {
    const line = document.createElement('div');
    if (className) line.className = className;
    line.textContent = text;
    term.output.appendChild(line);
    term.output.scrollTop = term.output.scrollHeight;
}

function termCommandLine(command) {
    const line = document.createElement('div');
    line.innerHTML = '<span class="term-cmd">siswa@dwiguna:~$</span> ';
    line.appendChild(document.createTextNode(command));
    term.output.appendChild(line);
    term.output.scrollTop = term.output.scrollHeight;
}

function termBoot() {
    if (term.ready || !term.output) return;
    term.ready = true;
    TEXTS.terminal_motd.trim().split('\n').forEach((line) => termPrint(line, 'term-dim'));
    termPrint('');
}

function runTerminal(raw) {
    const command = raw.trim();
    if (!command) return;
    termCommandLine(command);
    term.history.push(command);
    term.historyIndex = term.history.length;

    const [name, ...args] = command.split(/\s+/);
    const argument = args.join(' ');

    switch (name.toLowerCase()) {
        case 'help':
            termPrint('Perintah yang tersedia:', 'term-ok');
            termPrint('  help                 tampilkan bantuan');
            termPrint('  ls                   isi folder galeri');
            termPrint(`  cd <kategori>        buka kategori (${CATEGORIES.map((category) => category.slug).join('/')})`);
            termPrint('  open <app|foto>      buka aplikasi atau foto');
            termPrint('  wallpaper <nama>     dusk | lavender | mint | midnight');
            termPrint('  date                 tanggal & waktu');
            termPrint('  whoami               pengguna saat ini');
            termPrint('  neofetch             informasi sistem');
            termPrint('  osver                menampilkan versi OS (mungkin)');
            termPrint('  clear                bersihkan layar');
            termPrint('  exit                 tutup terminal');
            break;
        case 'ls':
            if (!explorerState.path) {
                CATEGORIES.forEach((category) => {
                    termPrint(`  ${category.label.toUpperCase()}/        ${category.count} foto`);
                });
                termPrint('  Baca Saya.txt');
                termPrint('  Tentang Sekolah.txt');
            } else {
                PHOTOS.filter((photo) => photo.category === explorerState.path).forEach((photo) => {
                    termPrint(`  ${photo.title}  —  ${photo.size}`);
                });
            }
            break;
        case 'cd': {
            const slug = argument.toLowerCase();
            if (!slug || !CATEGORY_BY_SLUG.has(slug)) {
                termPrint(`Kategori tidak ditemukan. Coba: ${CATEGORIES.map((category) => category.slug).join(', ')}.`, 'term-err');
                break;
            }
            setExplorerPath(slug);
            openApp('gallery');
            termPrint(`Membuka Galeri Sekolah \\ ${CATEGORY_BY_SLUG.get(slug).label}`, 'term-ok');
            break;
        }
        case 'open': {
            const key = argument.toLowerCase();
            if (APPS[key]) {
                openApp(key);
                termPrint(`Membuka ${APPS[key].title}…`, 'term-ok');
            } else if (PHOTO_BY_ID.has(key)) {
                openViewer(key);
                termPrint(`Membuka foto ${PHOTO_BY_ID.get(key).title}…`, 'term-ok');
            } else {
                termPrint(`Tidak ada aplikasi atau foto bernama "${argument}".`, 'term-err');
            }
            break;
        }
        case 'wallpaper': {
            const allowed = ['dusk', 'lavender', 'mint', 'midnight'];
            if (!allowed.includes(argument.toLowerCase())) {
                termPrint(`Wallpaper tersedia: ${allowed.join(', ')}`, 'term-err');
                break;
            }
            settings.wallpaper = argument.toLowerCase();
            applySettings(true);
            termPrint(`Wallpaper diubah ke ${settings.wallpaper}.`, 'term-ok');
            break;
        }
        case 'date':
            termPrint(new Date().toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'medium' }));
            break;
        case 'whoami':
            termPrint('siswa');
            break;
        case 'neofetch':
            termPrint('        ❤        siswa@dwiguna', 'term-ok');
            termPrint('       / \\       -----------------');
            termPrint('      /   \\      OS: Galeri Sekolah OS 1.0');
            termPrint('     /     \\     Shell: gso-sh');
            termPrint('    /       \\    Foto: ' + PHOTOS.length + ' berkas');
            termPrint('   /         \\   Tema: ' + settings.wallpaper + ' / ' + settings.accent);
            termPrint('  /___________\\  Resolusi: ' + window.innerWidth + 'x' + window.innerHeight);
            break;
        case 'osver':
            termPrint('Membuka winver…', 'term-ok');
            openApp('winver');
            break;
        case 'clear':
        case 'cls':
            term.output.innerHTML = '';
            break;
        case 'exit':
            closeWindow(winEls.get('terminal'));
            break;
        default:
            termPrint(`gso-sh: perintah tidak ditemukan: ${name}. Ketik 'help'.`, 'term-err');
    }
    termPrint('');
}

function setupTerminal() {
    term.output = $('#term-output');
    term.input = $('#term-input');

    if (!term.output || !term.input) return;

    $('#term-form').addEventListener('submit', (event) => {
        event.preventDefault();
        const value = term.input.value;
        term.input.value = '';
        runTerminal(value);
    });

    term.input.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (term.historyIndex > 0) {
                term.historyIndex -= 1;
                term.input.value = term.history[term.historyIndex] ?? '';
            }
        }
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (term.historyIndex < term.history.length - 1) {
                term.historyIndex += 1;
                term.input.value = term.history[term.historyIndex] ?? '';
            } else {
                term.historyIndex = term.history.length;
                term.input.value = '';
            }
        }
    });

    winEls.get('terminal')?.addEventListener('pointerdown', () => {
        if (!window.getSelection()?.toString()) {
            window.setTimeout(() => term.input.focus({ preventScroll: true }), 0);
        }
    });

    termBoot();
}

/* =========================================================================
   Settings
   ========================================================================= */

function setupSettings() {
    applySettings(false);

    $$('#wallpaper-swatches .swatch').forEach((button) => {
        button.addEventListener('click', () => {
            settings.wallpaper = button.dataset.wallpaper;
            applySettings(true);
            toast('Wallpaper diubah', button.textContent.trim());
            blip(620, 0.05);
        });
    });

    $$('#accent-swatches .accent-dot').forEach((button) => {
        button.addEventListener('click', () => {
            settings.accent = button.dataset.accent;
            applySettings(true);
            blip(700, 0.04);
        });
    });

    $('#toggle-scanlines')?.addEventListener('change', (event) => {
        settings.scanlines = event.target.checked;
        applySettings(true);
    });

    $('#toggle-glow')?.addEventListener('change', (event) => {
        settings.glow = event.target.checked;
        applySettings(true);
    });

    $('#toggle-sound')?.addEventListener('change', (event) => {
        settings.sound = event.target.checked;
        applySettings(true);
        blip(600, 0.05);
    });

    $('#settings-reset')?.addEventListener('click', () => {
        settings = { ...DEFAULT_SETTINGS };
        applySettings(true);
        toast('Pengaturan direset', 'Tampilan kembali ke awal.');
        blip(420, 0.08);
    });

    const browser = $('#settings-browser');
    if (browser) {
        const agent = navigator.userAgent;
        browser.textContent = /Firefox\//.test(agent)
            ? 'Mozilla Firefox'
            : /Edg\//.test(agent)
              ? 'Microsoft Edge'
              : /Chrome\//.test(agent)
                ? 'Google Chrome'
                : /Safari\//.test(agent)
                  ? 'Safari'
                  : 'Peramban tidak dikenal';
    }
}

/* =========================================================================
   Start menu, clock, boot, shutdown
   ========================================================================= */

function isStartMenuOpen() {
    const menu = $('#start-menu');
    return menu && !menu.hidden;
}

function openStartMenu() {
    closeContextMenu();
    closeDialog();
    const menu = $('#start-menu');
    const shade = $('#start-shade');
    menu.hidden = false;
    shade.hidden = false;
    $('#start-button').setAttribute('aria-expanded', 'true');
    window.setTimeout(() => $('#start-search')?.focus({ preventScroll: true }), 40);
}

function closeStartMenu() {
    const menu = $('#start-menu');
    const shade = $('#start-shade');
    if (menu) menu.hidden = true;
    if (shade) shade.hidden = true;
    $('#start-button')?.setAttribute('aria-expanded', 'false');
}

function toggleStartMenu() {
    if (isStartMenuOpen()) closeStartMenu();
    else openStartMenu();
    blip(520, 0.04);
}

function setupStartMenu() {
    $('#start-button').addEventListener('click', (event) => {
        event.stopPropagation();
        toggleStartMenu();
    });

    $('#start-shade').addEventListener('click', closeStartMenu);

    $('#start-menu').addEventListener('click', (event) => {
        if (event.target.closest('[data-open]')) closeStartMenu();
    });

    $('#start-search').addEventListener('input', (event) => {
        const query = event.target.value.trim().toLowerCase();
        $$('.start-app').forEach((button) => {
            button.classList.toggle('hidden', query !== '' && !button.dataset.name.includes(query));
        });
    });

    $('#start-search').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            const first = $('.start-app:not(.hidden)');
            if (first) {
                openApp(first.dataset.open);
                closeStartMenu();
            }
        }
    });

    $('#shutdown-button').addEventListener('click', () => {
        closeStartMenu();
        $('#shutdown-screen').hidden = false;
        blip(300, 0.14, 'triangle', 0.05);
    });

    $('#restart-button').addEventListener('click', () => {
        sessionStorage.removeItem('gso:booted');
        window.location.reload();
    });
}

function tickClock() {
    const now = new Date();
    const time = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
    const date = now.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeNode = $('#clock-time');
    const dateNode = $('#clock-date');
    if (timeNode) timeNode.textContent = time;
    if (dateNode) dateNode.textContent = date;
}

function setupGlobalShortcuts() {
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            if (openContextNode) return closeContextMenu();
            if (openDialogNode) return closeDialog();
            if (isStartMenuOpen()) return closeStartMenu();
            clearIconSelection();
            return;
        }

        const typing = event.target.closest('input, textarea, [contenteditable="true"]');
        if (typing) return;

        const viewerWin = winEls.get('viewer');
        if (viewerWin && viewerWin.classList.contains('active') && !viewerWin.hidden) {
            if (event.key === 'ArrowLeft') stepViewer(-1);
            if (event.key === 'ArrowRight') stepViewer(1);
        }

        if (event.key === 'Enter') {
            const selected = $('.desk-icon.selected');
            if (selected) openApp(selected.dataset.open);
        }
    });

    document.addEventListener('pointerdown', (event) => {
        if (openContextNode && !event.target.closest('.context-menu')) closeContextMenu();
    });

    document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-open]');
        if (!trigger || trigger.classList.contains('desk-icon')) return;
        openApp(trigger.dataset.open);
    });

    window.addEventListener('resize', () => {
        const layerRect = windowsLayer.getBoundingClientRect();
        $$('.window', windowsLayer).forEach((win) => {
            if (win.hidden || isMaximized(win)) return;
            const left = parseFloat(win.style.left) || 0;
            const top = parseFloat(win.style.top) || 0;
            const width = win.offsetWidth;
            const height = win.offsetHeight;
            win.style.left = `${clamp(left, 0, Math.max(0, layerRect.width - width))}px`;
            win.style.top = `${clamp(top, 0, Math.max(0, layerRect.height - height))}px`;
        });
    });
}

/* ------------------------------ boot ------------------------------ */

let bootFinished = false;

function finishBoot(immediate = false) {
    if (bootFinished) return;
    bootFinished = true;
    const screen = $('#boot-screen');
    document.body.classList.remove('boot-lock');
    sessionStorage.setItem('gso:booted', '1');

    if (immediate) {
        screen.hidden = true;
    } else {
        screen.classList.add('done');
        window.setTimeout(() => {
            screen.hidden = true;
        }, 500);
    }
}

function runBoot(alreadyBooted) {
    const progress = $('#boot-progress');
    const status = $('#boot-status');
    const messages = ['memuat ruang kelas…', 'menyiapkan galeri…', 'menyalakan wallpaper…', 'hampir siap…'];

    if (alreadyBooted) {
        finishBoot(true);
        return;
    }

    let value = 0;
    let messageIndex = 0;
    let settled = false;

    function welcome() {
        openApp('gallery');
        toast('Selamat datang ❤', 'Galeri Sekolah siap dijelajahi. Klik dua kali folder atau foto.');
    }

    function settle(withWelcome) {
        if (settled) return;
        settled = true;
        window.clearInterval(timer);
        window.removeEventListener('pointerdown', skip);
        window.removeEventListener('keydown', skip);
        if (withWelcome) window.setTimeout(welcome, 420);
    }

    function skip() {
        if (progress) progress.style.width = '100%';
        finishBoot(false);
        settle(true);
    }

    const timer = window.setInterval(() => {
        value = Math.min(100, value + Math.random() * 16 + 6);
        if (progress) progress.style.width = `${value}%`;
        if (status && value > 30 && messageIndex < 1) {
            messageIndex = 1;
            status.textContent = messages[1];
        }
        if (status && value > 62 && messageIndex < 2) {
            messageIndex = 2;
            status.textContent = messages[2];
        }
        if (value >= 100) {
            window.clearInterval(timer);
            if (status) status.textContent = messages[3];
            window.setTimeout(() => {
                finishBoot(false);
                settle(true);
            }, 220);
        }
    }, 120);

    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
}

/* =========================================================================
   Init
   ========================================================================= */

function init() {
    $$('.window').forEach(setupWindow);
    setupDesktopIcons();
    setupExplorer();
    setupDDrive();
    setupCDrive();
    setupViewer();
    setupNotepad();
    setupGuestbook();
    setupTerminal();
    setupSettings();
    setupStartMenu();
    setupGlobalShortcuts();

    $('#winver-ok')?.addEventListener('click', () => closeWindow(winEls.get('winver')));

    tickClock();
    window.setInterval(tickClock, 1000);

    const alreadyBooted = sessionStorage.getItem('gso:booted') === '1';
    runBoot(alreadyBooted);
}

init();
