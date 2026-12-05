import React from 'react';
import BackLink from '../components/layout/BackLink';
import NextCaseStudy from '../components/case/NextCaseStudy';
import renderSections from '../content/smartvision/render.js';
import bodyHtml from '../content/smartvision/body.html?raw';

/* Clarix IDP: bespoke case study page.
   The markup, CSS and section data are imported from the standalone case study by
   scripts/import-smartvision.mjs: classes are prefixed `sv-` and every CSS rule is
   scoped under `.sv` (src/styles/smartvision.css), so nothing leaks into the site.
   This component adds what the standalone page's script did: the generated sections,
   the screen lightbox and the active-section highlight in the contents bar. */

const BODY = bodyHtml.replace(/%BASE%/g, import.meta.env.BASE_URL);

// Prefix class names in markup generated at runtime, to match the scoped CSS.
const px = (html: string) =>
  html.replace(/class="([^"]*)"/g, (_, c: string) => `class="${c.split(/\s+/).filter(Boolean).map((x) => `sv-${x}`).join(' ')}"`);

export default function SmartVisionCaseStudy() {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    renderSections(root, px);

    const ac = new AbortController();
    const { signal } = ac;

    // In-page links: the site uses a hash router, so "#section" must scroll, not navigate.
    root.addEventListener('click', (e) => {
      const a = (e.target as Element).closest('a[href^="#"]');
      if (!a) return;
      e.preventDefault();
      const id = a.getAttribute('href')!.slice(1);
      const target = id === 'top' ? null : root.querySelector(`#${CSS.escape(id)}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }, { signal });

    // Lightbox for the screens.
    const lb = root.querySelector<HTMLDialogElement>('#lb');
    const lbi = root.querySelector<HTMLImageElement>('#lbi');
    const lbt = root.querySelector<HTMLElement>('#lbt');
    root.querySelectorAll<HTMLButtonElement>('.sv-zoom').forEach((b) => {
      b.setAttribute('aria-label', `Enlarge: ${b.dataset.title}`);
      b.addEventListener('click', () => {
        const img = b.querySelector('img');
        if (!lb || !lbi || !img) return;
        lbi.src = img.src; lbi.alt = img.alt;
        if (lbt) lbt.textContent = b.dataset.title || '';
        if (!lb.open) lb.showModal();
      }, { signal });
    });
    lb?.addEventListener('click', (e) => { if (e.target === lb) lb.close(); }, { signal });

    // Highlight the current section in the contents bar.
    const links = [...root.querySelectorAll<HTMLAnchorElement>('nav.sv-toc a')];
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle('sv-on', a.getAttribute('href') === `#${e.target.id}`));
    }), { rootMargin: '-40% 0px -55% 0px' });
    root.querySelectorAll('[data-sv-main] section[id]').forEach((s) => io.observe(s));

    return () => { ac.abort(); io.disconnect(); };
  }, []);

  return (
    <div className="sv">
      <div className="sv-wrap" style={{ paddingTop: 'clamp(40px,5vw,72px)' }}>
        <BackLink />
      </div>
      {/* Static, self-authored markup generated from the case study source. */}
      <div ref={ref} className="sv-content" dangerouslySetInnerHTML={{ __html: BODY }} />
      <NextCaseStudy currentSlug="clarix" />
    </div>
  );
}
