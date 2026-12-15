import { fileURLToPath } from 'node:url';
import { Features } from 'lightningcss';
import { defineConfig, normalizePath } from 'vite';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';

const local = (path: string) => fileURLToPath(new URL('../../packages/' + path, import.meta.url));

// Development reads the workspace sources even when dist/ has not been built yet.
const sourceAliases: Record<string, string> = {
  '@tokenroll/juice/fonts.css': local('juice/assets/fonts.css'),
  '@tokenroll/juice/styles.css': local('juice/src/styles.css'),
  '@tokenroll/juice-vue/styles.css': local('juice/src/styles.css'),
  '@tokenroll/juice-vue/styles/examples.css': local('juice/src/styles.css'),
  '@tokenroll/juice-vue/styles/briefing.css': local('juice/src/styles.css'),
  '@tokenroll/juice/styles/briefing.css': local('juice/src/styles.css'),
  '@tokenroll/juice/core': local('juice/src/core.ts'),
  '@tokenroll/juice/motion': local('juice/src/motion.tsx'),
  '@tokenroll/juice/sound': local('juice/src/sound.ts'),
  '@tokenroll/juice': local('juice/src/index.ts'),
  '@tokenroll/juice-vue': local('vue/src/index.ts'),
};

export default defineConfig(({ command }) => ({
  // Keep min/max-width queries readable by embedded browsers that don't
  // understand range syntax, without rewriting unrelated selectors like :dir.
  css: { lightningcss: { include: Features.MediaRangeSyntax } },
  plugins: [
    react(),
    vue(),
    {
      name: 'shared-juice-core',
      apply: 'build',
      enforce: 'pre',
      // The packages are standalone. This site builds both from one checkout,
      // so a Vue example can reuse the core the React playground already loaded.
      resolveId(source, importer) {
        // main.tsx already imports the full sheet for this catalog. Skip the
        // individual browser slices only in this full-library demo.
        if (source === '@tokenroll/juice') return local('juice/dist/index.js');
        if (source === '@tokenroll/juice-vue') return local('vue/dist/index.js');
        if (source === '@tokenroll/juice/motion') return local('juice/dist/motion.js');
        if (/^@tokenroll\/juice(?:-vue)?\/styles\/(briefing|examples)\.css$/.test(source)) {
          return local('juice/dist/styles.css');
        }
        if (source === './internal/core.js' && importer?.startsWith(local('vue/dist/'))) {
          return local('juice/dist/core.js');
        }
      },
    },
    {
      name: 'preload-ui-font',
      transformIndexHtml(_, { bundle }) {
        // Match the URL used by fonts.css in both the workspace and a built site.
        const font = command === 'serve'
          ? '@fs/' + normalizePath(local('juice/assets/fonts/inter.woff2')).replace(/^\//, '')
          : Object.keys(bundle ?? {}).find((path) => /\/inter-[^/]+\.woff2$/.test(path));
        return font
          ? [
              {
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'font',
                  type: 'font/woff2',
                  href: '/' + font,
                  crossorigin: 'anonymous',
                },
              },
            ]
          : [];
      },
    },
  ],
  resolve: {
    // Both packages ship the same generated sheet. Examples remain standalone
    // while the site only loads one copy when changing frameworks.
    alias: command === 'serve' ? sourceAliases : { '@tokenroll/juice-vue/styles.css': '@tokenroll/juice/styles.css' },
    dedupe: ['react', 'react-dom', 'vue', 'motion'],
  },
  build: {
    modulePreload: {
      // Lazy Vue previews can import helpers from the already running site entry.
      // Preloading that entry again starts a redundant request in WebKit.
      resolveDependencies(_file, dependencies, { hostType }) {
        return hostType === 'js'
          ? dependencies.filter((path) => !/^assets\/index-[^/]+\.js$/.test(path))
          : dependencies;
      },
    },
  },
  // All site assets are same-origin. Vary: Origin otherwise gives WebKit
  // separate cache entries for the font preload and the stylesheet request.
  server: { port: 4320, cors: false },
  preview: { cors: false },
}));
