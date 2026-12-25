#!/usr/bin/env node
/**
 * Re-wrap the policy pages of a 702 static clone in the CLONED site's own
 * header, footer, colours and fonts.
 *
 * Why: a clone keeps the template's Next.js policy routes (privacy, cookies,
 * terms, ...). Built as-is they render inside the TEMPLATE layout, with its own
 * header, footer ("Website hosted by ..."), colours and a second cookie banner,
 * so they look like another website (Clarke, nj4israel.org copy, 2026-12-06:
 * "the info in the new page footer does not seem to match that of the main
 * home footer" / "the colors are totally off brand for the site").
 *
 * What: after `next build`, for each policy page in out/, take the page's
 * <main> content, drop the template's class attributes (its colours and type
 * scale), and put it inside the clone's home page in place of that page's own
 * content region. The home page already carries the FFC footer strip and the
 * one cookie notice (integrate-clone-into-nextjs.mjs adds them), so the result
 * has exactly one of each, in the site's own design.
 *
 * Self-contained on purpose: integrate copies this file into the FFC-EX repo
 * and appends it to the repo's build script, so the repo's own Pages deploy
 * produces the same output as the 702 run.
 *
 *   node scripts/ffc-wrap-policy-pages.mjs [outDir]       (default: out)
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const POLICY_ROUTES = [
  'privacy-policy',
  'cookie-policy',
  'terms-of-service',
  'donation-policy',
  'vulnerability-disclosure-policy',
  'security-acknowledgements',
  'accessibility-statement',
];

export const WRAP_MARKER = 'ffc-policy-content';

/**
 * Find the element that opens at `start` (index of its `<`) and return the
 * index just past its matching close tag, counting nested tags of the same
 * name. -1 when unbalanced.
 */
function matchingClose(html, start, tag) {
  const re = new RegExp(`<(/?)${tag}(?=[\\s>/])[^>]*>`, 'gi');
  re.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) {
      depth--;
      if (depth === 0) return re.lastIndex;
    } else if (!m[0].endsWith('/>')) {
      depth++;
    }
  }
  return -1;
}

/** Locate the content region of a page: [innerStart, innerEnd] or null. */
export function contentRegion(html) {
  const candidates = [
    /<main(?=[\s>])[^>]*>/i,
    /<(div|section)\b[^>]*(?<![\w-])id=["']?main-content(?=["'\s>])[^>]*>/i,
    /<(div|section)\b[^>]*(?<![\w-])id=["']?content(?=["'\s>])[^>]*>/i,
    /<(div|section)\b[^>]*(?<![\w-])class=["'](?:[^"']*\s)?site-content(?=["'\s])[^>]*>/i,
    /<(div|section)\b[^>]*(?<![\w-])id=["']?primary(?=["'\s>])[^>]*>/i,
    // Elementor theme-builder sites (Hello / ElementsKit) have no <main>: the page body is the wp-page block.
    /<div\b[^>]*\sdata-elementor-type=["']wp-page["'][^>]*>/i,
    /<article(?=[\s>])[^>]*>/i,
  ];
  for (const re of candidates) {
    const m = re.exec(html);
    if (!m) continue;
    const tag = /^<([a-z0-9]+)/i.exec(m[0])[1].toLowerCase();
    const end = matchingClose(html, m.index, tag);
    if (end === -1) continue;
    const innerStart = m.index + m[0].length;
    const innerEnd = html.lastIndexOf('</', end - 1);
    if (innerEnd >= innerStart) return [innerStart, innerEnd];
  }
  return null;
}

/** The template page's <main> inner HTML with its styling classes removed. */
export function policyBody(policyHtml) {
  const s = String(policyHtml);
  // Older FFC-EX repos wrap the policy text in <article> with no <main>.
  const r = /<main(?=[\s>])[^>]*>/i.exec(s) || /<article(?=[\s>])[^>]*>/i.exec(s);
  if (!r) return null;
  const end = matchingClose(s, r.index, /^<([a-z]+)/i.exec(r[0])[1].toLowerCase());
  if (end === -1) return null;
  let inner = s.slice(r.index + r[0].length, s.lastIndexOf('</', end - 1));
  // Next's RSC payload and any template scripts stay behind.
  inner = stripUntilStable(inner, /<script\b[\s\S]*?<\/script\b[^>]*>/gi);
  // Template colours, sizes and fonts live in class/style; the site's own CSS
  // styles bare h1/h2/p/ul/a, which is the point.
  inner = inner.replace(/\s(class|style)=("[^"]*"|'[^']*')/gi, '');
  return inner.trim();
}

/**
 * Remove every match, again until nothing changes, so a removal cannot splice
 * a new match together (`<scr<script></script>ipt>`). The input is this
 * site's own build output, not user content, but the copy should not depend
 * on that.
 */
function stripUntilStable(html, re) {
  let prev;
  let cur = html;
  do {
    prev = cur;
    cur = cur.replace(re, '');
  } while (cur !== prev);
  return cur;
}

const URL_ATTRS =
  /(\s(?:src|href|poster|action|data-src|data-bg|data-background|data-lazy-src)=)(["'])([^"']*)\2/gi;
const SRCSET_ATTRS = /(\s(?:srcset|data-srcset|data-lazy-srcset)=)(["'])([^"']*)\2/gi;

/** Prefix a document-relative URL with `up`; leave absolute, root, fragment and scheme URLs. */
function lift(url, up) {
  const u = url.trim();
  if (!u || /^(?:[a-z][a-z0-9+.-]*:|\/|#|\?|\{)/i.test(u)) return url;
  return up + u;
}

/**
 * httrack writes document-relative links (`wp-content/...`, `about/index.html`).
 * The shell is the home page, but the wrapped page lives `depth` folders down,
 * so every relative reference has to climb back up or it 404s. Rewriting
 * (rather than a <base> tag) keeps in-page `#anchors` working and stays
 * correct under a Pages basePath.
 */
export function liftRelativeUrls(html, depth, prefix) {
  const up = prefix ?? '../'.repeat(depth);
  if (!up) return html;
  return String(html)
    .replace(URL_ATTRS, (m, a, q, v) => `${a}${q}${lift(v, up)}${q}`)
    .replace(
      SRCSET_ATTRS,
      (m, a, q, v) =>
        `${a}${q}${v
          .split(',')
          .map((c) => c.replace(/^(\s*)(\S+)/, (x, sp, url) => sp + lift(url, up)))
          .join(',')}${q}`,
    )
    .replace(
      /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
      (m, a, css, z) => a + liftCssUrls(css, up) + z,
    )
    .replace(/(\sstyle=)(?:"([^"]*)"|'([^']*)')/gi, (m, a, dq, sq) =>
      dq !== undefined ? `${a}"${liftCssUrls(dq, up)}"` : `${a}'${liftCssUrls(sq, up)}'`,
    );
}

/**
 * CSS `url()` only: inside <style> and style="" — never inline JS, where
 * `new URL(x)` would be rewritten into a syntax error. `&quot;`/`&#39;` count
 * as quotes because style attributes carry them entity-encoded.
 */
function liftCssUrls(css, up) {
  return css.replace(
    /(?<![\w$.-])(url\(\s*)("|'|&quot;|&#39;|&#x27;)?((?:(?!&quot;|&#39;|&#x27;)[^"')])+?)\2?(\s*\))/gi,
    (m, a, q = '', v, z) => `${a}${q}${lift(v, up)}${q}${z}`,
  );
}

function titleOf(html) {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(String(html));
  return m ? m[1].trim() : null;
}

/**
 * Put `policyHtml`'s content into `shellHtml` (the clone's home page).
 * Returns null when either page lacks a usable region, so the caller keeps
 * the original page rather than shipping a broken one.
 */
export function wrapPolicyPage(shellHtml, policyHtml, route, depthOverride, prefix) {
  const shell = String(shellHtml);
  const body = policyBody(policyHtml);
  const region = contentRegion(shell);
  const depth = depthOverride ?? (route ? String(route).split('/').filter(Boolean).length : 0);
  if (!body || !region) return null;
  const block =
    `<div id="${WRAP_MARKER}" style="max-width:860px;margin:40px auto;padding:0 20px;` +
    `line-height:1.7">${body}</div>`;
  // Lift only the shell's own URLs; the policy body's links are root-relative.
  let out =
    liftRelativeUrls(shell.slice(0, region[0]), depth, prefix) +
    block +
    liftRelativeUrls(shell.slice(region[1]), depth, prefix);
  // The shell's menu marks Home as the current page; a policy page is not Home.
  out = out
    .replace(/\s(?:current-menu-item|current_page_item)(?=[\s"'])/g, '')
    .replace(/\saria-current=["']page["']/g, '');
  const title = titleOf(policyHtml);
  if (title) out = out.replace(/<title[^>]*>[\s\S]*?<\/title>/i, () => `<title>${title}</title>`);
  // The shell is the home page: its canonical and description describe `/`.
  // Keep its origin so the policy page's own canonical can be absolute (Lighthouse
  // fails a relative canonical).
  const shellCanonical = /<link\b[^>]*rel=["']canonical["'][^>]*href=["'](https?:\/\/[^/"']+)/i.exec(shell);
  const origin = shellCanonical ? shellCanonical[1] : '';
  out = out.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '');
  out = out.replace(/<meta\b[^>]*name=["']description["'][^>]*>/gi, '');
  out = out.replace(
    /<meta\b[^>]*(?:property|name)=["'](?:og|twitter):(?:url|title|description)["'][^>]*>/gi,
    '',
  );
  out = stripUntilStable(
    out,
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script\b[^>]*>/gi,
  );
  // Carry the policy page's own description (Lighthouse SEO wants one).
  const desc = /<meta\b[^>]*name=["']description["'][^>]*>/i.exec(String(policyHtml));
  if (desc) out = out.replace(/<\/title>/i, (m) => m + desc[0]);
  if (route) {
    out = out.replace(
      /<\/title>/i,
      () => `</title><link rel="canonical" href="${origin}/${route}${depthOverride === 0 ? '' : '/'}">`,
    );
  }
  return out;
}

/** A page Next.js rendered (it loads /_next/ chunks), not a cloned WordPress page. */
export function isNextBuilt(html) {
  return /<script\b[^>]*\ssrc=["'][^"']*\/_next\/static\//i.test(String(html));
}

/** Re-wrap every policy page present in outDir. Returns the routes changed. */
export function wrapPolicyPages(outDir) {
  const shellPath = join(outDir, 'index.html');
  if (!existsSync(shellPath)) return [];
  const shell = readFileSync(shellPath, 'utf8');
  const done = [];
  for (const route of POLICY_ROUTES) {
    // trailingSlash: true exports route/index.html; the default exports
    // route.html beside index.html (falloutshelterecovillage.org), one level up.
    const found = [
      [join(outDir, route, 'index.html'), undefined],
      [join(outDir, `${route}.html`), 0],
    ].filter(([p]) => existsSync(p));
    for (const [p, depth] of found) {
      const page = readFileSync(p, 'utf8');
      if (page.includes(`id="${WRAP_MARKER}"`)) continue;
      // Only the template's own (Next-built) policy pages. A policy page the
      // cloned site had itself is already in its design (instituteofforgiveness.org).
      if (!isNextBuilt(page)) continue;
      const wrapped = wrapPolicyPage(shell, page, route, depth);
      if (!wrapped) continue;
      writeFileSync(p, wrapped);
      if (!done.includes(route)) done.push(route);
    }
  }
  return done;
}

/**
 * The not-found page is served at ANY missing path, so the shell's relative
 * links are made root-absolute rather than lifted by a fixed depth. Without
 * this the 404 renders the template's own design and "Website hosted by"
 * footer instead of the site's (southamptonfriends.org review, 2026-12-14).
 */
export function wrapNotFoundPages(outDir) {
  const shellPath = join(outDir, 'index.html');
  if (!existsSync(shellPath)) return [];
  const shell = readFileSync(shellPath, 'utf8');
  const done = [];
  for (const rel of ['404.html', join('404', 'index.html'), join('_not-found', 'index.html')]) {
    const p = join(outDir, rel);
    if (!existsSync(p)) continue;
    const page = readFileSync(p, 'utf8');
    if (page.includes(`id="${WRAP_MARKER}"`) || !isNextBuilt(page)) continue;
    let wrapped = wrapPolicyPage(shell, page, null, 0, '/');
    if (!wrapped) continue;
    wrapped = withSiteNotFound(wrapped);
    wrapped = wrapped.replace(/<\/title>/i, () => '</title><meta name="robots" content="noindex">');
    writeFileSync(p, wrapped);
    done.push(rel);
  }
  return done;
}

/**
 * When the live site has its own not-found page, show that one: its <main>
 * content is kept in scripts/not-found-main.html, with the theme's body class.
 */
function withSiteNotFound(html) {
  const file = join(dirname(fileURLToPath(import.meta.url)), 'not-found-main.html');
  if (!existsSync(file)) return html;
  const region = contentRegion(html);
  if (!region) return html;
  return (html.slice(0, region[0]) + readFileSync(file, 'utf8') + html.slice(region[1]))
    .replace(/(<body class=")[^"]*(")/, '$1error404 wp-embed-responsive wp-theme-genesis wp-child-theme-navigation-pro header-full-width full-width-content genesis-breadcrumbs-hidden$2');
}

/**
 * Next also exports the not-found page as 404/index.html and _not-found/index.html.
 * GitHub Pages serves those at /404/ and /_not-found/ with status 200 (the live site
 * answers 404 there). Pages uses 404.html for every missing URL, so drop the two copies.
 */
export function dropNotFoundRoutes(outDir) {
  const dropped = [];
  for (const dir of ['404', '_not-found']) {
    const p = join(outDir, dir);
    if (existsSync(join(outDir, '404.html')) && existsSync(join(p, 'index.html'))) {
      rmSync(p, { recursive: true, force: true });
      dropped.push(dir + '/');
    }
  }
  return dropped;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outDir = resolve(process.argv[2] || 'out');
  const done = wrapPolicyPages(outDir);
  const nf = wrapNotFoundPages(outDir);
  if (nf.length) console.log(`[ffc-wrap-policy-pages] ${nf.join(', ')} wrapped in the site's own design`);
  const dropped = dropNotFoundRoutes(outDir);
  if (dropped.length) console.log(`[ffc-wrap-policy-pages] dropped ${dropped.join(', ')} (404.html covers them)`);
  console.log(
    `[ffc-wrap-policy-pages] ${done.length ? done.join(', ') : 'no policy pages'} wrapped in the site's own design`,
  );
}
