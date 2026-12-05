/*
 * yanderOS user storage.
 *
 * Browsers only give a static site like GitHub Pages client-side storage, so
 * uploads and installed .ydr packages live in IndexedDB (large binary quota,
 * Blob support). localStorage is still used for tiny preferences in desktop.js.
 */
// Vendored so there is no bare module specifier left for the browser to
// resolve. A bundler-less page used to fail with "Failed to resolve module
// specifier fflate" before the desktop could start.
import { strFromU8, unzipSync } from './vendor/fflate.mjs';

const DB_NAME = 'yanderos';
const DB_VERSION = 1;
const STORES = ['apps', 'files', 'meta'];
let dbPromise = null;

function hasIDB() {
    return typeof indexedDB !== 'undefined';
}

export function makeId(prefix = 'id') {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return prefix + '-' + crypto.randomUUID();
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

export function openDB() {
    if (!hasIDB()) return Promise.reject(new Error('This browser does not support IndexedDB.'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            for (const name of STORES) {
                if (!db.objectStoreNames.contains(name)) {
                    db.createObjectStore(name, { keyPath: name === 'meta' ? 'key' : 'id' });
                }
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Could not open IndexedDB.'));
        request.onblocked = () => reject(new Error('The storage database is blocked by another tab.'));
    });
    return dbPromise;
}

function requestResult(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Storage request failed.'));
    });
}

async function getAll(store) {
    const db = await openDB();
    return requestResult(db.transaction(store, 'readonly').objectStore(store).getAll());
}

async function put(store, value) {
    const db = await openDB();
    const transaction = db.transaction(store, 'readwrite');
    transaction.objectStore(store).put(value);
    await new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error('Could not save to storage.'));
        transaction.onabort = () => reject(transaction.error || new Error('Storage write aborted.'));
    });
    return value;
}

async function putMany(store, values) {
    if (!values.length) return [];
    const db = await openDB();
    const transaction = db.transaction(store, 'readwrite');
    const objectStore = transaction.objectStore(store);
    values.forEach(value => objectStore.put(value));
    await new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error('Could not save to storage.'));
        transaction.onabort = () => reject(transaction.error || new Error('Storage write aborted.'));
    });
    return values;
}

async function remove(store, id) {
    const db = await openDB();
    const transaction = db.transaction(store, 'readwrite');
    transaction.objectStore(store).delete(id);
    await new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error('Could not delete from storage.'));
    });
}

/* ------------------------------------------------------------------ */
/* Installed .ydr packages                                             */
/* ------------------------------------------------------------------ */

export const listApps = () => getAll('apps');
export const saveApp = record => put('apps', record);
export const removeApp = id => remove('apps', id);

/* ------------------------------------------------------------------ */
/* Uploaded user files                                                 */
/* ------------------------------------------------------------------ */

export const listFiles = () => getAll('files');
export const saveFile = record => put('files', record);
export const saveFiles = records => putMany('files', records);
export const removeFile = id => remove('files', id);

/* ------------------------------------------------------------------ */
/* Small metadata records (seeding, migration markers, etc.)           */
/* ------------------------------------------------------------------ */

export async function getMeta(key) {
    const db = await openDB();
    const record = await requestResult(db.transaction('meta', 'readonly').objectStore('meta').get(key));
    return record?.value ?? null;
}

export const setMeta = (key, value) => put('meta', { key, value });
export const removeMeta = key => remove('meta', key);

export async function clearUserData() {
    const db = await openDB();
    const transaction = db.transaction(['apps', 'files'], 'readwrite');
    transaction.objectStore('apps').clear();
    transaction.objectStore('files').clear();
    await new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error('Could not clear storage.'));
    });
}

/**
 * Factory reset helper: close and delete the entire yanderOS database so the
 * next page load recreates every store from scratch (including meta records).
 */
export async function resetStorage() {
    if (!hasIDB()) return;
    let db = null;
    try {
        db = await openDB();
        const transaction = db.transaction(STORES, 'readwrite');
        STORES.forEach(name => transaction.objectStore(name).clear());
        await new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error || new Error('Could not clear storage.'));
            transaction.onabort = () => reject(transaction.error || new Error('Storage clear aborted.'));
        });
    } catch { /* continue with database deletion below */ }

    if (db) {
        try { db.close(); } catch { /* ignore */ }
    }
    dbPromise = null;
    await new Promise((resolve, reject) => {
        const request = indexedDB.deleteDatabase(DB_NAME);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error || new Error('Could not remove the storage database.'));
        // Another tab may still hold the database open. The stores above are
        // already emptied; reloading finishes the deletion, so treat "blocked"
        // as a soft success.
        request.onblocked = () => resolve();
    });
}

/* ------------------------------------------------------------------ */
/* Quota helpers                                                       */
/* ------------------------------------------------------------------ */

export async function storageEstimate() {
    try {
        if (!navigator.storage?.estimate) return null;
        const { usage = 0, quota = 0 } = await navigator.storage.estimate();
        return { usage, quota };
    } catch {
        return null;
    }
}

export async function requestPersistentStorage() {
    try {
        if (!navigator.storage?.persist) return false;
        return await navigator.storage.persist();
    } catch {
        return false;
    }
}

export async function storagePersisted() {
    try {
        if (!navigator.storage?.persisted) return false;
        return await navigator.storage.persisted();
    } catch {
        return false;
    }
}

/* ------------------------------------------------------------------ */
/* .ydr package parsing                                                */
/* ------------------------------------------------------------------ */

const MIME_BY_EXTENSION = {
    svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
    gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', bmp: 'image/bmp', avif: 'image/avif',
};

export const ICON_EXTENSIONS = Object.keys(MIME_BY_EXTENSION);

function extensionOfName(name = '') {
    const clean = String(name).split('?')[0];
    const index = clean.lastIndexOf('.');
    return index === -1 ? '' : clean.slice(index + 1).toLowerCase();
}

function slugify(value) {
    return String(value || 'application').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'application';
}

function normalizeFileTypes(raw) {
    if (!raw) return [];
    const list = Array.isArray(raw) ? raw : String(raw).split(/[,\s;]+/);
    return [...new Set(list.map(value => String(value).trim().replace(/^\./, '').toLowerCase()).filter(Boolean))];
}

/**
 * Read a .ydr ZIP package (manifest.json + .exe.html + optional icon) from an
 * ArrayBuffer. Returns everything the desktop needs without touching storage.
 */
export function parseYdrPackage(arrayBuffer) {
    let files;
    try {
        const input = new Uint8Array(arrayBuffer);
        if (input.byteLength > 25_000_000) throw new Error('Package is larger than 25 MB.');
        files = unzipSync(input);
    } catch (error) {
        if (error?.message?.includes('larger than 25 MB')) throw error;
        throw new Error('This file is not a valid .ydr (ZIP) package.');
    }

    const entries = Object.entries(files)
        .filter(([name]) => !name.endsWith('/'))
        .filter(([name]) => !/(^|\/)__MACOSX\//.test(name) && !/(^|\/)\._/.test(name));

    const expandedSize = entries.reduce((total, [, bytes]) => total + bytes.byteLength, 0);
    if (expandedSize > 60_000_000) throw new Error('Package expands to more than 60 MB.');

    const manifests = entries
        .filter(([name]) => /(^|\/)manifest\.json$/i.test(name))
        .sort((a, b) => a[0].length - b[0].length);

    if (!manifests.length) throw new Error('The package does not contain manifest.json.');

    const [manifestPath, manifestBytes] = manifests[0];
    const baseDir = manifestPath.includes('/') ? manifestPath.slice(0, manifestPath.lastIndexOf('/') + 1) : '';
    let manifest;
    try {
        manifest = JSON.parse(strFromU8(manifestBytes));
    } catch {
        throw new Error('manifest.json is not valid JSON.');
    }
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
        throw new Error('manifest.json must contain a JSON object.');
    }

    const findEntry = (name) => {
        const clean = String(name || '').replace(/^\.\//, '');
        const candidates = [baseDir + clean, clean];
        for (const candidate of candidates) {
            const found = entries.find(([entryName]) => entryName === candidate);
            if (found) return found;
        }
        return null;
    };

    let entryFile = manifest.entry ? findEntry(manifest.entry) : null;
    if (!entryFile) {
        entryFile = entries
            .filter(([name]) => /\.exe\.html$/i.test(name) || /\.html$/i.test(name))
            .sort((a, b) => a[0].length - b[0].length)[0] || null;
    }
    if (!entryFile) throw new Error('The package does not contain an .exe.html entry file.');
    if (!/\.html$/i.test(entryFile[0])) throw new Error('The package entry must be an .html or .exe.html file.');

    const entryName = entryFile[0].slice(baseDir.length).replace(/^\/+/, '')
        .split('/').filter(part => part && part !== '.' && part !== '..').join('/');
    let html;
    try {
        html = strFromU8(entryFile[1]);
    } catch {
        throw new Error('Could not read the package entry file as text.');
    }
    if (!html.trim()) throw new Error('The package entry file is empty.');

    let iconFile = manifest.icon ? findEntry(manifest.icon) : null;
    if (!iconFile) {
        iconFile = entries.find(([name]) => {
            const remainder = baseDir && name.startsWith(baseDir) ? name.slice(baseDir.length) : name;
            return !remainder.includes('/') && ICON_EXTENSIONS.includes(extensionOfName(name));
        }) || null;
    }

    let iconBlob = null;
    let iconType = '';
    let iconName = '';
    if (iconFile) {
        iconName = iconFile[0].slice(baseDir.length).replace(/^\/+/, '')
            .split('/').filter(part => part && part !== '.' && part !== '..').join('/');
        iconType = MIME_BY_EXTENSION[extensionOfName(iconName)] || 'application/octet-stream';
        iconBlob = new Blob([iconFile[1]], { type: iconType });
    }

    const name = String(manifest.name || manifest.title || entryName.replace(/\.exe\.html$/i, '').replace(/\.html$/i, '')).trim();
    if (!name) throw new Error('manifest.json must include a "name" field.');

    const size = expandedSize;
    const version = String(manifest.version || '1.0.0');
    const id = String(manifest.id || (slugify(name) + '-' + slugify(version)))
        .replace(/[^a-zA-Z0-9._-]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 80) || slugify(name);

    return {
        manifest: {
            ...manifest,
            id,
            name,
            version,
            author: manifest.author ? String(manifest.author) : '',
            description: manifest.description ? String(manifest.description) : '',
            fileTypes: normalizeFileTypes(manifest.fileTypes || manifest.filetypes || manifest['file-types'] || manifest.extensions),
        },
        id,
        name,
        version,
        author: manifest.author ? String(manifest.author) : '',
        description: manifest.description ? String(manifest.description) : '',
        fileTypes: normalizeFileTypes(manifest.fileTypes || manifest.filetypes || manifest['file-types'] || manifest.extensions),
        html,
        entryName,
        iconBlob,
        iconType,
        iconName,
        fileCount: entries.length,
        size,
        manifestText: JSON.stringify(manifest, null, 2),
    };
}

/* ------------------------------------------------------------------ */
/* Backup export / import                                              */
/* ------------------------------------------------------------------ */

const BACKUP_FORMAT = 'yanderos-backup';
const BACKUP_VERSION = 1;

async function blobToBase64(blob) {
    if (!blob) return '';
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    const chunk = 0x8000;
    for (let index = 0; index < bytes.length; index += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
    }
    return btoa(binary);
}

function base64ToBlob(value, type) {
    if (!value) return null;
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: type || 'application/octet-stream' });
}

export async function exportBackup() {
    const [apps, files] = await Promise.all([listApps(), listFiles()]);
    const payload = {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        apps: await Promise.all(apps.map(async app => ({
            ...app,
            icon: undefined,
            iconBase64: await blobToBase64(app.icon || null),
        }))),
        files: await Promise.all(files.map(async file => ({
            ...file,
            blob: undefined,
            dataBase64: await blobToBase64(file.blob || null),
        }))),
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const stamp = new Date().toISOString().slice(0, 10);
    return { blob, filename: 'yanderos-backup-' + stamp + '.json' };
}

export async function importBackup(text) {
    let payload;
    try {
        payload = JSON.parse(text);
    } catch {
        throw new Error('The backup file is not valid JSON.');
    }
    if (!payload || payload.format !== BACKUP_FORMAT) throw new Error('This is not a yanderOS backup file.');
    if (Number(payload.version) > BACKUP_VERSION) throw new Error('This backup was made by a newer version of yanderOS.');

    const apps = (Array.isArray(payload.apps) ? payload.apps : []).map(app => {
        if (!app || !app.id || !app.html) return null;
        return {
            id: String(app.id),
            name: String(app.name || app.id),
            version: String(app.version || '1.0.0'),
            author: app.author ? String(app.author) : '',
            description: app.description ? String(app.description) : '',
            entry: String(app.entry || app.entryName || 'app.exe.html'),
            fileTypes: normalizeFileTypes(app.fileTypes),
            html: String(app.html),
            icon: base64ToBlob(app.iconBase64, app.iconType),
            iconType: app.iconType || '',
            size: Number(app.size) || 0,
            installedAt: app.installedAt || new Date().toISOString(),
        };
    }).filter(Boolean);

    const files = (Array.isArray(payload.files) ? payload.files : []).map(file => {
        if (!file || !file.id || !file.path) return null;
        return {
            id: String(file.id),
            name: String(file.name || file.path.split('/').pop()),
            path: String(file.path).replace(/^\/+/, ''),
            extension: String(file.extension || extensionOfName(file.name || file.path)).toLowerCase(),
            type: String(file.type || 'application/octet-stream'),
            size: Number(file.size) || 0,
            modifiedAt: Number(file.modifiedAt) || Math.floor(Date.now() / 1000),
            blob: base64ToBlob(file.dataBase64, file.type),
        };
    }).filter(Boolean);

    await putMany('apps', apps);
    await putMany('files', files);
    return { apps: apps.length, files: files.length };
}
