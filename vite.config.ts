import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {build as esbuild} from 'esbuild';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin, type ResolvedConfig} from 'vite';

function generateBuildVersion(): string {
  if (process.env.CSC_BUILD_VERSION && process.env.CSC_BUILD_VERSION.trim()) {
    return process.env.CSC_BUILD_VERSION.trim();
  }
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `csc-${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}`;
}

function buildVersionMetaPlugin(buildVersion: string): Plugin {
  return {
    name: 'csc-dost-build-version-meta',
    transformIndexHtml(html) {
      const metaTag = `    <meta name="csc-build" content="${buildVersion}" />\n`;
      if (html.includes('name="csc-build"')) {
        return html.replace(/<meta\s+name="csc-build"\s+content="[^"]*"\s*\/?>/i, `<meta name="csc-build" content="${buildVersion}" />`);
      }
      return html.replace(/<\/head>/i, `${metaTag}  </head>`);
    },
  };
}

function buildExpressServerPlugin(buildVersion: string): Plugin {
  let resolvedConfig: ResolvedConfig | null = null;
  return {
    name: 'csc-dost-build-express-server',
    apply: 'build',
    configResolved(config) {
      resolvedConfig = config;
    },
    async closeBundle() {
      const rootDir = resolvedConfig?.root || process.cwd();
      const outDir = path.resolve(rootDir, resolvedConfig?.build.outDir || 'dist');
      const distIndexPath = path.join(outDir, 'index.html');
      const distAssetsDir = path.join(outDir, 'assets');
      const serverEntry = path.join(rootDir, 'server.ts');

      if (!fs.existsSync(serverEntry)) {
        return;
      }
      if (!fs.existsSync(distIndexPath)) {
        throw new Error(`[build-express-server] Compiled index.html not found at ${distIndexPath}`);
      }

      let distIndexHtml = fs.readFileSync(distIndexPath, 'utf-8');
      if (!distIndexHtml.includes('/assets/') || distIndexHtml.includes('/src/main.tsx')) {
        throw new Error(`[build-express-server] ${distIndexPath} is not a compiled Vite production HTML file`);
      }

      // 1. Preload only the primary Inter Latin 400 WOFF2 weight to avoid competing with CSS/JS on Slow 4G
      //    (weights 600/700 load self-hosted via CSS with metric-matched "Inter Fallback" preventing swap CLS)
      if (fs.existsSync(distAssetsDir)) {
        const assetFiles = fs.readdirSync(distAssetsDir);
        const criticalFonts = assetFiles.filter(
          (f) => /^inter-latin-400-normal-[^.]+\.woff2$/i.test(f)
        );
        if (criticalFonts.length > 0) {
          const preloadTags = criticalFonts
            .map(
              (f) =>
                `    <link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}" />`
            )
            .join('\n');
          if (!distIndexHtml.includes('as="font"')) {
            distIndexHtml = distIndexHtml.replace(/<\/head>/i, `${preloadTags}\n  </head>`);
          }
        }
      }

      // 2. Make the full main CSS bundle non-render-blocking (above-the-fold critical CSS is inline in <head>)
      distIndexHtml = distIndexHtml.replace(
        /<link\s+rel="stylesheet"\s+crossorigin\s+href="(\/assets\/index-[^"]+\.css)"\s*\/?>/i,
        (_match, href) =>
          `<link rel="preload" as="style" data-csc-main-css="1" crossorigin href="${href}" onload="this.onload=null;this.rel='stylesheet'" /><noscript><link rel="stylesheet" crossorigin href="${href}" /></noscript>`
      );

      fs.writeFileSync(distIndexPath, distIndexHtml, 'utf-8');

      const sharedOptions = {
        entryPoints: [serverEntry],
        bundle: true,
        platform: 'node' as const,
        packages: 'external' as const,
        sourcemap: true,
        define: {
          __EMBEDDED_DIST_INDEX_HTML__: JSON.stringify(distIndexHtml),
          __CSC_BUILD_VERSION__: JSON.stringify(buildVersion),
        },
      };

      const rootServerPath = path.join(rootDir, 'server.js');
      await esbuild({...sharedOptions, format: 'cjs', sourcemap: true, outfile: rootServerPath});

      console.log(
        `[build-express-server] Bundled CJS ${path.relative(rootDir, rootServerPath)} (version=${buildVersion}) with embedded ${path.relative(rootDir, distIndexPath)}`
      );
    },
  };
}

export default defineConfig(() => {
  const buildVersion = generateBuildVersion();
  return {
    base: '/',
    plugins: [
      react(),
      tailwindcss(),
      buildVersionMetaPlugin(buildVersion),
      buildExpressServerPlugin(buildVersion),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      modulePreload: {
        polyfill: true,
        resolveDependencies(_filename, deps) {
          return deps.filter(
            (dep) =>
              !/(data-sarkari|data-services|data-guides|AdminDashboard|ToolsHub|CitizenToolsDesk|vendor-firebase|vendor-supabase|vendor-pdfjs|vendor-pdf-lib|vendor-jszip|PrivacyPolicyModal|LegalPageView)/i.test(
                dep
              )
          );
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normId = id.replace(/\\/g, '/');
            if (normId.includes('node_modules')) {
              if (normId.includes('pdfjs-dist')) return 'vendor-pdfjs';
              if (normId.includes('pdf-lib') || normId.includes('@pdf-lib')) return 'vendor-pdf-lib';
              if (normId.includes('jszip')) return 'vendor-jszip';
              if (normId.includes('qrcode')) return 'vendor-qrcode';
              if (normId.includes('firebase')) return 'vendor-firebase';
              if (normId.includes('@supabase')) return 'vendor-supabase';
              if (normId.includes('lucide-react')) return 'vendor-lucide';
              if (
                normId.includes('/react/') ||
                normId.includes('/react-dom/') ||
                normId.includes('/scheduler/')
              ) {
                return 'vendor-react';
              }
            }
            if (
              normId.includes('/src/data/sarkariMeta') ||
              normId.includes('/src/data/sarkariMigration') ||
              normId.includes('/src/data/servicesMeta')
            ) {
              return 'portal-meta';
            }
            if (/\/src\/data\/sarkariData\.tsx?$/i.test(normId)) return 'data-sarkari';
            if (/\/src\/data\/guidesData\.tsx?$/i.test(normId)) return 'data-guides';
            if (/\/src\/servicesData\.tsx?$/i.test(normId)) return 'data-services';
            return undefined;
          },
        },
      },
    },
    server: {
      // Allow verified Cloud Run / Google AI Studio dev preview hostnames in dev middleware
      allowedHosts: ['.run.app'],
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
