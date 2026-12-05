# Vendored modules

## fflate.mjs

- Upstream: https://github.com/101arrowz/fflate
- Version: 0.8.3
- File: `esm/browser.js`
- License: MIT

Copied here so `resources/js/storage.js` can import a relative module instead of
the bare `fflate` specifier. That keeps startup working even when the source
files are served without Vite/bundler resolution.

To update, copy `node_modules/fflate/esm/browser.js` over `fflate.mjs` and
update the version above.
