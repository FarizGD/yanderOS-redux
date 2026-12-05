import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('public/drive');
const storageRoot = path.resolve('storage/app/public');
const EXECUTABLE_SUFFIX = '.exe.html';

/**
 * Keep the published drive folders in sync with the repository's source
 * folders. This makes `npm run build` work locally as well as in CI.
 */
async function syncDrive(drive) {
    const source = path.join(storageRoot, drive);
    const target = path.join(root, drive);

    try {
        const info = await stat(source);
        if (!info.isDirectory()) return;
    } catch {
        return;
    }

    await rm(target, { recursive: true, force: true });
    await mkdir(target, { recursive: true });
    await cp(source, target, { recursive: true });
    // Keep the placeholder file that is tracked in git.
    await writeFile(path.join(target, '.gitkeep'), '');
}

await syncDrive('c');
await syncDrive('d');

function readAttribute(tag, name) {
    const pattern = new RegExp(
        '\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s"\'=<>`]+))',
        'i',
    );
    const match = tag.match(pattern);
    return match ? (match[1] ?? match[2] ?? match[3] ?? '') : null;
}

function normalizeFileTypes(value) {
    if (!value) return [];
    return [...new Set(
        String(value)
            .split(/[\s,;]+/)
            .map(extension => extension.trim().toLowerCase().replace(/^\./, ''))
            .filter(Boolean),
    )];
}

/**
 * Application packages can declare file associations with:
 *   <meta name="yanderos-file-types" content=".note,.todo">
 * and an optional display name with:
 *   <meta name="yanderos-app-name" content="My App.exe">
 */
async function readAppMetadata(absolute, name) {
    const metadata = {
        displayName: name.slice(0, -5),
        fileTypes: [],
    };

    try {
        const html = await readFile(absolute, 'utf8');
        const metaTags = html.match(/<meta\b[^>]*>/gi) || [];

        for (const tag of metaTags) {
            const metaName = (readAttribute(tag, 'name') || '').toLowerCase();
            const content = readAttribute(tag, 'content') || '';

            if (metaName === 'yanderos-file-types') {
                metadata.fileTypes = normalizeFileTypes(content);
            }
            if (metaName === 'yanderos-app-name' && content.trim()) {
                metadata.displayName = content.trim();
            }
        }
    } catch {
        // An unreadable package is still listed, just without associations.
    }

    return metadata;
}

async function walk(directory, drive, relative = '') {
    const entries = [];
    let names = [];

    try {
        names = await readdir(directory);
    } catch {
        return entries;
    }

    names.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

    for (const name of names) {
        if (name.startsWith('.')) continue;

        const absolute = path.join(directory, name);
        const childPath = relative ? relative + '/' + name : name;
        const info = await stat(absolute);

        if (info.isDirectory()) {
            entries.push({ name, path: childPath, type: 'dir' });
            entries.push(...await walk(absolute, drive, childPath));
        } else if (info.isFile()) {
            const extension = path.extname(name).slice(1).toLowerCase();
            const urlPath = childPath.split('/').map(encodeURIComponent).join('/');
            const entry = {
                name,
                path: childPath,
                type: 'file',
                extension,
                size: info.size,
                modified_at: Math.floor(info.mtimeMs / 1000),
                url: 'drive/' + drive + '/' + urlPath,
            };

            if (name.toLowerCase().endsWith(EXECUTABLE_SUFFIX)) {
                const metadata = await readAppMetadata(absolute, name);
                entry.kind = 'executable';
                entry.displayName = metadata.displayName;
                entry.fileTypes = metadata.fileTypes;
            }

            entries.push(entry);
        }
    }

    return entries;
}

const manifest = {
    c: await walk(path.join(root, 'c'), 'c'),
    d: await walk(path.join(root, 'd'), 'd'),
};

await writeFile('public/drive-manifest.json', JSON.stringify(manifest, null, 2) + '\n');

const executableCount = [...manifest.c, ...manifest.d].filter(entry => entry.kind === 'executable').length;
const associationCount = [...manifest.c, ...manifest.d]
    .filter(entry => entry.kind === 'executable')
    .reduce((total, entry) => total + entry.fileTypes.length, 0);
console.log(`Generated static drive manifest with ${executableCount} application package(s) and ${associationCount} file association(s).`);
