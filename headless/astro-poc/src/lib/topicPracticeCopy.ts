import changes from '../data/topic-practice-copy.json';
import { isolateMathRuns } from './mathDirection';
import type { TopicPageContent } from './topicPages';

const corrections: Readonly<Record<string, readonly string[][]>> = changes;

// The captures also serve as historical edition fixtures. Apply reviewed
// sentences only to teaching text, before the edition-specific presentation.
// Never rewrite a link, an anchor, a CTA, or a catalog/worksheet identifier.
export function presentPracticeCopy(page: TopicPageContent): TopicPageContent {
  const pairs = corrections[page.slug];
  if (!pairs) return page;
  const copy = structuredClone(page);
  const replace = (text: string) =>
    pairs.reduce((value, [from, to]) => value.replaceAll(from, to), text);
  // The loader has already applied bidi isolates to FAQ text, unlike body text.
  const faqText = (text: string) => {
    const plain = text.replace(/[\u2066-\u2069]/gu, '');
    const revised = replace(plain);
    return revised === plain ? text : isolateMathRuns(revised);
  };
  copy.intro = replace(copy.intro);
  for (const section of copy.sections) {
    if (section.heading) section.heading = replace(section.heading);
    for (const block of section.blocks) {
      if (block.type === 'paragraph' && block.text) block.text = replace(block.text);
    }
  }
  for (const block of copy.bodyFlow ?? []) {
    if (block.type === 'paragraph' || block.type === 'heading') block.text = replace(block.text);
  }
  for (const item of [...copy.faq, ...copy.faqGroups.flatMap(group => group.items)]) {
    item.question = faqText(item.question);
    item.answer = faqText(item.answer);
  }
  const graph = copy.jsonLd['@graph'];
  if (Array.isArray(graph)) for (const node of graph) {
    if (node['@type'] !== 'FAQPage' || !Array.isArray(node.mainEntity)) continue;
    for (const question of node.mainEntity) {
      if (typeof question.name === 'string') question.name = faqText(question.name);
      const answer = question.acceptedAnswer;
      if (typeof answer?.text === 'string') answer.text = faqText(answer.text);
    }
  }
  return copy;
}
