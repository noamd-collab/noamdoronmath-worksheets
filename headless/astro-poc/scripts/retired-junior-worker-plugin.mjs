/**
 * Inject the page rate limit and the retired-sheet 404 at the start of the
 * Wix worker fetch. The rate limit runs first. The adapter then hands /_files
 * and public HTML to the Cloudflare asset handler before Astro.
 */
import { fileURLToPath } from 'node:url';

const VIRTUAL_ID = 'virtual:retired-junior-edge';
const RESOLVED_ID = '\0virtual:retired-junior-edge';
const BOT_VIRTUAL_ID = 'virtual:bot-rate-limit-edge';
const BOT_RESOLVED_ID = '\0virtual:bot-rate-limit-edge';
const FETCH = /const fetch = async \(request, env = \{\}, context\) => \{/;
const BOT_CALL = 'botRateLimitEdge(request, env, context)';

export function injectRetiredJuniorEdge(code) {
  if (typeof code !== 'string' || !FETCH.test(code)) return null;
  if (code.includes('retiredJuniorEdgeResponse(request)')) return code;
  const imported = code.includes('from "virtual:retired-junior-edge"')
    ? code
    : `import { retiredJuniorEdgeResponse, retiredJuniorGoneRequest } from "${VIRTUAL_ID}";\n${code}`;
  return imported.replace(
    FETCH,
    `const fetch = async (request, env = {}, context) => {\n\t\tconst retiredGone = retiredJuniorGoneRequest(request);\n\t\tif (retiredGone) {\n\t\t\tconst rendered = await app.render(retiredGone);\n\t\t\tconst headers = new Headers(rendered.headers);\n\t\t\theaders.set("X-Robots-Tag", "noindex");\n\t\t\theaders.set("X-Noam-Retired-Sheet", "404");\n\t\t\theaders.set("Cache-Control", "no-store");\n\t\t\theaders.delete("location");\n\t\t\treturn new Response(rendered.body, { status: 404, statusText: "Not Found", headers });\n\t\t}\n\t\tconst retiredJunior = retiredJuniorEdgeResponse(request);\n\t\tif (retiredJunior) return retiredJunior;`,
  );
}

export function injectBotRateLimitEdge(code) {
  if (typeof code !== 'string' || !FETCH.test(code)) return null;
  if (code.includes(BOT_CALL)) return code;
  const imported = code.includes(`from "${BOT_VIRTUAL_ID}"`)
    ? code
    : `import { botRateLimitEdge } from "${BOT_VIRTUAL_ID}";\n${code}`;
  return imported.replace(
    FETCH,
    `const fetch = async (request, env = {}, context) => {\n\t\tconst botLimited = await ${BOT_CALL};\n\t\tif (botLimited) return botLimited;`,
  );
}

export function retiredJuniorWorkerPlugin() {
  const edgeModule = fileURLToPath(new URL('../src/worker/retiredJuniorEdge.ts', import.meta.url));
  const rateModule = fileURLToPath(new URL('../src/worker/botRateLimitEdge.ts', import.meta.url));
  return {
    name: 'retired-junior-worker-redirect',
    enforce: 'pre',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      if (id === BOT_VIRTUAL_ID) return BOT_RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id === RESOLVED_ID) return `export { retiredJuniorEdgeResponse, retiredJuniorGoneRequest } from ${JSON.stringify(edgeModule)};`;
      if (id === BOT_RESOLVED_ID) return `export { botRateLimitEdge } from ${JSON.stringify(rateModule)};`;
      return null;
    },
    transform(code, id) {
      if (!id.includes('astro-wix-hosting-adapter') || !id.includes('server.mjs')) return null;
      const withRetired = injectRetiredJuniorEdge(code);
      if (!withRetired) return null;
      // Rate limit is inserted at the top, so it runs before the retired-sheet redirect.
      return injectBotRateLimitEdge(withRetired) || withRetired;
    },
  };
}
