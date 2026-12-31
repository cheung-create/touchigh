#!/usr/bin/env python3
"""The parts of the home page that Chinese visitors find on pages of their own (zh-Hans and zh-Hant).

The Chinese home page is short: price, steps, questions, package, one example, founders. The rest of index.html (elements
marked data-zh-page) goes to three pages, in the same words and with the home page's own header, footer, styles and scripts:

    /services/    what we do, each platform, the team
    /ai-engine/   how the engine works, screenshots, recordings
    /why-social/  why a factory needs overseas social media, and what doing it yourself costs

In every other language these are parts of the long home page. To change a text, edit index.html and build again; only page
titles, descriptions and the few words below live here.

  python3 tools/zh_pages.py      # build_i18n.py runs it too
"""
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from site_config import L, ORDER, SITE, ZH_PAGES, page_url, file_for  # noqa: E402
import langmenu  # noqa: E402
import localize  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = html.escape

# (zh-Hans, zh-Hant)
PAGES = {
    "services": {
        "parts": ("services", "platforms", "team"),
        "last": ("m-mods", "m-refund"),   # blocks of the price section, at the end of the last part
        "name": ("服务内容", "服務內容"),
        "title": ("服务内容：工厂海外社媒代运营做什么-ToucHigh", "服務內容：工廠海外社媒代營運做什麼-ToucHigh"),
        "description": ("ToucHigh 替工厂做海外社媒：同行与策略、内容制作、发布与互动、复盘与搜索。Facebook、Instagram、LinkedIn、X、Pinterest、YouTube 各有打法，您只对接一位客户经理。",
                        "ToucHigh 替工廠做海外社媒：同行與策略、內容製作、發布與互動、復盤與搜尋。Facebook、Instagram、LinkedIn、X、Pinterest、YouTube 各有打法，您只對接一位客戶經理。"),
    },
    "engine": {
        "parts": ("engine", "demo"),
        "name": ("AI 引擎", "AI 引擎"),
        "title": ("自研 AI 引擎：看同行、找话题、排日历-ToucHigh", "自研 AI 引擎：看同行、找話題、排日曆-ToucHigh"),
        "description": ("ToucHigh 自研 AI 引擎每月采集海外同行的帖子和广告，找出买家关心、同行没讲清的话题，配上工厂的真实素材，排成您审过再发的内容日历。附平台实景。",
                        "ToucHigh 自研 AI 引擎每月採集海外同行的貼文和廣告，找出買家關心、同行沒講清楚的話題，配上工廠的真實素材，排成您審過再發的內容日曆。附平台實景。"),
    },
    "why": {
        "parts": ("why",),
        "name": ("为什么做海外社媒", "為什麼做海外社媒"),
        "title": ("为什么工厂要做海外社媒？-ToucHigh", "為什麼工廠要做海外社媒？-ToucHigh"),
        "description": ("从「货能卖到海外」，到「海外买家认得您」。工厂自己做海外社媒常卡在哪三个地方，每月要花多少钱，和交给 ToucHigh 比一比。",
                        "從「貨能賣到海外」，到「海外買家認得您」。工廠自己做海外社媒常卡在哪三個地方，每月要花多少錢，和交給 ToucHigh 比一比。"),
    },
}
WORDS = {"home": ("首页", "首頁"), "crumbs": ("当前位置", "目前位置"), "next": ("接着看", "接著看"), "price": ("服务包与价格", "服務包與價格"),
         "mods": ("服务包里有什么", "服務包裡有什麼")}


def section(src, start):
    m = re.search(start, src)
    return src[m.start():localize.find_close(src, "section", m.end())[1]]


def plain(body):
    """zh-Hans: index.html already holds the Chinese text; take out what only the language switch needs."""
    def tag(m):
        t = re.sub(r'\sdata-(?:en|zh)(?:-html|-hant)?="[^"]*"|\sdata-(?:href|src)-(?:zh|en)="[^"]*"', "", m.group(0))
        return t
    return re.sub(r"<[a-zA-Z][^<>]*>", tag, body)


def render(page, hl):
    i = 0 if hl == "zh-Hans" else 1
    P = {k: v[i] for k, v in PAGES[page].items() if k not in ("parts", "last")}
    W = {k: v[i] for k, v in WORDS.items()}
    path, home = page_url(page, hl), page_url("home", hl)
    url = SITE + path
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    head, body = src[:src.index("</head>")], src[src.index("</head>"):]

    # ---- body: the home page's frame around the parts of this page
    cut = body.index('<main id="main">'), body.index("</main>")
    parts = []
    for p in PAGES[page]["parts"]:
        s = section(body, r'<section id="%s"[^>]*>' % p)
        s = re.sub(r"<[a-zA-Z][^<>]*\sdata-zh-page(?=[\s>])[^<>]*>", lambda m: m.group(0).replace(" data-zh-only", ""), s)
        parts.append(localize.cut(s, "(?:data-no-zh|data-zh-only)"))
    for name in PAGES[page].get("last", ()):
        m = re.search(r'<div class="%s"[^>]*>' % name, body)
        block = localize.cut(body[m.start():localize.find_close(body, "div", m.end())[1]], "data-no-zh")
        if name == "m-mods":   # phones only: there the home page lists the items without these explanations
            block = '<div class="m-only zs-mods"><h3>%s</h3>\n%s</div>' % (W["mods"], block)
        at = parts[-1].rindex("</div>")
        parts[-1] = parts[-1][:at] + block + "\n" + parts[-1][at:]
    parts[0] = re.sub(r"<h2\b(.*?)</h2>", r"<h1\1</h1>", parts[0], count=1, flags=re.S)
    final = localize.side(section(body, r'<section class="m-final"[^>]*>'), hl)
    crumbs = '<nav class="zs-top" aria-label="%s"><a href="%s">%s</a><span aria-hidden="true">›</span><span aria-current="page">%s</span></nav>' % (W["crumbs"], home, W["home"], P["name"])
    more = [(page_url(q, hl), PAGES[q]["name"][i]) for q in PAGES if q != page] + [(home + "#pricing", W["price"])]
    more = '<nav class="zs-more" aria-label="%s"><b>%s</b>%s</nav>' % (W["next"], W["next"], "".join('<a href="%s">%s →</a>' % x for x in more))
    marks = "(?:data-no-zh|data-zh-page)"
    before, after = localize.cut(body[:cut[0]], marks), localize.cut(body[cut[1]:], marks)
    before = before.replace('<a href="%s"' % ZH_PAGES[page], '<a aria-current="page" href="%s"' % ZH_PAGES[page], 1)
    body = before + '<main id="main" class="zs">\n' + crumbs + "\n\n" + "\n\n".join(parts) + "\n\n" + more + "\n\n" + final + "\n" + after

    if hl == "zh-Hans":
        body = plain(body)
        body = body.replace(' src="media/', ' src="/media/')
    else:
        tm, missing = localize.load_tm(L[hl]["code"]), set()
        localize.seg_set = set(localize.page_segments("home"))
        body = re.sub(r'(<img\b[^>]*?)\ssrc="[^"]*" data-src-zh="([^"]*)" data-src-en="[^"]*"', r'\1 src="\2"', body)
        body = localize.localize_body(body, hl, tm, missing)
        body = body.replace(">赵奎<", ">趙奎<")
        if missing:   # as in the other languages: the build goes on, the text stays English until i18n/zh-hant.json has it
            print("zh_pages.py: %s (%d untranslated): %s" % (path, len(missing), sorted(missing)[:3]))
    # links to a part of the home page lead there, unless this page has that part
    ids = set(re.findall(r'\sid="([^"]+)"', body))
    body = re.sub(r'(<a\b[^<>]*\shref=")#([\w-]+)"', lambda m: m.group(0) if m.group(2) in ids else '%s%s"' % (m.group(1), home + ("" if m.group(2) == "top" else "#" + m.group(2))), body)
    # the source page sits at the site root
    body = re.sub(r'(\s(?:src|poster|href)=")(?!/|#|https?:|mailto:|tel:|data:|javascript:)([^"]+)"', r'\1/\2"', body)
    # one language per page: no switching in place
    body, n = re.subn(r"if\(p==='en'\|\|p==='zh'\) setLang\(p\);\s*else if\(saved==='en'\) setLang\('en'\);\s*else setLang\('zh'\);",
                      "/* static %s page: no client-side language switch */" % hl + ("" if i else
                      "\n  // the home page opens in the language chosen last: whoever reads this page reads Chinese\n"
                      "  addEventListener('pageshow',function(){try{localStorage.setItem('tl','zh')}catch(e){}});"), body)
    old = "var f=window.setLang;if(typeof f==='function'){window.setLang=function(l){f(l);sync();};}\n  sync();"
    tour = r'<script src="/assets/js/factory-tour\.js[^"]*" defer></script>\n'
    if n != 1 or old not in body or not re.search(tour, body):
        sys.exit("zh_pages.py: the scripts of index.html have changed; look at render()")
    body = re.sub(tour, "", body.replace(old, ""))

    # ---- head
    head = re.sub(r'<html lang="[^"]*"', '<html lang="%s"' % hl, head, count=1)
    head = re.sub(r"<title>.*?</title>", "<title>%s</title>" % E(P["title"], quote=False), head, count=1, flags=re.S)

    def meta(attr, name, val):
        nonlocal head
        head, k = re.subn(r'(<meta %s="%s" content=")[^"]*(")' % (attr, re.escape(name)), lambda m: m.group(1) + E(val, quote=True) + m.group(2), head, count=1)
        if not k:
            sys.exit("zh_pages.py: index.html has no %s" % name)
    for attr, name, val in (("name", "description", P["description"]), ("property", "og:url", url), ("property", "og:title", P["title"]),
                            ("property", "og:description", P["description"]), ("property", "og:image:alt", P["title"]), ("property", "og:locale", L[hl]["locale"]),
                            ("name", "twitter:title", P["title"]), ("name", "twitter:description", P["description"]), ("name", "twitter:image:alt", P["title"])):
        meta(attr, name, val)
    head = re.sub(r'<meta name="keywords"[^>]*>\n|<meta property="og:locale:alternate"[^>]*>\n|<meta property="og:video"[^>]*>\n|<link rel="stylesheet" href="/assets/css/(?:campaign-game|factory-tour)\.css[^>]*>\n', "", head)
    head = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % url, head, count=1)
    head = re.sub(r"page_path:'[^']*'", "page_path:'%s'" % path, head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>\s*', "", head, flags=re.S)
    head = re.sub(r"<!-- =+ (?:END )?STRUCTURED DATA =+ -->\n?|<!-- \d*\.?[^\n]*(?:JSON-LD|schema)[^\n]*-->\n?", "", head)
    ld = [{"@context": "https://schema.org", "@type": "WebPage", "@id": url + "#webpage", "url": url, "name": P["title"], "description": P["description"], "inLanguage": hl,
           "isPartOf": {"@id": SITE + "/#website"}, "about": {"@id": SITE + "/#org"}},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": "ToucHigh", "item": SITE + home}, {"@type": "ListItem", "position": 2, "name": P["name"], "item": url}]}]
    head += "".join('<script type="application/ld+json">%s</script>\n' % json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in ld)
    if hl == "zh-Hant":
        head = head.replace("family=Noto+Sans+SC:", "family=%s:" % localize.FONTS[hl])
        head = head.replace(SITE + "/og-cover.jpg", SITE + "/og-cover-en.jpg")   # as localize.py: the other picture is in Simplified Chinese
        head = head.replace('<link rel="alternate" type="application/rss+xml" title="ToucHigh 博客" href="/blog/feed.xml">\n', "")
        head += localize.EXTRA_CSS % localize.FONT_CSS[hl] + "\n"

    # the language menu leads to the same content in every language, hreflang lists the two pages that hold only this
    out = langmenu.apply(head + body, hl, {h: page_url(page, h) for h in ("zh-Hans", "zh-Hant")})
    menu = langmenu.menu_html(hl, {h: page_url(page, h) for h in ORDER})
    return re.sub(re.escape(langmenu.START) + ".*?" + re.escape(langmenu.END), lambda m: menu, out, count=1, flags=re.S)


def main():
    done = [(page, hl, render(page, hl)) for page in ZH_PAGES for hl in ("zh-Hans", "zh-Hant")]   # all six before the first is written
    for page, hl, out in done:
        path = page_url(page, hl)
        f = os.path.join(ROOT, file_for(path))
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, "w", encoding="utf-8") as fh:
            fh.write(out)
        print("%-8s %-9s %s" % (L[hl]["code"], page, path))


if __name__ == "__main__":
    main()
