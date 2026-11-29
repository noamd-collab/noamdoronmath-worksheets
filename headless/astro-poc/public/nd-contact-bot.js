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
  var client = window.NoamBotClient && window.NoamBotClient.create({ api: '/api/contact-bot', enabled: true });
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
  async function poll(ticket, resumed) {
    switchForm(true);
    status.textContent = 'השאלה התקבלה. נמתין לתשובה כאן. אפשר לרענן את העמוד באותה לשונית.';
    try {
      while (Date.now() - ticket.started < lifetime) {
        if (!resumed) await wait(Date.now() - ticket.started < 30000 ? 2500 : 6000);
        resumed = false;
        if (Date.now() - ticket.started > 30000) status.textContent = 'עדיין ממתינים לתשובה. אפשר גם לפנות לנועם ישירות בדוא״ל.';
        var response;
        var result;
        try {
          response = await fetch('/api/contact-bot/read', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticketId: ticket.ticketId, readToken: ticket.readToken }),
            cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000)
          });
          if (response.status === 404) break;
          if (response.status === 429 || response.status >= 500) continue;
          if (!response.ok) break;
          result = await response.json();
        } catch (_) { continue; }
        if (result.status === 'done' && typeof result.answer === 'string') {
          renderAnswer(result.answer);
          return;
        }
      }
      status.textContent = 'זמן ההמתנה הסתיים. אפשר לשלוח שאלה חדשה או לפנות לנועם בדוא״ל.';
    } finally {
      save(null);
      switchForm(false);
    }
  }
  var previous = pending();
  if (!client && !previous) { status.textContent = 'הבוט לא זמין כרגע. אפשר לפנות ישירות לנועם בדוא״ל.'; return; }
  switchForm(false);
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy || !client || !message.value.trim()) return;
    switchForm(true);
    answer.hidden = true;
    answer.textContent = '';
    status.textContent = 'השאלה נשלחת…';
    try {
      var ticket = { ticketId: crypto.randomUUID(), readToken: privateToken(), started: Date.now() };
      await client.postJson('/api/contact-bot/ask', {
        ticketId: ticket.ticketId, readToken: ticket.readToken, message: message.value.trim(), allowOwnerHandoff: consent.checked
      });
      save(ticket);
      message.value = '';
      consent.checked = false;
      await poll(ticket, false);
    } catch (err) {
      status.textContent = err && (err.status === 429 || err.httpStatus === 429)
        ? 'התקבלו פניות רבות. אפשר לנסות שוב מאוחר יותר או לפנות לנועם בדוא״ל.'
        : 'לא הצלחנו לקבל תשובה כרגע. אפשר לנסות שוב או לפנות לנועם בדוא״ל.';
    } finally { switchForm(false); }
  });
  if (previous) poll(previous, true);
}());
