import { isolateMathRuns } from '../lib/mathDirection';
import { splitFractionMarkers, spokenFraction } from '../lib/topicFractionMarkers';
import { topicTextParts } from '../lib/topicTextParts';
import { createInlineGlossary, type InlineGlossaryMatch } from './partialWorksheetGlossaryInline';

interface GlossaryEntry {
  id: string;
  term: string;
  short: string;
  detail: string;
  example: string;
  prerequisite?: string;
  components?: ({term:string; entryId:string} | {term:string; explanation:string})[];
}

interface Glossary {
  findTerms(text: string, grade: number): (InlineGlossaryMatch & {entry: GlossaryEntry})[];
  get(id: string): GlossaryEntry | null;
  mergeAliases(aliases: unknown[]): number;
}

interface GlossaryWindow extends Window {
  NoamGlossary?: Glossary;
}

interface SectionContext {
  grade: number;
  stem?: string;
  part?: string;
  topic?: string;
}

// This is the public, read-only approved phrase feed used by the original viewer.
const aliasFeedUrl = 'https://script.google.com/macros/s/AKfycbxc9lNBL_awGULrhzNWK3MRT2mq6ppPfhZPQVuTCX3rPeuX-g3vVmtdEd-mWt6rQIR6/exec?feed=1';
const feedLoads = new WeakMap<Document, Promise<number>>();

async function loadApprovedAliases(view: Window, glossary: Glossary): Promise<number> {
  const controller = new AbortController();
  const timer = view.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await view.fetch(aliasFeedUrl, {
      method: 'GET', mode: 'cors', cache: 'no-store', credentials: 'omit',
      referrerPolicy: 'no-referrer', signal: controller.signal,
    });
    if (!response.ok) return 0;
    const feed = await response.json();
    if (feed?.ok !== true || !Array.isArray(feed.aliases) || feed.aliases.length > 1200) return 0;
    return glossary.mergeAliases(feed.aliases);
  } catch {
    return 0;
  } finally {
    view.clearTimeout(timer);
  }
}

/** Use the same fraction notation and bidi rules as the worksheet topics. */
function appendGlossaryText(target: HTMLElement, text: string) {
  const doc = target.ownerDocument;
  for (const {text: run} of topicTextParts(isolateMathRuns(text))) {
    const isolated = run.startsWith('\u2066') && run.endsWith('\u2069');
    const container = isolated ? doc.createElement('bdi') : target;
    if (isolated) { container.dir = 'ltr'; target.append(container); }
    for (const piece of splitFractionMarkers(isolated ? run.slice(1, -1) : run)) {
      if (piece.kind === 'text') {
        container.append(piece.text);
        continue;
      }
      const fraction = doc.createElement('span');
      fraction.className = 'ramzi-glossary-frac';
      fraction.dir = 'ltr';
      fraction.setAttribute('role', 'img');
      fraction.setAttribute('aria-label', spokenFraction(piece.n, piece.d));
      for (const value of [piece.n, piece.d]) {
        const line = doc.createElement('span');
        line.setAttribute('aria-hidden', 'true');
        line.textContent = value;
        fraction.append(line);
      }
      container.append(fraction);
    }
  }
}

function termDetails(doc: Document, entry: GlossaryEntry, glossary: Glossary) {
  const term = doc.createElement('details');
  term.dataset.glossaryId = entry.id;
  const name = doc.createElement('summary');
  appendGlossaryText(name, entry.term);
  term.append(name);
  const paragraphs = entry.detail.startsWith(entry.short) ? [entry.detail] : [entry.short, entry.detail];
  for (const text of paragraphs) {
    const paragraph = doc.createElement('p');
    appendGlossaryText(paragraph, text);
    term.append(paragraph);
  }
  if (entry.example) {
    const example = doc.createElement('p');
    const label = doc.createElement('strong');
    label.textContent = 'דוגמה · ';
    example.append(label);
    appendGlossaryText(example, entry.example);
    term.append(example);
  }
  if (entry.prerequisite) {
    const heading = doc.createElement('strong');
    heading.textContent = 'מה כדאי לדעת קודם?';
    const prerequisite = doc.createElement('p');
    appendGlossaryText(prerequisite, entry.prerequisite);
    term.append(heading, prerequisite);
  }
  if (entry.components?.length) {
    const parts = doc.createElement('div');
    parts.className = 'ramzi-glossary-components';
    const heading = doc.createElement('strong');
    heading.textContent = 'פירוש המילים במושג';
    parts.append(heading);
    for (const part of entry.components) {
      const meaning = 'entryId' in part ? glossary.get(part.entryId)?.short : part.explanation;
      if (!meaning) continue;
      const item = doc.createElement('details');
      const name = doc.createElement('summary');
      name.textContent = part.term;
      const definition = doc.createElement('p');
      appendGlossaryText(definition, meaning);
      item.append(name, definition);
      parts.append(item);
    }
    term.append(parts);
  }
  return term;
}

/** Explain the selected section and the text already visible to its reader. */
export function mountSectionGlossary(host: HTMLElement, context: SectionContext, observedElements: readonly HTMLElement[] = []): () => void {
  const doc = host.ownerDocument;
  const glossary = (doc.defaultView as GlossaryWindow | null)?.NoamGlossary;
  host.hidden = true;
  host.replaceChildren();
  if (!glossary || ![7, 8, 9].includes(context.grade)) return () => {};

  const group = doc.createElement('details');
  group.setAttribute('open', '');
  const heading = doc.createElement('summary');
  const choices = doc.createElement('div');
  choices.className = 'ramzi-glossary-terms';
  group.append(heading, choices);
  host.append(group);
  const renderedTerms = new Map<string, HTMLDetailsElement>();
  const inline = createInlineGlossary(host, group, id => renderedTerms.get(id));
  const textMatches = new Map<string, ReturnType<Glossary['findTerms']>>();
  function matches(text: string | undefined): ReturnType<Glossary['findTerms']> {
    if (!text?.trim()) return [];
    const cached = textMatches.get(text);
    if (cached) return cached;
    const entries = glossary!.findTerms(text, context.grade);
    textMatches.set(text, entries);
    return entries;
  }

  function refresh() {
    const sectionTerms = [...matches(context.part), ...matches(context.stem)];
    if (!sectionTerms.length) sectionTerms.push(...matches(context.topic));
    const terms = new Map(sectionTerms.map(({id, entry}) => [id,entry]));
    const rows = new Map<HTMLElement, InlineGlossaryMatch[]>();
    for (const element of observedElements) {
      for (const row of element.querySelectorAll<HTMLElement>('li, p')) {
        if (row.closest('[hidden]')) continue;
        const found = matches(row.textContent ?? '');
        for (const {id, entry} of found) terms.set(id,entry);
        if (row.matches('li, p[data-ramzi-turn="assistant"]')) rows.set(row, found);
      }
    }
    for (const [id, node] of renderedTerms) {
      if (!terms.has(id)) { node.remove(); renderedTerms.delete(id); }
    }
    for (const [id, entry] of terms) {
      if (renderedTerms.has(id)) continue;
      const node = termDetails(doc, entry, glossary!);
      choices.append(node);
      renderedTerms.set(id, node);
    }
    heading.textContent = 'מושגים בסעיף (' + terms.size + ')';
    host.hidden = !terms.size;
    for (const [row, found] of rows) inline.decorate(row, found);
  }
  refresh();
  const observer = new doc.defaultView!.MutationObserver(refresh);
  for (const element of observedElements) {
    observer.observe(element, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['hidden']});
  }
  let load = feedLoads.get(doc);
  if (!load) {
    load = loadApprovedAliases(doc.defaultView!, glossary);
    feedLoads.set(doc, load);
  }
  void load.then(added => {
    if (added && host.contains(group)) {
      textMatches.clear();
      refresh();
    }
  });
  return () => { observer.disconnect(); inline.destroy(); host.replaceChildren(); host.hidden = true; };
}
