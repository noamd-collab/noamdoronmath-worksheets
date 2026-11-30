(function () {
  'use strict';
  var root = document.querySelector('[data-contact-bot]');
  if (!root) return;
  var form = root.querySelector('form');
  var message = form.querySelector('textarea');
  var consent = form.querySelector('[data-owner-consent]');
  var button = form.querySelector('button');
  var status = root.querySelector('[data-bot-status]');
  var answer = root.querySelector('[data-bot-answer]');
  var askUrl = '/api/contact-bot/ask';
  var submission;
  var unconfirmed;
  var client = window.NoamBotClient && window.NoamBotClient.create({
    api: '/api/contact-bot', enabled: true, fetch: contactFetch
  });
  var storageKey = 'nd.contact.pending.v1';
  var lifetime = 15 * 60 * 1000;
  var busy = false;
  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function switchForm(disabled) {
    busy = disabled;
    button.disabled = disabled;
    message.readOnly = disabled;
    consent.disabled = disabled;
  }
  function save(ticket) {
    try {
      if (ticket) sessionStorage.setItem(storageKey, JSON.stringify(ticket));
      else sessionStorage.removeItem(storageKey);
    } catch (_) { /* The open page still works when tab storage is unavailable. */ }
  }
  function pending() {
    try {
      var t = JSON.parse(sessionStorage.getItem(storageKey));
      if (t && /^[0-9a-f-]{36}$/.test(t.ticketId) && /^[0-9a-f]{64}$/.test(t.readToken)
        && Number.isFinite(t.started) && t.started <= Date.now() && Date.now() - t.started < lifetime) return t;
    } catch (_) { /* Treat unavailable or expired local state as an empty tab. */ }
    save(null);
    return null;
  }
  function privateToken() {
    return Array.from(crypto.getRandomValues(new Uint8Array(32)), function (n) {
      return n.toString(16).padStart(2, '0');
    }).join('');
  }
  function renderAnswer(text) {
    answer.replaceChildren();
    var regex = /https:\/\/www\.noamdoronmath\.co\.il\/[A-Za-z0-9_~%/?&=#-]*/g;
    var offset = 0;
    for (var m of text.matchAll(regex)) {
      answer.append(document.createTextNode(text.slice(offset, m.index)));
      var link = document.createElement('a');
      link.href = m[0];
      link.textContent = m[0];
      answer.append(link);
      offset = m.index + m[0].length;
    }
    answer.append(document.createTextNode(text.slice(offset)));
    answer.hidden = false;
    status.textContent = 'תשובת הבוט';
    answer.focus();
  }
  // The shared client normally retries a lost POST before the caller sees it. Here the
  // private receipt, written before sending, lets us check whether that POST succeeded.
  function contactFetch(url, options) {
    var current = submission;
    if (url !== askUrl || !current) return window.fetch(url, options);
    if (current.posts >= 2) {
      var limit = new Error('Contact verification retry limit reached');
      limit.code = 'BOT_VERIFICATION_FAILED';
      return Promise.reject(limit);
    }
    current.posts++;
    current.uncertain = true;
    save(current.ticket);
    return window.fetch(url, options).then(function (response) {
      if (response.status >= 400 && response.status < 500) current.uncertain = false;
      return response;
    }, function () {
      // Own transport retries for this write. A Google browser-error response still
      // goes through the shared client's one fresh, fully verified retry.
      throw new Error('Contact delivery acknowledgement unavailable');
    });
  }
  async function readTicket(ticket) {
    try {
      var response = await fetch('/api/contact-bot/read', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId: ticket.ticketId, readToken: ticket.readToken }),
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000)
      });
      var result = await response.json();
      if (response.status === 404 && result.code === 'MISSING') return { status: 'missing' };
      if (response.status === 403 || response.status === 401) return { status: 'denied' };
      if (response.ok && result.status === 'done' && typeof result.answer === 'string') return result;
      if (response.ok && result.status === 'pending') return result;
    } catch (_) { /* Keep the receipt when the server could not be reached. */ }
    return { status: 'unknown' };
  }
  async function confirmDelivery(ticket) {
    var result = await readTicket(ticket);
    if (result.status !== 'missing') return result;
    await wait(1200);
    return readTicket(ticket);
  }
  function accepted() {
    unconfirmed = null;
    message.value = '';
    consent.checked = false;
  }
  async function poll(ticket, resumed, uncertain) {
    switchForm(true);
    status.textContent = uncertain ? 'בודקים אם השאלה התקבלה. אפשר להשאיר את העמוד פתוח.'
      : 'השאלה התקבלה. נמתין לתשובה כאן. אפשר לרענן את העמוד באותה לשונית.';
    try {
      while (Date.now() - ticket.started < lifetime) {
        if (!resumed) await wait(Date.now() - ticket.started < 30000 ? 2500 : 6000);
        var result = resumed && uncertain ? await confirmDelivery(ticket) : await readTicket(ticket);
        resumed = false;
        if (result.status === 'denied') { status.textContent = 'אין גישה לתשובה הזאת. אפשר לפנות לנועם בדוא״ל.'; return; }
        if (result.status === 'unknown') continue;
        if (result.status === 'missing') {
          if (uncertain) { status.textContent = 'לא מצאנו את השאלה בתור. אפשר לנסות לשלוח אותה שוב.'; return; }
          break;
        }
        if (uncertain) { accepted(); uncertain = false; }
        if (result.status === 'done') { renderAnswer(result.answer); return; }
        if (Date.now() - ticket.started > 30000) status.textContent = 'עדיין ממתינים לתשובה. אפשר גם לפנות לנועם ישירות בדוא״ל.';
      }
      status.textContent = 'זמן ההמתנה הסתיים. אפשר לשלוח שאלה חדשה או לפנות לנועם בדוא״ל.';
    } finally { save(null); switchForm(false); }
  }
  async function sendTicket(ticket, payload) {
    var current = submission = { ticket: ticket, posts: 0, uncertain: false };
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        var ack = await client.postJson(askUrl, payload);
        if (!ack || ack.ok !== true) throw new Error('Missing contact acknowledgement');
        return { status: 'pending' };
      } catch (err) {
        if (current.uncertain) {
          // A late acknowledgement can follow two negative reads. A subsequent user click
          // for the identical question can safely reuse the capability until expiry.
          unconfirmed = { ticket: ticket, question: payload.message, handoff: payload.allowOwnerHandoff };
          status.textContent = 'בודקים אם השאלה כבר התקבלה…';
          var found = await confirmDelivery(ticket);
          if (found.status === 'denied') throw err;
          if (found.status !== 'missing') return found;
          current.uncertain = false;
          if (attempt > 0 || current.posts >= 2) throw err;
        } else {
          var cold = err && (err.code === 'BOT_CLIENT_UNAVAILABLE' || err.code === 'BOT_VERIFICATION_TIMEOUT');
          if (!cold || current.posts || attempt > 0) throw err;
        }
        status.textContent = 'משלימים את בדיקת האבטחה ומנסים שוב…';
      }
    }
  }
  function failureText(err) {
    var http = err && (err.httpStatus || err.status);
    if (http === 429) return 'התקבלו פניות רבות. אפשר לנסות שוב מאוחר יותר או לפנות לנועם בדוא״ל.';
    if (http === 403 || http === 401 || (err && /^BOT_/.test(err.code || ''))) {
      return 'בדיקת האבטחה לא הושלמה. השאלה נשמרה בשדה. אפשר לנסות שוב או לפנות לנועם בדוא״ל.';
    }
    return 'לא הצלחנו לאשר שהשאלה התקבלה. אפשר לנסות שוב או לפנות לנועם בדוא״ל.';
  }
  var previous = pending();
  if (!client && !previous) { status.textContent = 'הבוט לא זמין כרגע. אפשר לפנות ישירות לנועם בדוא״ל.'; return; }
  // Preparation loads the shared Google SDK only. The first user action still gets its own proof.
  var prepared = client && client.prepare().catch(function () { /* The submit can prepare again. */ });
  switchForm(false);
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy || !client || !message.value.trim()) return;
    switchForm(true);
    answer.hidden = true;
    answer.textContent = '';
    status.textContent = 'משלימים את בדיקת האבטחה ושולחים את השאלה…';
    try {
      var question = message.value.trim();
      var handoff = consent.checked;
      var sameRequest = unconfirmed && unconfirmed.question === question && unconfirmed.handoff === handoff
        && Date.now() - unconfirmed.ticket.started < lifetime;
      var ticket = sameRequest ? unconfirmed.ticket : { ticketId: crypto.randomUUID(), readToken: privateToken(), started: Date.now() };
      if (!sameRequest) unconfirmed = null;
      var payload = { ticketId: ticket.ticketId, readToken: ticket.readToken, message: question, allowOwnerHandoff: handoff };
      var result = sameRequest ? await confirmDelivery(ticket) : { status: 'missing' };
      if (result.status === 'denied') {
        status.textContent = 'אין גישה לתשובה הזאת. אפשר לפנות לנועם בדוא״ל.';
        return;
      }
      if (result.status === 'missing') {
        await prepared;
        result = await sendTicket(ticket, payload);
      }
      if (result.status === 'done') { accepted(); renderAnswer(result.answer); save(null); return; }
      if (result.status === 'pending') accepted();
      save(ticket);
      await poll(ticket, false, result.status === 'unknown');
    } catch (err) {
      save(null);
      status.textContent = failureText(err);
    } finally { submission = null; switchForm(false); }
  });
  if (previous) poll(previous, true, true);
}());
