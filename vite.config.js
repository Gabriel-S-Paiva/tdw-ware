import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the build works from any folder (itch.io, GitHub Pages, a zip).
  base: './',
  build: {
    // Phaser alone is ~1.2MB minified; keep it in its own chunk and silence the size warning.
    chunkSizeWarningLimit: 1600,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined) } },
  },
});
