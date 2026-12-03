/** Offsets refer to the lexicon's unchanged input text, including Hebrew prefixes. */
export interface InlineGlossaryMatch {
  id: string;
  start: number;
  end: number;
  text: string;
}

interface Decoration {
  source: string;
  signature: string;
  buttons: HTMLButtonElement[];
}

export function createInlineGlossary(host: HTMLElement, group: HTMLDetailsElement,
  getDefinition: (id: string) => HTMLDetailsElement | undefined) {
  const doc = host.ownerDocument;
  const decorated = new WeakMap<HTMLElement, Decoration>();
  const buttonsToRemove = new Set<HTMLButtonElement>();
  let active: {origin: HTMLButtonElement; definition: HTMLDetailsElement; summary: HTMLElement;
    back: HTMLButtonElement; wasOpen: boolean} | undefined;

  function clearOrigin() {
    if (active) { active.back.onclick = null; active.back.remove(); }
    active = undefined;
  }

  function returnToText(close: boolean) {
    if (!active) return;
    const {origin, definition, wasOpen} = active;
    clearOrigin();
    if (close || !wasOpen) definition.removeAttribute('open');
    if (origin.isConnected && !origin.closest('[hidden]')) origin.focus();
  }

  function open(id: string, origin: HTMLButtonElement, isHint: boolean) {
    const definition = getDefinition(id);
    const summary = definition?.querySelector<HTMLElement>(':scope > summary');
    if (!definition || !summary) return;
    clearOrigin();
    const wasOpen = definition.hasAttribute('open');
    group.setAttribute('open','');
    definition.setAttribute('open','');
    const back = doc.createElement('button');
    back.type = 'button';
    back.className = 'ramzi-term-back';
    back.textContent = isHint ? 'חזרה לרמז' : 'חזרה לתשובה';
    back.onclick = () => returnToText(false);
    definition.append(back);
    active = {origin, definition, summary, back, wasOpen};
    summary.focus();
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !active?.definition.contains(event.target as Node)) return;
    event.preventDefault();
    returnToText(false);
  }
  function onClick(event: MouseEvent) {
    if (!active || !active.summary.contains(event.target as Node)) return;
    // Explicitly collapsing the definition also returns keyboard focus to the word.
    event.preventDefault();
    returnToText(true);
  }
  group.addEventListener('keydown',onKey);
  group.addEventListener('click',onClick);

  function decorate(row: HTMLElement, matches: readonly InlineGlossaryMatch[]) {
    if (!row.matches('li, p[data-ramzi-turn="assistant"]') || row.closest('[hidden]')) return;
    const source = row.textContent ?? '';
    const signature = JSON.stringify(matches.map(m => [m.id,m.start,m.end,m.text]));
    const previous = decorated.get(row);
    if (previous?.source === source && previous.signature === signature &&
        previous.buttons.every(button => button.parentNode === row)) return;

    for (const button of buttonsToRemove) if (!button.isConnected) buttonsToRemove.delete(button);
    for (const button of previous?.buttons ?? []) {
      buttonsToRemove.delete(button);
      button.onclick = null;
      if (button.parentNode !== row) continue;
      if (button === active?.origin) clearOrigin();
      button.replaceWith(doc.createTextNode(button.textContent ?? ''));
    }
    const buttons: HTMLButtonElement[] = [];
    decorated.set(row,{source,signature,buttons});
    if (!matches.length) return;
    const protectedRanges = Array.from(source.matchAll(/https?:\/\/\S+|www\.\S+|`+[^`]+`+|\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g),
      match => ({start:match.index!, end:match.index!+match[0].length}));
    const seen = new Set<string>();
    let end = 0;
    const usable = [...matches].sort((a,b) => a.start-b.start || b.end-a.end).filter(match => {
      if (seen.has(match.id) || match.start < end || match.start >= match.end ||
          source.slice(match.start,match.end) !== match.text ||
          protectedRanges.some(range => match.start < range.end && match.end > range.start)) return false;
      seen.add(match.id);
      end = match.end;
      return true;
    });
    let offset = 0;
    const nodes = Array.from(row.childNodes);
    for (let i=0; i<nodes.length;) {
      const first = nodes[i];
      if (first.nodeType !== 3) {
        // Links, buttons, MathML, bidi runs, speaker labels and any other markup stay intact.
        offset += first.textContent?.length ?? 0;
        i++;
        continue;
      }
      const from = i;
      let text = '';
      while (i < nodes.length && nodes[i].nodeType === 3) text += nodes[i++].textContent ?? '';
      const fragment = doc.createDocumentFragment();
      let cursor = 0;
      for (const match of usable) {
        if (match.start < offset || match.end > offset+text.length) continue;
        const definition = getDefinition(match.id);
        if (!definition) continue;
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'ramzi-inline-term';
        button.dataset.termId = match.id;
        button.textContent = match.text;
        button.setAttribute('aria-label','פירוש המושג ' + match.text);
        if (!definition.id) definition.id = host.id + '-term-' + match.id;
        button.setAttribute('aria-controls',definition.id);
        button.onclick = () => open(match.id,button,row.tagName === 'LI');
        fragment.append(text.slice(cursor,match.start-offset),button);
        buttons.push(button);
        buttonsToRemove.add(button);
        cursor = match.end-offset;
      }
      if (cursor) {
        fragment.append(text.slice(cursor));
        first.replaceWith(fragment);
        for (const extra of nodes.slice(from+1,i)) extra.remove();
      }
      offset += text.length;
    }
  }
  return {
    decorate,
    destroy() {
      clearOrigin();
      for (const button of buttonsToRemove) {
        button.onclick = null;
        button.replaceWith(doc.createTextNode(button.textContent ?? ''));
      }
      buttonsToRemove.clear();
      group.removeEventListener('click',onClick);
      group.removeEventListener('keydown',onKey);
    },
  };
}
