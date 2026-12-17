import { fetchRamziMapping } from './ramziStaticData';
import digests from '../data/ramzi-index-digests.json';
import registry from '../data/ramzi-section-index.v1.json';
import { sha256Hex, validPdfId } from './partialWorksheetHints';
interface SourceCrop { page:number; x:number; y:number; w:number; h:number }

interface SourceBinding {
  editionId: string;
  pdfSha256: string;
  sections: number;
  sha256: string;
}

export interface SectionItem {
  id: string;
  part: string;
  text: string;
  pin?: {page:number; x:number; y:number};
  crops?: SourceCrop[];
}
export interface SectionQuestion {
  q: number;
  stem: string;
  items: SectionItem[];
  crops: SourceCrop[];
}
export interface SectionIndex {
  version: 1;
  pdfId: string;
  editionId: string;
  pdfSha256: string;
  grade: number;
  level: 'a' | 'b' | 'c';
  title: string;
  questions: SectionQuestion[];
}

function record(value: unknown): value is Record<string,unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function coordinate(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
}
function location(value: unknown): value is {page:number; x:number; y:number} {
  return record(value) && Number.isSafeInteger(value.page) && Number(value.page)>0 && coordinate(value.x) && coordinate(value.y);
}
function crops(value: unknown): value is SourceCrop[] {
  return Array.isArray(value) && value.length>0 && value.every(rect => location(rect) &&
    'w' in rect && 'h' in rect && coordinate(rect.w) && rect.w > 0 && coordinate(rect.h) && rect.h > 0 &&
    rect.x+rect.w <= 1.000001 && rect.y+rect.h <= 1.000001);
}

export function parseSectionIndex(data: unknown, pdfId: string, binding: SourceBinding): SectionIndex | null {
  if (!validPdfId(pdfId) || !record(data) || data.version !== 1 || data.pdfId !== pdfId ||
      data.editionId !== binding.editionId || data.pdfSha256 !== binding.pdfSha256 ||
      typeof data.grade !== 'number' || ![7,8,9].includes(data.grade) ||
      typeof data.level !== 'string' || !['a','b','c'].includes(data.level) ||
      typeof data.title !== 'string' || !data.title.trim() || !Array.isArray(data.questions)) return null;
  const ids = new Set<string>();
  const numbers = new Set<number>();
  for (const q of data.questions) {
    if (!record(q) || !Number.isSafeInteger(q.q) || Number(q.q) <= 0 || numbers.has(Number(q.q)) ||
        typeof q.stem !== 'string' || !crops(q.crops) || !Array.isArray(q.items) || !q.items.length) return null;
    numbers.add(Number(q.q));
    for (const i of q.items) {
      if (!record(i) || typeof i.id !== 'string' || ids.has(i.id) || typeof i.part !== 'string' ||
          !/^[א-ת]?$/.test(i.part) || typeof i.text !== 'string' ||
          (i.pin !== undefined && !location(i.pin)) || (i.crops !== undefined && !crops(i.crops))) return null;
      const match = /^G([789])-T\d{2,3}-(A|B|E2?)-Q(\d{1,3})([א-ת]?)$/.exec(i.id);
      if (!match || Number(match[1]) !== data.grade || Number(match[3]) !== q.q || match[4] !== i.part ||
          ({A:'a',B:'b',E:'c',E2:'c'} as Record<string,string>)[match[2]] !== data.level) return null;
      ids.add(i.id);
    }
  }
  return ids.size === binding.sections && ids.size > 0 ? data as unknown as SectionIndex : null;
}

export async function fetchSectionIndex(pdfId: string): Promise<SectionIndex | null> {
  const binding = (registry as Record<string,SourceBinding>)[pdfId];
  if (!binding || !validPdfId(pdfId)) return null;
  let bytes: ArrayBuffer;
  if (Object.hasOwn(digests,pdfId)) {
    const {questions} = await fetchRamziMapping(pdfId);
    if (typeof questions !== 'string') return null;
    bytes = new TextEncoder().encode(questions).buffer;
  } else {
    // A standalone question source may have no prepared hint index.
    const response = await fetch('/noam-ai/section-chat/'+pdfId+'.json',{
      cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    bytes = await response.arrayBuffer();
  }
  if (await sha256Hex(bytes) !== binding.sha256) return null;
  return parseSectionIndex(JSON.parse(new TextDecoder().decode(bytes)),pdfId,binding);
}
