import { readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('public/drive');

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
            entries.push({
                name,
                path: childPath,
                type: 'file',
                extension,
                size: info.size,
                modified_at: Math.floor(info.mtimeMs / 1000),
                url: 'drive/' + drive + '/' + urlPath,
            });
        }
    }

    return entries;
}

const manifest = {
    c: await walk(path.join(root, 'c'), 'c'),
    d: await walk(path.join(root, 'd'), 'd'),
};

await writeFile('public/drive-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('Generated static drive manifest.');
