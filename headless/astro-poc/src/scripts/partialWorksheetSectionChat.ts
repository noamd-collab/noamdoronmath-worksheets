export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type AskSection = (message: string, history: ChatTurn[], signal: AbortSignal, challengeHost: HTMLElement) => Promise<string>;

/** Each opening gets its own request, challenge element and in-memory conversation. */
export function openSectionChat(root: HTMLElement, ask: AskSection, feedback: HTMLElement, onReply: () => void): () => void {
  const form = root.querySelector<HTMLFormElement>('#chat-form')!;
  const input = root.querySelector<HTMLInputElement>('#chat-question')!;
  const send = root.querySelector<HTMLButtonElement>('#chat-send')!;
  const transcript = root.querySelector<HTMLElement>('#chat-exchange')!;
  const status = root.querySelector<HTMLElement>('#chat-status')!;
  const challenge = root.ownerDocument.createElement('div');
  root.querySelector('#chat-challenge')!.replaceChildren(challenge);
  const scope = new AbortController();
  const history: ChatTurn[] = [];
  let pending = false;
  root.hidden = false;
  input.value = '';
  send.disabled = false;
  status.textContent = '';
  transcript.replaceChildren();

  function appendTurn(role: ChatTurn['role'], message: string) {
    const row = root.ownerDocument.createElement('p');
    const speaker = root.ownerDocument.createElement('strong');
    speaker.textContent = role === 'user' ? 'השאלה שלך · ' : 'רמזי · ';
    row.append(speaker, message);
    transcript.append(row);
  }

  form.onsubmit = async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (pending || scope.signal.aborted || !question || question.length > input.maxLength) return;
    pending = true;
    send.disabled = true;
    feedback.hidden = true;
    status.textContent = 'רמזי מכין תשובה…';
    input.value = '';
    appendTurn('user', question);
    try {
      const answer = await ask(question, history.slice(-8), scope.signal, challenge);
      if (scope.signal.aborted) return;
      if (!answer.trim()) throw new Error('Empty reply');
      appendTurn('assistant', answer);
      history.push({role:'user', content:question}, {role:'assistant', content:answer});
      status.textContent = '';
      onReply();
    } catch (error) {
      if (scope.signal.aborted) return;
      status.textContent = error instanceof Error && /[א-ת]/.test(error.message)
        ? error.message : 'לא התקבלה תשובה מרמזי. אפשר לשלוח שוב.';
      if (!input.value) input.value = question;
    } finally {
      if (!scope.signal.aborted) {
        send.disabled = false;
        pending = false;
      }
    }
  };

  return () => {
    scope.abort();
    form.onsubmit = null;
    input.value = '';
    status.textContent = '';
    transcript.replaceChildren();
    challenge.remove();
    root.hidden = true;
  };
}
