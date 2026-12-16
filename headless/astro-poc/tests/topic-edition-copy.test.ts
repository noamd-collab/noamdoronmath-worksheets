import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { extractJsonLdFaq, loadAllTopicPages, synthesizeBodyFlow } from '../src/lib/topicPages';
import { topicPageCtaTopicIds, topicPageCtaWalk } from '../src/lib/topicPageCtas';
import {
  UNCHANGED_COPY,
  presentEditionCopy,
  presentFaqCopy,
  presentTopicEditionCopy,
  topicEditionCopyFlags,
} from '../src/lib/topicEditionCopy';

const none = { olderSheetsListed: false, hintsListed: false, pdfHintsListed: false };
const hints = { olderSheetsListed: false, hintsListed: true, pdfHintsListed: true };
const OLDER = /דפים (?:הקיימים|הקודמים)|בדפים האחרים בעמוד|מהדור(?:ה|ות) הקודמ(?:ת|ות)|PDF הנוספ(?:ים|ת)/;

test('copy that points at the old sheets is rewritten only when the page no longer lists them', () => {
  const intro = 'לומדים לזהות את הציר האופקי והציר האנכי. לצד הדפים הקיימים נוספו קובצי PDF למערכת צירים ברביע הראשון, ברמות א׳, ב׳ ומצוינות. בדפים שנפתחים עם רמזי אפשר לקבל רמזים; קובצי ה־PDF הנוספים מיועדים להורדה ולהדפסה.';
  assert.equal(presentEditionCopy(intro, UNCHANGED_COPY), intro);
  assert.equal(
    presentEditionCopy(intro, none),
    'לומדים לזהות את הציר האופקי והציר האנכי. בעמוד הזה יש קובצי PDF למערכת צירים ברביע הראשון, ברמות א׳, ב׳ ומצוינות. קובצי ה־PDF מיועדים להורדה ולהדפסה.',
  );
  assert.equal(
    presentEditionCopy(intro, hints),
    'לומדים לזהות את הציר האופקי והציר האנכי. בעמוד הזה יש קובצי PDF למערכת צירים ברביע הראשון, ברמות א׳, ב׳ ומצוינות. בדפים שנפתחים עם רמזי אפשר לקבל רמזים; קובצי ה־PDF מיועדים להורדה ולהדפסה.',
  );
  // Text without such a sentence is untouched, decimals included.
  assert.equal(presentEditionCopy('שטח של 2.5 סמ״ר. רמזים בהמשך.', none), 'שטח של 2.5 סמ״ר. רמזים בהמשך.');
  const faq = {
    question: 'האם בקובצי ה־PDF הנוספים יש רמזים?',
    answer: 'לא. קובצי ה־PDF הנוספים מיועדים להורדה ולהדפסה, ויש בהם שאלות ותשובות סופיות. בדפים הקודמים שנפתחים עם רמזי אפשר לקבל רמזים.',
  };
  assert.deepEqual(presentFaqCopy(faq, none), {
    question: 'האם בקובצי ה־PDF יש רמזים?',
    answer: 'לא. קובצי ה־PDF מיועדים להורדה ולהדפסה, ויש בהם שאלות ותשובות סופיות.',
  });
  assert.match(presentFaqCopy(faq, hints)!.answer, /כפתור רמזי/);
});

test('rendered junior-high topic copy matches what each page lists, and its FAQ schema matches the visible FAQ', () => {
  const catalog = loadCatalog();
  let rewritten = 0;
  for (const page of loadAllTopicPages()) {
    const walk = topicPageCtaWalk(page, synthesizeBodyFlow(page));
    const flags = topicEditionCopyFlags(catalog, page.grade, [walk.topicId, ...topicPageCtaTopicIds(page, walk)]);
    const shown = presentTopicEditionCopy(page, flags);
    if (page.grade < 7 || page.grade > 9 || flags.olderSheetsListed) {
      assert.equal(shown, page, page.slug);
      continue;
    }
    if (shown !== page) rewritten++;
    const visible = [
      shown.intro,
      ...synthesizeBodyFlow(shown).map((item) => (item.type === 'paragraph' ? item.text : '')),
      ...shown.faqGroups.flatMap((group) => group.items.flatMap((item) => [item.question, item.answer])),
    ].join('\n');
    assert.doesNotMatch(visible, OLDER, page.slug);
    if (!flags.hintsListed) assert.doesNotMatch(visible, /רמזי(?![\u05D0-\u05EA])/, page.slug);
    // The FAQ schema says what the visible FAQ says.
    assert.doesNotMatch(JSON.stringify(extractJsonLdFaq(shown.jsonLd)), OLDER, page.slug);
  }
  assert.ok(rewritten > 0);
});

