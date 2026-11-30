import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readApprovedSha } from './production-release.mjs';

export const CONTACT = Object.freeze({
  failedDeploymentId: 8152724032,
  failedStatusId: 23456298060,
  failedRunId: 46319994188,
  failedJobId: 141525762076,
  failedSha: '85b97aee741c8793df49434f61d1cb5171e61063',
  failedControllerSha: 'f824611c03c34de61e461d276baacd7857ad3c05',
  previousDeploymentId: 8152306029,
  previousStatusId: 23454892867,
  previousRunId: 46316814812,
  previousControllerSha: '1b9470d3bf72daf6b4bb5011e05b6e9dd2558b6f',
  previousLiveSha: '84fa55aed9c3f63c72dc66711518a9726a3c59bd',
  evidencePath: '.github/release-evidence/contact-742.json',
});

const hash = text => createHash('sha256').update(text).digest('hex');
const privacyPath = 'headless/astro-poc/src/data/site-pages/privacy.json';
const committed = (dir, sha, path) => execFileSync('git', ['-C', dir, 'show', `${sha}:${path}`], {encoding: 'utf8'});
const entities = { '&amp;': '&', '&quot;': '"', '&#34;': '"', '&apos;': "'", '&#39;': "'", '&#x27;': "'", '&nbsp;': ' ' };

export function contactSourceMarkers(gitDir, controllerSha, evidence) {
  if (readApprovedSha(committed(gitDir, controllerSha, '.github/workflows/publish-baseline.yml')) !== CONTACT.failedSha) {
    throw new Error('The reviewed publisher no longer pins the exact contact release');
  }
  const markers = {};
  for (const [version, sha] of [['previous', CONTACT.previousLiveSha], ['candidate', CONTACT.failedSha]]) {
    const {blocks} = JSON.parse(committed(gitDir, sha, privacyPath));
    const values = [blocks[0].text, blocks[16].text, blocks[36].items[0].text];
    if (values.some((text, i) => !text || hash(text) !== evidence.privacyBlocks?.[version]?.[i])) {
      throw new Error('Reviewed privacy block digest differs from Git');
    }
    markers[version] = values;
  }
  if (markers.previous.some(text => markers.candidate.includes(text))) throw new Error('Privacy markers do not distinguish versions');
  return markers;
}

export async function verifyContactPrivacy(fetchImpl, markers) {
  const url = 'https://www.noamdoronmath.co.il/privacy?reconcile=' + randomUUID();
  const response = await fetchImpl(url, {method: 'GET', redirect: 'error', cache: 'no-store',
    headers: {'Cache-Control': 'no-cache'}, signal: AbortSignal.timeout(25_000)});
  if (response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
    throw new Error('Live privacy evidence unavailable');
  }
  const html = await response.text();
  if (Buffer.byteLength(html) > 2_000_000) throw new Error('Unexpected privacy response size');
  const rendered = html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const blocks = [...rendered.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].map(match =>
    match[2].replace(/<[^>]*>/g, '').replace(/&(?:amp|quot|apos|nbsp|#34|#39|#x27);/gi, entity => entities[entity.toLowerCase()])
      .replace(/\s+/g, ' ').trim());
  if (markers.previous.some(text => !blocks.includes(text)) || markers.candidate.some(text => blocks.includes(text))) {
    throw new Error('Live privacy notice no longer uniquely matches the previous release');
  }
}
