// Website support only. Topic links and replies match the original website worker.
import topicRows from '../data/contact-responder-topics.json' with { type: 'json' };

const ORIGIN = 'https://www.noamdoronmath.co.il';
const OWNER_EMAIL = 'noamd@noamdoronmath.co.il';
const DEFAULT_GREETING = 'היי, אני הבוט של נועם וכאן לעזור לך במה שאוכל 🤖';
const LETTERS = 'אבגדהוזחט';
const IGNORED = new Set((
  'האם יש איך איפה היכן אפשר אני אנחנו מחפש מחפשת מחפשים רוצה רוצים צריכה צריך יכולה יכול בבקשה אשמח על של את עם לי שלי לילדים לבן לבת לבנים לילד לילדה עבור עובדי עבודה דף דפי דפים דוגמא תרגול תרגילים תרגיל בנושא כיתות כיתה להדפסה במתמטיקה מתמטיקה ללמוד למצוא חומרים חומר בכיתה לכיתה מה מהם מהן אלו איזה אילו מישהו אחר תודה לומדים תמצא להגיע ישנם לכיתת תוכלו נותנים הבת הבן מעט ' +
  'a an the is of in at for how do does can i you find me please on with math maths grade worksheets worksheet practice where to what class level about need help want are website my looking online exercises free resources page pages some'
).split(' '));

function wordsOf(text) {
  const words = new Set();
  for (const word of text.toLowerCase().match(/[א-ת]{2,}|[a-z]{2,}/gu) || []) {
    if (IGNORED.has(word)) continue;
    words.add(word);
    if (word.length > 3 && 'ובלה'.includes(word[0])) words.add(word.slice(1));
    if (word.length > 4 && /^[a-z]+s$/u.test(word)) words.add(word.slice(0, -1));
  }
  return words;
}

function gradeOf(text) {
  // Python's word boundary treats Hebrew letters as part of a word, unlike JS \b.
  const match = /(?:[בלמ]?כית(?:ה|ת)|grade|class)\s*[-־]?\s*([1-9אבגדהוזחט])(?:['׳’״"]|(?![\p{L}\p{N}_]))/iu.exec(text);
  if (!match) return 0;
  return Number(match[1]) || LETTERS.indexOf(match[1]) + 1;
}

const topics = topicRows.map(([grade, label, path]) => ({
  grade, label, path, words: wordsOf(label + ' ' + path.split('-grade-')[0]),
}));
const counts = new Map();
for (const { words } of topics) {
  for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
}
const weights = new Map([...counts].map(([word, count]) => [word, Math.log((topics.length + 1) / count)]));

function linksForTopics(text, grade, en) {
  const query = wordsOf(text);
  const ranked = [];
  for (const topic of topics) {
    if (grade && grade !== topic.grade) continue;
    // Compensated addition preserves ties with the Python 3.12 sum used for the original ranking.
    let sum = 0, residual = 0;
    for (const word of query) {
      if (!topic.words.has(word)) continue;
      const weight = weights.get(word);
      const next = sum + weight;
      residual += sum >= weight ? (sum - next) + weight : (weight - next) + sum;
      sum = next;
    }
    const score = sum + residual;
    if (score >= 2.8) ranked.push({ topic, score });
  }
  ranked.sort((a, b) => b.score - a.score || a.topic.label.length - b.topic.label.length ||
    a.topic.grade - b.topic.grade || (a.topic.path < b.topic.path ? -1 : a.topic.path > b.topic.path ? 1 : 0));
  if (!ranked.length) return '';
  return ranked.filter(row => row.score >= ranked[0].score * 0.85).slice(0, 3).map(({ topic }) => {
    const level = en ? 'Grade ' + topic.grade : 'כיתה ' + LETTERS[topic.grade - 1] + '׳';
    return topic.label + ' (' + level + ')\n' + ORIGIN + topic.path;
  }).join('\n');
}

export function answerQuestion(message) {
  const text = message.toLowerCase().split(/[\p{White_Space}\u001c-\u001f]+/u).filter(Boolean).join(' ');
  const en = !/[א-ת]/u.test(text);
  const grade = gradeOf(text);
  const catalog = ORIGIN + '/worksheets' + (grade ? '?grade=' + grade : '');
  const resolved = (answer) => ({ text: answer, unresolved: false });
  if (/שיעור(?:ים|י)? פרטי|שיעורים פרטיים|שיעור אישי|להזמין שיעור|לקבוע שיעור|זמינות|שיתוף פעולה|טעות|תקלה|תלונה|להזמין|מזמינ|מחיר של חוג|שעות פתיחה|שעות הפתיחה|חויבתי|חיוב שגוי|שוחח עם נועם|לשוחח עם נועם|הודעה לנועם|דבר עם נועם|private lesson|availability|appointment|speak to noam|message (?:for|to) noam|mistake|report a|collaborat/u.test(text)) {
    return { text: en ? 'This needs a personal answer from Noam.' : 'לפנייה הזאת דרושה תשובה אישית מנועם.', unresolved: true };
  }
  if (/אימייל|אימיל|דוא[״׳"']?ל|טלפון|(?:ל?יצירת|ל?יצור|יוצרים?|יוצרות?) קשר|צרו קשר|להשיג את נועם|contact|e-?mail|phone/u.test(text)) {
    return resolved((en ? 'You can reach Noam at ' : 'אפשר לפנות לנועם בדוא״ל ') + OWNER_EMAIL +
      (en ? ' or by phone at ' : ' או בטלפון ') + '050-7746289.');
  }
  if (/ביטול|החזר כספי|refund|cancel/u.test(text)) {
    return resolved((en ? "Noam's cancellation and refund policy is available here" : 'תנאי ביטול עסקה והחזר כספי מפורטים בעמוד המדיניות') + '\n' + ORIGIN + '/cancellation');
  }
  if (/אזור המורים|למורים|מנוי|וורד|word|teacher|subscription/u.test(text)) {
    return resolved((en ? 'The teachers’ area provides worksheet and teaching tools. Access and purchase details are on this page.' : 'באזור המורים אפשר למצוא דפי עבודה וכלים להוראה. בעמוד מופיעים גם פרטי הגישה והרכישה.') + '\n' + ORIGIN + '/teachers');
  }
  if (/רמז|hint/u.test(text)) {
    return resolved((en ? 'Open the worksheet from the catalog and choose a marked exercise or its hint link. The card shows which levels support hints.' : 'פתחו את דף העבודה מתוך הקטלוג. בדפים שיש בהם רמזים, בחרו בסימון שליד סעיף או בקישור לרמז שמופיע בכרטיס. בכרטיס הנושא מצוין באילו רמות יש רמזים.') + '\n' + catalog);
  }
  if (/מי (?:הוא )?נועם|מי אתה|על נועם|who (?:is noam|are you)/u.test(text)) {
    return resolved((en ? 'Noam Doron is a certified mathematics teacher. His site offers free practice sheets for grades 1 through 9, in three levels.' : 'נועם דורון הוא מורה למתמטיקה בעל תעודת הוראה. באתר שלו יש דפי תרגול חינמיים לכיתות א׳–ט׳ בשלוש רמות.') + '\n' + ORIGIN + '/aboutus');
  }
  if (/רמות|מה ההבדל בין רמ|איזו רמה|difficulty|which level/u.test(text)) {
    return resolved((en ? 'Level A is the regular level, level B offers guided practice, and the excellence level provides further challenges.' : 'רמה א׳ היא הרמה הרגילה, רמה ב׳ מתאימה לביסוס ולתרגול מודרך, ורמת מצוינות מיועדת להעמקה ולאתגר.') + '\n' + ORIGIN + '/worksheets');
  }
  if (/חינם|חינמ|הרשמה|free|registration/u.test(text) && /דפי|דפים|עבודה|תרגול|אתר|worksheets?|practice/u.test(text)) {
    return resolved((en ? 'The public worksheets for grades 1–9 are free to open and print without registration.' : 'דפי העבודה במאגר הציבורי לכיתות א׳–ט׳ זמינים לפתיחה ולהדפסה בחינם וללא הרשמה.') + '\n' + catalog);
  }
  const links = linksForTopics(text, grade, en);
  if (links) return resolved((en ? 'These practice pages cover your topic' : 'הנה עמודי תרגול בנושא שחיפשתם') + '\n' + links);
  if (grade || /דפי עבודה|דף עבודה|דפים להדפסה|worksheet|practice page/u.test(text)) {
    return resolved((en ? 'Choose a topic on the grade page to open or print a worksheet.' : 'בעמוד הכיתה בוחרים נושא ורמת קושי, ואז אפשר לפתוח או להדפיס את דף העבודה.') + '\n' + ORIGIN + (grade ? '/grade-' + grade : '/worksheets'));
  }
  if (/^(?:שלום|הי+|היי|אהלן|בוקר טוב|ערב טוב|hello|hi|hey)[ .!?😊👋]*$/u.test(text)) {
    return resolved(en ? 'Which grade or math topic can I help you find?' : 'איזו כיתה או איזה נושא במתמטיקה מעניינים אתכם?');
  }
  return { text: en ? "I don't have a verified answer to this question." : 'אין לי תשובה מאומתת לשאלה הזאת.', unresolved: true };
}

function checkTicket(ticket) {
  if (!ticket || typeof ticket.ticketId !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/u.test(ticket.ticketId) ||
      typeof ticket.claimToken !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/u.test(ticket.claimToken) ||
      typeof ticket.message !== 'string' || !ticket.message.trim() || [...ticket.message].length > 2000 ||
      (ticket.allowOwnerHandoff !== undefined && typeof ticket.allowOwnerHandoff !== 'boolean')) {
    throw new TypeError('Invalid claimed website ticket');
  }
}

/** Reserve the current lease before requesting a provider receipt for a consenting visitor. */
export async function answerTicket(ticket, { greeting = '', reserveHandoff, sendOwnerMail }) {
  checkTicket(ticket);
  const question = ticket.message.trim();
  const result = answerQuestion(question);
  const en = !/[א-ת]/u.test(question);
  let body = result.text;
  if (result.unresolved) {
    if (ticket.allowOwnerHandoff === true) {
      const reservation = await reserveHandoff(ticket);
      if (reservation?.ok !== true || typeof reservation.reserved !== 'boolean') {
        throw new Error('Invalid website handoff reservation');
      }
      // A prior reservation can safely replay the same provider key within the ticket lifetime.
      let accepted = false;
      try { accepted = await sendOwnerMail(ticket) === true; } catch { /* Unconfirmed delivery. */ }
      if (accepted) {
        body += en ? '\nInkbox accepted your question for email delivery to Noam.' : '\nהפנייה נמסרה לשירות הדוא״ל לשליחה לנועם.';
      } else {
        body += en ? '\nI could not confirm the email handoff to Noam.' : '\nלא הצלחתי לאמת שהפנייה הועברה לנועם בדוא״ל.';
      }
    }
    body += (en ? '\nFor a personal response, email Noam directly at ' :
      '\nכדי לקבל תשובה אישית, אפשר לכתוב לנועם ישירות בדוא״ל ') + OWNER_EMAIL + '.';
  }
  return [...((greeting?.trim() || DEFAULT_GREETING) + '\n\n' + body)].slice(0, 2400).join('');
}

function signedBody(content, signature, mailbox) {
  const configured = (signature ?? '').trim();
  if (!configured || !content.trim()) return content;
  const native = mailbox?.signature_enabled === true;
  const endings = [configured];
  if (native && typeof mailbox.signature_text === 'string' && mailbox.signature_text.trim()) {
    endings.push(mailbox.signature_text.trim());
  }
  const linesOf = value => value.match(/[^\r\n\u000b\u000c\u001c-\u001e\u0085\u2028\u2029]*(?:\r\n|[\n\r\u000b\u000c\u001c-\u001e\u0085\u2028\u2029])|[^\r\n\u000b\u000c\u001c-\u001e\u0085\u2028\u2029]+$/gu) ?? [];
  const suffixes = endings.map(s => linesOf(s).map(line => line.trimEnd())).sort((a, b) => b.length - a.length);
  const lines = linesOf(content.trimEnd());
  let removed = false;
  while (lines.length) {
    const match = suffixes.find(s => s.length <= lines.length && s.every((part, i) => lines[lines.length - s.length + i].trimEnd() === part));
    if (!match) break;
    removed = true;
    lines.length -= match.length;
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  }
  const body = lines.join('').trimEnd();
  if (native) return removed ? body : content;
  return body ? body + '\n\n' + configured : configured;
}

/** Return Inkbox SDK mail fields. Its HTTP adapter transmits idempotency_key as a header. */
export async function buildOwnerMail(ticket, { signature = '', mailbox }) {
  checkTicket(ticket);
  if (ticket.allowOwnerHandoff !== true || !mailbox) throw new Error('No website handoff authorization');
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ticket.ticketId));
  const digest = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  return {
    to: [OWNER_EMAIL],
    subject: 'פנייה מהאתר · ' + digest.slice(0, 12),
    body_text: signedBody('מבקר באתר ביקש להעביר אליך את השאלה הבאה.\n\n' + ticket.message.trim(), signature, mailbox),
    idempotency_key: 'website-contact-' + digest,
  };
}
