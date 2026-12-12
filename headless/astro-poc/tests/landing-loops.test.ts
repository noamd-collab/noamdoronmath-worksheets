/**
 * Every topic, grade, and marketing landing must expose a looping animation.
 * The marker is data-landing-loop. A new page file fails until it is classified.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  CSS_LOOP_IDEAS,
  CSS_LOOP_VARIANTS,
  captionMathHtml,
  GRADE_CONCEPT_LOOP,
  LOOP_TABLE_NOTES,
  MARKETING_LANDING_LOOPS,
  MINUS,
  NON_LANDING_SITE_SLUGS,
  POWERS_ROWS,
  landingLoopHasDemo,
  marketingLandingLoop,
  powerMarkup,
  topicLandingLoop,
} from '../src/lib/landingLoops.ts';
import { isLessonLoop } from '../src/lib/lessonLoops.ts';
import { GRADE_HUB_GRADES } from '../src/lib/gradeHubs.ts';
import { TOPIC_PAGE_SLUGS, loadTopicPage } from '../src/lib/topicPages.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');

const NON_LANDING_PAGES = new Set([
  '404.astro',
  'worksheets.astro',
  'ramzi-partial.astro', // The PDF reader opens a selected worksheet and its reviewed hints.
  'search.astro',
  // Approved static teacher entries: public Coming Soon, private catalog picker,
  // and Google sign-in. Topic/grade/marketing animation coverage is unchanged.
  'teachers.astro',
  'teachers/start.astro',
  'teachers/games.astro', // Members-only catalog.
  'teachers/login.astro',
  'teachers/generate.astro', // Authenticated owner form; not a topic landing.
  'teachers/subscription.astro', // Signed-in account page: where the subscription stands and how to cancel it.
  'payment.astro', // Grow checkout form at /payment (Wix owns /checkout): one plan, one button, no marketing hero.
  'webinar.astro', // Teacher webinar registration page, not a topic landing.
  'private-lesson.astro', // Checkout form of the private lesson: customer details and terms consent, no marketing hero.
  'hero-loops/[variant].astro',
  'blog/index.astro',
  'blog/categories/[slug].astro',
  'post/[...slug].astro',
  'games/eliyahu-pythagoras/index.astro',
  // The games corner: a card grid and the game wrappers, no marketing hero.
  'games/index.astro',
  'games/[slug]/index.astro',
  // SEO-2: an index of the official reduced-track units by month. The grade-9
  // loop pool shows topics this track does not learn, so it gets no loop.
  'grade-9-reduced.astro',
]);

function astroPages(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) out.push(...astroPages(abs));
    else if (name.endsWith('.astro')) out.push(abs);
  }
  return out;
}

describe('landing loop coverage', () => {
  it('resolves a loop for every topic landing', () => {
    const counts = { concept: 0, css: 0, film: 0 };
    for (const slug of TOPIC_PAGE_SLUGS) {
      const loop = topicLandingLoop(loadTopicPage(slug));
      assert.ok(loop.marker, slug);
      assert.equal(loop.marker.length > 0, true, slug);
      counts[loop.kind] += 1;
      if (loop.kind === 'css') {
        assert.ok(CSS_LOOP_VARIANTS.includes(loop.variant), `${slug} variant ${loop.variant}`);
      }
      if (loop.kind === 'film') {
        const films = {
          'analytic-geometry-grade-9': {
            src: '/loops/distance-between-points.html',
            marker: 'distance-between-points',
          },
          'triangle-quadrilateral-angle-sum-grade-7': {
            src: '/loops/triangle-angle-sum-vertex-descent.html',
            marker: 'triangle-angle-sum-vertex-descent',
          },
          'parallel-lines-angles-grade-8': {
            src: '/loops/parallel-cointerior-angles.html',
            marker: 'parallel-cointerior-angles',
          },
          'statistics-data-frequency-grade-8': {
            src: '/loops/statistics-frequency.html',
            marker: 'statistics-frequency',
          },
        };
        assert.deepEqual(
          { src: loop.src, marker: loop.marker },
          films[slug as keyof typeof films],
          slug,
        );
      }
    }
    assert.equal(counts.concept + counts.css + counts.film, TOPIC_PAGE_SLUGS.length);
    assert.equal(counts.film, 4);
    assert.ok(counts.css > 0);
    assert.ok(counts.concept > 0);
  });

  it('powers-grade-7 gets the exponent loop, and existing films stay films', () => {
    const loopVariantOf = (slug: string) => {
      const loop = topicLandingLoop(loadTopicPage(slug));
      return loop.kind === 'film' ? loop.marker : loop.variant;
    };
    assert.deepEqual(topicLandingLoop(loadTopicPage('powers-grade-7')), {
      kind: 'css',
      variant: 'powers',
      marker: 'powers',
    });
    assert.equal(topicLandingLoop(loadTopicPage('pythagorean-theorem-grade-8')).kind, 'concept');
    assert.equal(loopVariantOf('pythagorean-theorem-grade-8'), 'pythagoras');
    assert.equal(loopVariantOf('triangle-area-grade-7'), 'triangle-area');
    assert.equal(loopVariantOf('square-root-grade-7'), 'roots');
    assert.equal(loopVariantOf('exponent-rules-grade-9'), 'exp-rules');
    assert.equal(loopVariantOf('multiplying-signed-numbers-grade-7'), 'signed-mul');
    assert.deepEqual(topicLandingLoop(loadTopicPage('parallel-lines-angles-grade-8')), {
      kind: 'film',
      marker: 'parallel-cointerior-angles',
      src: '/loops/parallel-cointerior-angles.html',
    });
    assert.equal(loopVariantOf('geometric-proof-grade-8'), 'proof');
    assert.equal(loopVariantOf('transition-to-high-school-grade-9'), 'quad-factor');
    assert.equal(marketingLandingLoop('high-school-math'), 'parabola');
  });

  it('kite-grade-9 plays the kite-construct film', () => {
    assert.deepEqual(topicLandingLoop(loadTopicPage('kite-grade-9')), {
      kind: 'concept',
      variant: 'kite-construct',
      marker: 'concept-kite-construct',
    });
  });

  it('difference-of-squares-grade-9 gets its own L14 diff-sq film; other F21 pages keep area-model', () => {
    assert.deepEqual(topicLandingLoop(loadTopicPage('difference-of-squares-grade-9')), {
      kind: 'concept',
      variant: 'diff-sq',
      marker: 'concept-diff-sq',
    });
    for (const slug of TOPIC_PAGE_SLUGS) {
      if (slug === 'difference-of-squares-grade-9') continue;
      const loop = topicLandingLoop(loadTopicPage(slug));
      assert.notEqual(loop.kind === 'concept' ? loop.variant : '', 'diff-sq', slug);
    }
  });

  it('topic, grade, home, and marketing templates emit data-landing-loop', () => {
    const topic = read('src/components/TopicPage.astro');
    const loop = read('src/components/LandingLoop.astro');
    const hub = read('src/components/GradeHubPage.astro');
    const home = read('src/pages/index.astro');
    const site = read('src/components/SitePage.astro');

    assert.match(topic, /const hasDemo = landingLoopHasDemo\(landingLoop\);/);
    for (const kind of ['concept', 'css', 'film'] as const) assert.equal(landingLoopHasDemo({ kind }), true, kind);
    assert.match(topic, /data-landing-loop=\{loopVariant \? landingLoop\.marker : undefined\}/);
    assert.match(topic, /\{cssVariant && <LandingLoop variant=\{cssVariant\} \/>\}/);
    assert.match(topic, /\{loopVariant && <ConceptLoop variant=\{loopVariant\} \/>\}/);
    assert.match(topic, /landingLoop\.kind === 'film' && landingLoop\.marker === 'distance-between-points'/);
    assert.match(topic, /<DistancePointsLoop src=\{landingLoop\.src\} marker=\{landingLoop\.marker\} \/>/);
    assert.match(topic, /<TriangleAngleSumLoop src=\{landingLoop\.src\} marker=\{landingLoop\.marker\} \/>/);
    assert.match(topic, /<ParallelCointeriorLoop src=\{landingLoop\.src\} marker=\{landingLoop\.marker\} \/>/);
    assert.match(loop, /data-landing-loop=\{variant\}/);
    assert.match(hub, /data-landing-loop=\{`grade-\$\{grade\}`\}/);
    assert.match(home, /data-landing-loop="hero"/);
    assert.match(site, /marketingLoop && \([\s\S]*<LandingLoop variant=\{marketingLoop\} \/>/);

    for (const grade of GRADE_HUB_GRADES) {
      assert.ok(GRADE_CONCEPT_LOOP[grade], `grade ${grade}`);
    }
    assert.equal(marketingLandingLoop('high-school-math'), 'parabola');
    assert.equal(marketingLandingLoop('math-tools'), 'tools');
    for (const slug of NON_LANDING_SITE_SLUGS) {
      assert.equal(marketingLandingLoop(slug), undefined, slug);
    }
  });

  it('css loops are transform/opacity, pause off-screen, and honor motion-off', () => {
    const loop = read('src/components/LandingLoop.astro');
    const scenes = [
      loop,
      read('src/components/LoopFormula.astro'),
      read('src/components/LoopSketch.astro'),
    ].join('\n');
    assert.match(loop, /prefers-reduced-motion:\s*reduce/);
    assert.match(loop, /html\.nd-motion-off/);
    assert.match(loop, /html\.noam-a11y-motion/);
    assert.match(loop, /IntersectionObserver/);
    assert.match(loop, /ll--off/);
    assert.match(loop, /animation-play-state:\s*paused/);
    assert.doesNotMatch(scenes, /<video\b|lottie|gsap|bodymovin/i);
    for (const variant of CSS_LOOP_VARIANTS) {
      assert.ok(isLessonLoop(variant) ? scenes.includes('isLessonLoop(variant)') : scenes.includes(`variant === '${variant}'`), `missing scene ${variant}`);
    }
  });

  it('glues exponents to the base and uses a real minus', () => {
    assert.equal(MINUS, '\u2212');
    assert.equal(powerMarkup(POWERS_ROWS[0]), `(${MINUS}3)<sup>2</sup> = 9`);
    assert.equal(powerMarkup(POWERS_ROWS[1]), `${MINUS}3<sup>2</sup> = ${MINUS}9`);
    assert.equal(powerMarkup(POWERS_ROWS[2]), `(${MINUS}3)<sup>3</sup> = ${MINUS}27`);
    assert.equal(POWERS_ROWS[0].expand, `(${MINUS}3) × (${MINUS}3)`);
    assert.equal(POWERS_ROWS[1].expand, `${MINUS}(3 × 3)`);
    assert.equal(POWERS_ROWS[2].expand, `(${MINUS}3) × (${MINUS}3) × (${MINUS}3)`);

    for (const row of POWERS_ROWS) {
      const html = powerMarkup(row);
      assert.equal(html.includes('-'), false, html);
      assert.equal(/\s<sup>/.test(html), false, html);
      assert.match(html, /[^\s]<sup>/);
    }

    const formula = read('src/components/LoopFormula.astro');
    const sketch = read('src/components/LoopSketch.astro');
    assert.match(formula, /<span class="ll-parens">\{even\.base\}<\/span><sup>\{even\.sup\}<\/sup>/);
    assert.match(formula, /<span class="ll-parens">\{odd\.base\}<\/span><sup>\{odd\.sup\}<\/sup>/);
    assert.match(formula, /<span class="ll-sign">\{MINUS\}<\/span>3<sup>2<\/sup>/);
    assert.match(formula, /2<sup class="ll-hot">3<\/sup> × 2<sup/);
    assert.match(sketch, /S = πr<sup>2<\/sup>/);
    assert.match(sketch, /V = πr<sup>2<\/sup>h/);
    assert.match(formula, /dir="ltr"/);
    assert.match(formula, /unicode-bidi:\s*isolate/);
  });

  it('every new loop states one Hebrew idea', () => {
    assert.deepEqual(Object.keys(CSS_LOOP_IDEAS).sort(), [...CSS_LOOP_VARIANTS].sort());
    const hebrew = /[\u0590-\u05FF]/;
    for (const variant of CSS_LOOP_VARIANTS) {
      const idea = CSS_LOOP_IDEAS[variant];
      assert.equal(hebrew.test(idea), true, variant);
      assert.equal(idea.includes('\n'), false, variant);
      assert.equal(idea.includes('-'), false, `${variant} uses hyphen-minus`);
    }
    let cssPages = 0;
    for (const slug of TOPIC_PAGE_SLUGS) {
      const page = loadTopicPage(slug);
      const loop = topicLandingLoop(page);
      if (loop.kind !== 'css') continue;
      // Catalog-gap pages (audit 2026-11-10) are counted by their own coverage tests.
      if (!page.verifiedVia?.startsWith('authored-catalog-gap')) cssPages += 1;
      assert.equal(hebrew.test(CSS_LOOP_IDEAS[loop.variant]), true, slug);
    }
    for (const slug of Object.keys(MARKETING_LANDING_LOOPS)) {
      cssPages += 1;
      const variant = marketingLandingLoop(slug);
      assert.ok(variant, slug);
      assert.equal(hebrew.test(CSS_LOOP_IDEAS[variant]), true, slug);
    }
    // Three own-landings reuse existing CSS loops (area, area-para, prism-vol).
    assert.equal(cssPages, 111);
    assert.equal(topicLandingLoop(loadTopicPage('analytic-geometry-grade-9')).kind, 'film');
    assert.equal(CSS_LOOP_IDEAS.t306090.includes('היתר'), true);
    assert.equal(CSS_LOOP_IDEAS.t306090.includes('המיתר'), false);
    assert.equal(CSS_LOOP_IDEAS.stats.includes('16/3'), false);
    assert.match(CSS_LOOP_IDEAS.stats, /4, 6 ו־8 הוא 6/);
    assert.match(LOOP_TABLE_NOTES['high-school-math'], /פרבולה/);
    const shown = [
      read('src/components/LoopFormula.astro'),
      read('src/components/LoopSketch.astro'),
      ...Object.values(CSS_LOOP_IDEAS),
    ].join('\n');
    assert.equal(shown.includes('÷'), false);
    assert.equal(shown.includes('·'), false);
    assert.equal(shown.includes('∙'), false);
    assert.equal(shown.includes('⋅'), false);
    assert.equal(/\d\/\d/.test(shown), false);
  });

  it('isolates every math fragment inside a Hebrew loop caption', () => {
    const mathCore = /[0-9A-Za-z⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ₀₁₂₃₄₅₆₇₈₉π°−+×÷=≠<>≤≥±√∞%*]/;
    const decode = (html: string) =>
      html.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
    for (const variant of CSS_LOOP_VARIANTS) {
      const idea = CSS_LOOP_IDEAS[variant];
      const html = captionMathHtml(idea);
      const plain = decode(html.replace(/<bdi dir="ltr" class="ll-math">/g, '').replace(/<\/bdi>/g, ''));
      assert.equal(plain, idea, variant);
      const outside = html.replace(/<bdi dir="ltr" class="ll-math">[\s\S]*?<\/bdi>/g, '');
      assert.equal(mathCore.test(outside), false, `${variant} left math outside an isolate: ${outside}`);
      for (const fragment of html.match(/<bdi dir="ltr" class="ll-math">[\s\S]*?<\/bdi>/g) ?? []) {
        assert.equal(fragment.includes('־'), false, `${variant} pulled a Hebrew prefix into ${fragment}`);
      }
    }
    assert.match(captionMathHtml(CSS_LOOP_IDEAS.order), /ל־<bdi dir="ltr" class="ll-math">−2<\/bdi>/);
    assert.match(captionMathHtml(CSS_LOOP_IDEAS.signed), /ב־<bdi dir="ltr" class="ll-math">−2<\/bdi>/);
    assert.match(
      captionMathHtml(CSS_LOOP_IDEAS['exp-rules']),
      /: <bdi dir="ltr" class="ll-math">2³ × 2² = 2⁵<\/bdi>/,
    );
    const quad = captionMathHtml(CSS_LOOP_IDEAS['quad-ineq']);
    assert.match(quad, /<bdi dir="ltr" class="ll-math">x² &gt; 9<\/bdi>/);
    assert.match(quad, /<bdi dir="ltr" class="ll-math">x &lt; −3<\/bdi>/);
    assert.match(quad, /<bdi dir="ltr" class="ll-math">x &gt; 3<\/bdi>/);
    assert.match(captionMathHtml(CSS_LOOP_IDEAS['quad-factor']), /<bdi dir="ltr" class="ll-math">x = 3<\/bdi>/);
    assert.match(captionMathHtml('12 : 4'), /<bdi dir="ltr" class="ll-math">12 : 4<\/bdi>/);
    assert.match(captionMathHtml(CSS_LOOP_IDEAS.circle), /<bdi dir="ltr" class="ll-math">2πr<\/bdi>/);
    assert.match(captionMathHtml(CSS_LOOP_IDEAS.angles), /ל־<bdi dir="ltr" class="ll-math">180°<\/bdi>/);

    const formula = read('src/components/LoopFormula.astro');
    const sketch = read('src/components/LoopSketch.astro');
    const shell = read('src/components/LandingLoop.astro');
    assert.match(formula, /set:html=\{captionMathHtml\(/);
    assert.match(sketch, /set:html=\{captionMathHtml\(/);
    assert.equal(formula.includes('צמודות משלימות לזווית שטוחה'), false);
    assert.match(formula, /captionMathHtml\('זוויות צמודות'\)/);
    assert.match(sketch, /sk-ray--left/);
    assert.match(sketch, /\.sk-ray\s*\{[^}]*stroke:\s*#e6a534/);
    assert.match(shell, /\.ll :global\(\.ll-math\)\s*\{[^}]*unicode-bidi:\s*isolate/);
    assert.match(shell, /\.ll :global\(\.ll-math\)\s*\{[^}]*direction:\s*ltr/);
    assert.match(shell, /\.ll :global\(\.ll-math\)\s*\{[^}]*white-space:\s*nowrap/);
  });

  it('draws y = x² opening upward and never leaves a shape fill unset', () => {
    const sketch = read('src/components/LoopSketch.astro');
    assert.match(sketch, /d="M160 88 Q240 312 320 88"/);
    assert.match(sketch, /\(\{MINUS\}2, 4\)/);
    assert.match(sketch, /\(2, 4\)/);
    assert.match(sketch, /class="sk-box" points="250,118 340,200 160,200"/);
    assert.match(sketch, /24%, 86% \{ transform: scale\(1\); \}/);
    assert.match(sketch, /V = S × ℓ/);
    assert.equal(sketch.includes('y="120" font-size="22">V = S'), false);

    const fillClass =
      /sk-stage|sk-dot|sk-ink-dot|sk-open|sk-ring|sk-box|sk-wedge|sk-ghost-box|sk-ghost|sk-track|sk-fill|sk-cell|sk-disc|sk-col|sk-gift|sk-ink|sk-gold|sk-coral|sk-teal|sk-arrow|sk-ray|sk-bar/;
    const shapes = sketch.match(/<(?:rect|polygon|circle|ellipse|path)\b[^>]*>/g) ?? [];
    assert.ok(shapes.length > 20);
    for (const tag of shapes) {
      const named = tag.match(/class="([^"]*)"/);
      const painted = (named && fillClass.test(named[1])) || /fill="/.test(tag);
      assert.equal(painted, true, tag);
    }
  });

  it('fails when a page file is not classified as a landing or a non-landing', () => {
    const pagesRoot = join(root, 'src/pages');
    for (const abs of astroPages(pagesRoot)) {
      const rel = relative(pagesRoot, abs).split('\\').join('/');
      const src = readFileSync(abs, 'utf8');
      if (src.includes('<TopicPage')) {
        const slug = src.match(/slug="([^"]+)"/)?.[1];
        assert.ok(slug, `${rel} TopicPage is missing a slug`);
        const loop = topicLandingLoop(loadTopicPage(slug));
        assert.ok(loop.marker, rel);
        continue;
      }
      if (src.includes('<GradeHubPage')) {
        assert.match(read('src/components/GradeHubPage.astro'), /data-landing-loop=/);
        continue;
      }
      if (rel === 'index.astro') {
        assert.match(src, /data-landing-loop="hero"/);
        continue;
      }
      if (src.includes('<SitePage')) {
        const slug = src.match(/slug="([^"]+)"/)?.[1];
        assert.ok(slug, rel);
        const marketing = marketingLandingLoop(slug);
        const policy = (NON_LANDING_SITE_SLUGS as readonly string[]).includes(slug);
        assert.ok(marketing || policy, `${rel} site page ${slug} needs a loop or an explicit non-landing mark`);
        if (marketing) {
          assert.match(read('src/components/SitePage.astro'), /<LandingLoop variant=\{marketingLoop\} \/>/);
        }
        continue;
      }
      assert.ok(NON_LANDING_PAGES.has(rel) || rel.startsWith('review/'), `${rel} is unclassified — add a data-landing-loop or mark it as not a landing`);
    }
  });
});
