import { dismissTeacherHumanVerification, requestTeacherHumanVerification } from './teacher-human-verification.js?v=20261030-stepup-error-detail';
import { replaceWizardScopeUrl, wizardPrefillFromSearch } from './wizard-prefill.js?v=20261130-teacher-scope-url';
import { expandToWholeQuestionKeys, groupWholeQuestions, mulberry32, pickWholeQuestions, randomSeed } from './teacher-question-pick.js';
import { PICK_HEADING, SECTION_KINDS, needsSectionHeadings, pointsLabel, scoreLabel, sectionKind, sectionTitle, testPoints, TEST_TOTAL_POINTS } from './teacher-page-sections.js?v=20261103-add-topic-button';
import { buildTeacherReview, renderTeacherReview, renderTeacherPageCount } from './teacher-review-summary.js?v=20261216-junior';

/* Teacher picker for every catalog sheet, grades 1–9.
   Choose complete source questions across topic and level sheets.
   Print reuses the pilot path: marks on the original PDF page, or a short
   sheet cropped from that page, plus the teacher note. */
'use strict';

const CATALOG_URL = new URL('./teacher-catalog.json', import.meta.url);
const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
const FACTORING_PDF = '6a37fe7160324a17ad107b3dbe43c1db';

const SCENARIOS = {
  first: {
    label: 'מפגש ראשון',
    title: 'מתחילים מגורם משותף',
    summary: 'רצף קצר מתחילת הדף: זיהוי גורם משותף, בלי לדלג קדימה.',
    rationale: 'שאלות 1 ו־2 הן תחילת דף המקור. אין כאן שאלות שאינן על הדף.',
    details: 'הסימון בהדפסה יושב על דף המקור המלא, על הסעיפים שנבחרו.',
    selected: ['1א', '1ב', '1ג', '2א', '2ב', '2ג'],
    essential: ['1א', '1ג', '2א'],
    deepen: ['2ד', '4א'],
    suggestion: '2ד',
    suggestionText: 'סעיף 2ד כבר נמצא על אותו עמוד, אחרי הסעיפים שנבחרו.',
  },
  spiral: {
    label: 'חזרה ספירלית',
    title: 'חוזרים לכמה סעיפים מהדף',
    summary: 'מבחר קצר מתוך אותו דף, לא דף חדש.',
    rationale: 'רק סעיפים שקיימים בדף רמה א׳.',
    details: 'ההדפסה עדיין מציגה את עמודי המקור המלאים, עם סימון.',
    selected: ['1א', '3א', '5א', '8א', '12א'],
    essential: ['1א', '5א'],
    deepen: ['12א'],
    suggestion: '5ב',
    suggestionText: 'סעיף 5ב נמצא ליד 5א באותו עמוד.',
  },
  practice: {
    label: 'תרגול וביסוס',
    title: 'מתרגלים הוצאת גורם',
    summary: 'סעיפי תרגול מתוך שאלות 2, 4 ו־5.',
    rationale: 'כל הסעיפים האלה מופיעים בדף המקור.',
    details: 'אפשר להוריד או להוסיף סעיף לפני ההדפסה.',
    selected: ['2א', '2ב', '2ג', '2ד', '4א', '4ב', '5א', '5ב', '5ג', '5ד'],
    essential: ['2א', '4א', '5א'],
    deepen: ['5ד'],
    suggestion: '4ג',
    suggestionText: 'סעיף 4ג משלים את שאלה 4 על אותו עמוד.',
  },
  exam: {
    label: 'לקראת מבחן',
    title: 'מבחר לקראת מבחן',
    summary: 'כמה סעיפים מאוחרים יותר מאותו דף.',
    rationale: 'אין שאלות חדשות. אלה סעיפים שכבר מודפסים במקור.',
    details: 'הדף המודפס הוא עמוד המקור, לא רשימת קישורים.',
    selected: ['8א', '10א', '12א', '15א', '18א'],
    essential: ['8א', '10א'],
    deepen: ['18א'],
    suggestion: '10ב',
    suggestionText: 'סעיף 10ב נמצא באותה שאלה.',
  },
};

const STYLES = {
  scaffold: { label: 'מדורגת', help: 'מתחילים יחד, ואז עוברים בהדרגה לעבודה עצמאית.', plan: 'דרך עבודה מדורגת: קודם יחד, אחר כך עצמאית.' },
  creative: { label: 'יצירתית', help: 'בוחרים דוגמה אחת ומשאירים מקום להסבר של התלמידים.', plan: 'דרך עבודה יצירתית: דוגמה אחת, ואז הסבר של התלמידים.' },
  blended: { label: 'משולבת', help: 'חלק מהסעיפים בכיתה, והשאר לתרגול עצמאי.', plan: 'דרך עבודה משולבת: חלק בכיתה וחלק עצמאי.' },
};

const TIERS = { essential: 'חיוני', deepen: 'העמקה', extra: 'נוסף' };
const PRINT_UNPREPARED = '<p class="print-unprepared">כדי להדפיס, פותחים קודם את תצוגת ההדפסה.</p>';

const $ = (id) => document.getElementById(id);

let CATALOG = null;
let SOURCE = null;
const byPdf = new Map();
const sheets = new Map();
const library = new Map();
const pdfDocs = new Map();
const pageBitmaps = new Map();
const previewManifests = new Map();
let previewObserver = null;
const previewQueue = [];
let previewRunning = false;
let state = {
  scenario: 'first',
  style: 'scaffold',
  selected: [],
  filter: 'all',
  expanded: false,
  grade: '9',
  confirmedGrade: '',
  topic: '2',
  level: 'a',
  edition: 'all',
  wizard: 'setup',
  lastQuestionCount: 5,
  lastAiPickCount: 0,
  pickMode: 'manual',
  pickNote: '',
  blocks: [],
  sectionKind: 'review',
};
let history = [];
let rendering = false;
let printRequested = false;
let printMode = 'marked';
let printOpener = null;
let loadToken = 0;
let topicLoadPromise = null;
let aiPickPending = 0;
let teacherBotClientPromise = null;
let teacherAiPlanCache = null;
let appState = 'loading';
let appBound = false;
let startupComplete = false;
let retryTeacherLoad = null;
let appLoadId = 0;
let topicSearch = null;
let wizardNavigating = false;

function setTeacherAppState(next, message = '') {
  appState = next;
  for (const workspace of [$('teacher-workspace'), $('wizard-bar'), $('wizard-actions')]) {
    if (!workspace) continue;
    workspace.inert = next !== 'ready';
    workspace.hidden = !startupComplete && next !== 'ready';
    workspace.setAttribute('aria-busy', next === 'loading' ? 'true' : 'false');
  }
  const panel = $('teacher-load-state');
  if (panel) panel.hidden = next === 'ready';
  const loading = $('teacher-loading');
  if (loading) {
    loading.hidden = next !== 'loading';
    loading.textContent = next === 'loading' ? (message || 'טוענים את דפי העבודה…') : '';
  }
  const error = $('teacher-load-error');
  if (error) {
    error.hidden = next !== 'error';
    error.textContent = next === 'error' ? message : '';
  }
  const retry = $('teacher-load-retry');
  if (retry) {
    retry.hidden = next !== 'error';
    retry.disabled = next !== 'error';
    if (next === 'error') retry.focus();
  }
}

async function reloadTeacherTopic() {
  const request = ++appLoadId;
  const focused = document.activeElement;
  retryTeacherLoad = reloadTeacherTopic;
  setTeacherAppState('loading', 'טוענים את שאלות הנושא…');
  try {
    await loadCurrentTopic();
    if (request !== appLoadId) return false;
    render();
    setTeacherAppState('ready');
    if (focused && focused.isConnected && !focused.closest('.wiz-off') && typeof focused.focus === 'function') focused.focus({ preventScroll: true });
    return true;
  } catch (error) {
    if (request !== appLoadId) return false;
    setTeacherAppState('error', 'שאלות הנושא לא נטענו. ההגדרות והמקטעים שנשמרו נשארו בדף. לחצו על ניסיון נוסף.');
    return false;
  }
}

function confirmTeacherReplacement(message, includeBlocks = false) {
  return (!state.selected.length && (!includeBlocks || !state.blocks.length)) || window.confirm(message);
}

function teacherAiAllowed() {
  return String(state.grade) === state.confirmedGrade && ['7', '8', '9'].includes(state.confirmedGrade);
}

function setTeacherScopeGrade(grade) {
  const value = /^[1-9]$/.test(String(grade)) ? String(grade) : '';
  const previouslyAllowed = teacherAiAllowed();
  state.confirmedGrade = value;
  if (value) document.body.dataset.noamAiGrade = value;
  else delete document.body.dataset.noamAiGrade;
  document.dispatchEvent(new Event('noam-companion-gradechange'));
  if (teacherAiAllowed() && !previouslyAllowed) {
    void ensureTeacherBotClient().then(client => client.prepare?.()).catch(() => {});
  }
}

async function changeTeacherScope(grade, topic) {
  const gradeChanged = String(grade) !== String(state.grade);
  if (!gradeChanged && String(topic) === String(state.topic)) {
    setTeacherScopeGrade(state.grade);
    return;
  }
  const accepted = confirmTeacherReplacement(gradeChanged
    ? 'שינוי הכיתה יאפס את כל השאלות והמקטעים בדף. להמשיך ולאפס?'
    : 'שינוי הנושא יאפס את הבחירה בנושא הנוכחי. המקטעים שכבר נשמרו יישארו. אפשר לבטל ולשמור את הבחירה באמצעות הוספת נושא. להמשיך ולאפס?', gradeChanged);
  if (!accepted) {
    $('grade').value = String(state.grade);
    $('topic').value = String(state.topic);
    topicSearch?.sync();
    setTeacherScopeGrade(state.confirmedGrade || '');
    return;
  }
  state.grade = String(grade);
  setTeacherScopeGrade(state.grade);
  state.topic = String(topic || '');
  state.level = 'a';
  state.edition = 'all';
  state.expanded = false;
  state.selected = [];
  if (gradeChanged) state.blocks = [];
  state.pickNote = '';
  state.aiPickReasons = {};
  state.lastAiPickCount = 0;
  history = [];
  clearPreparedPrint();
  fillGrades();
  fillTopics();
  syncWizardUrl();
  await reloadTeacherTopic();
}

function exKey(pdfId, id) {
  return 'ex:' + pdfId + ':' + id;
}

function ensureTeacherBotClient() {
  if (teacherBotClientPromise) return teacherBotClientPromise;
  teacherBotClientPromise = new Promise((resolve, reject) => {
    function finish(ok) {
      if (ok && window.NoamBotClient && window.NoamBotClient.version === '20261101-sdk-lifecycle' && typeof window.NoamBotClient.create === 'function') {
        resolve(window.NoamBotClient.create({ api: '/api', enabled: true, modelTimeoutMs: 25000 }));
        return;
      }
      reject(new Error('BOT_CLIENT_UNAVAILABLE'));
    }
    if (window.NoamBotClient && window.NoamBotClient.version === '20261101-sdk-lifecycle') {
      finish(true);
      return;
    }
    const loader = document.createElement('script');
    loader.src = '/noam-bot-client.js?v=20261101-sdk-lifecycle';
    loader.async = true;
    loader.onload = () => finish(true);
    loader.onerror = () => finish(false);
    document.head.appendChild(loader);
  }).catch((error) => {
    teacherBotClientPromise = null;
    throw error;
  });
  return teacherBotClientPromise;
}

const QUESTION_ROLES = { basis: 'ביסוס', review: 'חזרה', creative: 'יצירתית' };
const AI_QUESTION_COUNTS = [5, 10, 15];

function questionPreviewGroup(group) {
  if (group.parts && group.source && group.q != null) return group;
  const parts = group.questions || [];
  return { ...group, q: group.number, source: parts[0] && parts[0].source,
    parts, keys: [...new Set(parts.map((question) => exKey(question.source.pdfId, question.id)))], index: group.order };
}

function currentQuestions() {
  const groups = groupWholeQuestions(currentExercises()).map(questionPreviewGroup);
  const perSheet = new Map();
  groups.forEach((group) => {
    if (!perSheet.has(group.pdfId)) perSheet.set(group.pdfId, []);
    perSheet.get(group.pdfId).push(group);
  });
  perSheet.forEach((list) => list.forEach((group, rank) => {
    const at = rank / list.length;
    group.role = at < 1 / 3 ? 'basis' : at < 2 / 3 ? 'review' : 'creative';
  }));
  return groups;
}

function keysOfQuestions(keys, groups) {
  const wanted = new Set(keys);
  return [...new Set(groups.filter((group) => wanted.has(group.key)).flatMap((group) => group.keys))];
}

function rolePlan(scenario, style) {
  if (style === 'creative') return ['creative', 'review', 'basis'];
  if (style === 'blended' || scenario === 'other') return ['mix'];
  if (scenario === 'spiral') return ['review', 'basis', 'creative'];
  if (scenario === 'exam') return ['review', 'creative', 'basis'];
  return ['basis', 'review', 'creative'];
}

function interleaveSheets(list) {
  const lanes = new Map();
  list.forEach((group) => {
    if (!lanes.has(group.pdfId)) lanes.set(group.pdfId, []);
    lanes.get(group.pdfId).push(group);
  });
  const queues = Array.from(lanes.values());
  const out = [];
  for (let round = 0; out.length < list.length; round += 1) {
    queues.forEach((queue) => { if (round < queue.length) out.push(queue[round]); });
  }
  return out;
}

// Interleave question roles as well as source sheets, so a short selection
// includes more than the first third of a source worksheet.
function planOrder(groups, scenario, style) {
  const plan = rolePlan(scenario, style);
  const roles = plan[0] === 'mix' ? ['basis', 'review', 'creative'] : plan;
  const lanes = roles.map((role) => interleaveSheets(groups.filter((group) => group.role === role)));
  const out = [];
  for (let round = 0; lanes.some((list) => round < list.length); round += 1) {
    lanes.forEach((list) => { if (round < list.length) out.push(list[round]); });
  }
  return out;
}

function smartQuestionPick(groups, count, scenario, style, seedKeys, preserveModel = false, level = '') {
  if (!Array.isArray(groups) || !groups.length) return [];
  const target = Math.min(Math.max(1, Math.floor(Number(count) || 5)), groups.length);
  const byKey = new Map(groups.map((group) => [group.key, group]));
  const ordered = planOrder(groups, scenario, style);
  const quotas = new Map();
  ordered.slice(0, target).forEach((group) => quotas.set(group.role, (quotas.get(group.role) || 0) + 1));
  const chosen = [], used = new Set(), roleCounts = new Map();
  const roomFor = (group) => group && !used.has(group.key) && (roleCounts.get(group.role) || 0) < (quotas.get(group.role) || 0);
  const addGroup = (group) => {
    if (!group || used.has(group.key) || chosen.length >= target) return;
    used.add(group.key);
    chosen.push(group);
    roleCounts.set(group.role, (roleCounts.get(group.role) || 0) + 1);
  };
  const seeds = [...new Set(seedKeys || [])].map((key) => byKey.get(key)).filter(Boolean);
  // A teacher's explicit AI instruction takes precedence over the default mix.
  if (preserveModel) seeds.forEach(addGroup);
  const family = (group) => group.source && group.source.level === 'c2' ? 'c' : group.source && group.source.level;
  const families = level === 'all' ? ['a', 'b', 'c'].filter((value) => groups.some((group) => family(group) === value)) : [];
  if (target >= families.length) families.forEach((value) => {
    if (chosen.some((group) => family(group) === value)) return;
    const inFamily = (group) => family(group) === value && roomFor(group);
    addGroup(seeds.find(inFamily) || ordered.find(inFamily));
  });
  seeds.forEach((group) => { if (roomFor(group)) addGroup(group); });
  ordered.forEach((group) => { if (roomFor(group)) addGroup(group); });
  // A sparse source or a focused teacher request may exhaust a role quota.
  ordered.forEach(addGroup);
  // A sparse level can offer only one role. Keep level coverage even when an
  // earlier family used that role's last slot, preferring a same-role swap.
  if (target >= families.length) families.forEach((value) => {
    if (chosen.some((group) => family(group) === value)) return;
    const replacements = ordered.filter((group) => family(group) === value);
    const donors = chosen.filter((group) => !families.includes(family(group)) || chosen.filter((item) => family(item) === family(group)).length > 1);
    const replacement = replacements.find((group) => donors.some((donor) => donor.role === group.role)) || replacements[0];
    const donor = replacement && (donors.find((group) => group.role === replacement.role) || donors[0]);
    if (donor) chosen.splice(chosen.indexOf(donor), 1, replacement);
  });
  chosen.sort((a, b) => a.index - b.index);
  return chosen.map((group) => group.key);
}

function teacherAiNote() {
  // Printed instructions remain in teacher-note and never enter AI context.
  return $('teacher-ai-note') ? String($('teacher-ai-note').value || '').trim().slice(0, 400) : '';
}

// Ordinary classroom context and lesson length do not request a focused set.
// Preserve model choices when the teacher names constraints or question IDs.
function teacherAiSelectionIsFocused(note) {
  const text = String(note || '').trim();
  return /(?:^|[\s,.;:])(?:רק|בלי|ללא|התמקדו?|התמקדי|להתמקד|התמקדות|דגש\s+על|הימנעו?|להימנע|אל\s+תבחרו?|אל\s+תבחרי|עדיפות\s+ל)/u.test(text)
    || /\b(?:only|exclude|avoid|focus|without|prioriti[sz]e)\b/i.test(text)
    || /(?:שאל(?:ה|ות)|תרגיל(?:ים)?)\s*(?:מספר\s*)?\d/u.test(text)
    || /(?:שאל(?:ה|ות)|תרגיל(?:ים)?)[\s\S]{0,40}(?:מסוף|מתחילת|אחרונ|ראשונ)/u.test(text);
}

function teacherAiContext(groups, saved) {
  return JSON.stringify({
    grade: String(state.grade), topic: String(state.topic), level: String(state.level || 'all'),
    goal: String(state.scenario), style: String(state.style), note: teacherAiNote(),
    candidates: planOrder(groups, state.scenario, state.style).map((group) => ({
      id: (/^(?:[abc]|c2)$/.test(String(group.source && group.source.level)) ? group.source.level + ':' + (group.source.editionId ? group.source.pdfId + ':' : '') : '') + group.parts[0].id,
      key: group.key, keys: group.keys, role: group.role,
      pdfId: group.pdfId, level: group.source && group.source.level,
      sourceSha256: group.source && group.source.sourceSha256 || '',
    })),
    blocks: state.blocks, excluded: [...saved].sort(),
  });
}

// A reusable plan must contain one explicit, valid model choice per whole
// question. Never turn a larger plan, partial result or local fill into a plan.
function teacherLevelsCovered(groups, questionKeys, level = state.level) {
  if (level !== 'all') return true;
  const family = (group) => group.source && group.source.level === 'c2' ? 'c' : group.source && group.source.level;
  const available = new Set(groups.map(family).filter((value) => ['a', 'b', 'c'].includes(value)));
  const chosen = new Set(questionKeys);
  const represented = new Set(groups.filter((group) => chosen.has(group.key)).map(family));
  return available.size < 2 || [...available].every((value) => represented.has(value));
}

function verifiedTeacherPlan(plan, groups, count) {
  const target = Math.min(count, groups.length);
  if (!plan || plan.source !== 'classifier' || typeof plan.model !== 'string' || !plan.model.trim()) return null;
  const ids = plan.exerciseIds, modelIds = plan.modelExerciseIds;
  if (!Array.isArray(ids) || !Array.isArray(modelIds) || ids.length !== target || modelIds.length !== target || !target) return null;
  if (ids.some((id) => typeof id !== 'string') || modelIds.some((id) => typeof id !== 'string')) return null;
  const declared = new Set(ids);
  if (declared.size !== target || new Set(modelIds).size !== target || modelIds.some((id) => !declared.has(id))) return null;
  const owner = new Map();
  groups.forEach((group) => group.keys.forEach((key) => owner.set(key, group.key)));
  const questionKeys = modelIds.map((id) => owner.get(id));
  if (questionKeys.some((key) => !key) || new Set(questionKeys).size !== target) return null;
  if (!teacherLevelsCovered(groups, questionKeys)) return null;
  return { source: 'classifier', model: plan.model, exerciseIds: ids.slice(), modelExerciseIds: modelIds.slice(), questionKeys };
}

function rememberTeacherPlans(result, context, groups) {
  if (!result || result.source !== 'classifier' || !result.model || !result.teacherPlans || typeof result.teacherPlans !== 'object') return;
  if (!teacherAiPlanCache || teacherAiPlanCache.context !== context) teacherAiPlanCache = { context, plans: {} };
  AI_QUESTION_COUNTS.forEach((count) => {
    const verified = verifiedTeacherPlan(result.teacherPlans[String(count)], groups, count);
    if (verified) teacherAiPlanCache.plans[String(count)] = verified;
  });
}

async function pickWithAi(rawCount) {
  const count = Number(rawCount);
  if (!teacherAiAllowed() || !AI_QUESTION_COUNTS.includes(count) || aiPickPending) return [];
  if (!confirmTeacherReplacement('הצעת ה־AI תחליף את השאלות שסימנתם בנושא הנוכחי. המקטעים השמורים יישארו. להמשיך?')) return [];
  dismissTeacherHumanVerification(document);
  const saved = carriedKeys();
  const groups = currentQuestions().filter((group) => !group.keys.some((key) => saved.has(key)));
  if (!groups.length) return [];
  const target = Math.min(count, groups.length);
  const context = teacherAiContext(groups, saved);
  if (teacherAiPlanCache && teacherAiPlanCache.context !== context) teacherAiPlanCache = null;
  const preparedPlan = teacherAiPlanCache && verifiedTeacherPlan(teacherAiPlanCache.plans[String(count)], groups, count);
  const beforeRequest = selectionKey();
  const beforeBlocks = JSON.stringify(state.blocks);
  aiPickPending = count;
  paintAiPickButtons();
  const status = $('ai-suggest-status');
  if (status) status.textContent = preparedPlan ? 'מיישמים את בחירת ה-AI שהוכנה…' : `נועם AI בוחר ${target} שאלות…`;
  const gradeEl = $('grade');
  const topicEl = $('topic');
  const payload = {
    message: `בחר ${target} שאלות שלמות עם AI. כל מזהה ברשימה הוא שאלה שלמה עם כל הסעיפים שלה. בכל רמה: ביסוס בהתחלה, חזרה באמצע, שאלות יצירתיות בסוף.`,
    page: { kind: 'teachers', path: location.pathname + location.search, title: document.title },
    teacher: {
      grade: String(state.grade),
      gradeLabel: gradeEl && gradeEl.selectedOptions[0] ? gradeEl.selectedOptions[0].textContent.trim() : '',
      topic: String(state.topic),
      topicLabel: topicEl && topicEl.selectedOptions[0] ? topicEl.selectedOptions[0].textContent.trim() : '',
      level: String(state.level || 'all'),
      goal: String(state.scenario),
      goalLabel: (SCENARIOS[state.scenario] && SCENARIOS[state.scenario].label) || 'אחר',
      style: String(state.style),
      styleLabel: (STYLES[state.style] && STYLES[state.style].label) || '',
      note: teacherAiNote(),
      count: target,
      planCounts: AI_QUESTION_COUNTS.slice(),
      // Include every available question; ordering guides the lesson without excluding candidates.
      candidates: planOrder(groups, state.scenario, state.style).map((group) => ({
        id: (/^(?:[abc]|c2)$/.test(String(group.source && group.source.level)) ? group.source.level + ':' + (group.source.editionId ? group.source.pdfId + ':' : '') : '') + group.parts[0].id,
        label: group.parts[0].id,
        text: [QUESTION_ROLES[group.role], group.source.levelLabel, group.source.editionLabel, 'שאלה ' + group.q, (group.parts[0].wholeParts?.length || group.keys.length) + ' סעיפים'].filter(Boolean).join(' · ').slice(0, 80),
      })),
    },
  };
  let seedKeys = [];
  let fromModel = false;
  let result = preparedPlan;
  let requestError = null, awaitingHuman = false, humanWaitStartedAt = 0, humanWaitMs = 0;
  const requestStillCurrent = () => {
    const savedNow = carriedKeys();
    const groupsNow = currentQuestions().filter((group) => !group.keys.some((key) => savedNow.has(key)));
    return teacherAiAllowed() && teacherAiContext(groupsNow, savedNow) === context && selectionKey() === beforeRequest && JSON.stringify(state.blocks) === beforeBlocks;
  };
  const startedAt = Date.now();
  const timer = preparedPlan ? null : globalThis.setInterval(() => {
    if (status && !awaitingHuman) status.textContent = `נועם AI בוחר ${target} שאלות… (${Math.floor((Date.now() - startedAt - humanWaitMs) / 1000)} שניות)`;
  }, 1000);
  try {
    if (!preparedPlan) {
      const client = await ensureTeacherBotClient();
      result = await client.postJson('/api/noamSiteCompanion', payload, {
        isCurrent: requestStillCurrent,
        onChallenge: (challenge) => {
          awaitingHuman = true;
          humanWaitStartedAt = Date.now();
          if (status) status.textContent = 'נדרש אימות אנושי. הבחירה שלכם נשמרה.';
          return requestTeacherHumanVerification({
            challenge, client, anchor: status, isCurrent: requestStillCurrent,
            onSubmitting: () => {
              humanWaitMs += Date.now() - humanWaitStartedAt;
              awaitingHuman = false;
              if (status) status.textContent = 'האימות הושלם. נועם AI בוחר שאלות…';
            },
          });
        },
      });
    }
    fromModel = Boolean(result && ['classifier', 'mixed'].includes(result.source) && result.model);
    const modelIds = result && (Array.isArray(result.modelExerciseIds) ? result.modelExerciseIds : result.source === 'classifier' ? result.exerciseIds : []);
    if (fromModel && Array.isArray(modelIds) && modelIds.length) {
      // The teacher's note may deliberately request another part of the sheet.
      // Preserve valid model choices; never silently replace them with a role preset.
      const owner = new Map();
      groups.forEach((group) => group.keys.forEach((key) => owner.set(key, group)));
      seedKeys = Array.from(new Set(modelIds.map((key) => owner.get(key)).filter(Boolean).map((group) => group.key))).slice(0, target);
    }
  } catch (error) {
    requestError = error;
    seedKeys = [];
  } finally {
    if (timer !== null) globalThis.clearInterval(timer);
    aiPickPending = 0;
  }
  const nowSaved = carriedKeys();
  const nowGroups = currentQuestions().filter((group) => !group.keys.some((key) => nowSaved.has(key)));
  if (!teacherAiAllowed() || teacherAiContext(nowGroups, nowSaved) !== context || selectionKey() !== beforeRequest || JSON.stringify(state.blocks) !== beforeBlocks) {
    paintAiPickButtons();
    if (status) status.textContent = 'הנושא או הבחירה השתנו בזמן שה-AI עבד. הבחירה שלכם נשמרה; אפשר לבקש שוב.';
    return [];
  }
  if (requestError) {
    paintAiPickButtons();
    const code = String(requestError.code || '');
    const message = requestError.recaptchaBrowserError === true
      ? 'בדיקת האבטחה של Google נתקלה בתקלה בתקשורת. הבחירה שלכם נשמרה; אפשר לנסות שוב מאוחר יותר או לבחור ידנית.'
      : code === 'BOT_VERIFICATION_TIMEOUT'
        ? 'בדיקת האבטחה של Google לא הסתיימה בזמן. הבחירה שלכם נשמרה; אפשר לרענן את הדף ולנסות שוב, או לבחור ידנית.'
      : code === 'BOT_STEP_UP_REQUIRED'
      ? 'נדרש אימות אנושי, אך הוא לא זמין כרגע. הבחירה שלכם נשמרה ואפשר להמשיך לבחור ידנית.'
      : code === 'BOT_CHALLENGE_UNAVAILABLE'
        ? 'בדיקת האבטחה של Google לא נטענה. הבחירה שלכם נשמרה; אפשר לעיין בפרטי התקלה בבדיקת האבטחה ולסגור אותה.'
      : code === 'BOT_CHALLENGE_CANCELLED' || code === 'BOT_CHALLENGE_EXPIRED' || code === 'BOT_CHALLENGE_CONTEXT_CHANGED' || code === 'BOT_REQUEST_CANCELLED' || code === 'BOT_REQUEST_CONTEXT_CHANGED'
        ? requestError.message
        : requestError.status === 429 || requestError.httpStatus === 429
          ? 'יש כרגע הגבלת בקשות. הבחירה שלכם נשמרה; נסו שוב מאוחר יותר.'
          : requestError.status === 403 || requestError.httpStatus === 403 || /^BOT_/.test(code)
            ? 'בדיקת האבטחה לא אישרה את בקשת ה-AI. הבחירה שלכם נשמרה ואפשר להמשיך לבחור ידנית.'
            : 'לא התקבלה בחירת AI. הבחירה שלכם נשמרה; אפשר לנסות שוב או לבחור ידנית.';
    if (status) status.textContent = message;
    return [];
  }
  const mixedLevelsMissing = !teacherLevelsCovered(groups, seedKeys) || (!teacherLevelsCovered(groups, []) && seedKeys.length !== target);
  if (!fromModel || !seedKeys.length || mixedLevelsMissing) {
    paintAiPickButtons();
    const invalidMixedSelection = (fromModel && mixedLevelsMissing) || ['MODEL_LEVEL_COVERAGE_MISSING', 'MODEL_SELECTION_INVALID'].includes(result && result.selectionError);
    const modelUnavailable = ['MODEL_AUTH_FAILED', 'MODEL_HTTP', 'QWEN_CONFIG_REJECTED'].includes(result && result.code);
    const message = invalidMixedSelection
      ? 'לא התקבלה בחירת AI מלאה שמשלבת את כל הרמות. הבחירה שלכם נשמרה; אפשר לנסות שוב או לבחור שאלות ידנית.'
      : modelUnavailable
        ? 'החיבור ל־AI לא הצליח. הבחירה שלכם נשמרה; אפשר לנסות שוב או לבחור ידנית.'
        : 'לא התקבלה בחירת שאלות מה-AI. הבחירה שלכם נשמרה ואפשר לבחור ידנית.';
    if (status) status.textContent = message;
    return [];
  }
  if (!preparedPlan) rememberTeacherPlans(result, context, groups);
  const exactPlan = teacherAiPlanCache && verifiedTeacherPlan(teacherAiPlanCache.plans[String(count)], groups, count);
  if (exactPlan) {
    seedKeys = exactPlan.questionKeys;
    fromModel = true;
  }
  const pickedGroups = smartQuestionPick(groups, target, state.scenario, state.style, seedKeys, teacherAiSelectionIsFocused(teacherAiNote()), state.level);
  const finalPicked = keysOfQuestions(pickedGroups, groups);
  const modelKeys = new Set(fromModel ? seedKeys : []);
  const positions = { basis: 'ביסוס בתחילת דף המקור', review: 'חזרה באמצע דף המקור', creative: 'שאלה יצירתית בסוף דף המקור' };
  state.aiPickReasons = Object.fromEntries(pickedGroups.map((key) => {
    const group = groups.find((item) => item.key === key);
    return [key, `${positions[group.role] || 'שאלה מדף המקור'} · ${modelKeys.has(key) ? 'בחירת AI' : 'השלמה מקומית לגיוון'}`];
  }));
  const before = selectionKey();
  snapshot();
  state.selected = finalPicked;
  state.pickMode = 'manual';
  state.filter = 'all';
  state.pickNote = groups.length < count ? `התבקשו ${count} שאלות, אך בנושא וברמה האלה זמינות רק ${groups.length}; כולן נבחרו.` : '';
  $('filter-all').setAttribute('aria-pressed', 'true');
  $('filter-selected').setAttribute('aria-pressed', 'false');
  state.lastAiPickCount = count;
  state.expanded = true;
  if (selectionKey() !== before) clearPreparedPrint();
  render();
  const partCount = groups.filter(group => pickedGroups.includes(group.key))
    .reduce((sum, group) => sum + (group.parts[0].wholeParts?.length || group.keys.length), 0);
  const what = `${pickedGroups.length} שאלות (${partCount} סעיפים)`;
  const modelCount = pickedGroups.filter((key) => modelKeys.has(key)).length;
  const outcome = modelCount === pickedGroups.length
    ? `נבחרו ${what} עם AI.`
    : modelCount > 0
      ? `נבחרו ${what}: ${modelCount} עם AI, והשאר הושלמו בבחירה מקומית לגיוון.`
      : `נבחרו ${what} בבחירה אוטומטית מקומית. לא התקבלה בחירה מתאימה מה-AI.`;
  const msg = outcome + (preparedPlan ? ' זו הבחירה שהוכנה בבקשת ה-AI הקודמת.' : '') + (state.pickNote ? ' ' + state.pickNote : '');
  if (status) status.textContent = msg;
  return finalPicked;
}

function paintAiPickButtons() {
  const next = $('wizard-next');
  if (next && state.wizard === 'pick') next.disabled = wizardNavigating || aiPickPending > 0 || !allSelectedKeys().length;
  const nextCta = $('wizard-next-cta');
  if (next && nextCta && nextCta.classList) nextCta.classList.toggle('cta-on', state.wizard === 'pick' && !next.hidden && !next.disabled);
  const group = $('ai-pick-group');
  if (!group) return;
  const allowed = teacherAiAllowed();
  group.hidden = !allowed;
  const status = $('ai-suggest-status');
  if (status) status.hidden = !allowed;
  const availability = $('ai-available-note');
  if (!allowed) {
    if (availability) availability.hidden = true;
    group.querySelectorAll('[data-ai-pick]').forEach(button => { button.disabled = true; });
    return;
  }
  const saved = carriedKeys();
  const groups = currentQuestions().filter((item) => !item.keys.some((key) => saved.has(key)));
  const total = groups.length;
  if (availability) {
    availability.hidden = total >= 15 || total === 0;
    availability.textContent = total > 0 && total < 15
      ? `בנושא וברמה האלה זמינות ${total} שאלות לבחירה. בקשה לכמות גדולה יותר תבחר את כולן.` : '';
  }
  const picked = groups.filter((item) => item.keys.every((key) => state.selected.includes(key))).length;
  group.querySelectorAll('[data-ai-pick]').forEach((btn) => {
    const count = Number(btn.dataset.aiPick);
    const busy = aiPickPending === count;
    const baseLabel = count === AI_QUESTION_COUNTS[0] ? `בחר ${count} שאלות עם AI` : `בחר ${count}`;
    btn.textContent = busy ? `בוחר ${count}…` : baseLabel;
    btn.disabled = total === 0 || aiPickPending > 0;
    btn.title = total > 0 && total < count ? `זמינות ${total} שאלות; כולן ייבחרו.` : `ה־AI יבחר ${count} שאלות שלמות מהרמות שבחרתם, לפי מטרת השיעור. אפשר לשנות את הבחירה ידנית.`;
    const active = total > 0 && state.lastAiPickCount === count && picked === Math.min(count, total);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (busy) btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
  });
}

function assignWholeQuestions(count, random) {
  state.aiPickReasons = {};
  const result = pickWholeQuestions(currentExercises(), count, random || Math.random);
  state.lastQuestionCount = count;
  state.pickNote = result.note;
  return result.keys;
}

function pickQuestionCount(count) {
  const result = pickWholeQuestions(currentExercises(), count, mulberry32(randomSeed()));
  const before = selectionKey();
  snapshot();
  state.aiPickReasons = {};
  state.selected = result.keys;
  state.lastQuestionCount = count;
  state.pickNote = result.note;
  state.expanded = true;
  if (selectionKey() !== before) clearPreparedPrint();
  render();
  const msg = result.note || `נבחרו ${result.questionCount} שאלות שלמות.`;
  announce(msg);
  return result.keys;
}

function paintQuestionCountButtons() {
  const manual = state.pickMode === 'manual';
  const modes = $('pick-mode-group');
  if (modes) {
    modes.hidden = false;
    modes.querySelectorAll('[data-pick-mode]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.pickMode === state.pickMode ? 'true' : 'false');
    });
  }
  const group = $('question-count-group');
  if (group) group.hidden = manual;
  const browseAll = document.getElementById('filter-all');
  const browse = browseAll && browseAll.parentElement;
  if (browse) browse.hidden = false;
  const heading = document.querySelector('.list-header > span');
  if (heading) heading.textContent = PICK_HEADING;
  const note = $('pick-shortfall');
  if (note) {
    note.hidden = !state.pickNote;
    note.textContent = state.pickNote || '';
  }
  if (!group) return;
  const total = groupWholeQuestions(currentExercises()).length;
  group.querySelectorAll('[data-question-count]').forEach((btn) => {
    const count = Number(btn.dataset.questionCount);
    btn.disabled = manual || total === 0;
    const active = !manual && state.lastQuestionCount === count && state.selected.length > 0;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function allSelectedKeys() {
  const keys = [];
  state.blocks.forEach((block) => block.keys.forEach((key) => { if (!keys.includes(key)) keys.push(key); }));
  state.selected.forEach((key) => { if (!keys.includes(key)) keys.push(key); });
  return keys;
}

function blockQuestionCount(keys) {
  return groupWholeQuestions(keys.map((key) => library.get(key)).filter(Boolean)).length;
}

function sectionToggleHTML(kind, attr) {
  return Object.entries(SECTION_KINDS).map(([value, info]) => (
    `<button type="button" class="question-count-btn section-kind-btn" title="${escapeHTML(info.help)}" aria-describedby="help-${value}" ${attr}="${value}" aria-pressed="${kind === value ? 'true' : 'false'}">${escapeHTML(info.label)}</button>`
  )).join('');
}

function questionCountText(count) {
  return count === 1 ? 'שאלה אחת' : `${count} שאלות`;
}

function paintPageBuilder() {
  const group = $('section-kind-group');
  if (group) {
    group.hidden = false;
    group.querySelectorAll('[data-section-kind]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.sectionKind === state.sectionKind ? 'true' : 'false');
    });
    const help = $('section-kind-help');
    if (help) help.textContent = SECTION_KINDS[sectionKind(state.sectionKind)].help;
  }
  const addTopic = $('add-topic');
  if (addTopic) {
    const saved = carriedKeys();
    addTopic.disabled = !state.selected.some((key) => !saved.has(key));
  }
  const list = $('page-blocks');
  if (!list) return;
  list.hidden = !state.blocks.length;
  list.innerHTML = state.blocks.map((block, index) => (
    `<div class="page-block" data-page-block="${index}"><strong>${escapeHTML(block.title)} · ${questionCountText(blockQuestionCount(block.keys))}</strong>${sectionToggleHTML(block.kind, 'data-block-kind')}<button type="button" class="text-btn" data-block-remove title="מסיר מהדף את הנושא ואת השאלות שנשמרו בו." aria-label="${escapeHTML('הסרת ' + block.title + ' מהדף')}">הסרה מהדף</button></div>`
  )).join('');
}

function addAnotherTopic() {
  const saved = carriedKeys();
  state.selected = state.selected.filter((key) => !saved.has(key));
  if (!state.selected.length) return;
  const topic = currentTopic();
  state.blocks.push({
    grade: state.grade,
    topic: state.topic,
    title: topic ? topic.title : '',
    kind: sectionKind(state.sectionKind),
    keys: state.selected.slice(),
  });
  state.selected = [];
  state.pickNote = '';
  history = [];
  clearPreparedPrint();
  state.wizard = 'setup';
  render();
  announce('השאלות נשמרו בדף. בוחרים נושא נוסף.');
  if (topicSearch) topicSearch.focus();
  else {
    const select = $('topic');
    if (select && select.focus) select.focus();
  }
}

function pageNeedsSections() {
  return state.blocks.length > 0 || state.sectionKind === 'test';
}

function pageBlocks() {
  const blocks = state.blocks.map((block) => ({
    kind: sectionKind(block.kind),
    title: block.title,
    questions: questionsForKeys(block.keys, block),
  }));
  return blocks;
}

function carriedKeys() {
  return new Set(state.blocks.flatMap((block) => block.keys));
}

function toggleWholeQuestion(groupKey, on) {
  const group = groupWholeQuestions(currentExercises()).find((item) => item.key === groupKey);
  if (!group) return;
  const keys = group.questions.map((question) => exKey(question.source.pdfId, question.id));
  if (on && keys.some((key) => carriedKeys().has(key))) {
    announce('השאלה כבר בדף, בנושא שנשמר קודם.');
    render();
    return;
  }
  const before = selectionKey();
  snapshot();
  state.aiPickReasons = {};
  state.pickNote = '';
  state.lastAiPickCount = 0;
  if ($('ai-suggest-status')) $('ai-suggest-status').textContent = 'הבחירה עודכנה ידנית. אפשר לתת ל-AI לבחור מחדש.';
  if (on) {
    keys.forEach((key) => {
      if (!state.selected.includes(key)) state.selected.push(key);
    });
  } else {
    const drop = new Set(keys);
    state.selected = state.selected.filter((key) => !drop.has(key));
  }
  if (selectionKey() !== before) clearPreparedPrint();
  render();
}

function installSuggest() {
  window.NoamTeacherSuggest = {
    enabled: false,
    batchPick: true,
    model: 'qwen3.8-flash',
    classifier: 'qwen-flash',
    pickCount: pickWithAi,
    async classifyRequest() {
      return { enabled: false, intent: null };
    },
    async suggest() {
      return { enabled: false, exerciseIds: [], sheetIds: [] };
    },
  };
  const status = $('ai-suggest-status');
  if (status) status.textContent = 'בחרו ידנית או תנו ל-AI לבחור 5, 10 או 15 שאלות. אפשר לשנות את הבחירה גם אחר כך.';
}

function gradeRecord(grade) {
  if (!CATALOG) return null;
  return CATALOG.grades.find((item) => String(item.grade) === String(grade)) || null;
}

function currentTopic() {
  const grade = gradeRecord(state.grade);
  if (!grade) return null;
  return grade.topics.find((topic) => String(topic.id) === String(state.topic)) || null;
}

function band() {
  const grade = gradeRecord(state.grade);
  return grade ? grade.band : 'middle';
}

function pilotOn() {
  return band() === 'middle' && String(state.grade) === '9' && String(state.topic) === '2' && (state.level === 'all' || state.level === 'a') && sheets.has(FACTORING_PDF);
}

function topicLevelChoices(topic = currentTopic()) {
  const levels = new Set((topic && topic.sheets || [])
    .filter((sheet) => !state.edition || state.edition === 'all' || (sheet.editionId || 'legacy') === state.edition)
    .map((sheet) => sheet.level === 'c2' ? 'c' : sheet.level));
  return ['a', 'b', 'c'].filter((level) => levels.has(level));
}

function resolveTopicLevel(value, topic = currentTopic()) {
  if (value === 'all') return 'all'; // Mixing is an explicit teacher choice or handoff.
  const choices = topicLevelChoices(topic);
  return choices.includes(value) ? value : choices[0] || 'all';
}

function topicSheets() {
  const topic = currentTopic();
  if (!topic) return [];
  return topic.sheets.filter((sheet) => (!state.edition || state.edition === 'all' || (sheet.editionId || 'legacy') === state.edition)
    && (state.level === 'all' || sheet.level === state.level || (state.level === 'c' && sheet.level === 'c2')));
}

function syncLevels() {
  const editions = new Map((currentTopic()?.sheets || []).map((sheet) => [sheet.editionId || 'legacy', sheet.editionLabel || 'דפים קודמים']));
  if (editions.size <= 1 || !state.edition || (state.edition !== 'all' && !editions.has(state.edition))) state.edition = 'all';
  const edition = $('edition');
  if (edition) {
    edition.innerHTML = '<option value="all">כל המהדורות</option>' + [...editions].map(([id, label]) => `<option value="${escapeHTML(id)}">${escapeHTML(label)}</option>`).join('');
    edition.value = state.edition;
  }
  if ($('edition-filter')) $('edition-filter').hidden = editions.size <= 1;
  const choices = topicLevelChoices();
  state.level = resolveTopicLevel(state.level);
  document.querySelectorAll('[name=level]').forEach((el) => {
    el.disabled = el.value !== 'all' && !choices.includes(el.value);
    const label = el.closest && el.closest('label');
    if (label) label.title = el.disabled ? 'הרמה הזו אינה זמינה בנושא הנבחר.' : '';
  });
  const filter = $('level-filter');
  if (filter) filter.hidden = choices.length === 0;
  const help = $('level-help');
  if (help) help.textContent = !choices.length
    ? 'בנושא הזה אין חלוקה לרמות. כל שאלות הנושא זמינות לבחירה.'
    : !teacherAiAllowed() ? 'מוצגות שאלות מתוך הרמות שבחרתם.'
    : state.level === 'all' && choices.length > 1
      ? 'בחרתם לשלב את כל הרמות: ה־AI ישלב שאלות מכל רמה זמינה, לפי מטרת השיעור. אפשר לבחור ולשנות גם ידנית.'
      : 'מוצגות רק שאלות מהרמה שנבחרה. גם ה־AI יבחר מתוך הרמה הזו.';
}

function syncWizardUrl() {
  if (state.confirmedGrade && currentTopic()) replaceWizardScopeUrl(window, state);
}

function visibleSelectionKeys() {
  return [...new Set(currentExercises().map((question) => exKey(question.source.pdfId, question.id)))];
}

function keepVisible(selected, visible) {
  const allow = new Set(visible);
  return [...new Set(selected.filter((key) => allow.has(key)))];
}

function currentExercises() {
  const list = [];
  topicSheets().forEach((meta) => {
    const source = sheets.get(meta.pdfId);
    if (!source) return;
    source.questions.forEach((question) => list.push(question));
  });
  return list;
}

function available() {
  const topic = currentTopic();
  return !!(topic && topic.sheets.length);
}

function tier(question) {
  if (!question || state.scenario === 'other' || !pilotOn() || !question.source || question.source.pdfId !== FACTORING_PDF) return 'extra';
  const cfg = SCENARIOS[state.scenario] || SCENARIOS.first;
  if (cfg.essential.includes(question.id)) return 'essential';
  if (cfg.deepen.includes(question.id)) return 'deepen';
  return 'extra';
}

function orderedQuestions() {
  const pool = currentExercises();
  if (!pilotOn() || state.scenario === 'other') return pool;
  const cfg = SCENARIOS[state.scenario] || SCENARIOS.first;
  const rank = new Map();
  cfg.selected.forEach((id, index) => rank.set(id, index));
  return pool.slice().sort((a, b) => {
    const ar = a.source && a.source.pdfId === FACTORING_PDF && rank.has(a.id) ? rank.get(a.id) : 1000;
    const br = b.source && b.source.pdfId === FACTORING_PDF && rank.has(b.id) ? rank.get(b.id) : 1000;
    if (ar !== br) return ar - br;
    return pool.indexOf(a) - pool.indexOf(b);
  });
}

function escapeHTML(value) {
  return String(value || '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function questionTextHTML(text) {
  return String(text || '').split(/([^\u0590-\u05FF]+)/).map((part) => {
    if (!part) return '';
    if (/[\u0590-\u05FF]/.test(part) || !/[A-Za-z0-9]/.test(part)) return escapeHTML(part);
    const [, lead, core, tail] = part.match(/^([\s.,?!:;]*)([\s\S]*?)([\s.,?!:;]*)$/);
    return escapeHTML(lead) + `<bdi dir="ltr" class="math">${escapeHTML(core)}</bdi>` + escapeHTML(tail);
  }).join('');
}

function selectionKey() {
  return state.selected.join('\n');
}

function snapshot() {
  history.push(state.selected.slice());
  if (history.length > 30) history.shift();
}

function announce(text) {
  const toast = $('toast');
  toast.hidden = false;
  toast.textContent = text;
  window.clearTimeout(announce.timer);
  announce.timer = window.setTimeout(() => { toast.hidden = true; }, 2400);
}

function fillGrades() {
  $('grade').innerHTML = CATALOG.grades.map((grade) => `<option value="${grade.grade}">${escapeHTML(grade.label)}</option>`).join('');
  $('grade').value = String(state.grade);
}

function fillTopics() {
  const grade = gradeRecord(state.grade);
  const topics = grade ? grade.topics : [];
  if (!topics.some((topic) => String(topic.id) === String(state.topic))) {
    state.topic = topics.length ? String(topics[0].id) : '';
  }
  $('topic').innerHTML = topics.map((topic) => `<option value="${topic.id}">${escapeHTML(topic.title)}</option>`).join('');
  if (state.topic) $('topic').value = String(state.topic);
  topicSearch?.sync();
  syncLevels();
}

function shownQuestions(pool) {
  if (state.expanded || state.filter === 'selected') return pool;
  const picked = pool.filter((question) => state.selected.includes(exKey(question.source.pdfId, question.id)));
  const rest = pool.filter((question) => !state.selected.includes(exKey(question.source.pdfId, question.id)));
  const room = Math.max(0, 8 - picked.length);
  const shown = new Set(picked.concat(rest.slice(0, room)).map((question) => exKey(question.source.pdfId, question.id)));
  return pool.filter((question) => shown.has(exKey(question.source.pdfId, question.id)));
}

function labelOnly(question) {
  const text = String(question.text || '').trim();
  return !text || /^שאלה\s+\d+/.test(text);
}

function needsThumb(question) {
  return labelOnly(question) || question.scrambled === true;
}

function thumbAria(question) {
  if (question.scrambled) return question.label;
  return String(question.text || question.label || '');
}

function questionCard(group, picked) {
  group = questionPreviewGroup(group);
  const parts = group.parts[0].wholeParts || [...new Set(group.parts.map((question) => question.part || String(question.id).replace(/^\d+/, '')).filter(Boolean))];
  const partsText = parts.length > 1 ? `${parts.length} סעיפים (${parts.join(', ')})` : (parts.length === 1 ? 'סעיף אחד' : 'בלי סעיפים');
  const pages = Array.from(new Set(group.parts.flatMap((question) => [question.page, ...(question.rows || []).map((row) => row.page || question.page)]).filter(Boolean))).sort((a, b) => a - b);
  const pageText = pages.length > 1 ? `עמודים ${pages[0]}–${pages[pages.length - 1]}` : (pages.length ? `עמוד ${pages[0]}` : '');
  const levelLabel = group.source.levelLabel || '';
  const manifest = previewManifests.get(group.source.pdfId);
  const contextQuestions = [...new Set((manifest && manifest.exercises || []).filter((item) => String(item.q) === String(group.q)).flatMap((item) => item.contextQuestionNumbers || []))];
  const contextLabel = contextQuestions.length ? 'כולל נתונים משאלה ' + contextQuestions.join(', ') : '';
  const meta = [levelLabel, group.source.editionLabel, partsText, pageText, contextLabel].filter(Boolean).join(' · ');
  const role = QUESTION_ROLES[group.role] || '';
  const reason = picked && state.aiPickReasons?.[group.key];
  const reasonHTML = reason ? `<span class="q-reason"><strong>למה נבחרה:</strong> ${escapeHTML(reason)}</span>` : '';
  const answer = group.source.answerMap?.questions?.find((item) => Number(item.q) === Number(group.q));
  const answerNotice = answer?.unavailableReason ? '<span class="q-page" style="display:block">בדף המקור חסרה תשובה מלאה לשאלה זו.</span>' : '';
  // Reserve the full A4 crop height before its bitmap loads, so scrolling to a
  // checkbox does not move it when earlier questions finish rendering.
  let previewHeight = 140;
  if (manifest && manifest.exercises) {
    try {
      const slices = questionPreviewSlices(group, manifest);
      previewHeight = slices.reduce((height, slice, index) => height + Math.round(1000 * Math.SQRT2 * slice.box.h / slice.box.w) + (index ? slice.gap : 0), 0) || previewHeight;
    } catch (error) { /* The preview supplies a retry and source link. */ }
  }
  return `<article class="q-card q-card-whole q-card-pick q-group"><label class="q-select"><input type="checkbox" data-whole-question="${escapeHTML(group.key)}" ${picked ? 'checked' : ''} aria-label="בחירת שאלה ${escapeHTML(group.q)}${levelLabel ? ' ' + escapeHTML(levelLabel) : ''}${group.source.editionLabel ? ' ' + escapeHTML(group.source.editionLabel) : ''}"><span class="q-content"><span class="q-title-line"><span class="q-title">שאלה ${escapeHTML(group.q)}</span>${role ? `<span class="badge role-${group.role}">${role}</span>` : ''}</span><span class="q-page" style="display:block">${escapeHTML(meta)}</span>${answerNotice}${reasonHTML}</span></label><div class="q-preview" data-preview-key="${escapeHTML(group.key)}" aria-busy="true"><p class="q-preview-hint q-preview-initial-hint">השאלה מוצגת בגודל קריא. אפשר לגלול לצדדים כדי לראות את כולה.</p><div class="q-preview-scroll q-preview-placeholder" style="--preview-height:${previewHeight}px;aspect-ratio:1000/${previewHeight}"><p class="q-preview-loading">טוענים את השאלה המלאה מדף המקור…</p></div><button type="button" class="q-preview-zoom" title="הגדלת התצוגה לעיון, בלי לשנות את הבחירה." aria-describedby="help-zoom" disabled>הגדלת השאלה</button><a class="q-source-link" href="${escapeHTML(group.source.pdfUrl)}#page=${group.parts[0].page}" target="_blank" rel="noopener">פתיחת דף המקור</a></div></article>`;
}

// The manifest's crops enclose the WHOLE question, including its instruction,
// drawing and every continuation. Per-part print rows can end inside a final
// wrapped sentence, so they must never be used for the selection preview.
function questionPreviewSlices(group, manifest) {
  const original = originalQuestionPreviewSlices(group, manifest);
  return original.concat(questionDataSlices(group.source, group.q, group.key));
}

function originalQuestionPreviewSlices(group, manifest) {
  group = questionPreviewGroup(group);
  if (group.source.geometryContract === 'measured-v1' || manifest.geometryContract === 'measured-v1') {
    return measuredPreviewSlices(group, manifest);
  }
  const pages = new Map();
  const exactWhole = Boolean(manifest.wholeQuestionGeometry || group.source.wholeQuestionGeometry);
  const exactSlices = [];
  const exercises = (manifest.exercises || []).filter((item) => String(item.q) === String(group.q));
  const cropsOf = (item) => item.crops && item.crops.length ? item.crops : (item.crop ? [item.crop] : []);
  const crops = exercises.flatMap(cropsOf);
  const pins = exercises.map((item) => item.pin).filter(Boolean);
  const context = new Set(exercises.flatMap((item) => item.contextQuestionNumbers || []).map(Number));
  const covers = (crop, pin) => crop.page === pin.page && pin.x >= crop.x && pin.x <= crop.x + crop.w && pin.y >= crop.y && pin.y <= crop.y + crop.h;
  const sameCrop = (a, b) => a.page === b.page && ['x', 'y', 'w', 'h'].every((key) => Math.abs(a[key] - b[key]) < 0.000001);
  const earlier = (manifest.exercises || []).filter((item) => Number(item.q) < Number(group.q) && !context.has(Number(item.q)) && item.pin);
  // Some legacy manifests prepend an unrelated previous question. Drop only
  // an exact copy owned by that earlier question; preserve requested context,
  // unlabelled diagrams/instructions and all crops needed by current parts.
  const ownCrops = crops.filter((crop) => pins.some((pin) => covers(crop, pin))
    || !earlier.some((item) => covers(crop, item.pin) && cropsOf(item).some((other) => sameCrop(crop, other))));
  const complete = pins.length && pins.every((pin) => ownCrops.some((crop) => covers(crop, pin)));
  for (const crop of exactWhole ? crops : complete ? ownCrops : crops) {
      const { page, x, y, w, h } = crop;
      if (!Number.isInteger(page) || page < 1 || ![x, y, w, h].every(Number.isFinite)
        || x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1.001 || y + h > 1.001) {
        throw new Error('QUESTION_PREVIEW_BOUNDS');
      }
      if (exactWhole) {
        // A shared legend and the question can be separated by other questions
        // on the same page. Keep their exact crops instead of enclosing the gap.
        if (!exactSlices.some((slice) => sameCrop({ ...slice.box, page: slice.page }, crop))) {
          exactSlices.push({ page, pdfId: group.source.pdfId, block: group.key, kind: 'row', gap: 12, box: { x, y, w, h } });
        }
        continue;
      }
      const previous = pages.get(page);
      pages.set(page, previous ? {
        x: Math.min(previous.x, x), y: Math.min(previous.y, y),
        right: Math.max(previous.right, x + w), bottom: Math.max(previous.bottom, y + h),
      } : { x, y, right: x + w, bottom: y + h });
  }
  if (exactWhole) return exactSlices;
  return [...pages].sort(([a], [b]) => a - b).map(([page, box]) => ({
    page, pdfId: group.source.pdfId, block: group.key, kind: 'row', gap: 12,
    box: { x: box.x, y: box.y, w: Math.min(1, box.right) - box.x, h: Math.min(1, box.bottom) - box.y },
  }));
}

async function loadQuestionPreviewManifest(source) {
  if (previewManifests.has(source.pdfId)) return previewManifests.get(source.pdfId);
  const loading = (async () => {
    const response = await fetch('/api/teacherQuestionManifest?pdfId=' + encodeURIComponent(source.pdfId));
    if (!response.ok) throw new Error('QUESTION_PREVIEW_MANIFEST');
    const manifest = await response.json();
    if (source.sourceSha256 && manifest.sourceSha256 && source.sourceSha256 !== manifest.sourceSha256) {
      throw new Error('QUESTION_PREVIEW_SOURCE_MISMATCH');
    }
    return manifest;
  })();
  previewManifests.set(source.pdfId, loading);
  try {
    const manifest = await loading;
    previewManifests.set(source.pdfId, manifest);
    return manifest;
  } catch (error) {
    previewManifests.delete(source.pdfId);
    throw error;
  }
}

async function questionPreviewCanvas(group) {
  group = questionPreviewGroup(group);
  const manifest = await loadQuestionPreviewManifest(group.source);
  const slices = questionPreviewSlices(group, manifest);
  if (!slices.length) throw new Error('QUESTION_PREVIEW_EMPTY');
  const measured = await measureSlices(slices, { fullWidth: true });
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = Math.max(1, fittedHeight(measured, 1));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paintMeasuredPage(ctx, measured, 0, 1);
  return canvas;
}

function setQuestionPreviewZoom(preview, button, zoomed) {
  preview.classList.toggle('is-zoomed', zoomed);
  button.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
  button.textContent = zoomed ? 'התאמה לרוחב' : 'הגדלת השאלה';
}

function previewSourceLink(group) {
  const link = document.createElement('a');
  link.className = 'q-source-link';
  link.href = group.source.pdfUrl + '#page=' + group.parts[0].page;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'פתיחת דף המקור';
  return link;
}

async function runPreviewQueue() {
  if (previewRunning) return;
  previewRunning = true;
  try {
    while (previewQueue.length) {
      const { group, target } = previewQueue.shift();
      if (!target.isConnected) continue;
      try {
        const canvas = await questionPreviewCanvas(group);
        if (!target.isConnected) continue;
        canvas.className = 'q-preview-page';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `שאלה ${group.q}, ${[group.source.levelLabel, group.source.editionLabel].filter(Boolean).join(' · ')}, מתוך דף המקור, כולל כל הסעיפים`);
        const scroll = document.createElement('div');
        scroll.className = 'q-preview-scroll';
        scroll.tabIndex = 0;
        scroll.setAttribute('role', 'region');
        scroll.setAttribute('aria-label', `תוכן שאלה ${group.q}`);
        scroll.append(canvas);
        const hint = document.createElement('p');
        hint.className = 'q-preview-hint';
        hint.id = `preview-hint-${group.pdfId}-${group.q}`;
        hint.textContent = 'השאלה מוצגת בגודל קריא. אפשר לגלול לצדדים כדי לראות את כולה.';
        scroll.setAttribute('aria-describedby', hint.id);
        const zoom = document.createElement('button');
        zoom.type = 'button';
        zoom.className = 'q-preview-zoom';
        zoom.dataset.previewZoom = group.key;
        const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 767px)').matches;
        setQuestionPreviewZoom(target, zoom, phone);
        target.replaceChildren(hint, scroll, zoom, previewSourceLink(group));
        target.dataset.previewState = 'ready';
      } catch (error) {
        if (!target.isConnected) continue;
        const message = document.createElement('p');
        message.className = 'q-preview-error';
        message.textContent = 'תצוגת השאלה לא נטענה. אפשר לנסות שוב או לפתוח את דף המקור.';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'q-preview-retry';
        retry.dataset.previewRetry = group.key;
        retry.textContent = 'ניסיון נוסף';
        target.replaceChildren(message, retry, previewSourceLink(group));
        target.dataset.previewState = 'error';
      } finally {
        target.setAttribute('aria-busy', 'false');
      }
    }
  } finally {
    previewRunning = false;
  }
}

function queueQuestionPreview(group, target) {
  if (target.dataset.previewState === 'queued' || target.dataset.previewState === 'ready') return;
  target.dataset.previewState = 'queued';
  target.setAttribute('aria-busy', 'true');
  previewQueue.push({ group, target });
  void runPreviewQueue();
}

function mountQuestionPreviews(groups, previous) {
  if (previewObserver) previewObserver.disconnect();
  const byKey = new Map(groups.map((group) => [group.key, group]));
  previewObserver = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        previewObserver.unobserve(entry.target);
        const group = byKey.get(entry.target.dataset.previewKey);
        if (group) queueQuestionPreview(group, entry.target);
      });
    }, { rootMargin: '600px 0px' })
    : null;
  $('questions').querySelectorAll('[data-preview-key]').forEach((placeholder) => {
    const key = placeholder.dataset.previewKey;
    // Keep rendered canvases and in-flight targets when a checkbox or AI pick
    // changes. Selecting a question must not blank all the other questions.
    const target = previous.get(key) || placeholder;
    if (target !== placeholder) placeholder.replaceWith(target);
    if (target.dataset.previewState === 'ready' || target.dataset.previewState === 'queued' || target.dataset.previewState === 'error') return;
    if (previewObserver) previewObserver.observe(target);
    else queueQuestionPreview(byKey.get(key), target);
  });
}

function wholeQuestionMarkup(group, control) {
  const question = group.questions[0];
  const parts = group.questions.map((part) => part.part || part.id).join(' · ');
  const pages = [...new Set(group.questions.map((part) => part.page).filter(Boolean))];
  const pageLabel = pages.length ? (pages.length === 1 ? 'עמוד ' + pages[0] : 'עמודים ' + pages.join(', ')) : '';
  const level = question.source && question.source.levelLabel ? question.source.levelLabel : '';
  const meta = [level, pageLabel].filter(Boolean).join(' · ');
  const thumb = control
    ? `<canvas class="q-preview" data-preview="${escapeHTML(group.key)}" aria-label="${escapeHTML('שאלה ' + group.number + ' כפי שהיא בדף המקור')}"></canvas>`
    : (needsThumb(question)
      ? `<canvas class="q-thumb" data-thumb="${escapeHTML(exKey(question.source.pdfId, question.id))}" aria-label="${escapeHTML(thumbAria(question))}"></canvas>`
      : '');
  return `${control}<span class="q-content"><span class="q-title-line"><span class="q-title">שאלה ${escapeHTML(String(group.number))}</span><span class="badge extra">שאלה שלמה</span></span>${thumb}<span class="q-desc" dir="rtl">חלקים: ${escapeHTML(parts)}</span><span class="q-page" style="display:block">${escapeHTML(meta)}</span></span>`;
}

function wholeQuestionCards(keys) {
  const items = questionsForKeys(keys);
  return groupWholeQuestions(items).map((group) => `<article class="q-card q-card-whole">${wholeQuestionMarkup(group, '')}</article>`).join('');
}

function wholeQuestionPickCards(pool) {
  const selected = new Set(state.selected);
  const groups = state.filter === 'selected'
    ? pool.filter((group) => group.questions.some((question) => selected.has(exKey(question.source.pdfId, question.id))))
    : pool;
  if (!groups.length) return '<p class="empty">עדיין אין שאלות מסומנות. סמנו שאלה שלמה מהרשימה.</p>';
  return groups.map((group) => {
    const keys = group.questions.map((question) => exKey(question.source.pdfId, question.id));
    return questionCard(group, keys.length > 0 && keys.every((key) => selected.has(key)));
  }).join('');
}

function render() {
  syncLevels();
  const focusedQuestion = document.activeElement && document.activeElement.dataset.wholeQuestion;
  const active = document.activeElement;
  const focusedBlock = active && active.closest && active.closest('[data-page-block]');
  const blockFocus = focusedBlock ? { index: focusedBlock.dataset.pageBlock, kind: active.dataset.blockKind, remove: active.hasAttribute('data-block-remove') } : null;
  const ok = available();
  $('available-content').hidden = !ok;
  $('unavailable').hidden = ok;
  const cfg = SCENARIOS[state.scenario] || SCENARIOS.first;
  $('result-title').textContent = ok ? (state.scenario === 'other' ? 'מרכיבים את הבחירה שלכם' : (pilotOn() ? cfg.title : cfg.label)) : 'בוחרים כיתה ונושא';
  $('result-summary').textContent = ok
    ? 'רואים כל שאלה כפי שהיא בדף המקור ומסמנים את השאלות השלמות שמתאימות, בכל מספר. אפשר להכין קטע ממבחן עם ניקוד או דף חזרה לתרגול.'
    : 'בוחרים כיתה ונושא מתוך הקטלוג.';
  $('rationale').textContent = ok ? 'בוחרים שאלה שלמה עם כל הסעיפים שלה, בכל הכיתות.' : '';
  $('pedagogy-details').textContent = ok ? (pilotOn() ? cfg.details : 'ההדפסה מסמנת על עמוד המקור, או חותכת ממנו דף מצומצם. לא מנוסח דף חדש.') : '';
  $('style-help').textContent = STYLES[state.style].help;
  $('other-banner').hidden = state.scenario !== 'other';
  $('grade').value = String(state.grade);
  if ($('topic').value !== String(state.topic) && state.topic) $('topic').value = String(state.topic);
  topicSearch?.sync();
  syncWizardUrl();
  document.querySelectorAll('[name=scenario]').forEach((el) => { el.checked = el.value === state.scenario; });
  document.querySelectorAll('[name=style]').forEach((el) => { el.checked = el.value === state.style; });
  document.querySelectorAll('[name=level]').forEach((el) => { el.checked = el.value === state.level; });
  const hint = $('scope-hint');
  if (hint && ok) {
    const topic = currentTopic();
    hint.textContent = `${gradeRecord(state.grade).label} · ${topic.title}. ${groupWholeQuestions(currentExercises()).length} שאלות שלמות בדפי הנושא.`;
  }
  const shortBtn = $('prepare-short');
  if (shortBtn) shortBtn.hidden = false;
  const prepareHint = $('prepare-hint');
  if (prepareHint) {
    prepareHint.removeAttribute('role');
    prepareHint.textContent = 'דף מלא עם סימון, או דף מצומצם שנחתך מהמקור';
  }
  if (!ok) {
    paintSourceLine();
    applyWizard();
    return;
  }
  const availableGroups = currentQuestions();
  const previousPreviews = new Map(Array.from($('questions').querySelectorAll('[data-preview-key]'), (node) => [node.dataset.previewKey, node]));
  $('available-count').textContent = availableGroups.length + ' שאלות שלמות בדפי הנושא';
  $('questions').innerHTML = wholeQuestionPickCards(availableGroups);
  mountQuestionPreviews(availableGroups, previousPreviews);
  $('show-more').hidden = true;
  $('more-count').textContent = '';
  if ($('suggestion')) $('suggestion').hidden = true;
  const pageKeys = allSelectedKeys();
  const chosenQuestions = blockQuestionCount(pageKeys);
  $('selection-count').textContent = chosenQuestions + ' שאלות';
  const pdfs = new Set(pageKeys.map((key) => key.split(':')[1]).filter(Boolean));
  const printInWord = [...pdfs].some(id => byPdf.get(id)?.juniorEdition);
  document.querySelectorAll('.word-download-label').forEach(label => {
    label.textContent = printInWord ? 'הורדה ל־Word כתמונות' : 'הורדה ל־Word לעריכה';
  });
  $('selection-composition').textContent = pdfs.size ? 'מתוך ' + pdfs.size + (pdfs.size === 1 ? ' דף מקור' : ' דפי מקור') : '';
  $('undo').disabled = history.length === 0;
  paintQuestionCountButtons();
  paintAiPickButtons();
  paintPageBuilder();
  paintSourceLine();
  applyWizard();
  if (focusedQuestion) {
    const checkbox = Array.from($('questions').querySelectorAll('[data-whole-question]')).find((input) => input.dataset.wholeQuestion === focusedQuestion);
    if (checkbox) checkbox.focus({ preventScroll: true });
  }
  if (blockFocus) {
    const row = document.querySelector('[data-page-block="' + blockFocus.index + '"]');
    const control = row && row.querySelector(blockFocus.remove ? '[data-block-remove]' : '[data-block-kind="' + blockFocus.kind + '"]');
    if (control) control.focus({ preventScroll: true });
  }
}

function paintSourceLine() {
  const line = document.querySelector('.source-line');
  if (!line) return;
  const chosen = [];
  const seen = new Set();
  const pool = state.selected.length
    ? state.selected.map((key) => byPdf.get(key.split(':')[1])).filter(Boolean)
    : topicSheets();
  pool.forEach((meta) => {
    if (!meta || seen.has(meta.pdfId)) return;
    seen.add(meta.pdfId);
    chosen.push(meta);
  });
  if (!chosen.length) {
    line.hidden = true;
    return;
  }
  line.hidden = false;
  const grade = gradeRecord(state.grade);
  const topic = currentTopic();
  const levels = [...new Set(chosen.map((meta) => levelPrintName(meta.level, meta.levelLabel)))].join(' · ');
  const title = `${topic ? topic.title : ''} · ${grade ? grade.label : ''} · ${levels}`;
  const levelTotals = new Map();
  chosen.forEach((meta) => { const label = levelPrintName(meta.level, meta.levelLabel); levelTotals.set(label, (levelTotals.get(label) || 0) + 1); });
  const levelPositions = new Map();
  const links = chosen.map((meta) => {
    const label = levelPrintName(meta.level, meta.levelLabel);
    const position = (levelPositions.get(label) || 0) + 1;
    levelPositions.set(label, position);
    const text = chosen.length === 1 ? 'פתיחת דף המקור' : levelTotals.get(label) > 1 ? `${label} · דף ${position}` : label;
    return `<a href="${escapeHTML(meta.pdfUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(text)} ↗</a>`;
  }).join('');
  line.innerHTML = `<span>${escapeHTML(title)}</span>${links}`;
}

let thumbToken = 0;
let thumbObserver = null;

async function mapPool(items, limit, task) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await task(items[index]);
    }
  });
  await Promise.all(workers);
}

function paintThumbs() {
  const token = ++thumbToken;
  const nodes = [...document.querySelectorAll('.q-thumb, .q-preview')];
  if (typeof IntersectionObserver !== 'function') {
    paintSeen(nodes, token);
    return;
  }
  if (thumbObserver) thumbObserver.disconnect();
  thumbObserver = new IntersectionObserver((entries) => {
    const seen = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
    paintSeen(seen, token);
  }, { rootMargin: '240px' });
  nodes.forEach((node) => thumbObserver.observe(node));
}

function paintSeen(nodes, token) {
  const pending = nodes.filter((node) => node.dataset.painted !== '1' && node.dataset.painting !== '1');
  pending.forEach((node) => { node.dataset.painting = '1'; });
  mapPool(pending, 4, async (node) => {
    if (token !== thumbToken) return;
    try {
      await paintThumb(node);
      if (token === thumbToken) node.dataset.painted = '1';
    } catch (error) {
      node.dataset.painting = '';
    }
  });
}

function thumbSlice(question, bitmap) {
  const row = question.row;
  const line = question.line > 0 ? question.line : Math.min(row.h || 0.03, 0.03);
  const glyph = Math.max(8, line * 0.52 * bitmap.height);
  const right = Math.min(0.98, (row.x || 0) + (row.w || 1));
  const left = Math.max(row.x || 0, Math.min(0.45, right - 0.12));
  const srcX = left * bitmap.width;
  const srcW = Math.max(8, (right - left) * bitmap.width);
  const band = Math.max(line * 1.8, line * 0.7 * 5.2);
  const shown = Math.min(row.h, band);
  const padTop = row.h > band ? line * 0.2 : Math.min(line * 0.08, 0.0015);
  const padBottom = line * 0.2;
  const y0 = Math.max(0, row.y - padTop);
  const y1 = Math.min(1, row.y + shown + padBottom);
  const srcY = y0 * bitmap.height;
  const srcH = Math.max(8, (y1 - y0) * bitmap.height);
  return { glyph, srcX, srcY, srcW, srcH };
}

async function paintQuestionPreview(canvas) {
  const group = currentQuestions().find((item) => item.key === canvas.dataset.preview);
  if (!group || !levelAllows(group.source)) return;
  const preview = await questionPreviewCanvas(group);
  canvas.width = preview.width;
  canvas.height = preview.height;
  canvas.style.width = '100%';
  canvas.style.maxWidth = '100%';
  canvas.style.height = 'auto';
  canvas.getContext('2d').drawImage(preview, 0, 0);
}

async function paintThumb(canvas) {
  if (canvas.dataset.preview) {
    await paintQuestionPreview(canvas);
    return;
  }
  const question = library.get(canvas.dataset.thumb);
  const row = question && question.row;
  if (!row || !levelAllows(question.source)) return;
  const bitmap = await pageBitmap(row.page || question.page, question.source);
  const slice = thumbSlice(question, bitmap);
  const card = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
  const cardW = Math.max(180, Math.min(card || 320, 520));
  let scale = cardW / slice.srcW;
  if (slice.srcH * scale > 120) scale = 120 / slice.srcH;
  const dpr = window.devicePixelRatio || 1;
  const dw = Math.max(1, Math.round(slice.srcW * scale));
  const dh = Math.max(1, Math.round(slice.srcH * scale));
  canvas.width = Math.max(1, Math.round(dw * dpr));
  canvas.height = Math.max(1, Math.round(dh * dpr));
  canvas.style.width = dw + 'px';
  canvas.style.height = dh + 'px';
  canvas.style.maxWidth = '100%';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, dw, dh);
  ctx.drawImage(bitmap, slice.srcX, slice.srcY, slice.srcW, slice.srcH, 0, 0, dw, dh);
}

function levelAllows(source) {
  if (!source) return true;
  if (state.edition && state.edition !== 'all' && (source.editionId || 'legacy') !== state.edition) return false;
  if (state.level === 'all') return true;
  if (!source.level || source.level === 'one' || source.level === state.level || (state.level === 'c' && source.level === 'c2')) return true;
  return false;
}

let printGeneration = 0;

function clearPreparedPrint(keepReview = false) {
  // A print-only change can keep an already prepared Word document.
  checkWordSelection();
  printGeneration += 1;
  if ($('wizard-print')) $('wizard-print').disabled = true;
  renderTeacherPageCount($('wizard-page-count'));
  const review = $('wizard-review');
  if (review && !keepReview) review.hidden = true;
  const area = $('print-area');
  if (!area || area.querySelector('.print-unprepared')) return;
  area.innerHTML = PRINT_UNPREPARED;
}

function selectKey(key, on) {
  if (!key) return;
  const keys = key.startsWith('ex:') ? expandToWholeQuestionKeys(currentExercises(), [key]) : [key];
  const before = selectionKey();
  snapshot();
  state.aiPickReasons = {};
  state.pickNote = '';
  state.lastAiPickCount = 0;
  if ($('ai-suggest-status')) $('ai-suggest-status').textContent = 'הבחירה עודכנה ידנית. אפשר לתת ל-AI לבחור מחדש.';
  if (on) {
    keys.forEach((item) => {
      if (!state.selected.includes(item)) state.selected.push(item);
    });
  } else {
    const drop = new Set(keys);
    state.selected = state.selected.filter((item) => !drop.has(item));
  }
  if (selectionKey() !== before) clearPreparedPrint();
  render();
}

function pdfCacheKey(source) {
  return [source.pdfId, source.pdfUrl, source.expectedSha256 || source.answerSourceSha256 || '',
    source.expectedSha256 ? source.pageCount : ''].join('|');
}

async function loadPdf(source) {
  const active = source || SOURCE;
  if (!active || !active.pdfUrl) throw new Error('PDF_LIB');
  const key = pdfCacheKey(active);
  if (pdfDocs.has(key)) return pdfDocs.get(key);
  if (!window.pdfjsLib || typeof window.pdfjsLib.getDocument !== 'function') throw new Error('PDF_LIB');
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const loading = (async () => {
    let verifiedBytes = null;
    if (active.expectedSha256) {
      // Answer documents are paid: same-origin, with the session cookie, never cached.
      const response = await fetch(active.pdfUrl, { credentials: 'same-origin', cache: 'no-store' });
      if (response.status === 401 || response.status === 402) throw new Error('ANSWER_DOCUMENT_ACCESS');
      if (!response.ok) throw new Error('ANSWER_DOCUMENT_UNAVAILABLE');
      const data = await response.arrayBuffer();
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)))
        .map((value) => value.toString(16).padStart(2, '0')).join('');
      if (digest !== active.expectedSha256) throw new Error('ANSWER_DOCUMENT_DIGEST');
      verifiedBytes = new Uint8Array(data);
    }
    const pdf = await (verifiedBytes
      ? window.pdfjsLib.getDocument({ data: verifiedBytes, withCredentials: false, isEvalSupported: false }).promise
      : window.pdfjsLib.getDocument({ url: active.pdfUrl, withCredentials: false, isEvalSupported: false }).promise);
    if (active.expectedSha256 && pdf.numPages !== active.pageCount) throw new Error('ANSWER_DOCUMENT_PAGES');
    return pdf;
  })();
  pdfDocs.set(key, loading);
  try {
    return await loading;
  } catch (error) {
    pdfDocs.delete(key);
    throw error;
  }
}

function teacherNoteHTML(note) {
  const text = String(note || '').trim();
  if (!text) return '';
  return `<aside class="teacher-print-note" dir="rtl"><strong>הוראות לתלמיד</strong><p>${escapeHTML(text)}</p></aside>`;
}

async function noteBandMm(note) {
  const text = String(note || '').trim();
  if (!text) return 0;
  if (document.fonts && document.fonts.load) {
    try {
      await document.fonts.load('11px Heebo');
      await document.fonts.load('12px Heebo');
    } catch (error) {}
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;inset-inline-start:0;top:0;visibility:hidden;box-sizing:border-box;width:180mm;font:11px/1.35 Heebo,Arial,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere;direction:rtl';
  probe.innerHTML = `<strong style="display:block;font-size:12px;margin:0 0 1mm">הוראות לתלמיד</strong><p style="margin:0">${escapeHTML(text)}</p>`;
  document.body.appendChild(probe);
  const mm = probe.getBoundingClientRect().height * 25.4 / 96;
  probe.remove();
  return Math.min(78, Math.ceil(mm + 4));
}

async function attachTeacherNote(root, note) {
  const html = teacherNoteHTML(note);
  if (!html) return;
  const sheet = root.querySelector('.crop-sheet:last-of-type') || root.querySelector('.source-sheet:last-of-type');
  if (!sheet) return;
  sheet.classList.add('has-teacher-note');
  sheet.style.setProperty('--note-h', (await noteBandMm(note)) + 'mm');
  sheet.insertAdjacentHTML('beforeend', html);
}

function selectionMarkBox(question) {
  const box = question.box;
  if (!box || ![box.x, box.y, box.w, box.h].every(Number.isFinite)
      || box.x < 0 || box.y < 0 || box.w <= 0 || box.h <= 0) return null;
  // The old selection rectangle includes the start of the sentence. Put a
  // small check beside its right edge, never over the original PDF text.
  const x = box.x + box.w + 0.006;
  const w = Math.min(0.014, 0.995 - x);
  if (w < 0.006) return null;
  const line = question.labelLine;
  const lineCenter = line && line.page === question.page
    && Number.isFinite(line.y) && Number.isFinite(line.h) && line.h > 0
    ? line.y + line.h / 2 : NaN;
  const center = lineCenter >= box.y && lineCenter <= box.y + box.h
    ? lineCenter : box.y + box.h / 2;
  const h = Math.min(0.01, box.h * 0.5);
  return { x, y: Math.max(0, Math.min(1 - h, center - h / 2)), w, h };
}

function sheetHTML(pageNumber, questions) {
  const marked = questions.filter((question) => question.box);
  const marks = marked.map((question) => {
    const box = selectionMarkBox(question);
    if (!box) return '';
    return `<span class="source-mark" data-question="${escapeHTML(question.id)}" style="left:${box.x * 100}%;top:${box.y * 100}%;width:${box.w * 100}%;height:${box.h * 100}%" role="img" aria-label="${escapeHTML(question.label)} — נבחר" title="${escapeHTML(question.label)}"><svg viewBox="0 0 16 16" preserveAspectRatio="none" aria-hidden="true"><path d="M 2 8 L 6 12 L 14 3"/></svg></span>`;
  }).join('');
  const names = marked.map((question) => question.label).join(' · ');
  const caption = names
    ? `עמוד ${pageNumber} מתוך ${SOURCE.pageCount} · ${SOURCE.title} · מסומנים: ${names}`
    : `עמוד ${pageNumber} מתוך ${SOURCE.pageCount} · ${SOURCE.title}`;
  return `<figure class="source-sheet"><div class="source-stage" data-pdf="${escapeHTML(SOURCE.pdfId)}" data-page="${pageNumber}"><canvas></canvas>${marks}</div><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
}

function bakeMarks(canvas, stage) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  stage.querySelectorAll('.source-mark').forEach((mark) => {
    const x = (parseFloat(mark.style.left) / 100) * width;
    const y = (parseFloat(mark.style.top) / 100) * height;
    const w = (parseFloat(mark.style.width) / 100) * width;
    const h = (parseFloat(mark.style.height) / 100) * height;
    ctx.save();
    ctx.strokeStyle = '#21645f';
    ctx.lineWidth = Math.min(w, h) * 0.15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w * 2 / 16, y + h * 8 / 16);
    ctx.lineTo(x + w * 6 / 16, y + h * 12 / 16);
    ctx.lineTo(x + w * 14 / 16, y + h * 3 / 16);
    ctx.stroke();
    ctx.restore();
  });
}

async function paintSheets(root, bake, options = {}) {
  const stages = root.querySelectorAll('.source-stage');
  for (const stage of stages) {
    if (options.waitForWord) await options.waitForWord();
    const source = sheets.get(stage.dataset.pdf) || SOURCE;
    const pdf = await loadPdf(source);
    const pageNumber = Number(stage.dataset.page);
    const page = await pdf.getPage(pageNumber);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 1100 / base.width });
    const canvas = stage.querySelector('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    if (bake) bakeMarks(canvas, stage);
  }
}

function printSourceViewport(page) {
  return page.getViewport({ scale: 1100 / page.getViewport({ scale: 1 }).width });
}

async function pageBitmap(pageNumber, source) {
  const active = source || SOURCE;
  const key = pdfCacheKey(active) + ':' + pageNumber;
  if (pageBitmaps.has(key)) {
    const cached = pageBitmaps.get(key);
    pageBitmaps.delete(key);
    pageBitmaps.set(key, cached);
    return cached;
  }
  const loading = (async () => {
    const pdf = await loadPdf(active);
    const page = await pdf.getPage(pageNumber);
    const viewport = printSourceViewport(page);
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    return canvas;
  })();
  pageBitmaps.set(key, loading);
  // A long topic may contain dozens of PDF pages. Keep a small shared LRU;
  // previews and print jobs retain their own bitmaps while painting.
  while (pageBitmaps.size > 8) pageBitmaps.delete(pageBitmaps.keys().next().value);
  try {
    return await loading;
  } catch (error) {
    pageBitmaps.delete(key);
    throw error;
  }
}

function boxEnd(box) {
  return box.y + box.h;
}

function previousQuestionRow(slices, block, page) {
  for (let index = slices.length - 1; index >= 0; index -= 1) {
    const slice = slices[index];
    if (slice.kind !== 'row') continue;
    if (slice.block === block && slice.page === page) return slice;
    return null;
  }
  return null;
}

function questionRows(item) {
  if (!item) return [];
  return item.rows && item.rows.length ? item.rows : (item.row ? [item.row] : []);
}

function absoluteMask(box) {
  const masks = absoluteMasks(box);
  return masks.length ? masks[0] : null;
}

function absoluteMasks(box) {
  if (!box || !(box.h > 0)) return [];
  const list = box.masks && box.masks.length ? box.masks : (box.mask ? [box.mask] : []);
  return list.map((mask) => ({
    x: mask.x,
    w: mask.w,
    y: box.y + mask.y * box.h,
    y2: box.y + (mask.y + mask.h) * box.h,
  }));
}

function boxWithMasks(box, y, end, absoluteList) {
  const height = Math.max(0.004, end - y);
  const next = { ...box, y, h: height };
  const rel = [];
  (absoluteList || []).forEach((mask) => {
    if (!mask || !(mask.w > 0)) return;
    const top = Math.max(mask.y, y);
    const bot = Math.min(mask.y2, y + height);
    if (bot - top < 0.0015) return;
    rel.push({
      x: mask.x,
      w: mask.w,
      y: (top - y) / height,
      h: (bot - top) / height,
    });
  });
  delete next.mask;
  delete next.masks;
  if (!rel.length) return next;
  rel.sort((a, b) => (b.y + b.h) - (a.y + a.h));
  next.masks = rel;
  next.mask = rel[0];
  return next;
}

function withSpan(box, y, end, masks) {
  return boxWithMasks(box, y, end, masks && masks.length ? masks : absoluteMasks(box));
}

function questionFigure(question) {
  const page = question.page;
  let fig = null;
  (SOURCE.questions || []).forEach((item) => {
    if (!item || item.q !== question.q || !item.figure) return;
    if ((item.page || page) !== page) return;
    const f = item.figure;
    if (!fig) fig = { x0: f.x0, y0: f.y0, x1: f.x1, y1: f.y1 };
    else {
      fig.x0 = Math.min(fig.x0, f.x0);
      fig.y0 = Math.min(fig.y0, f.y0);
      fig.x1 = Math.max(fig.x1, f.x1);
      fig.y1 = Math.max(fig.y1, f.y1);
    }
  });
  return fig;
}

function rangesOverlap(a0, a1, b0, b1, pad) {
  const gap = pad == null ? 0.004 : pad;
  return a0 < b1 + gap && b0 < a1 + gap;
}

/**
 * A right-column mask is stored on the figure's right edge, which is the
 * wall stroke itself. Move it just past that stroke so the line stays.
 */
function shiftMask(question, mask, page) {
  if (!mask) return mask;
  let next = mask;
  (SOURCE.questions || []).forEach((item) => {
    if (!item || item.q !== question.q || !item.figure || item.page !== page) return;
    if (Math.abs(next.x - item.figure.x1) < 0.01 && next.w > 0.15) {
      const shift = 0.008;
      next = { ...next, x: next.x + shift, w: Math.max(0.05, next.w - shift) };
    }
  });
  return next;
}

function clearDrawingStroke(question, box) {
  if (!box) return box;
  const list = box.masks && box.masks.length ? box.masks : (box.mask ? [box.mask] : []);
  if (!list.length) return box;
  const page = box.page || question.page;
  const shifted = list.map((mask) => shiftMask(question, mask, page));
  return { ...box, masks: shifted, mask: shifted[0] };
}

function partRank(part) {
  const order = 'אבגדהוזחטיכלמנסעפצקרשת';
  const index = order.indexOf(part || '');
  return index < 0 ? 99 : index;
}

function bandsOutside(y, y2, cutY, cutY2) {
  if (y2 <= cutY + 0.002 || y >= cutY2 - 0.002) return [[y, y2]];
  const out = [];
  if (y < cutY - 0.001) out.push([y, cutY]);
  if (y2 > cutY2 + 0.001) out.push([cutY2, y2]);
  return out;
}

/**
 * A part printed alone keeps the whole shared drawing (the house, the polygon
 * beside question 19) and the question number. Unpicked parts of that question
 * are covered on the text side of the drawing, so their words are not printed.
 * A later selected part is left for its own row. The crop starts on a white row.
 */
function coverSharedFigure(question, box, laterSelected, selectedIds) {
  const page = box.page || question.page;
  const originalEnd = boxEnd(box);
  let top = box.y;
  let end = originalEnd;
  const masks = [];
  const ownMasks = absoluteMasks(box);
  ownMasks.forEach((mask) => masks.push(mask));
  (SOURCE.questions || []).forEach((item) => {
    if (!item || item.q !== question.q || item.id === question.id) return;
    questionRows(item).forEach((other) => {
      if (!other || (other.page || item.page) !== page) return;
      const otherEnd = boxEnd(other);
      if (other.y < top - 0.003 && otherEnd > top + 0.003) {
        const adjacent = Math.abs(partRank(item.part) - partRank(question.part)) === 1;
        // Only an adjacent part may pull the crop up into its text. A drawing
        // that continues to the bottom of a later part still extends the end.
        if (adjacent) top = Math.min(top, other.y);
        if (otherEnd > end) end = otherEnd;
      }
      absoluteMasks(other).forEach((mask) => masks.push(mask));
    });
    const figure = item.figure;
    if (!figure || item.page !== page) return;
    const covers = figure.y1 > box.y + 0.003 && figure.y0 < originalEnd - 0.003;
    if (!covers) return;
    if (figure.y0 < top - 0.003) top = figure.y0;
    if (!laterSelected && figure.y1 > end - 0.003 && item.row) end = Math.max(end, boxEnd(item.row));
  });
  const ownFigure = question.figure;
  if (ownFigure && question.page === page && ownFigure.y1 > box.y + 0.003 && ownFigure.y0 < originalEnd + 0.02) {
    if (ownFigure.y0 < top - 0.003) top = ownFigure.y0;
  }
  // figure.y0 can sit halfway through the first part's label. Start on that part's white row.
  // Only after the crop was already lifted. A tall earlier row (19א) must not
  // swallow a later part that was never pulled upward.
  if (top < box.y - 0.0004) {
    let lineTop = top;
    (SOURCE.questions || []).forEach((item) => {
      if (!item || item.q !== question.q) return;
      questionRows(item).forEach((other) => {
        if (!other || (other.page || item.page) !== page) return;
        if (other.y < top - 0.0004 && boxEnd(other) > top + 0.001) lineTop = Math.min(lineTop, other.y);
      });
    });
    top = lineTop;
  }
  const fig = questionFigure(question);
  if (fig && !laterSelected) {
    top = Math.min(top, fig.y0);
    end = Math.max(end, fig.y1 + 0.002);
    const stem = question.stem;
    if (stem && rangesOverlap(stem.y, stem.y + stem.h, fig.y0, fig.y1)) top = Math.min(top, stem.y);
  }
  if (end > originalEnd + 0.0005) {
    let nextTop = null;
    (SOURCE.questions || []).forEach((item) => {
      if (!item || item.q !== question.q || item.id === question.id || !item.row) return;
      if ((item.row.page || item.page) !== page) return;
      if (selectedIds && selectedIds.has(item.id)) return;
      if (item.row.y >= originalEnd - 0.004 && (nextTop == null || item.row.y < nextTop)) nextTop = item.row.y;
    });
    // A small step past the next label is the rest of the drawing, plus that label's text.
    if (nextTop != null && end > nextTop - 0.001 && end - nextTop < 0.008) {
      masks.push({ x: 0.45, w: 0.55, y: nextTop, y2: Math.max(end, nextTop + 0.004) });
    }
  }
  if (fig && !laterSelected) {
    const textX = fig.x1;
    const textW = Math.max(0.05, 0.98 - textX);
    const stemEnd = question.stem ? question.stem.y + question.stem.h : null;
    const pickedY = question.row ? question.row.y : top;
    const pickedY2 = question.row ? boxEnd(question.row) : end;
    (SOURCE.questions || []).forEach((item) => {
      if (!item || item.q !== question.q || item.id === question.id || !item.row) return;
      if ((item.row.page || item.page) !== page) return;
      if (selectedIds && selectedIds.has(item.id)) return;
      let y = item.row.y;
      const y2 = boxEnd(item.row);
      if (stemEnd != null && y < stemEnd) y = stemEnd;
      if (y2 - y < 0.008) return;
      bandsOutside(y, y2, pickedY, pickedY2).forEach((band) => {
        const lo = Math.max(band[0], top);
        const hi = Math.min(band[1], end);
        if (hi - lo >= 0.008) masks.push({ x: textX, w: textW, y: lo, y2: hi });
      });
    });
  }
  // A tall earlier part can contain a later part that was not picked (1א holds 1ב).
  // Cover that part wherever it sits, and leave the drawing on the left.
  const textX = fig ? fig.x1 : 0.46;
  const textW = Math.max(0.04, 0.98 - textX);
  (SOURCE.questions || []).forEach((item) => {
    if (!item || item.q !== question.q || item.id === question.id || !item.row) return;
    if ((item.row.page || item.page) !== page) return;
    if (selectedIds && selectedIds.has(item.id)) return;
    const lo = Math.max(item.row.y, top);
    const hi = Math.min(boxEnd(item.row), end);
    if (hi - lo < 0.008) return;
    masks.push({ x: textX, w: textW, y: lo, y2: hi });
  });
  if (Math.abs(top - box.y) < 0.0001 && Math.abs(end - originalEnd) < 0.0001 && masks.length === ownMasks.length) return box;
  return boxWithMasks({ ...box, page }, top, end, masks);
}

function measuredFragmentSlices(source, references, block, kind) {
  if (source.geometryContract !== 'measured-v1' || !/^[a-f0-9]{64}$/.test(source.sourceSha256 || '')
      || !/^[a-f0-9]{64}$/.test(source.layoutSha256 || '') || !source.fragmentLedger) throw new Error('MEASURED_SOURCE');
  const seen = new Set();
  return references.flatMap((reference) => {
    if (seen.has(reference)) return [];
    seen.add(reference);
    const fragment = source.fragmentLedger[reference];
    const box = fragment && fragment.crop;
    if (!box || !Number.isInteger(box.page) || box.page < 1 || box.page > source.exercisePageCount
      || !['x', 'y', 'w', 'h'].every(key => Number.isFinite(box[key]))
      || box.x < 0 || box.y < 0 || box.w <= 0 || box.h <= 0 || box.x + box.w > 1.000001 || box.y + box.h > 1.000001
      || box.mask || box.masks) throw new Error('MEASURED_FRAGMENT');
    return [{ page: box.page, box: { ...box }, gap: 6, block, kind: kind || 'row', pdfId: source.pdfId,
      geometryContract: 'measured-v1', fragmentRef: reference, fragmentRole: fragment.role,
      ownerId: fragment.canonicalOwnerId, questionId: fragment.questionId, itemId: fragment.itemId }];
  });
}

function measuredPreviewSlices(group, manifest) {
  const source = group.source;
  if (manifest.geometryContract !== 'measured-v1' || source.geometryContract !== 'measured-v1'
      || manifest.sourceSha256 !== source.sourceSha256 || manifest.layoutSha256 !== source.layoutSha256) {
    throw new Error('MEASURED_PREVIEW_BINDING');
  }
  const exercises = manifest.exercises.filter(item => String(item.q) === String(group.q));
  if (!exercises.length) throw new Error('MEASURED_PREVIEW_EMPTY');
  const references = [];
  exercises.forEach(item => {
    const part = source.questions.find(q => q.canonicalItemId === item.canonicalItemId);
    if (!part || part.q !== item.q || part.part !== item.part || !Array.isArray(item.fragmentRefs)
      || item.fragmentRefs.length !== item.crops?.length) throw new Error('MEASURED_PREVIEW_PART');
    item.fragmentRefs.forEach((ref, index) => {
      const box = source.fragmentLedger[ref]?.crop;
      if (!box || ['page', 'x', 'y', 'w', 'h'].some(key => box[key] !== item.crops[index][key])) throw new Error('MEASURED_PREVIEW_CROP');
      references.push(ref);
    });
  });
  return measuredFragmentSlices(source, references, group.key, 'row');
}

function measuredSourceLabels(chosen) {
  const ids = [...new Set(chosen.map(question => question.source?.pdfId).filter(Boolean))];
  return new Map(ids.map((id, index) => [id, ids.length > 1 ? 'דף מקור ' + (index + 1) : '']));
}

function measuredSourceDescription(source, options = {}) {
  return [options.sourceLabels?.get(source.pdfId), source.topic || source.title,
    options.showLevel !== false ? levelPrintName(source.level, source.levelLabel) : '', source.editionLabel].filter(Boolean).join(' · ');
}

function measuredQuestionHeading(source, question, block, options = {}, dependency = false) {
  return { kind: 'question-heading', measuredQuestionHeading: true, pdfId: source.pdfId,
    page: source.fragmentLedger[question.fragmentRefs[0]].crop.page, block, gap: 12,
    questionNumber: question.q, canonicalQuestionId: question.canonicalQuestionId,
    label: (dependency ? 'נתונים משאלה ' : 'שאלה ') + question.q,
    note: measuredSourceDescription(source, options) };
}

function measuredShortSlices(chosen, options = {}) {
  const groups = new Map();
  chosen.forEach(selected => {
    const source = selected.source || SOURCE;
    if (!source || source.geometryContract !== 'measured-v1') throw new Error('MEASURED_MIXED_SOURCE');
    const question = source.questions.find(item => item.id === selected.id && item.canonicalItemId === selected.canonicalItemId);
    if (!question) throw new Error('MEASURED_SELECTED_ID');
    const key = source.pdfId + ':q' + question.q;
    if (!groups.has(key)) groups.set(key, { source, questions: [] });
    groups.get(key).questions.push(question);
  });
  const slices = [];
  groups.forEach(({ source, questions }, block) => {
    const selectedItems = new Set(questions.map(q => q.canonicalItemId));
    const instructions = [...(source.worksheetInstructionFragmentRefs || [])];
    const dependencyGroups = new Map();
    questions.forEach(q => q.dependencyFragmentRefs.forEach(ref => {
      const owner = source.fragmentLedger[ref]?.questionId;
      if (!owner) throw new Error('MEASURED_DEPENDENCY_OWNER');
      if (!dependencyGroups.has(owner)) dependencyGroups.set(owner, []);
      dependencyGroups.get(owner).push(ref);
    }));
    let firstDependency = true;
    dependencyGroups.forEach((refs, owner) => {
      const dependency = source.wholeQuestions.find(question => question.canonicalQuestionId === owner);
      if (!dependency) throw new Error('MEASURED_DEPENDENCY_OWNER');
      const dependencyBlock = block + ':dependency:' + owner;
      slices.push(measuredQuestionHeading(source, dependency, dependencyBlock, options, true));
      slices.push(...measuredFragmentSlices(source, [...(firstDependency ? instructions : []), ...refs], dependencyBlock, 'row'));
      firstDependency = false;
    });
    const refs = dependencyGroups.size ? [] : instructions;
    questions.forEach(q => q.contextFragmentRefs.forEach(ref => {
      const fragment = source.fragmentLedger[ref];
      if (!fragment) throw new Error('MEASURED_CONTEXT');
      // A selected item already includes its own table heading/drawing. Other
      // occurrences remain context with their original owner, never reparented.
      if (!fragment.itemId || !selectedItems.has(fragment.itemId)) refs.push(ref);
    }));
    questions.forEach(q => refs.push(...q.fragmentRefs));
    slices.push(measuredQuestionHeading(source, questions[0], block, options));
    slices.push(...measuredFragmentSlices(source, refs, block, 'row'));
  });
  return slices;
}

function wholeQuestionSlices(chosen) {
  const slices = [];
  const seen = new Set();
  chosen.forEach((question) => {
    const source = question.source || SOURCE;
    const block = source.pdfId + ':q' + question.q;
    (question.rows && question.rows.length ? question.rows : [question.row]).forEach((box) => {
      if (!box) return;
      const page = box.page || question.page;
      const key = [block, page, box.x, box.y, box.w, box.h].join(':');
      if (seen.has(key)) return;
      seen.add(key);
      slices.push({ page, box: { ...box }, gap: 8, block, kind: 'row', pdfId: source.pdfId,
        ...(source.juniorEdition ? { questionPage: question.page } : {}) });
    });
  });
  return slices;
}

function questionDataSlices(source, q, block) {
  const supplement = source.questionSupplements;
  if (!supplement) return [];
  if (supplement.sourceSha256 !== source.sourceSha256 || !Array.isArray(supplement.questions)) throw new Error('QUESTION_DATA_SOURCE');
  const entry = supplement.questions.find(item => Number(item.q) === Number(q));
  if (!entry) return [];
  const documentSource = entry.answerDocument && answerDocumentSource(entry, source);
  if (!documentSource || !Array.isArray(entry.crops) || !entry.crops.length) throw new Error('QUESTION_DATA_DOCUMENT');
  return entry.crops.map(crop => {
    const { page, x, y, w, h } = crop;
    if (!Number.isInteger(page) || page < 1 || page > documentSource.pageCount
      || ![x,y,w,h].every(Number.isFinite) || x < 0 || y < 0 || w <= 0 || h <= 0 || x+w > 1.000001 || y+h > 1.000001) throw new Error('QUESTION_DATA_BOUNDS');
    return { page, box: { x,y,w,h }, block, kind: 'row', gap: 10, pdfId: source.pdfId, source: documentSource };
  });
}

function shortSlices(chosen, options) {
  const original = originalShortSlices(chosen, options);
  return original.flatMap((slice, index) => {
    if (original[index + 1]?.block === slice.block) return [slice];
    const question = chosen.find(item => slice.block === (item.source?.pdfId || SOURCE.pdfId) + ':q' + item.q || slice.block === 'q' + item.q);
    return question ? [slice, ...questionDataSlices(question.source || SOURCE, question.q, slice.block)] : [slice];
  });
}

function originalShortSlices(chosen, options) {
  if (SOURCE && SOURCE.geometryContract === 'measured-v1') return measuredShortSlices(chosen, options);
  // These rows already enclose a complete original question and its context.
  // Legacy per-part footer, ink and shared-drawing adjustments would clip them.
  if (SOURCE && SOURCE.wholeQuestionGeometry) return wholeQuestionSlices(chosen);
  const ordered = chosen.slice().sort((a, b) => (
    a.page - b.page || (a.q - b.q) || partRank(a.part) - partRank(b.part) || SOURCE.questions.indexOf(a) - SOURCE.questions.indexOf(b)
  ));
  const slices = [];
  let lastQuestion = null;
  const selectedIds = new Set(ordered.map((item) => item.id));
  const GLYPH_PAD = 0.0035;
  ordered.forEach((question) => {
    const block = (question.source && question.source.pdfId ? question.source.pdfId + ':' : '') + 'q' + question.q;
    if (question.q !== lastQuestion) {
      const fig = questionFigure(question);
      const stem = question.stem;
      const stemInFigure = stem && fig && rangesOverlap(stem.y, stem.y + stem.h, fig.y0, fig.y1);
      // The number sits on the drawing: one crop keeps them together.
      if (stem && !stemInFigure) slices.push({ page: stem.page || question.page, box: stem, gap: 10, block, kind: 'stem', pdfId: SOURCE && SOURCE.pdfId });
      lastQuestion = question.q;
    }
    const rows = question.rows && question.rows.length ? question.rows : [question.row];
    rows.forEach((box) => {
      if (!box) return;
      const page = box.page || question.page;
      let next = { ...box, page };
      const prev = previousQuestionRow(slices, block, page);
      const laterSelected = ordered.some((other) => (
        other !== question && other.q === question.q && other.row
        && (other.row.page || other.page) === page && other.row.y > box.y + 0.004
      ));
      // The first selected part of this question can still own a shared drawing.
      if (!prev) next = coverSharedFigure(question, next, laterSelected, selectedIds);
      const originalTop = box.y;
      // A measured row can start inside the letter tops (6ד). Lift a short row
      // onto the white gap above it. Rows already expanded to a drawing stay put.
      const clipsInk = question.inkTop != null && Math.abs(question.inkTop - originalTop) < 0.002;
      if (clipsInk && !(next.y < originalTop - 0.001) && next.h < 0.08) {
        const lifted = Math.max(0, next.y - GLYPH_PAD);
        const end = boxEnd(next);
        next = next.mask ? withSpan(next, lifted, end, absoluteMasks(next)) : { ...next, y: lifted, h: end - lifted };
      }
      if (prev && next.y < boxEnd(prev.box) - 0.008) {
        const prevEnd = boxEnd(prev.box);
        // Fully covered by the previous part: printing it again repeats its text.
        if (boxEnd(next) <= prevEnd + 0.004) return;
        const height = boxEnd(next) - prevEnd;
        if (height < 0.004) return;
        next = { ...next, y: prevEnd, h: height };
      }
      // Running source footers (page number, site line) sit at about y 0.949.
      // A last part measured to the page bottom must not take them with it.
      const FOOTER_LIMIT = 0.94;
      if (boxEnd(next) > FOOTER_LIMIT) {
        const kept = FOOTER_LIMIT - next.y;
        if (kept < 0.004) return;
        const end = FOOTER_LIMIT;
        next = next.mask ? withSpan(next, next.y, end, absoluteMasks(next)) : { ...next, h: end - next.y };
      }
      const last = slices[slices.length - 1];
      const dup = last && last.kind === 'row' && last.page === page && last.box.x === next.x && last.box.y === next.y && last.box.w === next.w && last.box.h === next.h;
      // Abutting rows overlap by 2px so the join is not a white seam.
      const gap = prev && next.y <= boxEnd(prev.box) + 0.006 ? -2 : 4;
      if (!dup) slices.push({ page, box: clearDrawingStroke(question, next), gap, block, kind: 'row', pdfId: SOURCE && SOURCE.pdfId });
    });
  });
  return slices;
}

function contentHeight(items) {
  return items.reduce((sum, item, index) => sum + (index ? item.slice.gap : 0) + item.dh, 0);
}

function gapSize(gap, scale) {
  if (!gap) return 0;
  const next = Math.round(gap * scale);
  // A negative gap is the 2px overlap that hides the seam; scaling must not turn it into a gap.
  return gap < 0 ? Math.min(-1, next) : Math.max(1, next);
}

function fittedHeight(items, scale) {
  let cursor = 0;
  items.forEach((item, index) => {
    if (index) cursor += gapSize(item.slice.gap, scale);
    cursor += Math.max(1, Math.round(item.dh * scale));
  });
  return cursor;
}

function fittedScale(items, room) {
  const natural = contentHeight(items);
  if (!(natural > room) || room <= 0) return 1;
  let scale = room / natural;
  let placed = fittedHeight(items, scale);
  for (let pass = 0; pass < 4 && placed > room; pass += 1) {
    scale *= room / placed;
    placed = fittedHeight(items, scale);
  }
  return scale;
}

function splitQuestion(items, limit) {
  const stem = items.filter((item) => item.slice.kind === 'stem');
  const rows = items.filter((item) => item.slice.kind === 'row');
  if (rows.length < 2) return [items];
  const chunks = [];
  let current = [];
  rows.forEach((row) => {
    const trial = stem.concat(current, [row]);
    if (current.length >= 2 && contentHeight(trial) > limit) {
      chunks.push(stem.concat(current));
      current = [row];
    } else {
      current.push(row);
    }
  });
  if (current.length === 1 && chunks.length) chunks[chunks.length - 1].push(current[0]);
  else if (current.length) chunks.push(stem.concat(current));
  return chunks;
}

const SHEET_PAGE_H = 1440;
const SHEET_BASAD_H = 40;
const SHEET_TITLE_H = 86;

function sheetContentLimit(pageIndex, reserveTitle) {
  return SHEET_PAGE_H - SHEET_BASAD_H - (reserveTitle && pageIndex === 0 ? SHEET_TITLE_H : 0);
}

function levelPrintName(level, label) {
  if (level === 'a') return 'רמה א׳';
  if (level === 'b') return 'רמה ב׳';
  if (level === 'c' || String(label || '').includes('מצוינות')) return 'מצוינות';
  return label || '';
}

function orderPrintQuestions(chosen) {
  return chosen.slice().sort((a, b) => {
    const rank = { a: 0, b: 1, c: 2, one: 3 };
    const sa = a.source || {};
    const sb = b.source || {};
    const lr = (rank[sa.level] ?? 9) - (rank[sb.level] ?? 9);
    if (lr) return lr;
    const qr = (Number(a.q) || 0) - (Number(b.q) || 0);
    if (qr) return qr;
    const pr = partRank(a.part) - partRank(b.part);
    if (pr) return pr;
    return String(a.id || '').localeCompare(String(b.id || ''), 'he');
  });
}

function batchesOf(chosen) {
  const batches = [];
  orderPrintQuestions(chosen).forEach((question) => {
    const source = question.source || {};
    const last = batches[batches.length - 1];
    if (last && last.sourceId === source.pdfId && last.q === question.q) last.questions.push(question);
    else batches.push({ sourceId: source.pdfId, q: question.q, questions: [question] });
  });
  return batches;
}

function packShort(measured, options) {
  const reserveTitle = !(options && options.answers);
  const blocks = [];
  measured.forEach((item) => {
    if (!item || !item.slice) return;
    if (item.slice.kind === 'header' || item.slice.kind === 'footer') return;
    if (item.slice.block === 'header' || item.slice.block === 'footer') return;
    const last = blocks[blocks.length - 1];
    if (last && last.id === item.slice.block) last.items.push(item);
    else blocks.push({ id: item.slice.block, items: [item] });
  });
  const packedBlocks = [];
  for (const block of blocks) {
    const limit = sheetContentLimit(1, false);
    const measuredLimit = sheetContentLimit(0, true);
    // Junior PDF rows are complete bands. Keep a shared heading with the
    // numbered question and split an oversized exercise only at an original
    // continuation page, when both sides contain substantial content.
    const continuation = block.items.findIndex(({ slice }) => Number.isInteger(slice.questionPage) && slice.page > slice.questionPage);
    if (continuation > 0 && contentHeight(block.items) > measuredLimit / 0.85) {
      const chunks = [block.items.slice(0, continuation), block.items.slice(continuation)];
      if (chunks.every(items => contentHeight(items.filter(item => item.slice.kind === 'row')) >= limit * 0.4)) {
        chunks.forEach(items => packedBlocks.push({ id: block.id, items }));
        continue;
      }
    }
    if (!(options && options.answers) && block.items.some(item => item.slice.geometryContract === 'measured-v1')
      && contentHeight(block.items) > measuredLimit / 0.85) {
      // Continue only between complete measured fragments. Repeat the measured
      // prompt/table heading/shared figure so a continuation keeps its context.
      const isContent = item => ['item', 'question'].includes(item.slice.fragmentRole);
      const context = block.items.filter(item => (item.slice.geometryContract === 'measured-v1' || item.slice.measuredQuestionHeading) && !isContent(item));
      const chunks = [];
      let chunk = [];
      for (const item of block.items) {
        const hasItem = chunk.some(isContent);
        if (isContent(item) && hasItem && contentHeight(chunk.concat(item)) > measuredLimit / 0.85) {
          chunks.push(chunk);
          chunk = context.slice();
        }
        chunk.push(item);
      }
      if (chunk.length) chunks.push(chunk);
      // Avoid a continuation containing only a tiny tail. Move complete source
      // fragments, retaining their order and coordinates, while both pages fit.
      if (chunks.length > 1) {
        const tail = chunks[chunks.length - 1], previous = chunks[chunks.length - 2];
        while (contentHeight(tail) < measuredLimit * 0.4) {
          const index = previous.findLastIndex(isContent);
          if (index < 0) break;
          const remainder = previous.filter((item, i) => i !== index);
          const insertion = tail.findIndex(isContent);
          const trial = tail.slice(); trial.splice(insertion < 0 ? tail.length : insertion, 0, previous[index]);
          if (contentHeight(remainder) < measuredLimit * 0.4 || contentHeight(trial) > measuredLimit / 0.85) break;
          previous.splice(index, 1); tail.splice(0, tail.length, ...trial);
        }
      }
      chunks.forEach(items => packedBlocks.push({ id: block.id, items }));
      continue;
    }
    if (!(options && options.answers) || contentHeight(block.items) <= limit / 0.85) {
      packedBlocks.push(block);
      continue;
    }
    // A long answer can continue on another source page. Break only between
    // its verified rectangles; never split a formula or shrink several pages
    // into one. The heading stays attached to the first answer rectangle.
    let chunk = [];
    for (const item of block.items) {
      const hasAnswer = chunk.some((entry) => entry.slice.kind === 'answer');
      if (hasAnswer && contentHeight(chunk.concat(item)) > limit / 0.85) {
        packedBlocks.push({ id: block.id, items: chunk });
        chunk = [];
      }
      chunk.push(item);
    }
    if (chunk.length) packedBlocks.push({ id: block.id, items: chunk });
  }
  const pages = [];
  let page = [];
  packedBlocks.forEach((block) => {
    const items = block.items;
    const limitHere = sheetContentLimit(pages.length, reserveTitle);
    const joined = page.concat(items);
    if (page.length && contentHeight(joined) > limitHere && limitHere / contentHeight(joined) < 0.85) {
      pages.push(page);
      page = [];
    }
    page = page.concat(items);
  });
  if (page.length) pages.push(page);
  if (!pages.length) pages.push([]);
  return pages;
}

function textItemBox(item, width, height) {
  const baseline = item.transform[5];
  const fontSize = item.height || Math.abs(item.transform[3]) || 8;
  // pdf.js font size sits above PyMuPDF's glyph top. 0.78 lines the two up.
  const ascent = fontSize * 0.78;
  const x = item.transform[4] / width;
  const w = (item.width || 0) / width;
  return {
    x,
    x2: x + w,
    y: 1 - (baseline + ascent) / height,
    y2: 1 - baseline / height,
    text: item.str,
  };
}

function isAnswerHeading(line) {
  const text = String(line.text || '').replace(/\s/g, '');
  return text.startsWith('תשובות') && text.length < 24;
}

function answerNumberValue(line) {
  const match = String(line.text || '').trim().match(/^(?:\((\d{1,2})\)|(\d{1,2})\.)$/);
  return match ? (match[1] || match[2]) : null;
}

function isAnswerNumber(line) {
  if (!answerNumberValue(line)) return false;
  if (line.y > 0.9) return false;
  if (line.x != null && line.x < 0.85) return false;
  return true;
}

function answerHeadingBox(head) {
  if (!head) return null;
  const y = Math.max(0.04, (head.y || 0) - 0.006);
  const y2 = Math.min(0.14, Math.max(y + 0.022, (head.y2 || y + 0.02) + 0.008));
  const x = head.x != null ? Math.max(0.02, head.x - 0.02) : 0.62;
  const x2 = head.x2 != null ? Math.min(0.98, head.x2 + 0.02) : 0.97;
  return { x, y, w: Math.max(0.08, x2 - x), h: Math.max(0.018, y2 - y) };
}

function wantedAnswerSpecs(wanted) {
  const byQ = new Map();
  (wanted || []).forEach((item) => {
    const spec = item && typeof item === 'object' ? { q: String(item.q), part: item.part || '' } : { q: String(item), part: '' };
    if (!byQ.has(spec.q)) byQ.set(spec.q, new Set());
    byQ.get(spec.q).add(spec.part);
  });
  return byQ;
}

function answerSpecsForGroup(group) {
  const selected = new Map();
  group.questions.forEach((question) => {
    const q = String(question.q);
    if (!selected.has(q)) selected.set(q, []);
    selected.get(q).push(question);
  });
  return [...selected].flatMap(([q, questions]) => {
    const sourceParts = (group.source.questions || []).filter((question) => String(question.q) === q);
    const ids = new Set(questions.map((question) => String(question.id)));
    // Whole-question selection expands to its legacy part records. Keep the
    // answer as one source crop: splitting it into text rows can separate a
    // fraction's numerator and denominator and move them over other answers.
    if (sourceParts.length && sourceParts.every((question) => ids.has(String(question.id)))) {
      return [{ q, part: '' }];
    }
    return [...new Set(questions.map((question) => question.part || ''))].map((part) => ({ q, part }));
  });
}

function charWeight(ch) {
  if (/[\u0590-\u05FF]/.test(ch)) return 1;
  if (/[0-9]/.test(ch)) return 0.55;
  if (ch === ' ' || ch === '\u00a0') return 0.33;
  if ('·∙•.,'.includes(ch)) return 0.35;
  if (ch === '״' || ch === '-') return 0.3;
  return 0.6;
}

const ANSWER_PARTS = 'אבגדהוזחטי';
const ANSWER_GAP = 0.014;
const ANSWER_RIGHT = 0.948;

function answerGlyphs(item) {
  if (item.chars && item.chars.length) {
    return item.chars.map((glyph) => ({
      c: glyph.c,
      x: glyph.x,
      x2: glyph.x2,
      y: glyph.y == null ? item.y : glyph.y,
      y2: glyph.y2 == null ? (item.y2 || item.y) : glyph.y2,
      exact: true,
    }));
  }
  const text = String(item.text || '');
  const chars = Array.from(text);
  if (!chars.length || item.x == null) return [];
  const x0 = item.x;
  const x1 = item.x2 == null ? item.x : item.x2;
  const weights = chars.map(charWeight);
  const sum = weights.reduce((total, weight) => total + weight, 0) || 1;
  const width = Math.max(0, x1 - x0);
  const rtl = /[\u0590-\u05FF]/.test(text);
  const y2 = item.y2 == null ? item.y + 0.012 : item.y2;
  let used = 0;
  return chars.map((ch, index) => {
    const span = weights[index] / sum * width;
    const left = rtl ? x1 - used - span : x0 + used;
    used += span;
    return { c: ch, x: left, x2: left + span, y: item.y, y2, exact: false };
  });
}

function answerLabels(glyphs) {
  const ordered = glyphs.slice().sort((a, b) => b.x2 - a.x2 || b.x - a.x);
  const hasSeparators = ordered.some((glyph) => '·∙•'.includes(glyph.c));
  const found = [];
  ordered.forEach((glyph, index) => {
    if (!ANSWER_PARTS.includes(glyph.c)) return;
    let dot = index + 1;
    while (dot < ordered.length && !String(ordered[dot].c).trim()) dot += 1;
    if (dot >= ordered.length || ordered[dot].c !== '.') return;
    let prev = index - 1;
    while (prev >= 0 && !String(ordered[prev].c).trim()) prev -= 1;
    if (hasSeparators) {
      if (prev >= 0 && !'·∙•'.includes(ordered[prev].c)) return;
    } else if (prev >= 0 && ordered[prev].x - glyph.x2 < 0.01) {
      return;
    }
    found.push({ part: glyph.c, x: glyph.x, x2: glyph.x2 });
  });
  return found.sort((a, b) => b.x2 - a.x2);
}

function answerClusters(glyphs) {
  const sorted = glyphs.slice().sort((a, b) => a.y - b.y || b.x2 - a.x2);
  const clusters = [];
  sorted.forEach((glyph) => {
    const last = clusters[clusters.length - 1];
    if (!last || glyph.y - last.y > 0.01) clusters.push({ y: glyph.y, glyphs: [glyph] });
    else last.glyphs.push(glyph);
  });
  return clusters;
}

function answerPartBox(glyphs, left, right, y, y2) {
  const owned = glyphs.filter((glyph) => glyph.x2 > left + 0.001 && glyph.x < right - 0.001 && !'·∙•'.includes(glyph.c));
  if (!owned.length) return null;
  let x = Math.min(...owned.map((glyph) => glyph.x)) - 0.0015;
  let x2 = Math.min(right, Math.max(...owned.map((glyph) => glyph.x2)) + 0.002);
  // A separator sits in the gap beside a part. Pull the nearer edge off it so
  // an individually cropped answer does not keep the dot.
  const midBox = (x + x2) / 2;
  glyphs.forEach((glyph) => {
    if (!'·∙•'.includes(glyph.c) || glyph.x >= x2 || glyph.x2 <= x) return;
    const mid = (glyph.x + glyph.x2) / 2;
    if (mid >= midBox) x2 = Math.min(x2, glyph.x - 0.001);
    else x = Math.max(x, glyph.x2 + 0.001);
  });
  if (x2 - x < 0.008) return null;
  return { x: Math.max(0.02, x), y, w: x2 - Math.max(0.02, x), h: Math.max(0.012, y2 - y) };
}

// Each picked part is its own crop, placed just to the left of the question
// number. The full answer line is not masked.
function answerPieces(pageLines, mark, nextY, parts) {
  if (!parts || parts.has('')) return null;
  const band = pageLines.filter((line) => (
    line.y >= mark.y - 0.008
    && line.y < nextY - 0.004
    && !(line.x != null && line.x >= 0.85 && isAnswerNumber(line))
  ));
  const glyphs = band.flatMap(answerGlyphs).filter((glyph) => glyph.x < 0.90);
  const clusters = answerClusters(glyphs);
  if (!clusters.length) return null;
  const exact = glyphs.some((glyph) => glyph.exact);
  const pad = exact ? 0.003 : 0.008;
  const owned = [];
  let carry = null;
  clusters.forEach((cluster) => {
    const labels = answerLabels(cluster.glyphs);
    if (!labels.length) {
      if (!carry || !parts.has(carry.part)) return;
      const y = Math.min(...cluster.glyphs.map((glyph) => glyph.y)) - 0.002;
      const y2 = Math.max(...cluster.glyphs.map((glyph) => glyph.y2)) + 0.002;
      const box = answerPartBox(cluster.glyphs, 0.02, 0.90, y, y2);
      if (box) owned.push({ part: carry.part, box });
      return;
    }
    labels.forEach((label, index) => {
      const next = labels[index + 1];
      const seps = cluster.glyphs.filter((glyph) => (
        '·∙•'.includes(glyph.c) && glyph.x2 < label.x + 0.002 && (!next || glyph.x > next.x - 0.004)
      ));
      const sep = seps.sort((a, b) => b.x2 - a.x2)[0];
      const left = sep ? sep.x2 + pad : (next ? next.x2 + pad + 0.006 : 0.02);
      const y = Math.min(...cluster.glyphs.map((glyph) => glyph.y)) - 0.002;
      const y2 = Math.max(...cluster.glyphs.map((glyph) => glyph.y2)) + 0.002;
      if (parts.has(label.part)) {
        const box = answerPartBox(cluster.glyphs, left, Math.min(0.90, label.x2 + 0.004), y, y2);
        if (box) owned.push({ part: label.part, box });
      }
    });
    carry = labels[labels.length - 1];
  });
  if (!owned.length) return null;
  const rank = {};
  Array.from(ANSWER_PARTS).forEach((letter, index) => { rank[letter] = index; });
  owned.sort((a, b) => a.box.y - b.box.y || (rank[a.part] || 0) - (rank[b.part] || 0));
  const lines = [];
  owned.forEach((item) => {
    const last = lines[lines.length - 1];
    if (!last || item.box.y - last.y > 0.01) lines.push({ y: item.box.y, items: [item] });
    else last.items.push(item);
  });
  const number = pageLines.find((line) => isAnswerNumber(line) && Math.abs(line.y - mark.y) < 0.008 && answerNumberValue(line) === mark.n);
  const pieces = [];
  lines.forEach((line, lineIndex) => {
    const y = Math.min(...line.items.map((item) => item.box.y));
    const y2 = Math.max(...line.items.map((item) => item.box.y + item.box.h));
    let cursor = ANSWER_RIGHT;
    const place = (box) => {
      const width = Math.min(box.w, Math.max(0.012, cursor - 0.02));
      cursor -= width;
      const at = Math.max(0.02, cursor);
      cursor -= ANSWER_GAP;
      pieces.push({ box: { ...box, y, w: width, h: Math.max(0.012, y2 - y) }, at });
    };
    if (lineIndex === 0 && number) {
      const nx = Math.max(0.88, (number.x || mark.x) - 0.002);
      const nx2 = Math.min(0.98, (number.x2 || nx + 0.02) + 0.003);
      place({ x: nx, y, w: Math.max(0.012, nx2 - nx), h: y2 - y });
    }
    line.items.forEach((item) => place(item.box));
  });
  const rowY = Math.max(0.04, Math.min(...pieces.map((piece) => piece.box.y)));
  const rowY2 = Math.max(...pieces.map((piece) => piece.box.y + piece.box.h));
  const rowH = Math.max(0.014, rowY2 - rowY);
  pieces.forEach((piece) => { piece.dy = (piece.box.y - rowY) / rowH; });
  return { box: { x: 0, y: rowY, w: 1, h: rowH }, pieces };
}

function answerCropsFromLines(lines, wanted) {
  const want = wantedAnswerSpecs(wanted);
  const pages = new Map();
  (lines || []).forEach((line) => {
    if (!pages.has(line.page)) pages.set(line.page, []);
    pages.get(line.page).push(line);
  });
  const crops = [];
  const FOOTER = 0.93;
  let inAnswers = false;
  [...pages].sort(([a], [b]) => a - b).forEach(([page, pageLines]) => {
    // The answer page opens with the heading "תשובות סופיות". A question that
    // merely mentions התשובות is not that page.
    // Later answer pages can continue with numbered answers and no repeated
    // heading. Start only at the real heading, then retain those continuations.
    if (pageLines.some(isAnswerHeading)) inAnswers = true;
    if (!inAnswers) return;
    const byNumber = new Map();
    pageLines.forEach((line) => {
      if (!isAnswerNumber(line)) return;
      const n = answerNumberValue(line);
      const prev = byNumber.get(n);
      if (!prev || (line.x || 0) > (prev.x || 0)) byNumber.set(n, { n, y: line.y, y2: line.y2, x: line.x || 0, x2: line.x2 || 0 });
    });
    const marks = [...byNumber.values()].sort((a, b) => a.y - b.y);
    marks.forEach((mark, index) => {
      if (!want.has(mark.n)) return;
      const next = marks[index + 1];
      const nextY = next ? next.y : FOOTER;
      const laid = answerPieces(pageLines, mark, nextY, want.get(mark.n));
      if (laid) {
        crops.push({ page, q: Number(mark.n), box: laid.box, pieces: laid.pieces });
        return;
      }
      const y = Math.max(0.04, mark.y - 0.004);
      let y2 = next ? Math.min(next.y - 0.004, FOOTER) : FOOTER;
      if (y2 - y < 0.012) y2 = Math.min(FOOTER, y + 0.02);
      crops.push({ page, q: Number(mark.n), box: { x: 0.02, y, w: 0.96, h: Math.max(0.012, y2 - y) } });
    });
  });
  return crops;
}

function worksheetTitle(chosen) {
  const topics = [];
  chosen.forEach((question) => {
    const topic = question.source && (question.source.topic || question.source.title);
    if (topic && !topics.includes(topic)) topics.push(topic);
  });
  return topics.join(' · ') || (SOURCE && SOURCE.topic) || 'דף תרגול';
}

async function measureSlices(slices, options) {
  const OUT_W = 1000;
  const fullWidth = Boolean(options && options.fullWidth);
  const measured = [];
  const dimensions = new Map();
  for (const slice of slices) {
    if (slice.kind === 'level' || slice.kind === 'section' || slice.kind === 'points' || slice.kind === 'answer-heading' || slice.kind === 'question-heading') {
      const dh = slice.kind === 'answer-heading' || slice.kind === 'question-heading' ? 66 : slice.kind === 'section' ? (slice.test ? SECTION_TEST_H : SECTION_REVIEW_H) : (slice.kind === 'points' ? 30 : 36);
      measured.push({ slice, bitmap: null, sw: OUT_W, sh: dh, dh });
      continue;
    }
    const source = slice.source || sheets.get(slice.pdfId) || SOURCE;
    let bitmap = null;
    let size;
    if (options?.deferBitmaps) {
      // Pagination needs dimensions, not every full-resolution PDF page resident in memory.
      const key = pdfCacheKey(source) + ':' + slice.page;
      size = dimensions.get(key);
      if (!size) {
        if (options.waitForWord) await options.waitForWord();
        const pdf = await loadPdf(source);
        const viewport = printSourceViewport(await pdf.getPage(slice.page));
        size = { width: Math.floor(viewport.width), height: Math.floor(viewport.height) };
        dimensions.set(key, size);
      }
    } else {
      bitmap = await pageBitmap(slice.page, source);
      size = bitmap;
    }
    const sw = Math.max(1, slice.box.w * size.width);
    const sh = Math.max(1, slice.box.h * size.height);
    const dw = slice.geometryContract === 'measured-v1' || slice.kind === 'answer' || (!fullWidth && slice.box.w < 0.5) ? slice.box.w * OUT_W : OUT_W;
    measured.push({ slice, source, bitmap, sw, sh, dh: Math.max(1, Math.round(dw * sh / sw)), fullWidth });
  }
  return measured;
}

function paintPageChrome(ctx, width, pageIndex, pageCount, title) {
  ctx.fillStyle = '#22305a';
  ctx.font = '22px Heebo, Arial, sans-serif';
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillText('בס״ד', width - 28, 28);
  if (pageIndex !== 0) return SHEET_BASAD_H;
  ctx.font = '28px Heebo, Arial, sans-serif';
  ctx.fillText(title, width - 28, 68);
  ctx.font = '20px Heebo, Arial, sans-serif';
  ctx.fillText('שם:', width - 28, 108);
  ctx.strokeStyle = '#22305a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, 112);
  ctx.lineTo(width - 90, 112);
  ctx.stroke();
  return SHEET_BASAD_H + SHEET_TITLE_H;
}

const SECTION_TEST_H = 150;
const SECTION_REVIEW_H = 52;

function paintSectionHeading(ctx, slice, x0, drawW, y, fit) {
  const right = x0 + drawW - 28;
  const left = x0 + 28;
  const px = (n) => Math.max(10, Math.round(n * fit));
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#22305a';
  ctx.strokeStyle = '#22305a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, y + px(4));
  ctx.lineTo(right, y + px(4));
  ctx.stroke();
  ctx.font = 'bold ' + px(24) + 'px Heebo, Arial, sans-serif';
  ctx.fillText(slice.label || '', right, y + px(36));
  if (slice.test) {
    ctx.font = px(20) + 'px Heebo, Arial, sans-serif';
    ctx.fillText('תאריך:', right, y + px(80));
    ctx.fillText('כיתה:', right - px(330), y + px(80));
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(right - px(70), y + px(84));
    ctx.lineTo(right - px(300), y + px(84));
    ctx.moveTo(right - px(390), y + px(84));
    ctx.lineTo(right - px(560), y + px(84));
    ctx.stroke();
    const boxW = px(300);
    const boxH = px(60);
    const boxY = y + px(58);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(left, boxY, boxW, boxH);
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + px(20) + 'px Heebo, Arial, sans-serif';
    ctx.fillText(slice.score || '', left + boxW / 2, boxY + boxH / 2 + px(7));
    ctx.textAlign = 'right';
    ctx.font = px(16) + 'px Heebo, Arial, sans-serif';
    ctx.fillText(slice.note || '', right, y + px(126));
  }
  ctx.restore();
}

function paintMeasuredPage(ctx, items, top, scale) {
  const fit = scale || 1;
  const fullW = ctx.canvas.width;
  const drawW = Math.max(1, Math.round(fullW * fit));
  const x0 = Math.floor((fullW - drawW) / 2);
  let y = top;
  items.forEach((item, itemIndex) => {
    if (itemIndex) y += gapSize(item.slice.gap, fit);
    const dh = Math.max(1, Math.round(item.dh * fit));
    if (item.slice.kind === 'answer-heading' || item.slice.kind === 'question-heading') {
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#22305a';
      const right = x0 + drawW - 28;
      ctx.font = 'bold ' + Math.max(12, Math.round(23 * fit)) + 'px Heebo, Arial, sans-serif';
      ctx.fillText(item.slice.label, right, y + Math.round(26 * fit), drawW - 56);
      ctx.font = Math.max(12, Math.round(19 * fit)) + 'px Heebo, Arial, sans-serif';
      ctx.fillText(item.slice.note || '', right, y + Math.round(55 * fit), drawW - 56);
      ctx.restore();
      y += dh;
      return;
    }
    if (item.slice.kind === 'section') {
      paintSectionHeading(ctx, item.slice, x0, drawW, y, fit);
      y += dh;
      return;
    }
    if (item.slice.kind === 'points') {
      ctx.fillStyle = '#22305a';
      ctx.font = 'bold ' + Math.max(11, Math.round(18 * fit)) + 'px Heebo, Arial, sans-serif';
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillText(item.slice.label || '', x0 + drawW - 28, y + Math.round(22 * fit));
      y += dh;
      return;
    }
    if (item.slice.kind === 'level') {
      ctx.fillStyle = '#22305a';
      ctx.font = Math.max(12, Math.round(22 * fit)) + 'px Heebo, Arial, sans-serif';
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillText(item.slice.label || '', x0 + drawW - 28, y + Math.round(26 * fit));
      y += dh;
      return;
    }
    const pieces = item.slice.pieces && item.slice.pieces.length ? item.slice.pieces : null;
    if (pieces) {
      const rowH = item.slice.box.h || 0.02;
      pieces.forEach((piece) => {
        const box = piece.box;
        const sx = box.x * item.bitmap.width;
        const sy = box.y * item.bitmap.height;
        const sw = Math.max(1, box.w * item.bitmap.width);
        const sh = Math.max(1, box.h * item.bitmap.height);
        const dw = box.w * drawW;
        const ph = (box.h / rowH) * dh;
        const dy = (piece.dy || 0) * dh;
        ctx.drawImage(item.bitmap, sx, sy, sw, sh, x0 + piece.at * drawW, y + dy, dw, ph);
      });
    } else {
      const sx = item.slice.box.x * item.bitmap.width;
      const sy = item.slice.box.y * item.bitmap.height;
      const narrow = item.slice.geometryContract === 'measured-v1' || item.slice.kind === 'answer' || (!item.fullWidth && item.slice.box.w < 0.5);
      const dx = x0 + (narrow ? (item.slice.kind === 'answer' && item.slice.geometryContract !== 'measured-v1' ? (1 - item.slice.box.w) * drawW : item.slice.box.x * drawW) : 0);
      const dw = narrow ? item.slice.box.w * drawW : drawW;
      ctx.drawImage(item.bitmap, sx, sy, item.sw, item.sh, dx, y, dw, dh);
      const masks = item.slice.box.masks && item.slice.box.masks.length ? item.slice.box.masks : (item.slice.box.mask ? [item.slice.box.mask] : []);
      masks.forEach((mask) => {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x0 + mask.x * drawW, y + mask.y * dh, mask.w * drawW, mask.h * dh);
      });
    }
    y += dh;
  });
}

function installPrintImageStyles() {
  if (document.getElementById('teacher-print-images')) return;
  const style = document.createElement('style');
  style.id = 'teacher-print-images';
  style.textContent = `
    .crop-sheet img[data-print-page]{display:block;width:100%;height:auto;background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    @media print {
      .print-area .crop-sheet img[data-print-page]{width:180mm;height:auto;max-height:262mm}
      .print-area .crop-sheet.has-teacher-note img[data-print-page]{width:auto;max-width:180mm;max-height:calc(246mm - var(--note-h, 0mm));flex:0 0 auto}
    }`;
  document.head.appendChild(style);
}

async function storePrintImage(image, canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PRINT_IMAGE_ENCODING');
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  image.width = canvas.width;
  image.height = canvas.height;
  image.src = data;
  await image.decode();
}

async function paintPacked(root, exerciseMeasured, answerMeasured, title, options = {}) {
  const OUT_W = 1000;
  const exercisePages = exerciseMeasured.length ? packShort(exerciseMeasured) : [];
  const answerPages = answerMeasured.length ? packShort(answerMeasured, { answers: true }) : [];
  const packs = exercisePages.concat(answerPages);
  const answerStart = exercisePages.length;
  // Long worksheets share the same lossless page images across both previews and print.
  const useImages = options.deferBitmaps && packs.length > 8;
  const surface = useImages ? '<img data-print-page alt="">' : '<canvas></canvas>';
  root.innerHTML = packs.map((items, index) => (
    `<figure class="crop-sheet" data-sheet-page="${index + 1}" data-answers="${index >= answerStart ? '1' : '0'}" data-answer-questions="${escapeHTML(JSON.stringify([...new Set(items.map((item) => item.slice.answerKey).filter(Boolean))]))}">${surface}<figcaption>${index >= answerStart ? 'תשובות' : 'דף תרגול'} ${index + 1} מתוך ${packs.length}</figcaption></figure>`
  )).join('');
  const surfaces = root.querySelectorAll(useImages ? 'img' : 'canvas');
  const scratch = useImages || options.capturePage ? document.createElement('canvas') : null;
  if (useImages) installPrintImageStyles();
  if (document.fonts && document.fonts.load) {
    try { await document.fonts.load('28px Heebo'); } catch (error) {}
  }
  try {
    for (const [index, items] of packs.entries()) {
      if (options.waitForWord) await options.waitForWord();
      const pageItems = [];
      for (const item of items) {
        pageItems.push(item.source && !item.bitmap
          ? { ...item, bitmap: await pageBitmap(item.slice.page, item.source) } : item);
      }
      const answers = index >= answerStart;
      const room = sheetContentLimit(answers ? 1 : index, !answers);
      const scale = fittedScale(items, room);
      const body = fittedHeight(items, scale);
      const chrome = answers ? SHEET_BASAD_H : (index === 0 ? SHEET_BASAD_H + SHEET_TITLE_H : SHEET_BASAD_H);
      const canvas = scratch || surfaces[index];
      canvas.width = OUT_W;
      canvas.height = Math.max(chrome + body, 1);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, OUT_W, canvas.height);
      const usedChrome = paintPageChrome(ctx, OUT_W, answers ? 1 : index, packs.length, answers ? 'תשובות' : title);
      paintMeasuredPage(ctx, pageItems, usedChrome, scale);
      if (options.capturePage) await options.capturePage(canvas, index + 1, packs.length, answers);
      else if (useImages) await storePrintImage(surfaces[index], canvas);
      else if (options.deferBitmaps && index + 1 < packs.length) await new Promise(resolve => setTimeout(resolve, 0));
    }
  } finally {
    if (scratch) scratch.width = scratch.height = 0;
  }
}

async function paintShort(root, slices) {
  const measured = await measureSlices(slices);
  await paintPacked(root, measured, [], worksheetTitle([]));
}

function groupsOf(chosen) {
  const groups = [];
  chosen.forEach((question) => {
    const source = question.source;
    if (!source) return;
    const last = groups[groups.length - 1];
    if (last && last.source.pdfId === source.pdfId) last.questions.push(question);
    else groups.push({ source, questions: [question] });
  });
  return groups;
}

async function sheetTextLines(source) {
  const pdf = await loadPdf(source);
  const lines = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    content.items.forEach((item) => {
      if (!item.str || !String(item.str).trim()) return;
      const box = textItemBox(item, viewport.width, viewport.height);
      lines.push({
        page: pageNumber,
        y: box.y,
        y2: box.y2,
        x: box.x,
        x2: box.x2,
        text: box.text,
      });
    });
  }
  return lines;
}

function answerDocumentSource(entry, source) {
  if (entry.answerDocument === undefined) return source;
  const doc = entry.answerDocument;
  if (!doc || typeof doc !== 'object') return null;
  const match = /^\/teachers\/answers\/([a-f0-9]{64})\.pdf$/.exec(doc.url || '');
  if (!match || doc.sha256 !== match[1]
    || !Number.isSafeInteger(doc.pageCount) || doc.pageCount < 1
    || !Number.isSafeInteger(doc.answerStartPage) || doc.answerStartPage < 1 || doc.answerStartPage > doc.pageCount) return null;
  // doc.url is the document's id. Nothing is published there: the PDF comes
  // from the paid route, which opens the sealed copy for this account.
  return { pdfId: 'answer:' + doc.sha256, pdfUrl: '/api/teacherAnswerDocument?sha256=' + doc.sha256,
    expectedSha256: doc.sha256, pageCount: doc.pageCount, answerStartPage: doc.answerStartPage };
}

function selectedAnswerCrops(group) {
  const source = group.source;
  if (source.geometryContract === 'measured-v1') return measuredAnswerCrops(group);
  const wanted = [...new Set(group.questions.map((question) => Number(question.q)))];
  const missing = (numbers) => {
    const label = source.title || source.topic || levelPrintName(source.level, source.levelLabel);
    const error = new Error(`לא נמצאו תשובות סופיות מאומתות לשאלות ${numbers.join(', ')}${label ? ' — ' + label : ''}. הדף לא הוכן להדפסה. אפשר לנסות שוב או לשנות את הבחירה.`);
    error.code = 'MISSING_ANSWERS';
    return error;
  };
  const map = source.answerMap;
  if (!map || map.version !== 1 || !/^[a-f0-9]{64}$/.test(map.sourceSha256 || '')
    || (source.answerSourceSha256 && source.answerSourceSha256 !== map.sourceSha256)
    || !Array.isArray(map.questions)) throw missing(wanted);
  const byNumber = new Map();
  for (const entry of map.questions) {
    const q = Number(entry.q);
    if (!Number.isInteger(q) || q < 1 || byNumber.has(q)) throw missing(wanted);
    byNumber.set(q, entry);
  }
  return wanted.flatMap((q) => {
    const entry = byNumber.get(q);
    if (entry && entry.unavailableReason) {
      const error = new Error(`בדף המקור חסרה תשובה מלאה לשאלה ${q}. לא ניתן להכין דף עם כל התשובות לבחירה זו. אפשר לבחור שאלה אחרת.`);
      error.code = 'MISSING_ANSWERS';
      throw error;
    }
    const expectedParts = (source.questions || []).filter((item) => Number(item.q) === q)
      .map((item) => item.part || '').filter(Boolean);
    if (!entry || !Array.isArray(entry.parts) || expectedParts.some((part) => !entry.parts.includes(part))
      || !Array.isArray(entry.crops) || !entry.crops.length) throw missing([q]);
    const documentSource = answerDocumentSource(entry, source);
    if (!documentSource) throw missing([q]);
    return entry.crops.map((crop) => {
      const { page, x, y, w, h } = crop;
      if (!Number.isInteger(page) || page < 1 || page > documentSource.pageCount
        || (documentSource.answerStartPage && page < documentSource.answerStartPage)
        || ![x, y, w, h].every(Number.isFinite) || x < 0 || y < 0 || w <= 0 || h <= 0
        || x + w > 1.000001 || y + h > 1.000001) throw missing([q]);
      // A selected rectangle must not overlap a different answer, including a
      // second column on the same page. Never fall back to a complete page.
      for (const other of map.questions) {
        if (Number(other.q) === q) continue;
        const otherSource = answerDocumentSource(other, source);
        if (!otherSource) throw missing([q]);
        if (otherSource.pdfId !== documentSource.pdfId) continue;
        for (const neighbor of other.crops || []) {
          if (neighbor.page === page && Math.min(x + w, neighbor.x + neighbor.w) - Math.max(x, neighbor.x) > 0.00001
            && Math.min(y + h, neighbor.y + neighbor.h) - Math.max(y, neighbor.y) > 0.00001) throw missing([q]);
        }
      }
      return { q, page, box: { x, y, w, h }, ...(entry.answerDocument ? { source: documentSource } : {}),
        ...(entry.labelMissing ? { labelMissing: true } : {}) };
    });
  });
}

function measuredAnswerCrops(group) {
  const source = group.source;
  if (source.answerMap?.sourceSha256 !== source.sourceSha256 || !source.fragmentLedger) throw new Error('MEASURED_ANSWER_BINDING');
  return [...new Set(group.questions.map(q => q.q))].flatMap(q => {
    const owner = source.wholeQuestions.find(item => item.q === q);
    const answer = source.answerMap.questions.find(item => item.q === q);
    const fragments = Object.entries(source.fragmentLedger).filter(([, item]) => item.role === 'answer-question' && item.questionId === owner?.canonicalQuestionId);
    if (!owner || !fragments.length || !answer || fragments.length !== answer.crops.length) throw new Error('MEASURED_ANSWER_COVERAGE');
    return fragments.map(([ref, fragment], index) => {
      const crop = fragment.crop;
      if (['page', 'x', 'y', 'w', 'h'].some(key => crop[key] !== answer.crops[index][key])
        || crop.page < source.answerStartPage || crop.page > source.pageCount || crop.mask || crop.masks) throw new Error('MEASURED_ANSWER_CROP');
      const { page, x, y, w, h } = crop;
      return { q, page, box: { x, y, w, h }, geometryContract: 'measured-v1', fragmentRef: ref,
        fragmentRole: fragment.role, ownerId: fragment.canonicalOwnerId, questionId: fragment.questionId, itemId: fragment.itemId };
    });
  });
}

async function answerMeasured(groups, options = {}) {
  if (options.includeAnswers === false) return [];
  // Saved sections can refer to the same source more than once. Each chosen
  // whole question has one answer, but equal question numbers in other levels
  // remain separate. Even a legacy part selection retains every answer part.
  const sources = new Map();
  for (const group of groups) {
    const existing = sources.get(group.source.pdfId);
    if (existing) existing.questions.push(...group.questions);
    else sources.set(group.source.pdfId, { source: group.source, questions: group.questions.slice() });
  }
  const slices = [];
  for (const group of sources.values()) {
    const crops = selectedAnswerCrops(group);
    if (!crops.length) continue;
    const firstKey = group.source.pdfId + ':' + crops[0].q;
    slices.push({
      page: crops[0].page, pdfId: group.source.pdfId, gap: 12,
      kind: 'answer-heading', block: 'answer:' + firstKey,
      label: 'תשובות לשאלות שנבחרו',
      note: group.source.geometryContract === 'measured-v1' || group.source.juniorEdition ? measuredSourceDescription(group.source, options)
        : [group.source.topic || group.source.title, options.showLevel !== false ? levelPrintName(group.source.level, group.source.levelLabel) : ''].filter(Boolean).join(' · '),
    });
    const labeled = new Set();
    crops.forEach((crop) => {
      const answerKey = group.source.pdfId + ':' + crop.q;
      if (crop.labelMissing && !labeled.has(crop.q)) {
        slices.push({ page: crop.page, pdfId: group.source.pdfId, gap: 8,
          block: 'answer:' + answerKey, kind: 'points', label: 'שאלה ' + crop.q });
        labeled.add(crop.q);
      }
      slices.push({ page: crop.page, pdfId: group.source.pdfId, box: crop.box,
        ...(crop.source ? { source: crop.source } : {}),
        ...(crop.geometryContract === 'measured-v1' ? { geometryContract: crop.geometryContract,
          fragmentRef: crop.fragmentRef, fragmentRole: crop.fragmentRole, ownerId: crop.ownerId,
          questionId: crop.questionId, itemId: crop.itemId } : {}),
        gap: 8, block: 'answer:' + answerKey, answerKey, kind: 'answer' });
    });
  }
  return measureSlices(slices, options);
}

async function paintAllShort(root, chosen, blocks, options = {}) {
  const sections = blocks && blocks.length
    ? blocks.map((block) => ({ ...block, questions: orderPrintQuestions(block.questions.filter((question) => question && question.source)) }))
    : [{ kind: 'review', title: '', questions: orderPrintQuestions(chosen.filter((question) => question && question.source)) }];
  const headings = needsSectionHeadings(sections);
  const printOptions = { ...options, sourceLabels: measuredSourceLabels(sections.flatMap(section => section.questions)) };
  const batched = sections.map((section) => batchesOf(section.questions).filter((batch) => {
    SOURCE = batch.questions[0].source;
    return shortSlices(batch.questions, printOptions).length > 0;
  }));
  const points = testPoints(sections.map((section, index) => ({ kind: section.kind, questions: batched[index].length })));
  const ordered = sections.flatMap((section) => section.questions);
  const slices = [];
  const groups = [];
  const measuredInstructions = new Set();
  sections.forEach((section, sectionIndex) => {
  let lastLevel = null;
  batched[sectionIndex].forEach((batch, batchIndex) => {
    const question = batch.questions[0];
    SOURCE = question.source;
    const part = shortSlices(batch.questions, printOptions);
    if (!part.length) return;
    const known = groups.find((group) => group.source.pdfId === question.source.pdfId);
    if (known) batch.questions.forEach((item) => known.questions.push(item));
    else groups.push({ source: question.source, questions: batch.questions.slice() });
    const test = sectionKind(section.kind) === 'test';
    if (headings && batchIndex === 0) {
      const sectionTotal = points[sectionIndex].reduce((sum, value) => sum + value, 0);
      slices.push({
        page: part[0].page,
        pdfId: question.source.pdfId,
        box: { x: 0, y: 0, w: 1, h: 0.02 },
        gap: 14,
        block: part[0].block,
        kind: 'section',
        test,
        label: sectionTitle(section.kind, section.title || question.source.topic),
        score: test ? scoreLabel(sectionTotal) : '',
        note: test ? `${points[sectionIndex].length} שאלות · ${sectionTotal} נק׳ מתוך ${TEST_TOTAL_POINTS} בדף` : '',
      });
    }
    if (question.source.juniorEdition && printOptions.sourceLabels.get(question.source.pdfId)) {
      // Two editions can have the same level and question number. Repeat the
      // source identifier used in the answer appendix even with levels hidden.
      slices.push({ page: part[0].page, pdfId: question.source.pdfId, block: part[0].block, gap: 8,
        kind: 'points', label: measuredSourceDescription(question.source, printOptions) });
    } else if (options.showLevel !== false && question.source.level !== lastLevel) {
      slices.push({
        page: part[0].page,
        pdfId: question.source.pdfId,
        box: { x: 0, y: 0, w: 1, h: 0.02 },
        gap: 8,
        block: part[0].block,
        kind: 'level',
        label: levelPrintName(question.source.level, question.source.levelLabel),
      });
      lastLevel = question.source.level;
    }
    if (sectionKind(section.kind) === 'test') {
      slices.push({
        page: part[0].page,
        pdfId: question.source.pdfId,
        box: { x: 0, y: 0, w: 1, h: 0.02 },
        gap: 6,
        block: part[0].block,
        kind: 'points',
        label: pointsLabel(question.q, points[sectionIndex][batchIndex]),
      });
    }
    part.forEach((slice) => {
      slice.pdfId = slice.pdfId || question.source.pdfId;
      if (slice.geometryContract === 'measured-v1' && slice.fragmentRole === 'worksheet-instructions') {
        const key = slice.pdfId + ':' + slice.fragmentRef;
        if (measuredInstructions.has(key)) return;
        measuredInstructions.add(key);
      }
      slices.push(slice);
    });
  });
  });
  const exerciseMeasured = await measureSlices(slices, printOptions);
  const answers = await answerMeasured(groups, printOptions);
  await paintPacked(root, exerciseMeasured, answers, worksheetTitle(ordered), printOptions);
}

function markedHTML(chosen) {
  return groupsOf(chosen).map((group) => {
    SOURCE = group.source;
    const byPage = new Map();
    group.questions.forEach((question) => {
      if (!byPage.has(question.page)) byPage.set(question.page, []);
      byPage.get(question.page).push(question);
      // A whole question can require a continuation or shared context on a
      // different source page. Include those pages, without moving the primary
      // question's check mark onto unrelated coordinates on the extra page.
      const rows = question.rows && question.rows.length ? question.rows : [question.row];
      const context = group.source.geometryContract === 'measured-v1'
        ? [...(question.contextCrops || []), ...(question.dependencyCrops || [])]
        : question.stem ? [question.stem] : [];
      for (const box of rows.concat(context)) {
        const page = box && (box.page || question.page);
        if (Number.isInteger(page) && page > 0 && !byPage.has(page)) byPage.set(page, []);
      }
    });
    return [...byPage.keys()].sort((a, b) => a - b).map((page) => sheetHTML(page, byPage.get(page))).join('');
  }).join('');
}

function metaHTML(chosen, cfg) {
  const grades = new Set();
  const topics = new Set();
  const levels = new Set();
  chosen.forEach((question) => {
    const source = question.source;
    if (!source) return;
    grades.add(source.gradeLabel || (gradeRecord(source.grade) || {}).label || '');
    topics.add(source.topic || source.title || '');
    const levelName = levelPrintName(source.level, source.levelLabel);
    if (levelName) levels.add(levelName);
  });
  const scenarioName = state.scenario === 'other' ? 'אחר' : cfg.label;
  return `<div class="plan-meta"><span>${escapeHTML([...grades].filter(Boolean).join(' · '))}</span><span>${escapeHTML([...topics].filter(Boolean).join(' · '))}</span><span>${escapeHTML([...levels].join(' · '))}</span><span>${escapeHTML(scenarioName)}</span></div>`;
}

async function updateShortPrint(plan, printArea, chosen, note, cfg, blocks, options = {}) {
  const head = `<p class="plan-notice">דף מצומצם. כל קטע נחתך מדף המקור, עם ההוראה, הנוסח והתרשים המקוריים.</p>${metaHTML(chosen, cfg)}`;
  const foot = `<p class="print-source">מקור: ${escapeHTML(chosen.map((question) => question.source && question.source.title).filter((title, index, all) => title && all.indexOf(title) === index).join(' · '))}</p><p class="plan-notes">${escapeHTML(STYLES[state.style].plan)}</p>${note ? `<div class="plan-notes"><strong>הוראות לתלמיד</strong><br>${escapeHTML(note)}</div>` : ''}`;
  plan.innerHTML = head + '<div class="crop-preview"></div>' + foot;
  printArea.innerHTML = '';
  await paintAllShort(printArea, chosen, blocks, { ...options, deferBitmaps: true });
  copyCanvases(printArea, plan.querySelector('.crop-preview'), true);
  await attachTeacherNote(printArea, note);
}

function sourceForContext(source, context) {
  const grade = context && gradeRecord(context.grade);
  const topic = grade && grade.topics.find((item) => String(item.id) === String(context.topic));
  const meta = topic && topic.sheets.find((item) => item.pdfId === source.pdfId);
  if (!meta) return source;
  // PDF geometry is shared, but a saved section retains the grade/topic in which
  // its questions were chosen. Never rewrite the cached original for a new scope.
  const scoped = { ...source, ...meta, grade: grade.grade, gradeLabel: grade.label,
    topic: topic.title, title: meta.title || source.title };
  scoped.questions = source.questions.map((question) => ({ ...question, source: scoped }));
  return scoped;
}

function questionsForKeys(keys, context = state) {
  const wanted = new Set(keys || []);
  const pdfs = [...new Set([...wanted].map((key) => key.split(':')[1]))];
  // Repeated legacy part IDs can denote more than one source region. Keep all
  // source records for printing while the selected ID itself remains unique.
  return pdfs.flatMap((pdfId) => {
    const original = sheets.get(pdfId);
    const source = original && sourceForContext(original, context);
    return source ? source.questions.filter((question) => wanted.has(exKey(pdfId, question.id))) : [];
  });
}

async function resolveChosen() {
  const allow = new Set(visibleSelectionKeys());
  const keys = [];
  for (const key of state.selected) {
    if (!allow.has(key)) continue;
    keys.push(key);
  }
  return questionsForKeys(keys);
}

// Noam, 4 Dec 2026: with many items the Word file takes a while, and one fixed line
// did not show whether it was still working. While the file is prepared, every
// [data-word-status] shows the current step, the time so far, a moving bar and, for
// figures, how many are ready. Only the title and the step are read out; the time
// and the bar are hidden from screen readers so they are not announced every second.
function wordFigureCount(questions) {
  // Same key as appendContent in teacher-word-export.js: one image per figure per question.
  return questions.reduce((sum, question) => sum + new Set([question, ...(question.items || [])]
    .filter((part) => part.figure).map((part) => part.figure.binding?.figureId || part.figure.url)).size, 0);
}
function wordElapsedLabel(seconds) {
  if (seconds < 2) return '';
  if (seconds < 60) return seconds + ' שניות';
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' דקות';
}
function paintWordProgress(el, { title, step, percent, seconds }) {
  if (!el.classList.contains('word-working')) {
    const parts = ['title', 'step', 'time', 'bar', 'hint'].map((name) => {
      const part = document.createElement('span'); part.className = 'word-progress-' + name; return part;
    });
    parts[2].setAttribute('aria-hidden', 'true');
    parts[3].setAttribute('aria-hidden', 'true');
    parts[3].append(document.createElement('span'));
    el.replaceChildren(...parts);
    el.classList.add('word-working');
  }
  const set = (name, text) => {
    const part = el.querySelector('.word-progress-' + name);
    if (part.textContent !== text) part.textContent = text;
  };
  set('title', title);
  set('step', step);
  set('time', wordElapsedLabel(seconds));
  set('hint', seconds >= 8 ? 'כשבוחרים הרבה סעיפים ההכנה לוקחת יותר זמן. הקובץ עדיין נבנה, אין צורך ללחוץ שוב.' : '');
  el.querySelector('.word-progress-bar > span').style.width = Math.round(Math.max(4, Math.min(100, percent))) + '%';
  el.hidden = false;
  el.setAttribute('role', 'status');
}

let wordPending = null;
let wordResult = null;
const WORD_TIMEOUT_MS = 90000;
const WORD_FILENAME = 'דף-עבודה-נועם-דורון.docx';

function wordOutputOptions() {
  return {
    showLevel: $('print-show-level')?.checked ?? true,
    includeAnswers: $('print-include-answers')?.checked ?? true,
  };
}

function wordSelectionKey() {
  return JSON.stringify([state.grade, state.topic, state.level, state.edition, state.blocks, state.selected,
    $('teacher-note').value.trim(), wordOutputOptions()]);
}

function paintWordResult(result) {
  document.querySelectorAll('[data-word-status]').forEach((el) => {
    el.classList.remove('word-working');
    el.textContent = result?.text || '';
    el.hidden = !result;
    el.setAttribute('role', result?.error ? 'alert' : 'status');
    if (result?.url) {
      const link = document.createElement('a');
      link.href = result.url;
      link.download = WORD_FILENAME;
      link.textContent = 'שמירת קובץ ה־Word';
      el.append(' ', link, '. ', result.details);
    } else if (result?.retry) {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'text-btn';
      retry.dataset.wordRetry = '';
      retry.textContent = 'נסו שוב';
      retry.addEventListener('click', downloadTeacherWord);
      el.append(' ', retry);
    }
  });
}

function clearWordResult() {
  if (wordResult?.url) URL.revokeObjectURL(wordResult.url);
  wordResult = null;
  paintWordResult(null);
}

function checkWordSelection() {
  const active = wordPending || wordResult;
  if (!active || active.key === wordSelectionKey()) return;
  if (wordPending) wordPending.controller.abort();
  clearWordResult();
}

async function waitForWordExport() {
  while (wordPending) await wordPending.done;
}

function clickWordSaveLink() {
  const links = [...document.querySelectorAll('[data-word-status] a[download]')];
  const visible = links.find((link) => link.getClientRects().length);
  (visible || links[0])?.click();
}

async function downloadTeacherWord() {
  if (wordPending) return wordPending.done;
  const key = wordSelectionKey();
  if (wordResult?.key === key && wordResult.url) {
    clickWordSaveLink();
    return;
  }
  clearWordResult();
  const job = { key, controller: new AbortController() };
  wordPending = job;
  job.done = prepareWordDownload(job);
  await job.done;
}

// Junior editions have verified print geometry but no editable transcription.
// Reuse the print renderer, preserving order, scoring, figures and optional
// answers, and never ask the text bank for a different worksheet.
async function buildPrintedWord(all, blocks, options, note, step, signal) {
  const { createPrintedTeacherDocx } = await import('./teacher-word-export.js?v=20261216-junior');
  const pages = [];
  await paintAllShort(document.createElement('div'), all, blocks, {
    ...options, deferBitmaps: true,
    waitForWord: () => signal.throwIfAborted(),
    async capturePage(canvas, number, count, answers) {
      signal.throwIfAborted();
      step(`מכינים עמוד ${number} מתוך ${count} כתמונה…`, 15 + 75 * number / count);
      const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      pages.push({ bytes: new Uint8Array(await png.arrayBuffer()), width: canvas.width, height: canvas.height, answers });
    },
  });
  step('בונים את קובץ ה־Word…', 92);
  const bytes = await createPrintedTeacherDocx(pages, { note, includeAnswers: options.includeAnswers, signal });
  return { printed: true, blob: new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) };
}

async function prepareWordDownload(job) {
  const { signal } = job.controller;
  const options = wordOutputOptions();
  const note = $('teacher-note').value.trim();
  const title = options.includeAnswers ? 'מכינים קובץ Word עם השאלות שנבחרו והתשובות לכל הסעיפים…' : 'מכינים קובץ Word לתלמיד עם השאלות שנבחרו, ללא תשובות…';
  const started = Date.now();
  let progress = { step: 'אוספים את השאלות שנבחרו…', percent: 6 };
  const paint = () => {
    if (signal.aborted) return;
    const seconds = Math.floor((Date.now() - started) / 1000);
    document.querySelectorAll('[data-word-status]').forEach((el) => paintWordProgress(el, { title, ...progress, seconds }));
  };
  const step = (text, percent) => { progress = { step: text, percent }; paint(); };
  const setBusy = (busy) => document.querySelectorAll('[data-word-download]').forEach((button) => {
    button.disabled = busy;
    if (busy) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
  });
  setBusy(true);
  paint();
  const ticker = window.setInterval(paint, 1000);
  const timeoutError = new Error('WORD_TIMEOUT');
  const deadline = window.setTimeout(() => job.controller.abort(timeoutError), WORD_TIMEOUT_MS);
  let onAbort;
  const stopped = new Promise((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
  });
  const build = async () => {
    const blocks = pageBlocks();
    const carried = blocks.flatMap((block) => orderPrintQuestions(block.questions));
    const current = orderPrintQuestions(await resolveChosen());
    const all = carried.concat(current);
    const seen = new Set();
    const selection = all.flatMap((question) => {
      const source = question.source, key = source.pdfId + ':' + question.q;
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ pdfId: source.pdfId, q: question.q, sourceSha256: source.sourceSha256 }];
    });
    if (!selection.length) return { text: 'בחרו לפחות שאלה אחת להורדה ל־Word.', error: true };
    if (selection.length > 100) return { text: 'אפשר להוריד עד 100 שאלות בקובץ Word אחד. פצלו את הבחירה לשני קבצים.', error: true };
    step(`אוספים את השאלות שנבחרו (${selection.length})…`, 12);
    if (all.some(question => question.source.juniorEdition)) {
      if (current.length) blocks.push({ kind: sectionKind(state.sectionKind), title: currentTopic()?.title, questions: current });
      return buildPrintedWord(all, blocks, options, note, step, signal);
    }
    const response = await fetch('/api/teacherWordQuestions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selection }), signal,
    });
    const result = await response.json();
    if (!response.ok) {
      if (result.error === 'WORD_CONTEXT_REQUIRED') {
        return { text: 'חלק מהשאלות מפנות לשאלות נוספות. כדי שהדף יהיה שלם, הוסיפו לבחירה: ' + result.required.map(q => `שאלה ${q.q} — ${q.topic}, ${q.levelLabel}`).join('; ') + '.', error: true };
      }
      if (result.error === 'WORD_CONTENT_UNAVAILABLE') {
        return { text: 'חלק מהשאלות שבחרתם עדיין אינן זמינות לעריכה ב־Word. אפשר להדפיס את הבחירה; קובץ חלקי לא נוצר.', error: true };
      }
      throw new Error('WORD_REQUEST');
    }
    const { createTeacherDocx, loadWordFigure } = await import('./teacher-word-export.js?v=20261216-junior');
    if (signal.aborted) throw signal.reason;
    const questions = result.questions.map((question) => {
      const meta = byPdf.get(String(question.id).split(':')[0]);
      return meta?.editionLabel ? { ...question, editionLabel: meta.editionLabel } : question;
    });
    const figureTotal = wordFigureCount(questions);
    let figuresReady = 0;
    const building = () => step('בונים את קובץ ה־Word…', 92);
    const figureStep = () => step(`מכינים את השרטוטים: ${Math.min(figuresReady, figureTotal)} מתוך ${figureTotal}`, 30 + 60 * figuresReady / figureTotal);
    const loadFigure = async (figure, figureSignal) => {
      const image = await loadWordFigure(figure, figureSignal);
      figuresReady += 1;
      if (figuresReady >= figureTotal) building(); else figureStep();
      return image;
    };
    if (figureTotal) figureStep(); else building();
    const bytes = await createTeacherDocx({ questions, title: worksheetTitle(all), note, ...options, signal }, loadFigure);
    return { blob: new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) };
  };
  try {
    const output = await Promise.race([build(), stopped]);
    if (signal.aborted || job.key !== wordSelectionKey()) return;
    if (output.blob) {
      wordResult = { key: job.key, url: URL.createObjectURL(output.blob),
        text: 'קובץ ה־Word מוכן. אם ההורדה לא התחילה, אפשר לשמור אותו כאן.',
        details: output.printed ? 'עמודי הדף נשמרו כתמונות. אי אפשר לערוך את הטקסט והנוסחאות שבתמונות.' : options.includeAnswers
          ? 'הטקסט והנוסחאות ניתנים לעריכה. התשובות בסוף הקובץ. עריכת שאלה ב־Word אינה מעדכנת את התשובה.'
          : 'הקובץ לתלמיד כולל את השאלות בלבד. הטקסט והנוסחאות ניתנים לעריכה.' };
    } else {
      wordResult = { key: job.key, ...output };
    }
    paintWordResult(wordResult);
    if (wordResult.url) {
      // Keep the real link usable even if an automatic click is blocked.
      try { clickWordSaveLink(); } catch { /* The teacher can still save the file. */ }
    }
  } catch (error) {
    const timedOut = signal.reason === timeoutError;
    if (job.key !== wordSelectionKey() || (signal.aborted && !timedOut)) return;
    console.warn('teacher-word-export', timedOut ? 'WORD_TIMEOUT' : 'WORD_BUILD_FAILED');
    wordResult = { key: job.key, retry: true, error: true, text: timedOut
      ? 'הכנת קובץ ה־Word ארכה יותר מ־90 שניות. הבחירה נשמרה. אפשר לנסות שוב או לפצל את הדף לשני קבצים.'
      : 'לא הצלחנו להכין את קובץ ה־Word. הבחירה נשמרה. אפשר לנסות שוב או לפצל את הדף לשני קבצים.' };
    paintWordResult(wordResult);
  } finally {
    window.clearInterval(ticker);
    window.clearTimeout(deadline);
    signal.removeEventListener('abort', onAbort);
    setBusy(false);
    wordPending = null;
  }
}

function paintTeacherReview(chosen, blocks, note, scenario, style) {
  const panel = $('wizard-review');
  const content = $('wizard-review-content');
  if (!panel || !content) return;
  // Use the exact scoped questions gathered for printing, including saved sections.
  const sections = (blocks || [{ kind: 'review', title: '', questions: chosen }]).map((block) => ({
    title: block.title,
    kindLabel: SECTION_KINDS[sectionKind(block.kind)].label,
    questions: orderPrintQuestions(block.questions.filter((question) => question && question.source)),
  }));
  const review = buildTeacherReview({ sections, scenario, style, note }, (source) => ({
    grade: source.gradeLabel || (gradeRecord(source.grade) || {}).label || '',
    topic: source.topic || source.title || '',
    level: levelPrintName(source.level, source.levelLabel),
  }));
  renderTeacherReview(content, review);
  panel.hidden = false;
}

async function updatePrint(waitForWord) {
  const generation = ++printGeneration;
  const options = {
    showLevel: $('print-show-level')?.checked ?? true,
    includeAnswers: $('print-include-answers')?.checked ?? true,
  };
  if (waitForWord) {
    options.waitForWord = async () => {
      await waitForWord();
      if (generation !== printGeneration) throw new Error('PRINT_SELECTION_CHANGED');
    };
  }
  if ($('wizard-print')) $('wizard-print').disabled = true;
  renderTeacherPageCount($('wizard-page-count'));
  let mode = printMode;
  const review = $('wizard-review');
  if (review) review.hidden = true;
  // Render off-screen and publish both surfaces only after every exercise and
  // answer has finished. Selection edits invalidate the generation meanwhile.
  const plan = document.createElement('div');
  const printArea = document.createElement('div');
  $('print-area').innerHTML = PRINT_UNPREPARED;
  const commit = (ready = true) => {
    if (generation !== printGeneration) return false;
    $('dialog-plan').replaceChildren(...plan.childNodes);
    $('print-area').replaceChildren(...printArea.childNodes);
    if (ready) {
      $('print-area').dataset.printGeneration = String(generation);
      $('print-area').dataset.printMode = mode;
      if ($('wizard-print')) $('wizard-print').disabled = false;
      renderTeacherPageCount($('wizard-page-count'), $('print-area'));
      for (const id of ['prepare-hint', 'dialog-plan', 'wizard-preview']) {
        const target = $(id);
        if (!target || target.getAttribute('role') !== 'alert') continue;
        target.removeAttribute('role');
        target.removeAttribute('tabindex');
        if (id === 'prepare-hint') target.textContent = 'דף מלא עם סימון, או דף מצומצם שנחתך מהמקור';
        else if (id === 'wizard-preview') copyCanvases($('print-area'), target);
      }
    }
    return true;
  };
  try {
    if (!available()) {
      plan.innerHTML = '<p>אין דף מקור להדפסה. בוחרים כיתה ונושא מהקטלוג.</p>';
      printArea.innerHTML = PRINT_UNPREPARED;
      commit(false);
      return false;
    }
    if (waitForWord) {
      await waitForWord();
      if (generation !== printGeneration) return false;
    }
    const carried = pageBlocks();
    const savedQuestions = carried.flatMap((block) => block.questions);
    const onPage = new Set(savedQuestions.map((question) => exKey(question.source.pdfId, question.id)));
    const current = (await resolveChosen()).filter((question) => !onPage.has(exKey(question.source.pdfId, question.id)));
    if (generation !== printGeneration) return false;
    const chosen = savedQuestions.concat(current);
    if (mode !== 'short' && chosen.some(q => q.source?.questionSupplements?.questions.some(item => Number(item.q) === Number(q.q)))) {
      mode = printMode = 'short';
      announce('הנתונים הנוספים מצורפים לשאלה בדף המצומצם.');
    }
    const blocks = carried.length || state.sectionKind === 'test'
      ? carried.concat(current.length ? [{ kind: sectionKind(state.sectionKind), title: currentTopic() ? currentTopic().title : '', questions: current }] : [])
      : null;
    if (!chosen.length) {
      plan.innerHTML = '<p>עדיין לא נבחרו שאלות מתוך הקטלוג.</p>';
      printArea.innerHTML = PRINT_UNPREPARED;
      commit(false);
      return false;
    }
    const note = $('teacher-note').value.trim();
    const cfg = SCENARIOS[state.scenario] || SCENARIOS.first;
    if (state.wizard === 'result') {
      paintTeacherReview(chosen, blocks, note, state.scenario === 'other' ? 'אחר' : cfg.label, STYLES[state.style].label);
    }
    if (mode === 'short') {
      await updateShortPrint(plan, printArea, chosen, note, cfg, blocks, options);
      return commit();
    }
    const answerOptions = { ...options, deferBitmaps: true };
    const answers = await answerMeasured(groupsOf(chosen), answerOptions);
    const head = `<p class="plan-notice">דף המקור המלא. מה שנבחר מסומן על העמוד${options.includeAnswers ? ', והתשובות הסופיות מצורפות בסוף' : ', ללא עמודי תשובות'}.</p>${metaHTML(chosen, cfg)}`;
    const sheetsHtml = markedHTML(chosen);
    const titles = chosen.map((question) => question.source && question.source.pdfUrl).filter((url, index, all) => url && all.indexOf(url) === index);
    const foot = `<p class="print-source">מקור: ${escapeHTML(titles.join(' · '))}</p><p class="plan-notes">${escapeHTML(STYLES[state.style].plan)}</p>${note ? `<div class="plan-notes"><strong>הוראות לתלמיד</strong><br>${escapeHTML(note)}</div>` : ''}`;
    const answerRoot = '<div class="marked-answers"></div>';
    plan.innerHTML = head + sheetsHtml + answerRoot + foot;
    printArea.innerHTML = sheetsHtml + answerRoot;
    await paintSheets(plan, false, options);
    await paintSheets(printArea, true, options);
    const printedAnswers = printArea.querySelector('.marked-answers');
    await paintPacked(printedAnswers, [], answers, worksheetTitle(chosen), answerOptions);
    copyCanvases(printedAnswers, plan.querySelector('.marked-answers'), true);
    await attachTeacherNote(printArea, note);
    return commit();
  } catch (error) {
    if (generation !== printGeneration) return false;
    $('print-area').innerHTML = PRINT_UNPREPARED;
    throw error;
  }
}

function reportPrintError(message) {
  if ($('wizard-print')) $('wizard-print').disabled = true;
  renderTeacherPageCount($('wizard-page-count'));
  const dialog = $('print-dialog');
  const target = dialog && dialog.open ? $('dialog-plan')
    : state.wizard === 'result' ? $('wizard-preview') : $('prepare-hint');
  if (!target) { announce(message); return; }
  target.setAttribute('role', 'alert');
  target.setAttribute('tabindex', '-1');
  target.textContent = message;
  target.focus();
}

async function prepare(mode, waitForWord) {
  if (rendering) return;
  const opener = mode === 'short' ? $('prepare-short') : $('prepare');
  if (!state.selected.length && !state.blocks.length) {
    announce('עדיין לא נבחרו שאלות.');
    return;
  }
  if (mode === 'marked' && pageNeedsSections()) {
    mode = 'short';
    announce('דף עם קטע ממבחן או עם כמה נושאים נבנה כדף מצומצם מהמקור.');
  }
  printMode = mode;
  rendering = true;
  $('prepare').disabled = true;
  if ($('prepare-short')) $('prepare-short').disabled = true;
  try {
    if (!(await updatePrint(waitForWord))) return;
    mode = printMode;
    const ready = mode === 'short'
      ? $('dialog-plan').querySelector('.crop-sheet canvas, .crop-sheet img[data-print-page]')
      : $('dialog-plan').querySelector('.source-stage canvas');
    if (!ready) {
      announce(mode === 'short' ? 'לא נוצר דף מצומצם. לא הוצגה רשימת קישורים במקום.' : 'לא נוצר סימון. לא הוצגה רשימת קישורים במקום.');
      return;
    }
    $('print-title').textContent = mode === 'short' ? 'דף מצומצם מהמקור' : 'דף המקור עם סימון';
    $('print-lead').textContent = mode === 'short'
      ? 'קטעים שנחתכו מדף המקור, עם ההוראה והנוסח המקוריים. התשובות הסופיות בסוף הדף.'
      : 'העמוד המלא, ומה שנבחר מסומן עליו. התשובות הסופיות מצורפות בסוף.';
    $('print').lastChild.textContent = mode === 'short' ? 'הדפסת הדף המצומצם' : 'הדפסת הדף המסומן';
    printOpener = opener;
    $('print-dialog').showModal();
  } catch (error) {
    const message = error && error.code === 'MISSING_ANSWERS'
      ? error.message
      : 'דף המקור לא נטען, ולכן אין הדפסה. אפשר לנסות שוב.';
    $('dialog-plan').innerHTML = `<p role="alert">${escapeHTML(message)}</p>`;
    $('print-area').innerHTML = PRINT_UNPREPARED;
    reportPrintError(message);
  } finally {
    rendering = false;
    $('prepare').disabled = false;
    if ($('prepare-short')) $('prepare-short').disabled = false;
  }
}

function applyScenario(value, options) {
  const quiet = options && options.quiet;
  const before = selectionKey();
  const scenarioChanged = state.scenario !== value;
  if (!quiet) snapshot();
  state.scenario = value;
  state.expanded = false;
  state.filter = 'all';
    if (value !== 'other') {
    if (state.pickMode !== 'manual') state.selected = assignWholeQuestions(state.lastQuestionCount || 5);
    else state.pickNote = '';
  } else {
    state.pickNote = '';
  }
  if (scenarioChanged || selectionKey() !== before) clearPreparedPrint();
  render();
  if (!quiet) announce(value === 'other' ? 'אפשר להוסיף הנחיות ולבחור מהקטלוג.' : 'הוצגו פריטים שכבר קיימים בקטלוג.');
  if (!quiet && value === 'other') $('teacher-note').focus();
}

async function loadExerciseSheet(pdfId) {
  if (sheets.has(pdfId)) return sheets.get(pdfId);
  const sheetUrl = new URL('./sheets/' + pdfId + '.json', import.meta.url);
  sheetUrl.searchParams.set('v', '20261104-word-export');
  const response = await fetch(sheetUrl);
  if (!response.ok) throw new Error('SHEET_' + pdfId);
  const source = await response.json();
  source.mode = source.mode || 'exercise';
  const meta = byPdf.get(pdfId);
  if (meta) {
    if (meta.editionId && (source.editionId !== meta.editionId || source.pdfId !== meta.pdfId
      || source.sourceSha256 !== meta.expectedSha256 || source.canonicalSourceSha256 !== meta.canonicalSourceSha256
      || source.grade !== meta.grade || source.topicId !== meta.topicId || source.level !== meta.level)) {
      throw new Error('SHEET_EDITION_BINDING_' + pdfId);
    }
    if (meta.editionLabel) source.editionLabel = meta.editionLabel;
    source.gradeLabel = meta.gradeLabel;
    source.topic = source.topic || meta.topic;
    source.levelLabel = source.levelLabel || meta.levelLabel;
    source.title = source.title || meta.title;
  }
  source.questions.forEach((question) => {
    // A junior entry represents one complete printed question. The checked
    // answer map records its actual subparts without splitting the crop.
    if (source.juniorEdition) question.wholeParts = source.answerMap.questions.find(item => item.q === question.q)?.parts;
    question.source = source;
    library.set(exKey(source.pdfId, question.id), question);
  });
  sheets.set(pdfId, source);
  if (source.pdfId === FACTORING_PDF) SOURCE = source;
  return source;
}

function indexCatalog() {
  byPdf.clear();
  CATALOG.grades.forEach((grade) => {
    grade.topics.forEach((topic) => {
      topic.sheets.forEach((sheet) => {
        byPdf.set(sheet.pdfId, {
          ...sheet,
          ...(topic.sheets.some((entry) => entry.editionId) && !sheet.editionId ? { editionLabel: 'דפים קודמים' } : {}),
          grade: grade.grade,
          gradeLabel: grade.label,
          band: grade.band,
          topicId: topic.id,
          topic: topic.title,
        });
      });
    });
  });
}

async function loadCurrentTopic() {
  const token = ++loadToken;
  const topic = currentTopic();
  if (!topic) return;
  const run = (async () => {
    await Promise.all(topic.sheets.map(async (sheet) => {
      const source = await loadExerciseSheet(sheet.pdfId);
      await loadQuestionPreviewManifest(source).catch(() => null);
    }));
    if (token !== loadToken) return;
    if (sheets.has(FACTORING_PDF)) {
      const known = new Set(sheets.get(FACTORING_PDF).questions.map((question) => question.id));
      Object.values(SCENARIOS).forEach((cfg) => {
        [...cfg.selected, ...cfg.essential, ...cfg.deepen, cfg.suggestion].forEach((id) => {
          if (!known.has(id)) throw new Error('MISSING_' + id);
        });
      });
    }
  })();
  topicLoadPromise = run;
  await run;
}

const WIZARD_ORDER = ['setup', 'purpose', 'pick', 'result'];

function applyWizard() {
  if (!$('wizard-bar')) return;
  const step = WIZARD_ORDER.includes(state.wizard) ? state.wizard : 'setup';
  const stepChanged = document.body.dataset.wizard !== step;
  if (stepChanged) {
    topicSearch?.close();
    if (document.body.dataset.wizard === 'result') clearPreparedPrint();
  }
  state.wizard = step;
  document.body.dataset.wizard = step;
  document.querySelectorAll('[data-wiz]').forEach((el) => {
    el.classList.toggle('wiz-off', el.dataset.wiz !== step);
  });
  const levelChoice = $('teacher-level-choice');
  const levelHome = $('wizard-level-home');
  if (levelChoice && levelHome) {
    if (levelChoice.parentElement !== levelHome) levelHome.appendChild(levelChoice);
    levelChoice.classList.toggle('wiz-off', step !== 'setup');
  }
  const levelSummary = $('pick-level-summary');
  if (levelSummary) levelSummary.textContent = 'הרמה שנבחרה: ' + levelPrintName(state.level, state.level === 'all' ? 'כל הרמות' : '');
  const setup = $('setup-panel');
  if (setup) setup.classList.toggle('wiz-off', step === 'pick' || step === 'result');
  const labels = {
    setup: 'הגדרות התרגול',
    purpose: 'מטרת התרגול',
    pick: 'בחירת שאלות',
    result: 'תצוגה והדפסה',
  };
  $('wizard-label').textContent = labels[step];
  const progress = $('wizard-progress');
  if (progress) progress.textContent = `שלב ${WIZARD_ORDER.indexOf(step) + 1} מתוך ${WIZARD_ORDER.length}`;
  $('wizard-back').hidden = WIZARD_ORDER.indexOf(step) <= 0;
  $('wizard-next').hidden = step === 'result';
  $('wizard-next').textContent = step === 'pick' ? 'אל הדף' : 'המשך';
  const selectedKeys = allSelectedKeys();
  const selectedQuestionCount = blockQuestionCount(selectedKeys);
  const selectedPartCount = selectedKeys.reduce((sum, key) => sum + (library.get(key)?.wholeParts?.length || 1), 0);
  $('wizard-next').disabled = wizardNavigating || (step === 'pick' && (!selectedKeys.length || aiPickPending > 0));
  const nextCta = $('wizard-next-cta');
  if (nextCta && nextCta.classList) nextCta.classList.toggle('cta-on', step === 'pick' && !$('wizard-next').hidden && !$('wizard-next').disabled);
  const selectionSummary = $('wizard-selection-summary');
  if (selectionSummary) selectionSummary.textContent = selectedKeys.length
    ? `${selectedQuestionCount === 1 ? 'שאלה אחת' : selectedQuestionCount + ' שאלות'} · ${selectedPartCount === 1 ? 'סעיף אחד' : selectedPartCount + ' סעיפים'}`
    : 'עדיין לא נבחרו שאלות';
  const anchor = $('wizard-bar');
  if (stepChanged && anchor && anchor.scrollIntoView) anchor.scrollIntoView({ block: 'start', inline: 'nearest' });
  if (stepChanged) {
    const label = $('wizard-label');
    label.setAttribute('tabindex', '-1');
    label.focus({ preventScroll: true });
  }
}

function copyCanvases(from, to, withCaptions = false) {
  to.replaceChildren();
  from.querySelectorAll('canvas, img[data-print-page]').forEach((surface) => {
    const original = surface.closest('.crop-sheet');
    const figure = original ? original.cloneNode(false) : document.createElement('figure');
    figure.className = 'crop-sheet';
    if (surface.tagName.toLowerCase() === 'img') {
      figure.appendChild(surface.cloneNode(false));
    } else {
      const copy = document.createElement('canvas');
      const scale = Math.min(1, 720 / (surface.width || 1));
      copy.width = Math.round(surface.width * scale);
      copy.height = Math.round(surface.height * scale);
      copy.getContext('2d').drawImage(surface, 0, 0, copy.width, copy.height);
      figure.appendChild(copy);
    }
    const caption = withCaptions && original?.querySelector('figcaption');
    if (caption) figure.appendChild(caption.cloneNode(true));
    to.appendChild(figure);
  });
}

async function showWizardResult() {
  const preview = $('wizard-preview');
  if (!preview) return;
  if (!state.selected.length && !state.blocks.length) {
    announce('עדיין לא נבחרו שאלות.');
    state.wizard = 'pick';
    applyWizard();
    return;
  }
  preview.textContent = wordPending ? 'תצוגת ההדפסה תיפתח בתום הכנת קובץ ה־Word.' : 'מכינים את הדף…';
  printMode = 'short';
  try {
    if (!(await updatePrint(waitForWordExport))) return;
    copyCanvases($('print-area'), preview);
    // Keep the current step heading in view; rendering must not move the reader.
  } catch (error) {
    preview.textContent = error && error.code === 'MISSING_ANSWERS'
      ? error.message
      : 'דף המקור לא נטען, ולכן אין הדפסה. אפשר לנסות שוב.';
  }
}

async function printTeacherPage() {
  if (printRequested) return;
  printRequested = true;
  try {
    if (wordPending) {
      // The native print dialog can pause JavaScript, including the Word deadline.
      const generation = printGeneration;
      announce('חלון ההדפסה ייפתח בסיום הכנת קובץ ה־Word.');
      await waitForWordExport();
      if (generation !== printGeneration) return;
    }
    const area = $('print-area');
    const ready = area.dataset.printGeneration === String(printGeneration) && area.dataset.printMode === printMode
      && area.querySelector('canvas, img[data-print-page]');
    if (!ready && !(await updatePrint(waitForWordExport))) return;
    window.print();
  } catch (error) {
    clearPreparedPrint(state.wizard === 'result');
    reportPrintError(error.code === 'MISSING_ANSWERS' ? error.message : 'לא הצלחנו לפתוח את ההדפסה. אפשר לנסות שוב.');
  } finally {
    printRequested = false;
  }
}

function bind() {
  document.querySelectorAll('[data-ai-pick]').forEach((btn) => {
    btn.addEventListener('click', () => { void pickWithAi(Number(btn.dataset.aiPick)); });
  });
  $('questions').addEventListener('click', (event) => {
    const zoom = event.target.closest('[data-preview-zoom]');
    if (zoom) {
      const preview = zoom.closest('[data-preview-key]');
      setQuestionPreviewZoom(preview, zoom, !preview.classList.contains('is-zoomed'));
      return;
    }
    const retry = event.target.closest('[data-preview-retry]');
    if (retry) {
      const group = currentQuestions().find((item) => item.key === retry.dataset.previewRetry);
      const preview = retry.closest('[data-preview-key]');
      if (group && preview) queueQuestionPreview(group, preview);
    }
  });
  $('questions').addEventListener('change', (event) => {
    const box = event.target;
    if (box.matches('[data-whole-question]')) toggleWholeQuestion(box.dataset.wholeQuestion, box.checked);
  });
  document.querySelectorAll('[name=scenario]').forEach((el) => el.addEventListener('change', () => {
    if (el.checked) applyScenario(el.value);
  }));
  document.querySelectorAll('[name=style]').forEach((el) => el.addEventListener('change', () => {
    if (!el.checked) return;
    state.style = el.value;
    clearPreparedPrint();
    render();
  }));
  document.querySelectorAll('[name=level]').forEach((el) => el.addEventListener('change', () => {
    if (!el.checked) return;
    const previousLevel = state.level;
    state.level = el.value;
    state.expanded = false;
    let next = keepVisible(state.selected, visibleSelectionKeys());
    if (next.length < state.selected.length && !confirmTeacherReplacement('שינוי הרמה יסיר מהבחירה שאלות שאינן ברמה החדשה. להמשיך?')) {
      state.level = previousLevel;
      document.querySelectorAll('[name=level]').forEach((input) => { input.checked = input.value === previousLevel; });
      return;
    }
    setTeacherScopeGrade(state.grade);
    if (!next.length && state.scenario !== 'other') {
      if (state.pickMode !== 'manual') next = assignWholeQuestions(state.lastQuestionCount || 5);
    } else {
      next = expandToWholeQuestionKeys(currentExercises(), next);
    }
    if (next.join('\n') !== selectionKey()) {
      snapshot();
      state.selected = next;
      state.aiPickReasons = {};
    }
    clearPreparedPrint();
    render();
  }));
  if ($('edition')) $('edition').addEventListener('change', () => {
    const previousEdition = state.edition;
    state.edition = $('edition').value;
    const next = keepVisible(state.selected, visibleSelectionKeys());
    if (next.length < state.selected.length && !confirmTeacherReplacement('שינוי המהדורה יסיר מהבחירה שאלות שאינן במהדורה החדשה. להמשיך?')) {
      state.edition = previousEdition;
      $('edition').value = previousEdition;
      return;
    }
    setTeacherScopeGrade(state.grade);
    if (next.join('\n') !== selectionKey()) snapshot();
    state.selected = next;
    state.expanded = false;
    state.aiPickReasons = {};
    state.pickNote = '';
    clearPreparedPrint();
    render();
  });
  $('grade').addEventListener('change', async () => {
    await changeTeacherScope($('grade').value, '');
  });
  $('topic').addEventListener('change', async () => {
    await changeTeacherScope(state.grade, $('topic').value);
  });
  $('filter-all').addEventListener('click', () => { state.filter = 'all'; $('filter-all').setAttribute('aria-pressed', 'true'); $('filter-selected').setAttribute('aria-pressed', 'false'); render(); });
  $('filter-selected').addEventListener('click', () => { state.filter = 'selected'; $('filter-selected').setAttribute('aria-pressed', 'true'); $('filter-all').setAttribute('aria-pressed', 'false'); render(); });
  document.querySelectorAll('[data-pick-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pickMode = btn.dataset.pickMode === 'manual' ? 'manual' : 'ai';
      if (state.pickMode === 'manual') state.pickNote = '';
      render();
    });
  });
  document.querySelectorAll('[data-section-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sectionKind = sectionKind(btn.dataset.sectionKind);
      clearPreparedPrint();
      render();
    });
  });
  if ($('page-blocks')) $('page-blocks').addEventListener('click', (event) => {
    const remove = event.target.closest('[data-block-remove]');
    const btn = event.target.closest('[data-block-kind]');
    const row = (remove || btn) && (remove || btn).closest('[data-page-block]');
    if (!row) return;
    const index = Number(row.dataset.pageBlock);
    const block = state.blocks[index];
    if (!block) return;
    if (remove) {
      state.blocks.splice(index, 1);
      clearPreparedPrint();
      render();
      const next = $('page-blocks').querySelector('[data-page-block="' + Math.min(index, state.blocks.length - 1) + '"] [data-block-remove]') || $('section-kind-review');
      if (next) next.focus({ preventScroll: true });
      announce('הנושא הוסר מהדף.');
      return;
    }
    block.kind = sectionKind(btn.dataset.blockKind);
    clearPreparedPrint();
    render();
  });
  if ($('add-topic')) $('add-topic').addEventListener('click', () => addAnotherTopic());
  document.querySelectorAll('[data-question-count]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pickMode = 'ai';
      pickQuestionCount(Number(btn.dataset.questionCount));
    });
  });
  $('show-more').addEventListener('click', () => { state.expanded = true; render(); });
  $('undo').addEventListener('click', () => {
    const previous = history.pop();
    if (!previous) return;
    state.aiPickReasons = {};
    const before = selectionKey();
    const saved = carriedKeys();
    state.selected = expandToWholeQuestionKeys(currentExercises(), keepVisible(previous, visibleSelectionKeys())).filter((key) => !saved.has(key));
    state.pickNote = '';
    if (selectionKey() !== before) clearPreparedPrint();
    render();
  });
  if ($('add-suggestion')) $('add-suggestion').addEventListener('click', () => {
    announce('בוחרים שאלה שלמה, לא סעיף בודד.');
  });
  $('return-demo').addEventListener('click', async () => {
    await changeTeacherScope('9', '2');
  });
  $('teacher-note').addEventListener('input', () => clearPreparedPrint());
  ['print-show-level', 'print-include-answers'].forEach((id) => $(id)?.addEventListener('change', async () => {
    clearPreparedPrint();
    if (state.wizard === 'result') await showWizardResult();
  }));
  $('prepare').addEventListener('click', () => prepare('marked', waitForWordExport));
  $('prepare-short').addEventListener('click', () => prepare('short', waitForWordExport));
  document.querySelectorAll('[data-word-download]').forEach((button) => button.addEventListener('click', () => { void downloadTeacherWord(); }));
  document.querySelectorAll('[data-review-edit]').forEach((button) => button.addEventListener('click', () => {
    const step = button.dataset.reviewEdit;
    if (!['setup', 'purpose', 'pick'].includes(step)) return;
    state.wizard = step;
    applyWizard();
  }));
  if ($('wizard-next')) $('wizard-next').addEventListener('click', async () => {
    if (wizardNavigating || (state.wizard === 'pick' && (!allSelectedKeys().length || aiPickPending > 0))) return;
    wizardNavigating = true;
    $('wizard-next').disabled = true;
    if ($('wizard-next-cta') && $('wizard-next-cta').classList) $('wizard-next-cta').classList.remove('cta-on');
    try {
      if (state.wizard === 'setup') setTeacherScopeGrade(state.grade);
      const index = WIZARD_ORDER.indexOf(state.wizard || 'setup');
      state.wizard = WIZARD_ORDER[Math.min(WIZARD_ORDER.length - 1, index + 1)];
      if (state.wizard === 'pick') {
        if (topicLoadPromise) await topicLoadPromise;
        if (!state.selected.length && state.scenario !== 'other') {
          applyScenario(state.scenario, { quiet: true });
          return;
        }
        render();
      }
      applyWizard();
      if (state.wizard === 'result') await showWizardResult();
    } finally {
      wizardNavigating = false;
      applyWizard();
    }
  });
  if ($('wizard-back')) $('wizard-back').addEventListener('click', () => {
    const index = WIZARD_ORDER.indexOf(state.wizard || 'setup');
    state.wizard = WIZARD_ORDER[Math.max(0, index - 1)];
    applyWizard();
  });
  if ($('wizard-print')) $('wizard-print').addEventListener('click', () => printTeacherPage());
  $('print-dialog').addEventListener('close', () => {
    const opener = printOpener;
    if (!opener) return;
    window.setTimeout(() => opener.focus(), 0);
  });
  ['close-dialog', 'back-edit'].forEach((id) => $(id).addEventListener('click', () => $('print-dialog').close()));
  $('print').addEventListener('click', () => printTeacherPage());
  document.addEventListener('noam-teacher-option', (event) => {
    if (!teacherAiAllowed()) return;
    const goal = event.detail && event.detail.goal;
    const input = document.querySelector('input[name="scenario"][value="' + goal + '"]');
    if (!input) return;
    input.checked = true;
    applyScenario(goal);
  });
  document.addEventListener('noam-teacher-prefill', (event) => {
    if (appState !== 'ready' || !teacherAiAllowed()) return;
    const detail = event.detail || {};
    const prefill = detail.exerciseIds ? detail : wizardPrefillFromSearch(detail.href || '');
    const grade = prefill && gradeRecord(prefill.grade);
    if (!grade || !['7', '8', '9'].includes(String(grade.grade)) || !grade.topics.some((topic) => String(topic.id) === String(prefill.topic))
      || (prefill.exerciseIds && (!Array.isArray(prefill.exerciseIds) || prefill.exerciseIds.some((id) => typeof id !== 'string')))) return;
    if (!confirmTeacherReplacement('הבחירה שהתקבלה תחליף את השאלות והמקטעים בדף. להמשיך?', true)) return;
    const apply = async () => {
      setTeacherAppState('loading');
      try {
        await applyWizardPrefill(prefill);
        setTeacherAppState('ready');
        const label = $('wizard-label');
        if (label) label.focus({ preventScroll: true });
      } catch (error) {
        retryTeacherLoad = apply;
        setTeacherAppState('error', 'הבחירה לא נטענה. לחצו על ניסיון נוסף.');
      }
    };
    state.blocks = [];
    state.selected = [];
    history = [];
    clearPreparedPrint();
    void apply();
  });
}

function applyWizardPrefill(prefill) {
  if (!prefill || !prefill.grade || !prefill.topic) return;
  state.aiPickReasons = {};
  state.grade = String(prefill.grade);
  setTeacherScopeGrade(state.grade);
  state.topic = String(prefill.topic);
  state.level = prefill.level || 'a';
  state.edition = prefill.edition || 'all';
  state.scenario = 'other';
  state.expanded = true;
  fillGrades();
  fillTopics();
  return loadCurrentTopic().then(() => {
    const allow = new Set(visibleSelectionKeys());
    const ids = (prefill.exerciseIds || []).flatMap((id) => id.startsWith('sheet:')
      ? currentExercises().filter((question) => question.source.pdfId === id.slice(6)).map((question) => exKey(question.source.pdfId, question.id))
      : [id]);
    const saved = carriedKeys();
    state.selected = expandToWholeQuestionKeys(currentExercises(), ids.filter((id) => allow.has(id))).filter((key) => !saved.has(key));
    state.pickNote = '';
    const aiNote = $('teacher-ai-note');
    if (aiNote && prefill.minutes && !aiNote.value) aiNote.value = 'אורך שיעור: ' + prefill.minutes + ' דקות';
    render();
    state.wizard = 'pick';
    applyWizard();
    announce(teacherAiAllowed() && prefill.exerciseIds && prefill.exerciseIds.length ? 'הבחירה מנועם AI נטענה לאשף.' : 'הכיתה, הנושא והרמה נטענו לאשף.');
    const picked = document.querySelector('#questions input:checked');
    const card = picked && picked.closest('.q-card');
    if (card && typeof card.scrollIntoView === 'function') {
      card.scrollIntoView({ block: 'start', inline: 'nearest' });
    }
  });
}

async function start() {
  retryTeacherLoad = start;
  setTeacherAppState('loading');
  if (!appBound) {
    installSuggest();
    bind();
    const retry = $('teacher-load-retry');
    if (retry) retry.addEventListener('click', async () => {
      if (!retryTeacherLoad || appState === 'loading') return;
      await retryTeacherLoad();
      if (appState === 'ready') {
        const label = $('wizard-label');
        if (label) { label.setAttribute('tabindex', '-1'); label.focus(); }
      }
    });
    appBound = true;
  }
  try {
    const response = await fetch(CATALOG_URL);
    if (!response.ok) throw new Error('CATALOG');
    CATALOG = await response.json();
    indexCatalog();
    const params = new URLSearchParams(location.search);
    const grades = [...params.getAll('grade'), ...params.getAll('g')];
    const linkedGrade = grades.length && grades.every(value => value === grades[0]) && gradeRecord(grades[0])
      ? grades[0] : '';
    const prefill = linkedGrade ? wizardPrefillFromSearch(location.search) : null;
    if (prefill && gradeRecord(prefill.grade)?.topics.some(topic => String(topic.id) === String(prefill.topic))) {
      await applyWizardPrefill(prefill);
    } else {
      if (linkedGrade) {
        state.grade = linkedGrade;
        state.topic = '';
        setTeacherScopeGrade(linkedGrade);
      }
      fillGrades();
      fillTopics();
      await loadCurrentTopic();
      applyScenario(state.scenario, { quiet: true });
    }
    startupComplete = true;
    setTeacherAppState('ready');
  } catch (error) {
    setTeacherAppState('error', 'רשימת דפי העבודה לא נטענה. לחצו על ניסיון נוסף; אין צורך לרענן את הדף.');
  }
}

start().catch(() => {
  setTeacherAppState('error', 'רשימת דפי העבודה לא נטענה. לחצו על ניסיון נוסף.');
});

// Optional enhancement: a failed search download leaves the native topic list usable.
void import('./teacher-topic-search.js?v=20261102-topic-search').then(({ enhanceTopicSelect }) => {
  topicSearch = enhanceTopicSelect($('topic'), {
    onChoose: (topic) => changeTeacherScope(state.grade, topic),
  });
}).catch(() => {});
