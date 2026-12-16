// FROZEN after P0 (first mate applies change requests).
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const r = (p) => resolve(import.meta.dirname, p);

const PAGES = {
  main: 'index.html',
  notfound: '404.html',
  bandipur: 'brands/bandipur.html',
  'gurkhas-guns': 'brands/gurkhas-guns.html',
  yeti: 'brands/yeti.html',
  highlander: 'brands/highlander.html',
  virgin: 'brands/virgin.html',
  challenger: 'brands/challenger.html',
  'dev-bottles': 'dev/bottles.html',
  'dev-scenes': 'dev/scenes.html',
};

/**
 * Preload the faces every page paints first (Bodoni Moda display + Inter Tight text), so the hero
 * title and nav never wait for the CSS to be parsed. Build only (hashed names exist only in the bundle).
 */
function preloadFonts() {
  const want = [/^bodoni-moda-latin-400-italic-.*\.woff2$/, /^bodoni-moda-latin-400-normal-.*\.woff2$/, /^inter-tight-latin-400-normal-.*\.woff2$/];
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const files = Object.keys(ctx.bundle).filter((f) => want.some((re) => re.test(f.split('/').pop())));
        return files.map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' }, injectTo: 'head-prepend' }));
      },
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [preloadFonts()],
  optimizeDeps: { entries: Object.values(PAGES) },
  server: {
    warmup: { clientFiles: ['src/main.js', 'src/brand.js'] },
    watch: { ignored: [resolve(import.meta.dirname, '.worktrees') + '/**', '**/dist/**', '**/.firstmate/**', '**/.lavish/**', '**/assets/brand/**'] },
  },
  build: {
    rollupOptions: {
      input: Object.fromEntries(Object.entries(PAGES).filter(([k]) => !k.startsWith('dev-')).map(([k, v]) => [k, r(v)])),
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis)[\\/]/ },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 800, // three.js core + RoomEnvironment/PMREM (~745 kB); loads lazily, full tier only
  },
});
