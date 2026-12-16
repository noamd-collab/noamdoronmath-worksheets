import { transform } from 'esbuild';
import { omitWixSitemapPathsPlugin } from './omit-wix-sitemap-paths.mjs';
import { retiredJuniorWorkerPlugin } from '../retired-junior-worker-plugin.mjs';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertTeacherFilesOutput, pruneInactiveTeacherSheets, removePlainCopies } from './teacher-files-output.mjs';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * Wix sends server modules as base64 JSON. Compact generated JavaScript before
 * that encoding so adding topic pages does not overflow the deployment request.
 * Astro 5 forces server minification off after merging the ordinary Vite config,
 * so register a server renderChunk hook. Keep the manifest's JSON serialization
 * intact for bundle-native-svg's verified asset-registration pruning.
 * The client pipeline keeps its existing settings.
 * https://docs.astro.build/en/reference/integrations-reference/#astrobuildsetup
 * https://esbuild.github.io/api/#minify
 * @returns {import('astro').AstroIntegration}
 */
export default function compactServerBuild() {
  return {
    name: 'noam-compact-server-build',
    hooks: {
      // SEO-1 (from PR #449): keep 404, noindex and redirecting routes out of the
      // Wix page list behind /pages-sitemap.xml. Registered here so the fenced
      // astro.config.mjs stays byte-identical; a no-op without @wix/astro-pages.
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({ vite: { plugins: [omitWixSitemapPathsPlugin(), retiredJuniorWorkerPlugin()] } });
      },
      // Paid teacher files. Registered here, like the plugins above, so every
      // build path runs it, including `wix build` called without the npm hooks.
      // Before the build: no plain copy may sit in public/. After it: the
      // output must include every sealed file and every active teacher sheet.
      // Plain copies and historical sheet JSON stay out of the output.
      'astro:build:start': () => { removePlainCopies(appRoot); },
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const clientDir = [out, join(out, 'client'), join(appRoot, 'dist/client')]
          .find((candidate) => existsSync(join(candidate, 'teachers')));
        // An output layout this check does not know is reported, not failed:
        // it must never block a publish on a guess.
        if (!clientDir) { logger.warn('teacher files check skipped: no teachers folder found in the build output'); return; }
        const { sealed } = assertTeacherFilesOutput({ appRoot, clientDir });
        const { kept, removed } = pruneInactiveTeacherSheets({ appRoot, clientDir });
        logger.info(`teacher sheets: ${kept} active, ${removed} archived copies excluded from the build`);
        logger.info(`teacher files check: ${sealed} sealed files, no plain copy in ${clientDir}`);
      },
      'astro:build:setup': ({ target, updateConfig }) => {
        if (target !== 'server') return;
        updateConfig({
          plugins: [{
            name: 'noam-compact-server-chunks',
            enforce: 'post',
            async renderChunk(code, chunk) {
              if (/^manifest_[^/]+\.mjs$/.test(chunk.fileName)) return null;
              // Landing-page chunks import hundreds of JSON records. Shorten their
              // syntax and local bindings while preserving exports and observable names.
              const hasTopicData = chunk.moduleIds?.some(id => id.includes('/src/data/topic-pages/')) ?? false;
              const result = await transform(code, {
                format: 'esm',
                target: 'esnext',
                sourcefile: chunk.fileName,
                charset: 'utf8',
                minifyWhitespace: true,
                minifyIdentifiers: hasTopicData,
                keepNames: hasTopicData,
                minifySyntax: hasTopicData,
                sourcemap: false,
              });
              return { code: result.code, map: null };
            },
          }],
        });
      },
    },
  };
}
