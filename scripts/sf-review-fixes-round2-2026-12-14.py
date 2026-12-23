#!/usr/bin/env python3
"""Southampton Friends copy fixes, pre-cutover review round 2 (2026-12-14). Idempotent.

Run after scripts/sf-review-fixes-2026-12-14.py:  python3 scripts/sf-review-fixes-round2-2026-12-14.py .

- header: hide the "Show Search" magnifier; the search box it opens is already hidden (no search on a static site)
- links: "about-us/index.html" -> "about-us/", so the address bar shows the same URLs as the live site
- head: drop the second, identical rel=canonical the capture left on most pages
- head: og:image / og:image:secure_url / twitter:image must be absolute for link previews
- JSON-LD: absolute "url" values, and no SearchAction (its /search/ target does not exist on a static site)
- home: titles on the Google Maps and Facebook iframes (screen readers; Lighthouse frame-title)
- EQAT "indigenous solidarity action" page is gone (404 on eqat.org): link the Wayback Machine copy instead
- theme footer: drop the "WordPress" credit (the copy is not WordPress any more; theme credit kept)
"""
import json, os, re, sys

SITE = 'https://southamptonfriends.org'
pub = os.path.join(sys.argv[1], 'public')

HIDE_OLD = '.header-search-wrap,'
HIDE_NEW = '.header-search-wrap,.toggle-header-search,'
INDEX_HREF = re.compile(r'(<(?:a|link)\b[^>]*?\shref=)(["\'])((?:\.\./)*(?:[A-Za-z0-9_\-]+/)*)index\.html(#[^"\']*)?\2', re.I)
CANONICAL = re.compile(r'[ \t]*<link rel="canonical" href="([^"]*)" />\n?')
SHARE_IMG = re.compile(r'(<meta (?:property="og:image(?::secure_url)?"|name="twitter:image") content=")(/[^"]*")')
LDJSON = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)


def fix_index_href(m):
    path = m.group(3) or './'
    return f'{m.group(1)}{m.group(2)}{path}{m.group(4) or ""}{m.group(2)}'


def dedupe_canonical(t):
    seen = []

    def keep(m):
        if m.group(1) in seen:
            return ''
        seen.append(m.group(1))
        return m.group(0)

    return CANONICAL.sub(keep, t)


def fix_ld(node):
    if isinstance(node, dict):
        pa = node.get('potentialAction')
        if isinstance(pa, dict) and pa.get('@type') == 'SearchAction':
            del node['potentialAction']
        for k, v in list(node.items()):
            if k == 'url' and isinstance(v, str) and v.startswith('/'):
                node[k] = SITE + v
            else:
                fix_ld(v)
    elif isinstance(node, list):
        for v in node:
            fix_ld(v)


def fix_ld_block(m):
    try:
        data = json.loads(m.group(2))
    except ValueError:
        return m.group(0)
    before = json.dumps(data, sort_keys=True)
    fix_ld(data)
    if json.dumps(data, sort_keys=True) == before:
        return m.group(0)
    return m.group(1) + json.dumps(data, separators=(',', ':')).replace('/', '\\/') + m.group(3)


IFRAME_TITLES = (('<iframe data-src="https://www.google.com/maps/embed', 'Map to Southampton Friends Meeting'),
                 ('<iframe data-src="https://www.facebook.com/plugins/page.php', 'Southampton Friends Meeting on Facebook'))

stats = {}
for root, _, files in os.walk(pub):
    for f in files:
        if not f.endswith('.html'):
            continue
        p = os.path.join(root, f)
        t0 = t = open(p, encoding='utf-8', errors='surrogateescape').read()
        if HIDE_OLD in t and HIDE_NEW not in t:
            t = t.replace(HIDE_OLD, HIDE_NEW, 1)
            stats['search toggle hidden'] = stats.get('search toggle hidden', 0) + 1
        for name, fn in (('index.html links', lambda s: INDEX_HREF.sub(fix_index_href, s)),
                         ('duplicate canonical', dedupe_canonical),
                         ('share image absolute', lambda s: SHARE_IMG.sub(lambda m: m.group(1) + SITE + m.group(2), s)),
                         ('json-ld', lambda s: LDJSON.sub(fix_ld_block, s))):
            t2 = fn(t)
            if t2 != t:
                t = t2
                stats[name] = stats.get(name, 0) + 1
        for start, title in IFRAME_TITLES:
            if start in t and f'<iframe title="{title}"' not in t:
                t = t.replace(start, f'<iframe title="{title}"' + start[len('<iframe'):])
                stats['iframe title'] = stats.get('iframe title', 0) + 1
        dead = 'https://www.eqat.org/indigenous_solidarity_action'
        if f'"{dead}"' in t:
            t = t.replace(f'"{dead}"', '"https://web.archive.org/web/20230609072502/https://www.eqat.org/indigenous_solidarity_action"')
            stats['EQAT dead link'] = stats.get('EQAT dead link', 0) + 1
        wp_credit = ' · <a href="https://wordpress.org/">WordPress</a>'
        if wp_credit in t:
            t = t.replace(wp_credit, '')
            stats['WordPress credit'] = stats.get('WordPress credit', 0) + 1
        if t != t0:
            open(p, 'w', encoding='utf-8', errors='surrogateescape').write(t)
            stats['files'] = stats.get('files', 0) + 1
print(stats)
