import { defineConfig } from 'vite';

export default defineConfig({
    base: '/yanderOS-redux/',
    publicDir: 'public',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
    },
});
