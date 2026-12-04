import type { RamziHistoryTurn } from './partialRamziTutor';

export interface RamziReaderView {
  page: number;
  exerciseId: string | null;
  zoomed: boolean;
}

export type HintOrdinal = 1 | 2 | 3;
export interface RamziChatState {
  history: RamziHistoryTurn[];
  draft: string;
  unanswered: string;
}

export interface SectionChatSession {
  load(): RamziChatState | null;
  save(state: RamziChatState): void;
}

type TabStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): TabStorage | null {
  try { return window.sessionStorage; } catch { return null; }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Keep recent complete exchanges without cutting a question or an answer in half.
const maxTurns = 80;
const maxHistoryChars = 96_000;
function recentHistory(history: RamziHistoryTurn[]): RamziHistoryTurn[] {
  const last = history.slice(-maxTurns);
  let chars = 0;
  let start = last.length;
  while (start >= 2) {
    chars += last[start - 1].content.length + last[start - 2].content.length;
    if (chars > maxHistoryChars) break;
    start -= 2;
  }
  return last.slice(start);
}

function parseChat(value: unknown): RamziChatState | null {
  if (!record(value) || typeof value.draft !== 'string' || value.draft.length > 700 ||
      typeof value.unanswered !== 'string' || value.unanswered.length > 700 ||
      !Array.isArray(value.history) || value.history.length > maxTurns || value.history.length % 2 !== 0) return null;
  let chars = 0;
  for (const [i, turn] of value.history.entries()) {
    if (!record(turn) || turn.role !== (i % 2 === 0 ? 'user' : 'assistant') ||
        typeof turn.content !== 'string' || !turn.content.trim()) return null;
    chars += turn.content.length;
  }
  if (chars > maxHistoryChars) return null;
  return {history:value.history, draft:value.draft, unanswered:value.unanswered};
}

/** Session storage is scoped to this tab and to the exact verified worksheet edition. */
export function createRamziReaderSession(
  source: {pdfId:string; pdfSha256:string; editionId:string}, storage = browserStorage(),
) {
  const prefix = 'ramzi.reader.v1:' + JSON.stringify([source.pdfId, source.pdfSha256, source.editionId]) + ':';
  const memory = new Map<string,string>();
  const unsaved = new Set<string>();

  function read(key: string): unknown {
    // Another document in this tab can update the section while this one is in the back/forward cache.
    let raw = memory.get(key);
    if (!unsaved.has(key)) {
      try { raw = storage?.getItem(prefix + key) ?? raw; } catch { /* Use the in-memory snapshot. */ }
    }
    if (!raw || raw.length > 300_000) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      memory.set(key,raw);
      return parsed;
    } catch { return null; }
  }

  function write(key: string, value: unknown) {
    const raw = JSON.stringify(value);
    if (raw === memory.get(key) && !unsaved.has(key)) return;
    memory.set(key, raw);
    try {
      storage?.setItem(prefix + key, raw);
      unsaved.delete(key);
    } catch { unsaved.add(key); }
  }

  return {
    getView(): RamziReaderView | null {
      const v = read('view');
      if (!record(v) || typeof v.page !== 'number' || !Number.isSafeInteger(v.page) || v.page < 1 ||
          (v.exerciseId !== null && typeof v.exerciseId !== 'string') || typeof v.zoomed !== 'boolean') return null;
      return {page:v.page, exerciseId:v.exerciseId, zoomed:v.zoomed};
    },
    saveView(view: RamziReaderView) { write('view',view); },
    getHint(exerciseId: string): HintOrdinal | null {
      const value = read('hint:' + exerciseId);
      return value === 1 || value === 2 || value === 3 ? value : null;
    },
    saveHint(exerciseId: string, ordinal: HintOrdinal) { write('hint:' + exerciseId,ordinal); },
    chat(exerciseId: string): SectionChatSession {
      const key = 'chat:' + exerciseId;
      return {
        load: () => parseChat(read(key)),
        save: ({history,draft,unanswered}) => {
          write(key,{history:recentHistory(history), draft:draft.slice(0,700), unanswered:unanswered.slice(0,700)});
        },
      };
    },
  };
}
