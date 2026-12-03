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

export function createInlineGlossary(host: HTMLElement,
  makeDefinition: (id: string) => HTMLElement | null) {
  const doc = host.ownerDocument;
  const decorated = new WeakMap<HTMLElement, Decoration>();
  const buttonsToRemove = new Set<HTMLButtonElement>();
  let origin: HTMLButtonElement | null = null;

  function close(restoreFocus: boolean) {
    const word = origin;
    origin = null;
    word?.setAttribute('aria-expanded','false');
    host.hidden = true;
    host.replaceChildren();
    if (restoreFocus && word?.isConnected && !word.closest('[hidden]')) word.focus();
  }

  function open(id: string, word: HTMLButtonElement, isHint: boolean) {
    if (word === origin) { close(true); return; }
    const definition = makeDefinition(id);
    const heading = definition?.querySelector('h3');
    if (!definition || !heading) return;
    close(false);
    origin = word;
    word.setAttribute('aria-expanded','true');
    heading.id = host.id + '-heading';
    definition.setAttribute('aria-labelledby', heading.id);
    const back = doc.createElement('button');
    back.type = 'button';
    back.className = 'ramzi-term-back';
    back.textContent = isHint ? 'חזרה לרמז' : 'חזרה לתשובה';
    back.onclick = () => close(true);
    definition.append(back);
    host.replaceChildren(definition);
    host.hidden = false;
    heading.focus();
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !origin) return;
    event.preventDefault();
    close(true);
  }
  host.addEventListener('keydown',onKey);

  function decorate(row: HTMLElement, matches: readonly InlineGlossaryMatch[]) {
    if (!row.matches('li, p[data-ramzi-turn="assistant"]') || row.closest('[hidden]')) return;
    const source = row.textContent ?? '';
    const signature = JSON.stringify(matches.map(m => [m.id,m.start,m.end,m.text]));
    const previous = decorated.get(row);
    if (previous?.source === source && previous.signature === signature &&
        previous.buttons.every(button => button.parentNode === row)) return;

    const activeInRow = origin && previous?.buttons.includes(origin) ? origin : null;
    for (const button of previous?.buttons ?? []) {
      buttonsToRemove.delete(button);
      button.onclick = null;
      if (button.parentNode !== row) continue;
      button.replaceWith(doc.createTextNode(button.textContent ?? ''));
    }
    const buttons: HTMLButtonElement[] = [];
    decorated.set(row,{source,signature,buttons});
    if (!matches.length) { if (activeInRow) close(false); return; }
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
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'ramzi-inline-term';
        button.dataset.termId = match.id;
        button.textContent = match.text;
        button.setAttribute('aria-label','פירוש המושג ' + match.text);
        button.setAttribute('aria-controls',host.id);
        button.setAttribute('aria-expanded','false');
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
    // A newly approved alias can change an existing row. Keep the exact opened
    // concept only if its trigger still exists. Otherwise it needs a fresh tap.
    if (activeInRow) {
      const replacement = buttons.find(button => button.dataset.termId === activeInRow.dataset.termId);
      if (replacement) {
        origin = replacement;
        replacement.setAttribute('aria-expanded','true');
      } else {
        const wasReading = host.contains(doc.activeElement);
        close(false);
        if (wasReading) buttons[0]?.focus();
      }
    }
  }
  return {
    decorate,
    removeDetached() {
      for (const button of buttonsToRemove) if (!button.isConnected) buttonsToRemove.delete(button);
      if (origin && (!origin.isConnected || origin.closest('[hidden]'))) close(false);
    },
    destroy() {
      close(false);
      for (const button of buttonsToRemove) {
        button.onclick = null;
        button.replaceWith(doc.createTextNode(button.textContent ?? ''));
      }
      buttonsToRemove.clear();
      host.removeEventListener('keydown',onKey);
    },
  };
}
