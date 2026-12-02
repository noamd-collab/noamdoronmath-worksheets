"""Build exact student section sources for print-only editions without native exports.

The catalog authenticates the original student index/question source, PDF and freeze.
Use the renderer’s numbered question and Hebrew part glyphs from the actual PDF.
The answer appendix is cut off at its own printed heading before any geometry is read.
"""
from argparse import ArgumentParser
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

import pymupdf
from printed_section_figure import printed_visual


REPO = Path(__file__).resolve().parents[2]
ASTRO = REPO / 'headless/astro-poc'
QUESTION = re.compile(r'\((\d+)\)')
PRINTED_PART = re.compile(r'\.([א-ת])')
HEBREW_ITEM = re.compile(r'(\d+)([א-ת])')
PREFIXED_ITEM = re.compile(r'(?:(G[789]-T\d+)/([abc])/)?q(\d+)([a-z])')
LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת'


def require(value, message):
    if not value:
        raise ValueError(message)


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def encode(value):
    return (json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n').encode()


def student_questions(source):
    if 'prompt' in source[0]:
        groups = {}
        for record in source:
            q, part = HEBREW_ITEM.fullmatch(record['id']).groups()
            question = groups.setdefault(int(q), {'stem': record['stem'], 'items': [], 'visual': True})
            require(question['stem'] == record['stem'], 'Inconsistent stem across frozen records')
            question['items'].append((record['id'], part, record['prompt'], record['page']))
        return groups
    groups = {}
    for record in source:
        number = record.get('number', record.get('n'))
        stem = record['stem']
        if table := record.get('table'):
            rows = [table['head'], *table['rows']]
            require(all(len(r) == len(rows[0]) for r in rows), 'Incomplete table rows')
            stem += '\n' + '\n'.join(' | '.join(row) for row in rows)
        items = []
        for item in record['items']:
            original_id, text = (item['id'], item['text']) if isinstance(item, dict) else (None, item)
            require(isinstance(text, str) and text.strip(), 'Missing student item')
            items.append((original_id, None, text, None))
        require(number not in groups, 'Duplicate frozen question')
        groups[number] = {'stem': stem, 'items': items,
                          'visual': any(record.get(k) for k in ('figure', 'figureData', 'figureSource'))}
    return groups


def page_layout(page):
    spans = [s for block in page.get_text('dict')['blocks'] for line in block.get('lines', [])
             for s in line['spans'] if s['text'].strip()]
    if any(s['text'].strip() == 'תשובות סופיות' and s['font'] == 'David-Libre-Bold' and s['bbox'][1] < 95 for s in spans):
        return None
    questions, parts = [], []
    for span in spans:
        left, top, right, bottom = span['bbox']
        if span['font'] != 'David-Libre-Bold' or abs(span['size'] - 11.6) > .05:
            continue
        printed = span['text'].strip()
        if left / page.rect.width > .87 and (match := QUESTION.fullmatch(printed)):
            questions.append((int(match[1]), top))
        elif .80 < left / page.rect.width < .87 and (match := PRINTED_PART.fullmatch(printed)):
            parts.append((match[1], top, (left + right) / 2, (top + bottom) / 2))
    # Repeated background on the official renderer's full-width section bars.
    # Crop the preceding question at that bar, even when it shares a page.
    bars = [d['rect'].y0 for d in page.get_drawings() if d['rect'].width > .84 * page.rect.width
            and d.get('fill') and all(abs(a-b) < .001 for a,b in zip(d['fill'], (.913725, .913725, .901961)))]
    body = [pymupdf.Rect(s['bbox']) for s in spans if page.rect.height * .045 < s['bbox'][1] < page.rect.height * .95]
    # The number is vertically centred on an ordinary text line. A stacked
    # numerator or a vector radical on that line can project above its glyph.
    # Measure that ink (including outlined math) before cutting either neighbour.
    ink = [pymupdf.Rect(box) for kind, box in page.get_bboxlog()
           if kind in ('fill-text', 'fill-path', 'stroke-path', 'fill-image')]
    def question_top(y):
        first_line = [r.y0 for r in ink if y-14 <= r.y0 < y-1 and r.y1 >= y+1]
        return min(first_line) - .3 if first_line else y-1
    questions = [(n, question_top(y)) for n, y in questions]
    return questions, parts, bars, body


def printed_binding(doc, source):
    starts, letters, layout = [], [], {}
    for page in doc:
        data = page_layout(page)
        if data is None:
            appendix = page.number
            break
        numbers, parts, bars, body = data
        layout[page.number] = (bars, body)
        starts.extend((page.number, y, q) for q, y in numbers)
        letters.extend((page.number, y, part, x, center) for part, y, x, center in parts)
    else:
        raise ValueError('Frozen renderer answer appendix heading is missing')
    starts.sort()
    require([n for _,_,n in starts] == list(source) == list(range(1, len(source) + 1)),
            'Printed question sequence differs from the frozen source')
    letters.sort()
    result = {}
    for (p0, y0, q), (p1, y1, _) in zip(starts, starts[1:] + [(appendix, 0, 0)]):
        markers = [m for m in letters if (p0, y0-.5) <= m[:2] < (p1, y1-.5)]
        count = len(source[q]['items'])
        require(''.join(m[2] for m in markers) == LETTERS[:count] and len(markers) == count,
                f'Printed part labels differ for question {q}: {[(m[0]+1,m[2]) for m in markers]}')
        result[q] = (markers, [])
        # A question occupies its stem and labelled items, possibly continuing
        # on another student page. No rectangle crosses another question number.
        for pi in range(p0, markers[-1][0] + 1):
            page = doc[pi]
            bars, body = layout[pi]
            start = y0 if pi == p0 else page.rect.height * .045
            end = y1 - 1 if pi == p1 else page.rect.height * .95
            local_marks = [m for m in markers if m[0] == pi]
            last = max([start] + [m[1] for m in local_marks])
            section_after = [y for y in bars if last+2 < y < end]
            if section_after:
                end = min(section_after) - 1
            require(end > start and any(b.y1 > start and b.y0 < end for b in body),
                    f'Empty question region {q} page {pi+1}')
            # The original print profile has 15mm side margins, which enclose
            # even the question's full-width diagram; no neighbouring columns.
            rect = pymupdf.Rect(0, start, page.rect.width, end)
            result[q][1].append({'page':pi+1,'x':0,'y':round(rect.y0/page.rect.height,6),
                                 'w':1,'h':round(rect.height/page.rect.height,6)})
    require(sum(len(x[0]) for x in result.values()) == len(letters), 'Unassigned printed letter')
    return result


def frozen_pairs(project, catalog_rows):
    catalog = read(ASTRO / 'src/data/catalog.v1.json')
    editions = {e['editionId']: e for g in catalog['grades'] for t in g['topics'] for e in t.get('editions', [])}
    freezes = {}
    for path in sorted((project / 'submissions/Codex').glob('MS-PROD-CODEX-*/FREEZE.json')):
        freezes[digest(path)] = path
    for row in catalog_rows:
        edition = editions[row['editionId']]
        evidence, = [v for k,v in edition.items() if k.endswith('Evidence') and isinstance(v, dict) and v.get('freezeSha256')]
        freeze = freezes[evidence['freezeSha256']]
        files = read(freeze)['files']
        def bound(expected, names):
            paths = [freeze.parent / name for name, value in files.items() if value == expected and names(name)]
            require(paths and all(digest(path) == expected for path in paths), f'Missing frozen bytes for {expected}')
            return sorted(paths)[0]
        level = row['level']
        source = bound(row['sourceSha256'], lambda n: n in (f'source/{level}-questions-only.json', f'source/{level}-student-index.json'))
        pdf = bound(row['pdfSha256'], lambda n: n.endswith('.pdf'))
        yield {**row, 'editionLabel': edition['label']}, pdf, source


def document(row, pdf, source, figure_dir):
    questions = student_questions(read(source))
    with pymupdf.open(pdf) as doc:
        regions = printed_binding(doc, questions)
        title_spans = [s for b in doc[0].get_text('dict')['blocks'] for l in b.get('lines',[]) for s in l['spans']
                       if 65 < s['bbox'][1] < 105 and s['font'] == 'David-Libre-Bold']
        require(bool(title_spans), 'Printed worksheet title missing')
        title = ' '.join(s['text'].strip() for s in title_spans).strip()
        # PDF extraction sometimes moves the final number of an RTL title to
        # its left edge. Recover the catalog's logical order only for the same words.
        for label in row['editionLabel'].split(' · '):
            if sorted(label.split()) == sorted(title.split()):
                title = label
                break
        public_questions = []
        for number, group in questions.items():
            markers, crops = regions[number]
            items = []
            for (p,_y,letter,x,y),(item_id,explicit,txt,source_page) in zip(markers,group['items']):
                require(explicit in (None,letter), f'Frozen part label differs for {number}{letter}')
                if source_page is not None:
                    require(source_page == p+1, f'Frozen page differs for {number}{letter}')
                if item_id and (m := PREFIXED_ITEM.fullmatch(item_id)):
                    require(m[1] in (None,row['nativePrefix']) and m[2] in (None,row['level']) and int(m[3]) == number
                            and ord(m[4])-97 == LETTERS.index(letter), f'Frozen identifier differs: {item_id}')
                ident = f"{row['nativePrefix']}-{row['levelCode']}-Q{number:02d}{letter}"
                items.append({'id':ident,'nativeId':item_id or f'{number}{letter}', 'part':letter,'text':txt,
                              'pin':{'page':p+1,'x':round(x/doc[p].rect.width,6),'y':round(y/doc[p].rect.height,6)}})
            q = {'q':number,'nativeId':f'q{number}','stem':group['stem'],'items':items,'crops':crops}
            if group['visual']:
                q['figureCrops'] = crops
                q['figureSha256'] = printed_visual(doc,crops,figure_dir)['sha256']
            public_questions.append(q)
    return {'version':1,**{k:row[k] for k in ('pdfId','editionId','pdfSha256','grade','level','nativePrefix',
              'sourceSha256','topicId','topic')},'title':title,'permittedTools':[],'deferredTools':[],'questions':public_questions}


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--project-root', required=True, type=Path)
    parser.add_argument('--index-out', required=True, type=Path)
    args = parser.parse_args()
    catalog = json.loads(subprocess.check_output([ASTRO/'node_modules/.bin/tsx','scripts/list-ramzi-section-sources.ts'], cwd=ASTRO))
    rows = {r['pdfId']:r for r in catalog if r.get('pdfSha256') and r.get('sourceSha256') and not r.get('nativeExportSha256')}
    output = ASTRO / 'public/noam-ai'
    outdir = output/'section-chat'
    outdir.mkdir(parents=True,exist_ok=True)
    index = {}
    for row,pdf,source in frozen_pairs(args.project_root,rows.values()):
        try:
            asset = document(row,pdf,source,output/'section-figures')
        except Exception as e:
            raise ValueError(f"{row['nativePrefix']}/{row['level']} {row['pdfId']}: {e}") from e
        contents = encode(asset)
        (outdir/(row['pdfId']+'.json')).write_bytes(contents)
        index[row['pdfId']] = {'editionId':row['editionId'],'pdfSha256':row['pdfSha256'],
                               'sections':sum(len(q['items']) for q in asset['questions']),'sha256':sha256(contents).hexdigest()}
    args.index_out.write_bytes(encode(index))
    print(f"{len(index)} exact printable PDFs; {sum(e['sections'] for e in index.values())} printed sections")


if __name__ == '__main__':
    main()
