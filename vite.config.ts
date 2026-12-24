import { iwsdkDev } from '@iwsdk/vite-plugin-dev';
import { defineConfig } from 'vite';

/** Skrót commita w automatycznym wdrożeniu. Widać go w trybie `?debug=1`. */
const buildId = process.env.GITHUB_SHA?.slice(0, 7) ?? 'lokalnie';

export default defineConfig({
  // Adresy względne: aplikacja działa także w podkatalogu, tak jak na GitHub Pages.
  base: './',
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
  },
  plugins: [
    iwsdkDev({
      bundle: {
        // Funkcje biblioteki, z których aplikacja nie korzysta. Dzięki temu pakiet jest mniejszy.
        exclude: [
          'audio',
          'camera',
          'environmentRaycast',
          'gaze',
          'grabbing',
          'layers',
          'locomotion',
          'physics',
          'sceneUnderstanding',
          'spatialUI',
        ],
      },
    }),
  ],
  resolve: {
    dedupe: ['three'],
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1500,
  },
});
