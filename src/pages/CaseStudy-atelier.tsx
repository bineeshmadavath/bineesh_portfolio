import React from 'react';
import BackLink from '../components/layout/BackLink';
import NextCaseStudy from '../components/case/NextCaseStudy';

/* Atelier DS: bespoke case study page, rebuilt from the standalone case study in
   design-bazaar-case-study/ to the shared case study look (see src/styles/atelier.css).
   Screens live in public/atelier/. The palette lab runs the app's own OKLCH scale code. */

const img = (name: string) => `${import.meta.env.BASE_URL}atelier/${name}.jpg`;

const TOC = [
  ['problem', 'Problem'], ['approach', 'Approach'], ['flow', 'The flow'], ['brief', 'Brief to theme'],
  ['color', 'Color engine'], ['a11y', 'Accessibility'], ['components', 'Components'], ['export', 'Export'],
  ['build', 'Architecture'], ['shell', 'App design'], ['learned', 'Lessons'],
] as const;

type Zoom = { src: string; alt: string; title: string };
const ZoomContext = React.createContext<(z: Zoom) => void>(() => {});

/* ───────────── shared pieces ───────────── */

function Band({ id, alt, children }: { id?: string; alt?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className={`at-band${alt ? ' at-alt' : ''}`}>
      <div className="at-wrap">{children}</div>
    </section>
  );
}

function SecHead({ kicker, title, lead }: { kicker: string; title: React.ReactNode; lead?: React.ReactNode }) {
  return (
    <div className="at-sec-head">
      <span className="at-kicker">{kicker}</span>
      <h2>{title}</h2>
      {lead && <p className="at-lead">{lead}</p>}
    </div>
  );
}

function Shot({ name, alt, title, caption, eager }: { name: string; alt: string; title: string; caption?: React.ReactNode; eager?: boolean }) {
  const open = React.useContext(ZoomContext);
  const src = img(name);
  const button = (
    <button type="button" className="at-zoom" aria-label={`Enlarge: ${title}`} onClick={() => open({ src, alt, title })}>
      <img src={src} width={1440} height={900} alt={alt} loading={eager ? undefined : 'lazy'} />
    </button>
  );
  if (!caption) return button;
  return <figure>{button}<figcaption>{caption}</figcaption></figure>;
}

/** Table that stacks into label/value rows on small screens. */
function Table({ head, rows, mono = [0] }: { head: string[]; rows: string[][]; mono?: number[] }) {
  return (
    <div className="at-scroll">
      <table className="at-stack">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>{r.map((c, i) => <td key={i} data-l={head[i]} className={mono.includes(i) ? 'at-mono' : undefined}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ───────────── palette lab: OKLCH math ported from Atelier DS src/core.js ───────────── */

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const isHex = (s: string) => /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(s || '').trim());
const normHex = (s: string) => { let h = String(s).trim().replace('#', '').toLowerCase(); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return `#${h}`; };
const hexToRgb = (hex: string) => { const h = normHex(hex).slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const rgbToHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('')}`;
function linToOklab([r, g, b]: number[]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
function oklabToLin([L, a, b]: number[]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
function hexToOklch(hex: string) {
  const [L, a, b] = linToOklab(hexToRgb(hex).map(toLin));
  const C = Math.sqrt(a * a + b * b);
  return { L, C, H: C < 0.002 ? 0 : (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 };
}
const inGamut = (rgb: number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);
function oklchToHex(L: number, C: number, H: number) {
  const toLinRgb = (c: number) => oklabToLin([L, c * Math.cos(H * Math.PI / 180), c * Math.sin(H * Math.PI / 180)]);
  let lo = 0; let hi = C; let rgb = toLinRgb(C);
  if (!inGamut(rgb)) {
    for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (inGamut(toLinRgb(mid))) lo = mid; else hi = mid; }
    rgb = toLinRgb(lo);
  }
  return rgbToHex(rgb.map((v) => toGam(clamp(v, 0, 1))));
}
const lum = (hex: string) => { const [r, g, b] = hexToRgb(hex).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LS: Record<number, number> = { 50: 0.975, 100: 0.945, 200: 0.895, 300: 0.825, 400: 0.72, 500: 0.63, 600: 0.545, 700: 0.475, 800: 0.405, 900: 0.345, 950: 0.265 };
const CS: Record<number, number> = { 50: 0.12, 100: 0.24, 200: 0.45, 300: 0.68, 400: 0.88, 500: 1, 600: 1, 700: 0.92, 800: 0.8, 900: 0.66, 950: 0.52 };
function scaleFrom(hex: string) {
  const base = hexToOklch(hex);
  const scale: Record<number, string> = {};
  STEPS.forEach((s) => { scale[s] = oklchToHex(LS[s], base.C * CS[s], base.H); });
  let pinned = 500; let bd = 9;
  STEPS.forEach((s) => { const d = Math.abs(LS[s] - base.L); if (d < bd) { bd = d; pinned = s; } });
  scale[pinned] = normHex(hex);
  return { scale, pinned, base };
}
const PRESETS = ['#6566c9', '#0f62fe', '#08bdba', '#16a34a', '#f59e0b', '#ff832b', '#dc2626', '#a56eff'];

function PaletteLab() {
  const [hex, setHex] = React.useState('#6566c9');
  const [text, setText] = React.useState('#6566c9');
  const set = (v: string) => { setText(v); if (isHex(v)) setHex(normHex(v)); };
  const { scale, pinned, base } = scaleFrom(hex);
  const firstAA = STEPS.find((s) => contrast('#ffffff', scale[s]) >= 4.5);
  const btn = firstAA ? scale[firstAA] : scale[700];
  return (
    <div className="at-lab" role="group" aria-label="Live palette generator">
      <div className="at-lab-ctl">
        <label htmlFor="at-hexpick">Base color</label>
        <input type="color" id="at-hexpick" value={hex} onChange={(e) => set(e.target.value)} aria-label="Pick a base color" />
        <input type="text" value={text} onChange={(e) => set(e.target.value)} spellCheck={false} aria-label="Base color hex" />
        <div className="at-presets" role="group" aria-label="Preset colors">
          {PRESETS.map((c) => (
            <button key={c} type="button" style={{ '--c': c } as React.CSSProperties} aria-label={`Use ${c}`} aria-pressed={c === hex} onClick={() => set(c)} />
          ))}
        </div>
        <span className="at-small">Try it: this runs the same scale code as the app.</span>
      </div>
      <div className="at-scale">
        {STEPS.map((s) => {
          const c = scale[s];
          const fg = contrast(c, '#ffffff') >= contrast(c, '#161616') ? '#ffffff' : '#161616';
          return (
            <div key={s} className="at-sw" style={{ background: c, color: fg }}>
              <b>{s}{s === pinned ? ' ★' : ''}</b>
              <span>{c}<br />{contrast('#ffffff', c).toFixed(1)}:1</span>
              {s === firstAA && <span className="at-aa">AA ↑</span>}
            </div>
          );
        })}
      </div>
      <div className="at-lab-out" aria-live="polite">
        <div>Base in OKLCH<strong>L {base.L.toFixed(3)} · C {base.C.toFixed(3)} · H {base.H.toFixed(0)}°</strong></div>
        <div>Pinned step<strong>{pinned} ★ keeps {hex}</strong></div>
        <div>First step with white text at 4.5:1<strong>{firstAA || 'none'}{firstAA ? ` · ${contrast('#ffffff', btn).toFixed(2)}:1` : ''}</strong></div>
        <div>Suggested action.primary<br /><span className="at-demo-btn" style={{ background: btn, color: '#fff' }}>Save changes</span></div>
      </div>
    </div>
  );
}

const NODE_CMD = `node -e "const C=require('./src/core.js');
const s=C.defaultSystem('Test');
const T=C.buildTokens(s);
console.log(C.validate(s,T).counts)"`;

function CopyCode() {
  const [label, setLabel] = React.useState('Copy');
  const copy = async () => {
    try { await navigator.clipboard.writeText(NODE_CMD); setLabel('Copied'); } catch { setLabel('Select and copy'); }
    setTimeout(() => setLabel('Copy'), 1600);
  };
  return (
    <div className="at-code">
      <div className="at-copyrow"><span>Test the core in Node</span><button type="button" onClick={copy}>{label}</button></div>
      <pre>{`${NODE_CMD}\n// { pass: 15, warn: 1, fail: 0 }`}</pre>
    </div>
  );
}

/* ───────────── page ───────────── */

export default function AtelierCaseStudy() {
  const [active, setActive] = React.useState<string>(TOC[0][0]);
  const [zoom, setZoom] = React.useState<Zoom | null>(null);
  const dialog = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }),
      { rootMargin: '-40% 0px -55% 0px' },
    );
    TOC.forEach(([id]) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const d = dialog.current;
    if (zoom && d && !d.open) d.showModal();
  }, [zoom]);

  // The site uses a hash router, so contents links scroll instead of navigating.
  const jump = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <ZoomContext.Provider value={setZoom}>
      <div className="at">
        {/* ── Hero ── */}
        <header className="at-wrap at-hero">
          <BackLink />
          <div className="at-hero-head">
            <div>
              <span className="at-tag">Design systems tooling · Personal project</span>
              <h1>Atelier DS: from a business brief to an accessible design system</h1>
              <p className="at-tagline">Describe the business, not the hex codes. Get tokens, specs and code back.</p>
              <p className="at-summary">A browser tool that turns a short business brief into an accessible, documented design system, then hands developers a Markdown spec and token files for any stack.</p>
            </div>
            <dl className="at-meta">
              <div><dt>Role</dt><dd>Product design, UX, front-end engineering</dd></div>
              <div><dt>Type</dt><dd>Personal project, solo</dd></div>
              <div><dt>Shipped</dt><dd>v1 on 21 Nov 2026, update on 5 Dec 2026</dd></div>
              <div><dt>Stack</dt><dd>Vanilla JavaScript, CSS, no dependencies</dd></div>
              <div><dt>Platform</dt><dd>Any modern browser, one HTML file</dd></div>
              <div><dt>Standard</dt><dd>WCAG 2.2 AA, W3C design tokens</dd></div>
            </dl>
          </div>
          <figure className="at-proof">
            <div className="at-frame">
              <div className="at-bar"><i /><i /><i /><span>atelier-ds / Ledgerly Design System / Overview</span></div>
              <Shot eager name="04-overview" title="Editor overview" alt="Atelier DS editor overview: 337 design tokens, 17 component specs, 40 of 40 contrast pairs passing, palette scales and light and dark component previews" />
            </div>
          </figure>
          <div className="at-facts" aria-label="Key figures">
            <div><b>337</b><span>design tokens per system, light and dark</span></div>
            <div><b>17</b><span>framework-neutral component specs</span></div>
            <div><b>40</b><span>contrast pairs checked on every edit</span></div>
            <div><b>6</b><span>export formats, plus a full ZIP</span></div>
            <div><b>0</b><span>dependencies or build tools needed to run</span></div>
          </div>
        </header>

        <nav className="at-toc" aria-label="Case study sections">
          <div className="at-wrap">
            {TOC.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={active === id ? 'at-on' : undefined} aria-current={active === id ? 'true' : undefined} onClick={(e) => jump(e, id)}>{label}</a>
            ))}
          </div>
        </nav>

        {/* ── Problem ── */}
        <Band id="problem">
          <SecHead kicker="The problem" title="Design systems are worth it, and still out of reach for most small teams"
            lead="A good system makes every screen faster to build and easier to use. Building one usually takes a dedicated designer, weeks of token decisions and a separate accessibility pass. Small teams skip it and pay later in inconsistent, inaccessible UI." />
          <div className="at-take">
            <div><h3>The blank canvas</h3><p>Founders and developers without a designer don't know where to start. Picking a "nice blue" is easy; turning it into 11 balanced steps, surfaces, states and a dark mode is not.</p></div>
            <div><h3>Accessibility arrives too late</h3><p>Contrast and target-size problems are usually found in an audit after the screens are built, when every fix touches code.</p></div>
            <div><h3>Handoff loses detail</h3><p>Specs live in design files that developers can't run. Tokens get retyped by hand and drift from the source.</p></div>
            <div><h3>AI assistants need words</h3><p>Coding assistants build UI fast but can't read a design file. They need a complete written spec with real values to stay on-brand.</p></div>
          </div>
        </Band>

        {/* ── Approach ── */}
        <Band id="approach" alt>
          <div className="at-two at-wide">
            <div className="at-text">
              <SecHead kicker="Approach" title="Start from intent, finish with code" lead="I set four principles before writing any code, and used them to settle every trade-off later." />
            </div>
            <div>
              <ul className="at-list">
                <li><b>Describe the business, not the hex codes.</b> Industry, personality, audience and region drive the first draft. A brand color or an image is optional.</li>
                <li><b>Accessible by construction.</b> Every suggested theme is checked and fixed before you see it. Validation runs live on every change, in light and dark.</li>
                <li><b>Framework-neutral output.</b> One source of truth exports to Markdown, W3C DTCG JSON, CSS, SCSS, Tailwind and TypeScript, so React, Angular and anything else can use it.</li>
                <li><b>Zero install, private by default.</b> One HTML file that works offline. Uploaded images are read in the browser and never sent anywhere.</li>
              </ul>
              <p className="at-small">Primary users: founders and product managers without a designer, designers who want a validated head start, and developers who need tokens they can drop into a codebase.</p>
            </div>
          </div>
        </Band>

        {/* ── Flow ── */}
        <Band id="flow">
          <SecHead kicker="The flow" title="Five steps from brief to shipped tokens"
            lead="The whole product follows one route. The editor's navigation groups the same steps as Foundations, Components and Ship, so people always know where they are." />
          <ol className="at-route">
            {[
              ['Brief', 'Industry, product, personality, users, region, optional brand color'],
              ['Pick a theme', 'Four pre-checked directions, each with its reasoning'],
              ['Refine', 'Seven foundations and 17 components, all live'],
              ['Validate', 'WCAG 2.2 AA checks, auto-fix and color-vision preview'],
              ['Export', 'Markdown spec, token files, versioned change log'],
            ].map(([h, p], i) => (
              <li key={h}><div className="at-dot" aria-hidden="true">{i + 1}</div><div><h3>{h}</h3><p>{p}</p></div></li>
            ))}
          </ol>
          <div className="at-pair at-deep">
            <Shot name="02-brief" title="Step 1: the brief" alt="Step 1: the business brief form with industry, product type, region, personality chips and target user chips" caption="Step 1. The brief takes under a minute. Chips make multi-select audiences quick to scan." />
            <Shot name="03-themes" title="Step 2: pick a theme" alt="Step 2: four suggested themes, each with a live preview card, its rationale and a 40 of 40 contrast badge" caption="Step 2. Each theme shows a live preview, why it fits, and its contrast score." />
          </div>
        </Band>

        {/* ── Brief to theme ── */}
        <Band id="brief" alt>
          <SecHead kicker="Brief to theme" title="Rules a designer would apply, written down"
            lead="The suggestion engine is not a random palette generator. It encodes the decisions I'd make on a real project, and explains each one in plain words on the theme card." />
          <div className="at-two">
            <div>
              <p>Each of the 18 industries has four candidate hues. Each theme pairs one hue with a color scheme (analogous, complementary, split complementary or monochrome plus a pop) and a neutral temperature (cool, warm or pure gray). "More options" cycles through 12 seeds, so people can explore without starting over.</p>
              <p>Brand personality sets chroma, corner radius, shadow strength and typefaces. The audience changes sizes and states:</p>
              <ul className="at-list">
                <li>Older adults or low vision: 18px body text and darker secondary text</li>
                <li>Professionals on a B2B dashboard or internal tool: compact 14px body and denser controls</li>
                <li>Mobile-first: 44px touch targets</li>
                <li>Color-vision deficiency: teal success and orange-red error, so they differ in lightness as well as hue</li>
              </ul>
              <p>Region adds a cultural note, such as red meaning luck and rising prices in parts of East Asia, so errors should never rely on red alone.</p>
            </div>
            <Table head={['Personality', 'Chroma', 'Corners', 'Type pairing']} mono={[1]} rows={[
              ['Trustworthy', '0.150', 'Standard', 'Inter'],
              ['Premium', '0.085', 'Sharp', 'Playfair Display + Inter'],
              ['Playful', '0.190', 'Round, pill buttons', 'Nunito'],
              ['Bold and energetic', '0.210', 'Standard', 'Poppins + Inter'],
              ['Calm and minimal', '0.080', 'Soft', 'DM Sans'],
              ['Innovative', '0.170', 'Soft', 'Space Grotesk + Inter'],
              ['Friendly', '0.140', 'Round', 'Nunito Sans'],
            ]} />
          </div>
          <p className="at-small" style={{ marginTop: 20 }}>Every candidate is built into a full system, validated and auto-fixed before it is shown. In testing, all four themes for a finance brief with color-vision-deficient users scored 40 of 40.</p>
        </Band>

        {/* ── Color engine ── */}
        <Band id="color">
          <SecHead kicker="Color engine" title="Built on OKLCH, so steps look evenly spaced"
            lead="HSL lightness lies: a yellow and a blue at the same HSL lightness look nothing alike. I wrote the color math in OKLCH, a perceptual space, so every palette's 11 steps feel even and every hue lands at comparable contrast." />
          <PaletteLab />
          <div className="at-two at-wide at-rev at-deep">
            <div className="at-text">
              <h3>How the scale works</h3>
              <ul className="at-list" style={{ marginTop: 14 }}>
                <li>Each step has a fixed target lightness and a chroma curve that peaks at 500–600, so tints don't wash out and shades don't go muddy.</li>
                <li>The exact brand color is pinned to its nearest step (marked ★), so the brand survives untouched.</li>
                <li>Neutrals are capped at very low chroma and tinted toward the source hue, which keeps grays from looking dead next to the brand.</li>
                <li>Semantic tokens such as <code>action.primary</code> point at palette steps, not raw hex, so a palette change flows through both modes.</li>
              </ul>
            </div>
            <Shot name="09-extract" title="Extract colors from an image" alt="Extract colors from an image: a sample moodboard, its eight found colors with coverage percentages, and suggested primary, secondary, accent and neutral roles" caption="Start from an image instead. Shown with a sample moodboard: eight colors found and four roles suggested." />
          </div>
          <div className="at-deep">
            <h3>Extracting a palette from any image</h3>
            <p style={{ marginTop: 8 }}>People often have a logo or a moodboard rather than a hex code. The extractor downsamples the image to 160px in a canvas, skips transparent pixels and runs k-means clustering in OKLab, so clusters match what people see. Seeding picks the farthest point each time, so the same image always gives the same palette. Clusters closer than 0.05 are merged. Roles are then assigned by score: primary is the color with the best mix of coverage and chroma, secondary must sit at least 25° of hue away, and the neutral comes from the most common mid gray. Nothing leaves the browser.</p>
          </div>
        </Band>

        {/* ── Accessibility ── */}
        <Band id="a11y" alt>
          <SecHead kicker="Accessibility" title="Accessibility runs on every keystroke, not at the end"
            lead="Validation is a pure function of the system, re-run on each change. The Validation item in the sidebar shows a live count, so problems are visible from any screen." />
          <div className="at-two at-wide">
            <div className="at-text">
              <p><b>40 contrast pairs</b>, 20 in each mode: body, secondary and link text on every surface, button labels in default and hover, outline labels, focus rings and input borders at 3:1, and every status message on its tinted background. AAA passes are marked too.</p>
              <p><b>Beyond contrast:</b> body text of at least 14px, line height of at least 1.4 (WCAG 1.4.12), targets of at least 24px (WCAG 2.5.8) and 44px for mobile audiences, a 2px focus ring (WCAG 2.4.13), motion under 500ms with a reduced-motion alternative, sizes on the spacing grid, and success and error colors that differ in lightness.</p>
              <p><b>One-click fix.</b> When pairs fail, auto-fix walks the semantic aliases one palette step at a time, darker in light mode and lighter in dark mode, for up to six passes. It changes which step a role uses, never the brand color itself.</p>
              <p><b>See it as others do.</b> The preview renders a full product screen from the tokens and can simulate protanopia, deuteranopia, tritanopia and grayscale.</p>
            </div>
            <Shot name="05-validation" title="Validation" alt="Validation screen: 0 failures, 0 warnings, 16 checks passed, 40 of 40 contrast pairs pass, and a list of passing checks" caption="The validation screen sorts failures first, and every failure comes with a specific fix." />
          </div>
          <div className="at-pair at-deep">
            <Shot name="05-preview" title="Preview" alt="Preview of a sample dashboard called Ledgerly built only from the design system's tokens, dark app theme" caption="Preview: a realistic dashboard built only from the system's tokens and component specs." />
            <Shot name="05-typography" title="Typography" alt="Typography foundation screen with font choices, modular scale and text styles" caption="Typography: a modular scale with 13 named text styles from 25 typefaces." />
          </div>
        </Band>

        {/* ── Components ── */}
        <Band id="components">
          <div className="at-two at-wide at-rev">
            <div className="at-text">
              <SecHead kicker="Components" title="17 components, specified like a real system"
                lead="Button, text input, select, checkbox, radio, switch, badge, alert, card, tabs, modal, tooltip, avatar, progress, toast, table and link." />
              <p>Each spec has four tabs: design and spec, states, usage, and accessibility and API. It covers anatomy, variants, sizes, every state, a props table, do and don't guidance and keyboard and ARIA rules. Every editable property is bound to a token, such as <code>--button-radius: var(--radius-md)</code>, so the export never contains a loose value.</p>
              <p>The playground renders the component in light and dark side by side, in any variant, size and state, so people can check hover and focus without writing code.</p>
            </div>
            <Shot name="06-components" title="Button component spec" alt="Button component spec: token-bound fields on the left, a playground on the right with variant, size and state toggles and light and dark previews" caption="The button spec, with its playground in light and dark." />
          </div>
        </Band>

        {/* ── Export ── */}
        <Band id="export" alt>
          <SecHead kicker="Export" title="A handoff that developers and AI assistants can build from"
            lead="The Markdown spec is the main deliverable. For a typical system it is about 88 KB and 3,000 lines: every value, every component and the validation results, written to be read by people and by coding assistants." />
          <div className="at-two at-wide">
            <div className="at-text">
              <Table head={['File', 'Used for']} rows={[
                ['system.md', 'Full spec with front matter, tokens, components, a11y results, change log and a DTCG appendix'],
                ['tokens.json', 'W3C Design Tokens (DTCG) for Style Dictionary and other tools'],
                ['tokens.css', '456 custom properties, light and dark, plus text classes'],
                ['_tokens.scss', 'Variables, maps and a mixin'],
                ['tailwind.config.js', 'Theme mapped to the tokens'],
                ['tokens.ts', 'Typed raw values'],
                ['report.md', 'Validation report for audits'],
              ]} />
              <p style={{ marginTop: 20 }}>Everything also downloads as one ZIP. To keep the app dependency-free I wrote a small ZIP writer myself, with a CRC-32 table and stored entries. Systems carry a semantic version, and publishing a patch, minor or major version adds a note to the change log in the spec.</p>
            </div>
            <Shot name="05-export" title="Export" alt="Export screen: eight format cards and a preview of the generated Markdown spec with YAML front matter" caption="Export: pick a format, preview it, copy or download." />
          </div>
        </Band>

        {/* ── Architecture ── */}
        <Band id="build">
          <SecHead kicker="Architecture" title="One HTML file, about 3,100 lines of source, no framework"
            lead="I wanted something anyone could open by double-clicking, host anywhere and still use in five years. That ruled out a framework and a bundler, so the architecture had to stay disciplined on its own." />
          <div className="at-arch">
            <div className="at-box"><b>src/core.js</b><span>Color math, tokens, validation, theme suggestions, image extraction, exporters, ZIP writer. No DOM, so it runs and tests in Node.</span><em>1,507 lines</em></div>
            <div className="at-box"><b>src/ui.js</b><span>Screens as template functions, one state object, event delegation through data-action, storage and motion.</span><em>1,043 lines</em></div>
            <div className="at-box"><b>src/shell.css</b><span>The app's own Carbon-inspired shell, light and dark themes and motion tokens.</span><em>439 lines</em></div>
            <div className="at-box"><b>src/components.css</b><span>Styles for the generated system's components, driven only by its tokens.</span><em>113 lines</em></div>
            <div className="at-arrow">build.py joins the sources, with no packages needed ↓</div>
            <div className="at-out"><b>index.html</b><span className="at-small">about 260 KB · open from disk or any static host · works offline apart from Google Fonts</span></div>
          </div>
          <div className="at-two at-deep">
            <div className="at-text">
              <h3>Decisions that kept it fast and safe</h3>
              <ul className="at-list" style={{ marginTop: 14 }}>
                <li>Tokens and validation are memoized against a version counter, so they are rebuilt once per edit, not once per render.</li>
                <li>Typing updates only small live regions, so focus and caret never jump. Full re-renders happen on navigation.</li>
                <li>All user text is escaped before it enters a template.</li>
                <li>Saves are debounced by 900ms per system, retried once on a network error, and fall back down the storage tiers on failure.</li>
              </ul>
            </div>
            <div>
              <CopyCode />
              <div className="at-tiers">
                <div><b>Claude account</b><span>When run as a published artifact, saves privately to the viewer's account</span></div>
                <div><b>Browser storage</b><span>The default elsewhere, with workspace backup and import</span></div>
                <div><b>Memory</b><span>If storage is blocked, a warning asks people to export</span></div>
              </div>
            </div>
          </div>
        </Band>

        {/* ── App design ── */}
        <Band id="shell" alt>
          <SecHead kicker="App design" title="Designing the tool itself: quiet, so the user's system is the color on screen"
            lead="The shell borrows from IBM Carbon: IBM Plex, square corners, a dark header in both themes and one orange accent. Its gray stays out of the way of whatever palette is being built." />
          <div className="at-pair">
            <Shot name="08-library-dark" title="Library, dark theme" alt="Library home page in the dark theme with the geometric mosaic hero" caption="Dark theme, the default." />
            <Shot name="08-library-light" title="Library, light theme" alt="Library home page in the light theme with saved design system cards" caption="Light theme, with saved systems." />
          </div>
          <div className="at-take at-deep">
            <div><h3>Two kinds of motion</h3><p>Productive easing (70–240ms) for UI feedback and expressive easing (400ms) for page moments, as in Carbon. All of it is turned off under reduced motion.</p></div>
            <div><h3>One signature moment</h3><p>Switching theme reveals the new one in a circle growing from the toggle, using the View Transitions API, with a plain switch as fallback.</p></div>
            <div><h3>Honest status</h3><p>A chip in the header always says where work is saved. Banners explain storage limits in plain words instead of failing silently.</p></div>
            <div><h3>Latest update</h3><p>v1.1 added primary-tinted elevation: each shadow level can carry the brand hue, with stronger layers in dark mode, where neutral shadows disappear.</p></div>
          </div>
        </Band>

        {/* ── Lessons ── */}
        <Band id="learned">
          <div className="at-sec-head">
            <span className="at-kicker">Lessons</span>
            <h2>What I learned</h2>
            <p className="at-quote">The most useful design decisions were the ones I wrote down as rules, because a rule can be checked, explained and exported.</p>
          </div>
          <div className="at-take">
            <div><h3>Fix the mapping, not the brand</h3><p>Changing a base color to pass contrast would break the brand people came in with. Moving semantic aliases along the scale fixes contrast and keeps the brand color exact.</p></div>
            <div><h3>Explain every suggestion</h3><p>A theme with a written reason ("teal success so it differs in lightness from error") is easier to trust and to defend to a stakeholder than a nicer-looking one without.</p></div>
            <div><h3>Constraints sharpen architecture</h3><p>With no framework, a DOM-free core was the only way to stay sane. It made the logic testable in Node and kept exporters identical to what the UI shows.</p></div>
            <div><h3>Plan for sandboxed hosts</h3><p>Some hosts limit downloads to certain file types or block storage. Each format can be copied as well as downloaded, and every storage failure is explained in plain words.</p></div>
          </div>
          <div className="at-deep at-card">
            <h3>What's next</h3>
            <div className="at-next">
              <div><h3>Accounts with cloud sync</h3><p>Design systems that follow people to any device, instead of living in one browser.</p></div>
              <div><h3>Teams and sharing</h3><p>Shared workspaces, so a design system can be reviewed and owned by a team rather than one person.</p></div>
            </div>
          </div>
          <p className="at-foot">Screenshots are from the working app. "Ledgerly" and the moodboard are sample content.</p>
        </Band>

        <dialog ref={dialog} aria-label="Screen, full size" onClose={() => setZoom(null)} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
          <form method="dialog"><span>{zoom?.title}</span><button type="submit" autoFocus>Close</button></form>
          {zoom && <img src={zoom.src} alt={zoom.alt} />}
        </dialog>
      </div>
      <NextCaseStudy currentSlug="atelier-ds" />
    </ZoomContext.Provider>
  );
}
