#!/usr/bin/env python3
"""Southampton Friends copy fixes (2026-12-14 live review). Idempotent.

- drop the Cloudflare Web Analytics beacon (reports into the old zone's token)
- drop WordPress emoji loader/settings/styles (fetches s.w.org on every page)
- footer strip: link all six policy pages
- cookie notice: point at the cookie policy
- footer strip: readable text colour on the theme's dark footer (was #554948 on #211b1a, ~2:1)
- footer strip: FFC "Manage this site" link (footer standard 2026-12-13)
"""
import os, re, sys

pub = os.path.join(sys.argv[1], 'public')
BEACON = re.compile(r'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', re.I)
EMOJI_SETTINGS = re.compile(r'<script id="wp-emoji-settings"[^>]*>.*?</script>\s*', re.S)
EMOJI_LOADER = re.compile(r'<script type="module">\s*/\*! This file is auto-generated \*/\s*const a=JSON\.parse\(document\.getElementById\("wp-emoji-settings"\).*?</script>\s*', re.S)
EMOJI_STYLE = re.compile(r"<style id='wp-emoji-styles-inline-css'>.*?</style>\s*", re.S)
A = 'style="color:inherit;text-decoration:underline;margin:0 .5em"'
OLD_NAV = (f'<a href="/privacy-policy/" {A}>Privacy Policy</a>'
           f'<a href="/terms-of-service/" {A}>Terms of Service</a></nav>')
POLICIES = [('privacy-policy', 'Privacy Policy'), ('cookie-policy', 'Cookie Policy'),
            ('terms-of-service', 'Terms of Service'), ('donation-policy', 'Donation Policy'),
            ('vulnerability-disclosure-policy', 'Vulnerability Disclosure'),
            ('security-acknowledgements', 'Security Acknowledgements')]
NEW_NAV = ''.join(f'<a href="/{r}/" {A}>{t}</a>' for r, t in POLICIES) + '</nav>'
COOKIE_OLD = 'See our <a href="/privacy-policy/" style="color:inherit;text-decoration:underline">Privacy Policy</a>.'
COOKIE_NEW = 'See our <a href="/cookie-policy/" style="color:inherit;text-decoration:underline">Cookie Policy</a>.'

COOKIE_SETTINGS = 'id="ffc-cookie-settings" style="color:inherit;text-decoration:underline">Cookie settings</a>'
MANAGE = (' | <a href="https://github.com/FreeForCharity/FFC-EX-southamptonfriends.org#manage-this-site" '
          'style="color:inherit;text-decoration:underline">Manage this site</a>')

STRIP_CSS = '#ffc-standard-footer,#ffc-standard-footer a{color:#e8e2df!important}'
STATIC_STYLE = '<style id="ffc-static-site">'

stats = {}
for root, _, files in os.walk(pub):
    for f in files:
        if not f.endswith('.html'):
            continue
        p = os.path.join(root, f)
        t0 = t = open(p, encoding='utf-8', errors='surrogateescape').read()
        for name, rx in (('beacon', BEACON), ('emoji settings', EMOJI_SETTINGS),
                         ('emoji loader', EMOJI_LOADER), ('emoji style', EMOJI_STYLE)):
            t, n = rx.subn('', t)
            if n:
                stats[name] = stats.get(name, 0) + n
        if OLD_NAV in t:
            t = t.replace(OLD_NAV, NEW_NAV); stats['footer nav'] = stats.get('footer nav', 0) + 1
        if COOKIE_OLD in t:
            t = t.replace(COOKIE_OLD, COOKIE_NEW); stats['cookie link'] = stats.get('cookie link', 0) + 1
        if COOKIE_SETTINGS in t and 'Manage this site' not in t:
            t = t.replace(COOKIE_SETTINGS, COOKIE_SETTINGS + MANAGE); stats['manage link'] = stats.get('manage link', 0) + 1
        if STATIC_STYLE in t and STRIP_CSS not in t:
            t = t.replace(STATIC_STYLE, STATIC_STYLE + STRIP_CSS, 1); stats['strip contrast'] = stats.get('strip contrast', 0) + 1
        # theme footer: the WordPress "Log in" link points at an admin that no longer exists
        t2 = re.sub(r' · <a href="[^"]*wp-login[^"]*">Log in</a>', '', t)
        if t2 != t:
            t = t2; stats['dead Log in link'] = stats.get('dead Log in link', 0) + 1
        if t != t0:
            open(p, 'w', encoding='utf-8', errors='surrogateescape').write(t)
            stats['files'] = stats.get('files', 0) + 1
print(stats)
