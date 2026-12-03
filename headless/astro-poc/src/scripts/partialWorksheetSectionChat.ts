import type { SectionChatSession } from '../lib/partialRamziSession';
import type { RamziHistoryTurn } from '../lib/partialRamziTutor';

export type ChatTurn = RamziHistoryTurn;
export type AskSection = (message: string, history: ChatTurn[], signal: AbortSignal, challengeHost: HTMLElement) => Promise<string>;

const interruptedMessage = 'השאלה הקודמת נשארה ללא תשובה. אפשר לשלוח אותה שוב.';

/** Open one verified section. Reading saved exchanges never contacts the tutor. */
export function openSectionChat(root: HTMLElement, ask: AskSection, feedback: HTMLElement, onReply: () => void,
  session?: SectionChatSession): () => void {
  const form = root.querySelector<HTMLFormElement>('#chat-form')!;
  const input = root.querySelector<HTMLTextAreaElement>('#chat-question')!;
  const send = root.querySelector<HTMLButtonElement>('#chat-send')!;
  const transcript = root.querySelector<HTMLElement>('#chat-exchange')!;
  const status = root.querySelector<HTMLElement>('#chat-status')!;
  const challengeContainer = root.querySelector<HTMLElement>('#chat-challenge')!;
  const doc = root.ownerDocument;
  let scope = new AbortController();
  let closed = false;
  let history: ChatTurn[] = [];
  let unanswered = '';
  let pendingRow: HTMLElement | null = null;
  let challenge = doc.createElement('div');
  challengeContainer.replaceChildren(challenge);
  root.hidden = false;
  input.value = '';
  send.disabled = false;
  status.textContent = '';
  transcript.replaceChildren();

  function appendTurn(role: ChatTurn['role'], message: string) {
    const row = doc.createElement('p');
    row.dataset.ramziTurn = role;
    const speaker = doc.createElement('strong');
    speaker.textContent = role === 'user' ? 'השאלה שלך · ' : 'רמזי · ';
    row.append(speaker, message);
    transcript.append(row);
    return row;
  }

  function showUnanswered(reason: string) {
    if (!input.value) input.value = unanswered;
    status.textContent = input.value === unanswered ? reason : reason + ' השאלה הייתה „' + unanswered + '”.';
    feedback.hidden = true;
  }

  function save() { session?.save({history,draft:input.value,unanswered}); }

  function restore() {
    const saved = session?.load();
    if (!saved) return;
    history = saved.history;
    unanswered = saved.unanswered;
    input.value = saved.draft || unanswered;
    transcript.replaceChildren();
    status.textContent = '';
    for (const turn of history) appendTurn(turn.role,turn.content);
    if (unanswered) showUnanswered(interruptedMessage);
    else if (history.length) onReply();
  }
  restore();

  function resume(event: PageTransitionEvent) {
    if (event.persisted) restore();
  }

  function suspend() {
    scope.abort();
    scope = new AbortController();
    if (pendingRow) {
      pendingRow.remove();
      pendingRow = null;
      showUnanswered(interruptedMessage);
      send.disabled = false;
      challenge = doc.createElement('div');
      challengeContainer.replaceChildren(challenge);
    }
    save();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing ||
        !doc.defaultView?.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    event.preventDefault();
    if (!send.disabled) form.requestSubmit(send);
  }
  input.addEventListener('input',save);
  input.addEventListener('keydown',onKeyDown);
  doc.defaultView?.addEventListener('pagehide',suspend);
  doc.defaultView?.addEventListener('pageshow',resume);
  form.onsubmit = async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (pendingRow || scope.signal.aborted || !question || question.length > input.maxLength) return;
    const request = scope;
    send.disabled = true;
    feedback.hidden = true;
    status.textContent = 'רמזי מכין תשובה…';
    input.value = '';
    unanswered = question;
    pendingRow = appendTurn('user', question);
    save();
    try {
      const answer = await ask(question, history.slice(-8), request.signal, challenge);
      if (request.signal.aborted) return;
      if (!answer.trim()) throw new Error('Empty reply');
      appendTurn('assistant', answer);
      history.push({role:'user', content:question}, {role:'assistant', content:answer});
      pendingRow = null;
      unanswered = '';
      status.textContent = '';
      onReply();
    } catch (error) {
      if (request.signal.aborted) return;
      pendingRow?.remove();
      pendingRow = null;
      showUnanswered(error instanceof Error && /[א-ת]/.test(error.message)
        ? error.message : 'לא התקבלה תשובה מרמזי. אפשר לשלוח שוב.');
    } finally {
      if (!request.signal.aborted) {
        send.disabled = false;
        save();
      }
    }
  };

  return () => {
    if (closed) return;
    closed = true;
    suspend();
    scope.abort();
    doc.defaultView?.removeEventListener('pagehide',suspend);
    doc.defaultView?.removeEventListener('pageshow',resume);
    input.removeEventListener('input',save);
    input.removeEventListener('keydown',onKeyDown);
    form.onsubmit = null;
    input.value = '';
    status.textContent = '';
    transcript.replaceChildren();
    challenge.remove();
    root.hidden = true;
  };
}
