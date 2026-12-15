import { Fragment, useMemo, useState, useId, useCallback, useEffect, useRef } from 'react';
import '../styles/exact-catalog.css';
import '../styles/partial-hint-links.css';
import '../styles/private-lesson-cta.css';
import '../styles/site-search.css';
import type { CatalogGrade, CatalogGroup, CatalogTopic, CatalogV1 } from '../lib/catalog/types';
import {
  familyOf,
  familySearchLabel,
  otherFamily,
  otherFamilyJumpLabel,
  schoolFamilyOf,
  type GradeNum,
} from '../lib/grades';
import { GradeNav } from './GradeNav';
import { catalogSearch, matchingTopicIds } from '../lib/siteSearch/catalogFilter';
import { searchHref } from '../lib/siteSearch/url';
import { countRenderedTopicCards } from '../lib/catalog/renderedCards';
import { topicWorksheetEditionLinks, type TopicWorksheetEditionLinks } from '../lib/topicWorksheetEditions';
import { isDirectWorksheetPdf, worksheetActionLabel } from '../lib/worksheetActions';
import { studentWorksheetHintLabel } from '../lib/catalog/editions';
import { PrivateLessonCta } from './PrivateLessonCta';
import {
  buildWorksheetsHref,
  parseWorksheetsUrlState,
  trackForPinnedTopic,
  pinnedCardTopicId,
  worksheetsBackPath,
  worksheetsHrefForGrade,
  type TrackMode,
  type WorksheetsUrlState,
} from '../lib/worksheetsUrlState';

export interface WorksheetsClientProps {
  catalog: CatalogV1;
  grade: GradeNum;
  gradeEntry: CatalogGrade;
  /** All grades in the active school family (for cross-grade search scope). */
  familyGrades: CatalogGrade[];
  /** Optional catalog topic id from ?topic= for highlight/scroll (M18). */
  highlightTopicId?: number | null;
  /** SSR-parsed URL state (q/group/cross/track) — client re-reads on popstate. */
  initialUrlState?: Partial<Omit<WorksheetsUrlState, 'grade'>>;
  /** grade:topicId → topic page, when exactly one page exists. */
  topicPageHrefs?: Record<string, string>;
  /** True when /worksheets was opened without a grade/level parameter. */
  initialNeedsGradeChoice?: boolean;
}

// These geometry topics also have worksheets aligned to the grade-nine reduced curriculum.
const reducedGeometryPractice = [
  { topic: 24, label: 'משפט פיתגורס וחישוב צלעות' },
  { topic: 25, label: 'שימושים במשפט פיתגורס' },
  { topic: 26, label: 'שטח והיקף של מלבן וריבוע' },
];

function levelClass(key: string): string {
  if (key === 'c' || key === 'c2') return 'lvl lvl--c';
  if (key === 'b') return 'lvl lvl--b';
  if (key === 'one') return 'lvl lvl--a lvl--one';
  return 'lvl lvl--a';
}

function isReducedGroup(g: CatalogGroup): boolean {
  return !!g.reducedProgram;
}

function readBrowserState(grade: GradeNum): WorksheetsUrlState {
  if (typeof window === 'undefined') {
    return { grade, q: '', group: 'all', cross: false, track: 'reg', topic: null };
  }
  return parseWorksheetsUrlState(new URL(window.location.href).searchParams, grade);
}

export function WorksheetsClient(props: WorksheetsClientProps) {
  const {
    catalog,
    grade,
    gradeEntry,
    familyGrades,
    highlightTopicId = null,
    initialUrlState,
    topicPageHrefs = {},
    initialNeedsGradeChoice = false,
  } = props;

  const boot = {
    q: initialUrlState?.q ?? '',
    group: initialUrlState?.group ?? 'all',
    cross: !!initialUrlState?.cross,
    track: (grade === 9 ? initialUrlState?.track ?? 'reg' : 'reg') as TrackMode,
  };

  const [q, setQ] = useState(boot.q);
  const [group, setGroup] = useState(boot.group);
  const [track, setTrack] = useState<TrackMode>(boot.track);
  const [cross, setCross] = useState(boot.cross);
  const [needsGradeChoice, setNeedsGradeChoice] = useState(initialNeedsGradeChoice);
  // Client-owned topic pin so "נקה" / URL edits can drop landing ?topic= without reload.
  const [topicPin, setTopicPin] = useState<number | null>(highlightTopicId);
  const pinnedCard = useMemo(() => pinnedCardTopicId(topicPin, gradeEntry), [topicPin, gradeEntry]);
  const searchId = useId();
  const statusId = useId();
  const listId = 'topic-list';
  const crossId = useId();
  const skipUrlWrite = useRef(false);
  const presentationRoot = useRef<HTMLDivElement>(null);

  // Astro's hydrate event may precede React's concurrent commit. Decorative
  // DOM effects must wait until this component has actually finished hydration.
  useEffect(() => {
    const root = presentationRoot.current;
    if (!root) return;
    root.setAttribute('data-exact-motion-ready', '');
    root.dispatchEvent(new CustomEvent('nd:exact-hydrated', { bubbles: true }));
    return () => root.removeAttribute('data-exact-motion-ready');
  }, []);

  const gradeNames = catalog.config.gradeNames;
  const gradeEmojis = catalog.config.gradeEmojis;
  const gradeLabel = gradeEntry.label;

  const showTrack = grade === 9;
  const practiceLinks = showTrack && track === 'red' && topicPin == null && !q.trim() && group === 'all'
    ? reducedGeometryPractice.flatMap(({ topic, label }) => {
        const href = topicPageHrefs[`9:${topic}`];
        return href ? [{ href, label }] : [];
      })
    : [];


  const catalogState: WorksheetsUrlState = useMemo(
    () => ({
      grade,
      q,
      group,
      cross,
      track: showTrack ? track : 'reg',
      topic: topicPin,
    }),
    [grade, q, group, cross, track, showTrack, topicPin]
  );

  const gradeHref = useCallback(
    (g: GradeNum) =>
      worksheetsHrefForGrade(g, {
        q,
        cross,
        track: showTrack ? track : 'reg',
      }),
    [q, cross, track, showTrack]
  );

  const showGradePrompt = needsGradeChoice && !q.trim() && topicPin == null;

  // Sync React filter state → URL (replaceState so grade-tab history keeps prior q).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (showGradePrompt) return;
    if (skipUrlWrite.current) {
      skipUrlWrite.current = false;
      return;
    }
    const next = buildWorksheetsHref(catalogState);
    const cur = `${window.location.pathname}${window.location.search}`;
    if (cur === next) return;
    window.history.replaceState(window.history.state, '', next);
  }, [catalogState, showGradePrompt]);

  // Browser Back/Forward within same document (rare) or bfcache restore.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => {
      const s = readBrowserState(grade);
      skipUrlWrite.current = true;
      setQ(s.q);
      setGroup(s.group);
      setCross(s.cross);
      setTopicPin(s.topic);
      if (showTrack) setTrack(trackForPinnedTopic(s, gradeEntry));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [grade, showTrack, gradeEntry]);

  useEffect(() => {
    if (pinnedCard == null) return;
    const el = document.querySelector(`[data-topic-id="${pinnedCard}"]`);
    if (!(el instanceof HTMLElement)) return;
    el.classList.add('is-topic-target');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [pinnedCard, grade]);

  const activeGroups = useMemo(() => {
    if (!showTrack) return gradeEntry.groups;
    return gradeEntry.groups.filter((g) =>
      track === 'red' ? isReducedGroup(g) : !isReducedGroup(g)
    );
  }, [gradeEntry.groups, showTrack, track]);

  // If URL group key is not in this grade/track, fall back to all.
  useEffect(() => {
    if (group === 'all') return;
    if (!activeGroups.some((g) => g.key === group)) {
      setGroup('all');
    }
  }, [activeGroups, group]);

  const childrenByParentByGrade = useMemo(() => {
    const out = new Map<number, Map<number, CatalogTopic[]>>();
    for (const g of familyGrades) {
      const map = new Map<number, CatalogTopic[]>();
      for (const t of g.topics) {
        if (t.parent === undefined) continue;
        const list = map.get(t.parent) || [];
        list.push(t);
        map.set(t.parent, list);
      }
      out.set(g.grade, map);
    }
    return out;
  }, [familyGrades]);

  // Same Hebrew matching as the site search (src/lib/siteSearch), over the catalog only.
  const searchIndex = useMemo(() => catalogSearch(catalog), [catalog]);
  const matchesByGrade = useMemo(() => {
    const out = new Map<number, Set<number> | null>();
    for (const g of familyGrades) out.set(g.grade, matchingTopicIds(searchIndex, q, g.grade));
    return out;
  }, [searchIndex, q, familyGrades]);

  const topicAllowedByTrack = useCallback(
    (gNum: number, topic: CatalogTopic, mode: TrackMode): boolean => {
      if (gNum !== 9) return true;
      const grp = familyGrades
        .find((x) => x.grade === gNum)
        ?.groups.find((gr) => gr.key === topic.group);
      const isTrack = !!(grp && isReducedGroup(grp));
      return mode === 'red' ? isTrack : !isTrack;
    },
    [familyGrades]
  );

  const crossActive = cross && q.trim().length > 0;

  const visibleBlocks = useMemo(() => {
    const runMatches = (
      gEntry: CatalogGrade,
      useGroup: boolean,
      mode: TrackMode,
      query: string
    ): CatalogTopic[] => {
      const matches = query === q ? matchesByGrade.get(gEntry.grade) : matchingTopicIds(searchIndex, query, gEntry.grade);
      const pin = !query.trim() && pinnedCard != null ? pinnedCard : null;
      return gEntry.topics.filter((t) => {
        if (t.parent !== undefined) return false;
        if (!topicAllowedByTrack(gEntry.grade, t, mode)) return false;
        if (useGroup && group !== 'all' && t.group !== group) return false;
        // Landing CTAs pass ?topic=N — filter to that topic when search is empty.
        if (pin != null && t.id !== pin) return false;
        return !matches || matches.has(t.id);
      });
    };

    if (crossActive) {
      return familyGrades
        .map((gEntry) => ({
          gradeEntry: gEntry,
          topics: runMatches(gEntry, false, gEntry.grade === 9 ? track : 'reg', q),
        }))
        .filter((b) => b.topics.length > 0);
    }
    const topics = runMatches(gradeEntry, true, track, q);
    return topics.length ? [{ gradeEntry, topics }] : [];
  }, [
    crossActive,
    familyGrades,
    gradeEntry,
    track,
    q,
    group,
    matchesByGrade,
    searchIndex,
    topicAllowedByTrack,
    pinnedCard,
  ]);

  const visibleCount = visibleBlocks.reduce((n, b) => n + b.topics.length, 0);

  const otherFamilyHint = useMemo(() => {
    if (!q.trim() || crossActive) return '';
    let other = 0;
    for (const g of familyOf(grade)) {
      if (g === grade) continue;
      const entry = familyGrades.find((x) => x.grade === g);
      if (!entry) continue;
      const matches = matchesByGrade.get(entry.grade);
      const mode: TrackMode = g === 9 ? track : 'reg';
      other += entry.topics.filter((t) => {
        if (t.parent !== undefined) return false;
        if (!topicAllowedByTrack(entry.grade, t, mode)) return false;
        return !matches || matches.has(t.id);
      }).length;
    }
    return other ? `יש עוד ${other} תוצאות בכיתות אחרות באותה שכבה` : '';
  }, [q, crossActive, grade, familyGrades, track, matchesByGrade, topicAllowedByTrack]);

  const statusText = (() => {
    if (q.trim()) {
      if (!visibleCount) return 'לא נמצאו נושאים תואמים';
      if (crossActive) return `${visibleCount} נושאים תואמים בחיפוש בין כיתות השכבה`;
      return `${visibleCount} נושאים תואמים לחיפוש`;
    }
    if (topicPin != null && !q.trim() && visibleCount) {
      return visibleCount === 1
        ? 'מוצג הנושא שנבחר מדף הנחיתה'
        : `${visibleCount} נושאים לפי בחירה מכתובת הנושא`;
    }
    if (group === 'all') return `${visibleCount} נושאים בכיתה זו`;
    return `${visibleCount} נושאים בקבוצה שנבחרה`;
  })();

  function clearSearch() {
    setQ('');
    setGroup('all');
    setCross(false);
    setTopicPin(null);
    if (showTrack) setTrack('reg');
  }

  function onTrackChange(next: TrackMode) {
    setTrack(next);
    setGroup('all');
  }

  const backPath = worksheetsBackPath(catalogState);

  function renderLevelButtons(topic: CatalogTopic, edition: TopicWorksheetEditionLinks) {
    return edition.levels.map((level) => {
      const href = level.printHref ?? level.href;
      const actionLabel = worksheetActionLabel(level.label, href);
      const pdfButton = (
        <a
          key={topic.id + '-' + level.key + '-' + edition.editionId}
          className={`${levelClass(level.key)}${isDirectWorksheetPdf(href) ? ' lvl--pdf' : ''}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${topic.title} — ${actionLabel}`}
        >
          {actionLabel}
        </a>
      );
      const ramziHref = level.printHref ? level.href : (level.partialHints ?? level.sectionChat)?.href;
      if (!ramziHref) return pdfButton;
      return <span className="level-with-ramzi" key={level.key + edition.editionId}>
        {pdfButton}
        <a className="partial-ramzi-link" href={ramziHref}
          aria-label={`${topic.title} · ${level.label} · רמזי`}>
          רמזי
        </a>
      </span>;
    });
  }

  function renderEditionButtons(topic: CatalogTopic, gNum: number) {
    const [selected, ...otherEditions] = topicWorksheetEditionLinks(catalog, gNum, topic.id, backPath);
    if (!selected) return null;
    if (!otherEditions.length) return renderLevelButtons(topic, selected);
    return <div className="worksheet-editions">
      <strong className="worksheet-edition-label">{selected.label}</strong>
      {selected.note && <p className="note">{selected.note}</p>}
      <div className="worksheet-links">{renderLevelButtons(topic, selected)}</div>
      {otherEditions.map(edition => (
        <details className="more-worksheets" key={edition.editionId}>
          <summary>{edition.label}</summary>
          {edition.note && <p className="note">{edition.note}</p>}
          <div className="worksheet-links">{renderLevelButtons(topic, edition)}</div>
        </details>
      ))}
    </div>;
  }

  function renderTopicCard(topic: CatalogTopic, gEntry: CatalogGrade) {
    const childrenMap = childrenByParentByGrade.get(gEntry.grade) || new Map<number, CatalogTopic[]>();
    const children: CatalogTopic[] = childrenMap.get(topic.id) || [];
    const pageHref = topicPageHrefs[`${gEntry.grade}:${topic.id}`];
    const hintLabel = studentWorksheetHintLabel(topic, gEntry.grade);
    return (
      <article
        key={`${gEntry.grade}-${topic.id}`}
        className={`card${highlightTopicId === topic.id ? ' is-topic-target' : ''}`}
        data-g={topic.group}
        data-topic-id={topic.id}
      >
        <div className="exact-card-heading">
          <h3>
            {pageHref ? <a href={pageHref}>{topic.title}</a> : topic.title}
          </h3>
        </div>
        {topic.description ? <p className="exact-card-description">{topic.description}</p> : null}
        {topic.note ? <p className="note">{topic.note}</p> : null}
        {hintLabel ? (
          <span className="aihint">{hintLabel}</span>
        ) : null}
        <div className={`levels${children.length ? ' levels--bundle' : ''}`}>
          {children.length ? (
            <>
              <div className="worksheet-links">
                {children.map((child: CatalogTopic) => <Fragment key={child.id}>{renderEditionButtons(child, gEntry.grade)}</Fragment>)}
              </div>
              <details className="more-worksheets">
                <summary>תרגול נוסף לפי רמות</summary>
                <div className="worksheet-links">{renderEditionButtons(topic, gEntry.grade)}</div>
              </details>
            </>
          ) : (
            renderEditionButtons(topic, gEntry.grade)
          )}
        </div>
        <PrivateLessonCta />
      </article>
    );
  }

  function renderGrouped(gEntry: CatalogGrade, list: CatalogTopic[]) {
    const groups =
      gEntry.grade === 9
        ? gEntry.groups.filter((g) =>
            track === 'red' ? isReducedGroup(g) : !isReducedGroup(g)
          )
        : gEntry.groups;
    return groups
      .map((g) => ({
        group: g,
        topics: list.filter((t) => t.group === g.key),
      }))
      .filter((block) => block.topics.length > 0)
      .map(({ group: g, topics: listTopics }) => (
        <section
          key={`${gEntry.grade}-${g.key}`}
          className="group"
          aria-labelledby={`group-${gEntry.grade}-${g.key}`}
        >
          <div className="group-head">
            <h2 id={`group-${gEntry.grade}-${g.key}`}>
              {g.label}
            </h2>
            <span className="count">{listTopics.length} נושאים</span>
          </div>
          <div className="exact-topic-grid">
            {listTopics.map((topic) => renderTopicCard(topic, gEntry))}
          </div>
        </section>
      ));
  }

  const jumpGrades = otherFamily(grade);
  const jumpLabel = otherFamilyJumpLabel(grade);
  const searchFamilyLabel = familySearchLabel(grade);
  const topLevelCount = countRenderedTopicCards(gradeEntry, track);
  const family = schoolFamilyOf(grade);

  return (
    <div
      ref={presentationRoot}
      className="exact-catalog"
      data-exact-hydration="react"
      data-grade={grade}
      data-family={family}
      data-catalog-q={q}
      data-catalog-cross={cross ? '1' : '0'}
      data-catalog-group={group}
    >
      {!showGradePrompt ? (
        <GradeNav
          activeGrade={grade}
          gradeNames={gradeNames}
          gradeEmojis={gradeEmojis}
          listId={listId}
          showEmojis={false}
          hrefForGrade={gradeHref}
        />
      ) : null}

      <header className="exact-catalog-heading">
        <div data-doodle="fish" className="exact-catalog-fish">
          <button type="button" className="exact-doodle-btn" aria-label="הנפשת השרבוט">
            <img src="/design-exact/assets/doodles/geometry-fish.webp" alt="" width="400" height="400" decoding="async" fetchpriority="low" />
          </button>
        </div>
        <h1 data-pop="0">{showGradePrompt ? 'דפי עבודה במתמטיקה — בחרו כיתה' : `דפי עבודה ל${gradeLabel}`}</h1>
        <p data-pop="100">
          {showGradePrompt
            ? 'בחרו כיתה מתוך יסודי (א׳–ו׳) או חטיבת ביניים (ז׳–ט׳) כדי לראות את נושאי הלימוד ודפי העבודה.'
            : `${topLevelCount} נושאים לפי תכנית הלימודים. בחרו דף והוא ייפתח בלשונית חדשה.`}
        </p>
        {!showGradePrompt ? (
          <p className="proto-note" data-pop="160">
            {family === 'elementary'
              ? 'יסודי — דפי עבודה, תרגול והסברים בדרך מהנה וברורה.'
              : 'חטיבה — דפי עבודה וצופה (כולל רמזי AI) במראה רגוע וברור.'}
          </p>
        ) : null}
      </header>

      {showGradePrompt ? (
        <section
          className="exact-grade-picker"
          data-grade-picker
          aria-label="בחירת כיתה למציאת משימת תרגול"
          style={{
            margin: '0 0 28px',
            padding: '24px',
            background: '#fff',
            border: '2px solid #22305a',
            borderRadius: '18px 6px 20px 8px / 8px 20px 6px 18px',
            boxShadow: '4px 4px 0 #e6a534',
          }}
        >
          <h2 style={{ margin: '0 0 14px', fontFamily: "'Secular One', 'Secular One Fallback', sans-serif", fontWeight: 400, fontSize: '26px', lineHeight: 1.45, color: '#22305a' }}>
            באיזו כיתה תרצו לתרגל?
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <strong style={{ display: 'block', marginBottom: '8px', color: '#2a7c7a', fontSize: '16px' }}>יסודי (כיתות א׳–ו׳)</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {([1, 2, 3, 4, 5, 6] as GradeNum[]).map((g) => (
                  <a
                    key={g}
                    href={gradeHref(g)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '44px',
                      padding: '10px 18px',
                      background: '#fbfaf5',
                      color: '#22305a',
                      border: '2px solid #22305a',
                      borderRadius: '12px',
                      fontWeight: 700,
                      fontSize: '16px',
                      textDecoration: 'none',
                    }}
                  >
                    {gradeNames[String(g)] || `כיתה ${g}`}
                  </a>
                ))}
              </div>
            </div>
            <div>
              <strong style={{ display: 'block', marginBottom: '8px', color: '#22305a', fontSize: '16px' }}>חטיבת ביניים (כיתות ז׳–ט׳)</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {([7, 8, 9] as GradeNum[]).map((g) => (
                  <a
                    key={g}
                    href={gradeHref(g)}
                    onClick={
                      g === grade
                        ? (e) => {
                            e.preventDefault();
                            setNeedsGradeChoice(false);
                          }
                        : undefined
                    }
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '44px',
                      padding: '10px 18px',
                      background: '#22305a',
                      color: '#fbfaf5',
                      border: '2px solid #22305a',
                      borderRadius: '12px',
                      fontWeight: 700,
                      fontSize: '16px',
                      textDecoration: 'none',
                    }}
                  >
                    {gradeNames[String(g)] || `כיתה ${g}`}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
      <>
      <div className="toolbar">
        <div className="search">
          <span className="exact-search-icon" aria-hidden="true">⌕</span>
          <label className="sr-only" htmlFor={searchId}>
            חיפוש נושאים
          </label>
          <input
            id={searchId}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="חיפוש נושאים"
            autoComplete="off"
            aria-controls={listId}
            aria-describedby={statusId}
            data-catalog-search
          />
        </div>

        {showTrack ? (
          <div className="trackbar" role="group" aria-label="מסלול לימוד">
            <button
              type="button"
              className="track"
              data-track="reg"
              aria-pressed={track === 'reg'}
              aria-controls={listId}
              onClick={() => onTrackChange('reg')}
            >
              רמה רגילה
            </button>
            <button
              type="button"
              className="track"
              data-track="red"
              aria-pressed={track === 'red'}
              aria-controls={listId}
              onClick={() => onTrackChange('red')}
            >
              רמה מצומצמת
            </button>
            <span className="tracknote">
              {track === 'red'
                ? 'מסלול נפרד לקראת 3 יח״ל — 162 שעות, לפי פריסת תשפ״ז'
                : 'לפי פריסת תשפ״ז — רמה רגילה'}
            </span>
          </div>
        ) : null}

        {!crossActive ? (
          <div className="chips" role="group" aria-label="סינון לפי תחום">
            <button
              type="button"
              className="chip"
              aria-pressed={group === 'all'}
              onClick={() => setGroup('all')}
            >
              כל הנושאים
            </button>
            {activeGroups.map((g) => (
              <button
                key={g.key}
                type="button"
                className="chip"
                aria-pressed={group === g.key}
                onClick={() => setGroup(g.key)}
              >
                {g.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {practiceLinks.length > 0 && (
        <nav className="reduced-geometry-practice" aria-label="תרגול גיאומטריה לתוכנית המצומצמת">
          <strong>תרגול גיאומטריה לתוכנית המצומצמת</strong>
          <div className="chips">
            {practiceLinks.map(({ href, label }) => (
              <a className="chip" href={href} key={href}>{label}</a>
            ))}
          </div>
        </nav>
      )}

      <div className="cross">
        <label htmlFor={crossId}>
          <input
            id={crossId}
            type="checkbox"
            checked={cross}
            onChange={(e) => setCross(e.target.checked)}
            data-catalog-cross-input
          />{' '}
          {searchFamilyLabel}
        </label>
        {otherFamilyHint ? <span className="crosshint">{otherFamilyHint}</span> : null}
        {q.trim() ? (
          <a className="crosshint site-catalog-sitewide-link" href={searchHref({ q, grade: null })} data-catalog-sitewide-inline>
            חיפוש בכל האתר ←
          </a>
        ) : null}
        {crossActive ? (
          <span id="results-scope" className="crosshint">
            תוצאות מוגבלות לשכבת בית הספר הפעילה — לא לכל תשע הכיתות
          </span>
        ) : null}
      </div>

      <p id={statusId} className="status" role="status" aria-live="polite" data-catalog-status>
        {statusText}
      </p>

      <div id={listId} role="tabpanel" aria-labelledby={`grade-tab-${grade}`} tabIndex={0}>
        {visibleCount === 0 ? (
          <div className="empty" role="status">
            <img src="/design-exact/assets/doodles/snail.webp" alt="" />
            <h2>לא מצאנו נושא כזה</h2>
            <p>נסו מילה אחרת, או נקו את החיפוש והסינון כדי לראות את כל הנושאים.</p>
            <button type="button" onClick={clearSearch}>
              ניקוי חיפוש וסינון
            </button>
            {q.trim() ? (
              <p className="site-catalog-sitewide">
                <a href={searchHref({ q, grade: null })} data-catalog-sitewide>
                  חיפוש „{q.trim()}” בכל האתר ובכל הכיתות
                </a>
              </p>
            ) : null}
          </div>
        ) : (
          visibleBlocks.map(({ gradeEntry: gEntry, topics: list }) => (
            <div key={gEntry.grade} className="grade-block">
              {crossActive ? (
                <div className="grade-band">
                  <h2>{gEntry.label}</h2>
                  <span className="rule" aria-hidden="true" />
                  <span className="count">{list.length} נושאים</span>
                </div>
              ) : (
                <h2 className="sr-only">דפי העבודה</h2>
              )}
              {renderGrouped(gEntry, list)}
            </div>
          ))
        )}
      </div>

      <div className="jump" aria-label="מעבר לשכבה אחרת">
        <span className="jump-label">{jumpLabel}</span>
        <div className="jump-btns">
          {jumpGrades.map((g) => (
            <a key={g} className="jump-btn" href={gradeHref(g)} data-grade={g}>
              {gradeNames[String(g)] || `כיתה ${g}`}
            </a>
          ))}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
