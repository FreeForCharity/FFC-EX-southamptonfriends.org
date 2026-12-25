#!/usr/bin/env python3
"""Parity fixes from the 2026-12-25 page-by-page comparison with the live site.

Builds the search page (public/search/) from the live site's own result cards,
brings back the header search and the live not-found wording, and repairs small
capture faults. Safe to run twice.

  python3 scripts/sf-parity-2026-12-25.py <folder with the saved live search pages and pictures>
"""
import glob
import html
import json
import os
import re
import shutil
import sys

GRAB = sys.argv[1]
LIVE = 'https://southamptonfriends.org'
PAGES = sorted(glob.glob('public/**/index.html', recursive=True))
BODY = r'<main class="content" id="genesis-content">'


def read(p):
    with open(p, encoding='utf-8') as fh:
        return fh.read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='') as fh:
        fh.write(s)


CSS_OLD = '.search-toggle,.header-search-wrap,.toggle-header-search,.wp-block-search,.widget_search,form[role=search]{'
CSS_NEW = '.search-toggle,.wp-block-search,.widget_search{'
CSS_ADD = [
    # The footer strip took its background from the first <footer>, which on posts is a pale one.
    '#ffc-standard-footer{background:#211b1a!important}',
    '#ffc-standard-footer nav a{display:inline-block;white-space:nowrap}',
    '@media (max-width:600px){#philadelphia-yearly-meeting-of-friends{clear:both}}',
]
FORM = re.compile(r'(<form class="search-form" method="get" action=)"[^"]*"')

for p in PAGES:
    if p.startswith('public/search/'):
        continue
    s = read(p)
    s = s.replace(CSS_OLD, CSS_NEW)
    for rule in CSS_ADD:
        if rule not in s:
            s = s.replace('<style id="ffc-static-site">', '<style id="ffc-static-site">' + rule, 1)
    s = FORM.sub(r'\1"/search/"', s)
    s = s.replace('<meta content="/?s={s}" itemprop="target">', '<meta content="/search/?s={s}" itemprop="target">')
    s = s.replace('Genesis Framework</a> · Log in</p>', 'Genesis Framework</a></p>')
    # The theme wrote "tel:tel:..." (letters as character codes), which phones cannot dial.
    s = re.sub(
        r'href="(tel:[^"]*)"',
        lambda m: 'href="%s"' % html.unescape(m.group(1)).replace('tel:tel:', 'tel:'),
        s,
    )
    # Comments need WordPress; the form is not on the copy, so the count is plain text.
    s = re.sub(r'<a href="[^"]*#respond">(No comments yet)</a>', r'\1', s)
    s = s.replace('More information at /  or', 'More information at https://southamptonfriends.org  or')
    if p == 'public/index.html' and 'ffc-old-search' not in s:
        s = s.replace(
            '</title>',
            '</title>\n<script id="ffc-old-search">if(/[?&]s=/.test(location.search))'
            'location.replace("/search/"+location.search);</script>',
            1,
        )
    if p == 'public/vigil-for-racial-justice/index.html':
        # Linked straight from Facebook in 2020; that address expired. Same photo as the post's own picture.
        s = re.sub(r'data-src="https://scontent[^"]*"', 'data-src="../wp-content/uploads/2020/08/Vigal-Pic.jpg"', s)
    # One "../" too many: it only worked because browsers stop at the top folder.
    s = re.sub(r"(href=')(?:\.\./)+(fonts\.googleapis\.com)", r'\1/\2', s)
    write(p, s)

# Pictures the live search uses, at the size it uses them.
def save(url):
    path = url.split('.org', 1)[1]
    src = os.path.join(GRAB, 'img_' + os.path.basename(path))
    dst = 'public' + path
    if not os.path.exists(dst):
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(src, dst)
    return path


save(LIVE + '/wp-content/uploads/2020/08/Vigal-Pic.jpg')

cards = []
for n in ['sf-empty.html'] + ['sf-empty%d.html' % i for i in range(2, 6)]:
    cards += re.findall(r'<article.*?</article>', read(os.path.join(GRAB, n)), flags=re.S)
assert len(cards) == 17, len(cards)


def page_text(path):
    s = read('public/' + path + 'index.html') if path != 'please-donate/' else ''
    m = re.search(r'<div class="entry-content" itemprop="text">(.*?)</div><footer class="entry-footer">', s, re.S) or re.search(
        BODY + '(.*?)</main>', s, re.S
    )
    t = m.group(1) if m else ''
    t = re.sub(r'<(script|style)\b.*?</\1>', ' ', t, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t))).strip()


items = []
for c in cards:
    path = re.search(r'rel="bookmark" href="%s/([^"]*)"' % re.escape(LIVE), c).group(1)
    title = html.unescape(re.search(r'rel="bookmark" href="[^"]*">(.*?)</a>', c, re.S).group(1))
    for u in set(re.findall(re.escape(LIVE) + r'/wp-content/uploads/[^\s",]+', c)):
        save(u)
    excerpt = html.unescape(re.sub(r'<[^>]+>', ' ', re.search(r'itemprop="text"><p>(.*?)</p>', c, re.S).group(1)))
    text = page_text(path) or excerpt
    items.append({'t': title, 'x': text, 'h': c.replace(LIVE, '')})

shell = read('public/category/uncategorized/index.html').replace('../../', '../')
shell = re.sub(r'<title>.*?</title>', '<title>Search | Southampton Friends Meeting</title>', shell, count=1, flags=re.S)
shell = re.sub(r'<body class="[^"]*"', '<body class="search search-results wp-embed-responsive wp-theme-genesis '
               'wp-child-theme-navigation-pro header-full-width full-width-content genesis-breadcrumbs-hidden"', shell, count=1)
shell = re.sub(r"<link rel=['\"]next['\"][^>]*>\n?", '', shell)
shell = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', '', shell, flags=re.S)
shell = re.sub(r'<meta (?:property|name)="(?:og|twitter):[^>]*>\n?', '', shell)
shell = shell.replace(LIVE + '/category/uncategorized/', LIVE + '/search/')
shell = re.sub(
    r'<div class="archive-description.*?(<div class="site-inner">)',
    '<div class="archive-description"><div class="description-wrap"><h1 class="archive-title">Search</h1></div></div>\\1',
    shell, count=1, flags=re.S)
main = '<div class="entry"><p>Search needs JavaScript. Please use the menu to find a page.</p></div>'
shell = re.sub('(' + BODY + ').*?</main>', lambda m: m.group(1) + main + '</main>', shell, count=1, flags=re.S)
data = json.dumps(items, ensure_ascii=False).replace('</', '<\\/')
script = '<script>var ffcSearchItems = %s;</script>\n<script src="/ffc-search.js"></script>\n' % data
# Before the lazy-loading script, so pictures in the results load the same way.
anchor = '<script id="smush-lazy-load-js-before">'
assert anchor in shell
write('public/search/index.html', shell.replace(anchor, script + anchor, 1))

nf = read(os.path.join(GRAB, 'sf-404.html'))
frag = re.search(BODY + '(.*?)</main>', nf, re.S).group(1)
frag = FORM.sub(r'\1"/search/"', frag).replace(LIVE + '/?s={s}', '/search/?s={s}').replace(LIVE + '/', '/')
write('scripts/not-found-main.html', frag + '\n')
print(len(PAGES), 'pages,', len(items), 'search entries')
