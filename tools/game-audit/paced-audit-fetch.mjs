import { setTimeout as sleep } from 'node:timers/promises';

// The pinned audit calls the process's fetch and submits up to four GETs at a time.
export function paceAuditFetch(base, fetchImpl, { now = Date.now, wait = sleep } = {}) {
  const origin = new URL(base).origin;
  let nextStart = 0;
  let queue = Promise.resolve();

  return function auditFetch(input, init) {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(request?.url ?? input);
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    if (url.origin !== origin || (method !== 'GET' && method !== 'HEAD')) return fetchImpl(input, init);

    const run = queue.then(async () => {
      const signal = init?.signal ?? request?.signal;
      signal?.throwIfAborted();
      const gap = nextStart - now();
      if (gap > 0) await wait(gap, undefined, { signal });
      signal?.throwIfAborted();
      const response = await fetchImpl(input, init);
      nextStart = now() + 1500;
      if (response.status === 429) {
        await response.body?.cancel();
        const retryAfter = response.headers.get('retry-after');
        const seconds = /^\d{1,10}$/.test(retryAfter ?? '') ? ' Retry-After: ' + retryAfter + 's.' : '';
        throw new Error('HTTP 429 at ' + url.pathname + '. Live game audit incomplete.' + seconds);
      }
      return response;
    });
    // A rejected read stops all queued and subsequent reads in this run.
    queue = run.then(() => undefined);
    void queue.catch(() => {});
    return run;
  };
}
