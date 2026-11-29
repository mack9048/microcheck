#!/usr/bin/env python3
"""Build the MicroCheck multi-page site.

page.html is the home page and the single source of the shared parts
(styles, icons, header, footer, cart, menus, main script). Each file in
pages/ is one inner page: a meta comment, the page's <main> content, and
optionally its own script after <!--script-->. {{section:ID}} pulls the
<section id="ID"> block from the home page, so shared blocks live once.

Output: index.html + one .html per page, with styles in assets/site.css
and the main script in assets/site.js.

Run:  python3 build.py
"""
import os, re, html

ROOT = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(ROOT, 'page.html'), encoding='utf-8').read()

def cut(s, start, end, include_end=False):
    a = s.index(start); b = s.index(end, a)
    return s[a:b + (len(end) if include_end else 0)]

style = cut(src, '<style>', '</style>', True)
css = style[len('<style>'):-len('</style>')]
fonts = '\n'.join(re.findall(r'<link rel="(?:preconnect|stylesheet)"[^>]*>', src.split('<style>')[0]))
body_start = src.index('</style>') + len('</style>')
main_open = src.index('<main id="top">')
main_close = src.index('</main>') + len('</main>')
pre = src[body_start:main_open]             # icons + announce + header
home_main = src[main_open:main_close]
intro_at = src.index('<div class="intro" id="intro"')
toast_at = src.index('<div class="toast" id="toast"')
post = src[main_close:intro_at]             # footer, help, cart bar, drawers, menus
intro = src[intro_at:toast_at]
toast_end = src.index('</div>', toast_at) + len('</div>')
toast = src[toast_at:toast_end]
script_start = src.index('<script>', toast_end)
three_at = src.index('<script src="https://cdn.jsdelivr.net/npm/three')
main_js = src[script_start + len('<script>'):src.rindex('</script>', 0, three_at)]
three_and_intro = src[three_at:]

os.makedirs(os.path.join(ROOT, 'assets'), exist_ok=True)
open(os.path.join(ROOT, 'assets/site.css'), 'w', encoding='utf-8').write(css.strip() + '\n')
open(os.path.join(ROOT, 'assets/site.js'), 'w', encoding='utf-8').write(main_js.strip() + '\n')

def section(sid):
    m = re.search(r'<section[^>]*\bid="%s"' % re.escape(sid), home_main)
    if not m: raise SystemExit('No section id=%s in page.html' % sid)
    a = m.start(); depth = 0; i = a
    for t in re.finditer(r'<(/?)section\b', home_main[a:]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return home_main[a:a + home_main[a:].index('>', t.start()) + 1]
    raise SystemExit('Unclosed section ' + sid)

def head(title, desc, extra=''):
    return ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            '<title>%s</title>\n<meta name="description" content="%s">\n<link rel="icon" href="favicon.svg">\n%s\n'
            '<link rel="stylesheet" href="assets/site.css">\n%s</head>\n') % (html.escape(title), html.escape(desc), fonts, extra)

def mark_current(markup, href):
    return markup.replace('<a href="%s">' % href, '<a href="%s" aria-current="page">' % href)

def page(name, title, desc, main, body_class, current, extra_body='', page_js=''):
    shared_pre, shared_post = mark_current(pre, current), mark_current(post, current)
    out = head(title, desc) + '<body class="%s">\n' % body_class + shared_pre + main + shared_post + extra_body + toast + '\n'
    out += '<script>window.MC_PAGE = %r;</script>\n<script src="assets/site.js"></script>\n' % body_class.replace('page-', '')
    if page_js: out += page_js + '\n'
    out += '</body>\n</html>\n'
    open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(out)
    print('built', name)

# Home: same as page.html, with the 3D intro and external assets
page('index.html', 'MicroCheck · Lab tests at home in Kerala',
     'Book lab tests and health checkups with free home sample collection across Kerala. Reports on WhatsApp.',
     home_main, 'page-home', 'index.html', extra_body=intro, page_js=three_and_intro.replace('</body>', '').replace('</html>', '').strip())

for fn in sorted(os.listdir(os.path.join(ROOT, 'pages'))):
    if not fn.endswith('.html'): continue
    raw = open(os.path.join(ROOT, 'pages', fn), encoding='utf-8').read()
    meta = dict(re.findall(r'(\w+)="([^"]*)"', raw.split('-->')[0]))
    body = raw.split('-->', 1)[1]
    body, _, js = body.partition('<!--script-->')
    body = re.sub(r'\{\{section:([\w-]+)\}\}', lambda m: section(m.group(1)), body)
    page(fn, meta['title'], meta['desc'], '<main id="top">\n' + body.strip() + '\n</main>', 'page-' + fn[:-5], fn, page_js=js.strip())
