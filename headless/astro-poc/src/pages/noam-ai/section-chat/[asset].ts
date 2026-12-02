import type { APIRoute } from 'astro';
import packs from '../../../generated/section-asset-packs.json';
import { createSectionAssetResponder } from '../../../lib/sectionAssetResponse';

export const prerender = false;
const respond = createSectionAssetResponder(packs);
export const GET: APIRoute = ({ params, request }) => respond('json', params.asset, request);
