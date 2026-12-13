"""Backfill: after every hreflang="zh-Hans" alternate (HTML <link> and sitemap <xhtml:link>), add the
China-edition alternate hreflang="zh-CN" on https://touchigh.com with the same path. Idempotent.
New pages get it from langmenu.hreflang_html / sitemaps.url_entry; this fixes pages built before that."""
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = re.compile(r'([ \t]*)<link rel="alternate" hreflang="zh-Hans" href="https://touchigh\.ai([^"]*)">(?!\s*<link rel="alternate" hreflang="zh-CN")')
XML = re.compile(r'([ \t]*)<xhtml:link rel="alternate" hreflang="zh-Hans" href="https://touchigh\.ai([^"]*)"/>(?!\s*<xhtml:link rel="alternate" hreflang="zh-CN")')


def fix(s, xml):
    if xml:
        return XML.sub(lambda m: '%s<xhtml:link rel="alternate" hreflang="zh-Hans" href="https://touchigh.ai%s"/>\n%s<xhtml:link rel="alternate" hreflang="zh-CN" href="https://touchigh.com%s"/>' % (m.group(1), m.group(2), m.group(1), m.group(2)), s)
    return HTML.sub(lambda m: '%s<link rel="alternate" hreflang="zh-Hans" href="https://touchigh.ai%s">\n%s<link rel="alternate" hreflang="zh-CN" href="https://touchigh.com%s">' % (m.group(1), m.group(2), m.group(1), m.group(2)), s)


def main():
    n = 0
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if not d.startswith(".")]
        for f in files:
            xml = f.startswith("sitemap") and f.endswith(".xml")
            if not (f.endswith(".html") or xml):
                continue
            p = os.path.join(root, f)
            s = open(p, encoding="utf-8").read()
            t = fix(s, xml)
            if t != s:
                open(p, "w", encoding="utf-8").write(t)
                n += 1
    print("files updated:", n)


if __name__ == "__main__":
    main()
