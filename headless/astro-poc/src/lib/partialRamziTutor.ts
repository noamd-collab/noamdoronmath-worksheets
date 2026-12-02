import type { SectionIndex, SectionItem } from './partialRamziSource';

const site2 = 'https://amiramnoam.wixstudio.com/my-site-2/_functions';
const levelCodes = { a: 'A', b: 'B', c: 'E' } as const;
const sourceError = 'לא הצלחנו לאמת את הסעיף בדף העבודה. אפשר לפתוח אותו מחדש ולנסות שוב.';

export interface RamziHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface QuestionRequest {
  index: Pick<SectionIndex, 'pdfId' | 'pdfSha256' | 'editionId' | 'level' | 'grade' | 'title'>;
  item: Pick<SectionItem, 'id' | 'part'> & { q: number };
  message: string;
  history: readonly RamziHistoryTurn[];
  signal: AbortSignal;
  challengeHost?: HTMLElement;
}

interface ProtectedClient {
  postJson(url: string, payload: object, options: {
    signal: AbortSignal;
    onChallenge?: (proof: unknown) => Promise<string>;
  }): Promise<unknown>;
  completeChallenge(proof: unknown, host: HTMLElement, options: {signal: AbortSignal}): Promise<string>;
}
interface BotLibrary {
  create(options: { api: string; enabled: true; modelTimeoutMs: number }): ProtectedClient;
}

let libraryLoad: Promise<BotLibrary> | undefined;
function loadBotLibrary(): Promise<BotLibrary> {
  const browser = window as Window & { NoamBotClient?: BotLibrary };
  if (browser.NoamBotClient?.create) return Promise.resolve(browser.NoamBotClient);
  if (libraryLoad) return libraryLoad;
  libraryLoad = new Promise<BotLibrary>((resolve, reject) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(failed, 8000);
    function failed() {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error('לא הצלחנו לטעון את רמזי. נסו שוב בעוד רגע.'));
    }
    script.src = '/noam-bot-client.js?v=20261101-sdk-lifecycle';
    script.async = true;
    script.onerror = failed;
    script.onload = () => {
      window.clearTimeout(timer);
      if (browser.NoamBotClient?.create) resolve(browser.NoamBotClient);
      else failed();
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    libraryLoad = undefined;
    throw error;
  });
  return libraryLoad;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Called only after a student sends a question about a verified PDF section. */
export async function askPartialRamzi(request: QuestionRequest): Promise<string> {
  const { index, item, signal, challengeHost } = request;
  signal.throwIfAborted();
  const match = /^G([7-9])-T(?:\d{2}|[1-9]\d{2})-(A|B|E)-Q(\d{1,3})([א-ת]?)$/.exec(item.id);
  if (!match || Number(match[1]) !== index.grade || match[2] !== levelCodes[index.level] ||
      Number(match[3]) !== item.q || item.q < 1 || match[4] !== item.part ||
      !/^[0-9a-f]{32}$/.test(index.pdfId) || !/^[0-9a-f]{64}$/.test(index.pdfSha256) ||
      !index.editionId || !index.title.trim()) throw new Error(sourceError);
  const message = request.message.trim();
  if (!message || message.length > 700) throw new Error('אפשר לכתוב לרמזי שאלה באורך של עד 700 תווים.');
  const section = {version: 1, pdfId: index.pdfId, pdfSha256: index.pdfSha256,
    editionId: index.editionId, questionNumber: item.q};
  const payload = {
    worksheetSection: section, exerciseId: item.id, selectedPart: item.part,
    grade: index.grade, level: levelCodes[index.level], topic: index.title,
    helpKind: 'free_question', hintIndex: 0, studentMessage: message,
    conversationHistory: request.history.slice(-12).map(({role, content}) => ({
      role, content: content.slice(0, role === 'user' ? 700 : 1600),
    })),
    hasStudentAttachments: false,
  };
  const library = await loadBotLibrary();
  signal.throwIfAborted();
  const client = library.create({api: site2, enabled: true, modelTimeoutMs: 20000});
  const result = await client.postJson(site2 + '/noamImageSolve', payload, {signal,
    onChallenge: challengeHost ? proof => client.completeChallenge(proof, challengeHost, {signal}) : undefined,
  });
  signal.throwIfAborted();
  if (!record(result) || result.ok !== true || typeof result.answer !== 'string' || !result.answer.trim()) {
    throw new Error('לא התקבלה תשובה מרמזי. אפשר לשלוח שוב.');
  }
  // Older backends may ignore the new request marker. Only show an answer whose
  // source the server explicitly bound to these exact PDF bytes and exercise.
  const verified = result.worksheetSection;
  if (!record(verified) || verified.version !== section.version || verified.pdfId !== section.pdfId ||
      verified.pdfSha256 !== section.pdfSha256 || verified.editionId !== section.editionId ||
      verified.questionNumber !== item.q || verified.exerciseId !== item.id || verified.selectedPart !== item.part) {
    throw new Error(sourceError);
  }
  return result.answer.trim();
}
