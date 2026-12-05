import { createReadStream, statSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

// Works on GitHub Pages project sites (/repository-name/) and on custom domains.
// Set BASE_PATH to override, for example BASE_PATH=/ npm run build.
const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = process.env.BASE_PATH ?? (repository ? `/${repository}/` : '/');

/**
 * Serve HTML files from `public/` (including application packages such as
 * `public/drive/c/Apps/Media Player.exe.html`) before Vite's SPA fallback runs.
 *
 * Vite's html fallback only looks for `.html` files under the project root, so
 * it rewrites requests like `/drive/c/Apps/Foo.exe.html` to the main
 * `index.html`. In development that made every `.exe.html` open yanderOS
 * recursively inside its own window.
 */
function servePublicHtml() {
    const handlerFor = publicDir => (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();

        let pathname;
        try {
            pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        } catch {
            return next();
        }

        if (!/\.html?$/i.test(pathname)) return next();

        // Requests may still include the configured Vite base.
        const basePath = base.endsWith('/') ? base.slice(0, -1) : base;
        if (basePath && basePath !== '/' && pathname.startsWith(basePath + '/')) {
            pathname = pathname.slice(basePath.length);
        }

        const root = path.resolve(publicDir);
        const filePath = path.resolve(root, '.' + pathname);
        if (!filePath.startsWith(root + path.sep)) return next();

        let info;
        try {
            info = statSync(filePath);
        } catch {
            // Never let a missing drive document fall back to the desktop shell.
            if (/^\/drive\//i.test(pathname)) {
                res.statusCode = 404;
                res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                res.end('Not found: ' + pathname);
                return;
            }
            return next();
        }
        if (!info.isFile()) return next();

        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Content-Length', info.size);
        res.setHeader('Cache-Control', 'no-cache');

        if (req.method === 'HEAD') {
            res.end();
            return;
        }

        createReadStream(filePath).pipe(res);
    };

    return {
        name: 'yanderos-serve-public-html',
        configureServer(server) {
            server.middlewares.use(handlerFor(server.config.publicDir));
        },
        configurePreviewServer(server) {
            server.middlewares.use(handlerFor(path.resolve(server.config.root, server.config.build.outDir)));
        },
    };
}

export default defineConfig({
    base,
    publicDir: 'public',
    plugins: [servePublicHtml()],
    build: {
        outDir: 'dist',
        emptyOutDir: true,
    },
});
