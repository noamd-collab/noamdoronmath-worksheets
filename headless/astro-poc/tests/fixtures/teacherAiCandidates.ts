type Sheet = { pdfId: string; level: string; questions: string[]; editionId?: string };
export type Candidate = { id: string; label: string; key: string; questionKey: string; family: string; text: string };

// The browser submits one anchor per whole question. Question numbers repeat
// across PDFs, even within a single topic and level.
export function candidatesFor(rows: Sheet[]): Candidate[] {
  return rows.flatMap(({ level, pdfId, editionId, questions }) => {
    const seen = new Set<number>();
    const prefix = level === 'one' ? '' : editionId ? `${level}:${pdfId}:` : `${level}:`;
    return questions.flatMap(label => {
      const number = parseInt(label, 10);
      if (seen.has(number)) return [];
      seen.add(number);
      return [{ id: prefix + label, label, key: `ex:${pdfId}:${label}`, questionKey: `${pdfId}:${number}`,
        family: level === 'c2' ? 'c' : level, text: `שאלה ${label}` }];
    });
  });
}

// Earlier topics could have a second excellence sheet (c2) or a single
// unlevelled sheet (one). Test those protocols without any withdrawn PDF.
export function legacyTeacherRows(topicId = '43', levels = ['a', 'b', 'c', 'c2']) {
  return levels.map((level, i) => ({
    grade: 8, topicId, band: 'middle', mode: 'exercise', level, pdfId: String(i + 1).repeat(32),
    questions: Array.from({ length: 20 }, (_, q) => [...'אבגד'].map(part => String(q + 1) + part)).flat(),
  }));
}
