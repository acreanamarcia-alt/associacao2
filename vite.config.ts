import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Copia src/assets para <outDir>/src/assets de forma idempotente apenas no build principal
 * do cliente (antes do closeBundle do VitePWA), evitando duplicação/conflitos com sub-builds
 * e garantindo que URLs absolutas à raiz (/src/assets/...) funcionem em produção.
 */
function copyUnbundledSrcAssetsPlugin(): Plugin {
  let resolvedOutDir = path.resolve(rootDir, 'dist');
  let shouldRunCopy = true;
  let hasCopied = false;

  return {
    name: 'copy-unbundled-src-assets',
    apply: 'build',
    configResolved(config: ResolvedConfig) {
      resolvedOutDir = path.isAbsolute(config.build.outDir)
        ? config.build.outDir
        : path.resolve(config.root, config.build.outDir);

      // Evita executar em builds SSR ou no sub-build isolado do Service Worker
      const isSsr = Boolean(config.build.ssr);
      const isLibOrSw = Boolean(config.build.lib);
      shouldRunCopy = !isSsr && !isLibOrSw;
      hasCopied = false;
    },
    writeBundle() {
      if (!shouldRunCopy || hasCopied) {
        return;
      }
      hasCopied = true;

      const srcAssets = path.resolve(rootDir, 'src/assets');
      const distAssets = path.resolve(resolvedOutDir, 'src/assets');

      if (!fs.existsSync(resolvedOutDir) || !fs.existsSync(srcAssets)) {
        return;
      }

      // Limpa resíduos antigos em <outDir>/src/assets sem interferir no restante do outDir
      if (fs.existsSync(distAssets)) {
        fs.rmSync(distAssets, { recursive: true, force: true });
      }
      fs.mkdirSync(path.dirname(distAssets), { recursive: true });

      fs.cpSync(srcAssets, distAssets, {
        recursive: true,
        force: true,
        filter: (srcPath) => {
          const base = path.basename(srcPath);
          return base !== '.DS_Store' && base !== 'Thumbs.db' && base !== '.gitkeep';
        },
      });
    },
  };
}

export default defineConfig(() => {
  return {
    base: '/',
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      chunkSizeWarningLimit: 1400,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-pdf',
                test: /node_modules[\\/](pdfjs-dist|jspdf|jspdf-autotable|html2canvas)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-charts',
                test: /node_modules[\\/](recharts|d3-.*|victory-vendor)[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 15,
              },
            ],
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        manifestFilename: 'manifest.webmanifest',
        registerType: 'autoUpdate',
        includeAssets: [
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'assets/radio-boas-novas-logo.svg',
        ],
        manifest: {
          id: '/',
          name: 'Recanto Social Bom Pastor — Projeto Sopão',
          short_name: 'Sopão Acre',
          description:
            'Portal institucional, acervo histórico, central de voluntariado e E-book Digital (PDF + Áudio) da Associação Recanto Social Bom Pastor em Plácido de Castro, Acre.',
          theme_color: '#1E5631',
          background_color: '#FBF9F5',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          lang: 'pt-BR',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        injectManifest: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: [
            '**/sw.js',
            '**/sw.mjs',
            '**/workbox-*.js',
            'src/assets/**',
            'assets/extracted/**',
            'assets/aistudio/**',
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
          navigateFallback: 'index.html',
        },
      }),
      copyUnbundledSrcAssetsPlugin(),
    ],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
