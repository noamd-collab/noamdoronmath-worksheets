import wording from '../data/topic-wording-5787.json';
import { isolateMathRuns } from './mathDirection';
import type { TopicPageContent } from './topicPages';

interface TopicWording {
  phrase: string;
  heading?: string;
  reduced?: boolean;
  summary?: string;
}

const topics: Readonly<Record<string, TopicWording>> = wording.topics;
const grades = 'אבגדהוזחט';

// Keep the captured content, editions, IDs and links intact. Resolve by route:
// two independent pages can have the same catalog ID and curriculum phrase.
export function presentTopicWording(page: TopicPageContent): TopicPageContent {
  const row = topics[page.slug];
  if (!row) return page;

  const subject = row.heading ?? row.phrase;
  const grade = 'לכיתה ' + grades[page.grade - 1] + '׳' + (row.reduced ? ' מצומצמת' : '');
  const [main, ...detail] = subject.split(' — ');
  const heading = [main + ' ' + grade, ...detail].join(' — ');
  const title = heading.length <= 49 ? heading + ' | דפי עבודה' : heading;
  const h1 = isolateMathRuns(heading);
  const description = topicDescription(page, row, heading);
  const graph = page.jsonLd['@graph'];
  const jsonLd = Array.isArray(graph) ? {
    ...page.jsonLd,
    '@graph': graph.map(node => {
      if (node['@type'] === 'WebPage') return { ...node, name: title, description };
      if (node['@type'] === 'LearningResource') return { ...node, name: heading, description };
      return node;
    }),
  } : page.jsonLd;

  return { ...page, title, h1, description, jsonLd };
}

function topicDescription(page: TopicPageContent, row: TopicWording, heading: string): string {
  const lead = heading + '. ';
  if (row.summary) return lead + row.summary;
  // Hebrew prefixes are part of the word. באחוזים is not the label אחוזים.
  const literal = row.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wholePhrase = new RegExp('(?<![\\p{L}\\p{N}])' + literal + '(?![\\p{L}\\p{N}])', 'u');
  if (wholePhrase.test(page.description)) return page.description;
  // Use the live edition's explanation, stopping on a sentence boundary.
  const first = page.intro.match(/^.+?[.!?](?=\s|$)/u)?.[0];
  if (first && !/[⟨¦⟩]/u.test(first) && lead.length + first.length <= 165) return lead + first;
  return lead + 'דפי עבודה במתמטיקה לתרגול בכיתה ולחזרה עצמאית.';
}
