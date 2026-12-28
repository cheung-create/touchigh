#!/usr/bin/env python3
"""Write the case-study articles' sources (i18n/articles/<slug>/) from the campaign game's data.

The game (assets/js/campaign-game.js) and these articles tell the same nine cases, so both read
assets/game/<lang>/<case>.json; the fixed wording is in i18n/cases.json (17 languages).

  python3 tools/case_articles.py && python3 tools/articles.py && python3 tools/og.py articles && python3 tools/hubs.py
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
G = os.path.join(ROOT, "assets", "game")
W = json.load(open(os.path.join(ROOT, "i18n", "cases.json"), encoding="utf-8"))
CODE = {"zh-Hans": "zh", "zh-Hant": "zh-hant"}
PUBLISHED = "2026-12-22T18:00:00+08:00"
E = lambda t: html.escape(t, quote=False)  # noqa: E731
PAPER = {"name": "Agentic AI for Automating Professional Visibility and Countering Content Homogenization",
         "url": "https://dl.acm.org/doi/10.1145/3805712.3808371", "publisher": "ACM SIGIR", "date": "2026"}


def load(hl, name):
    return json.load(open(os.path.join(G, CODE.get(hl, hl), name + ".json"), encoding="utf-8"))


def first(t):
    m = re.match(r"^[\s\S]{24,}?(?:[.!?؟।](?=\s|$)|[。！？])", t)
    return m.group(0) if m else t


def clip(t, n):
    if len(t) <= n:
        return t
    c = t[:n - 1]
    return (c[:c.rfind(" ")] if c.count(" ") > 6 else c).rstrip(" ,;:—–-、，") + "…"


def band(w, u, cid):
    return ('<div class="case-play"><div><h3>%s</h3><p>%s</p></div><button type="button" class="btn btn-primary" data-game="case_%s" data-game-case="%s" '
            'data-track="play-game" aria-haspopup="dialog">%s</button></div>' % (E(u["g_t"]), E(w["play_p"]), cid, cid, E(u["g_b"])))


def source(hl, case, ix):
    w, u, d = W[hl], ix["ui"], load(hl, case["id"])
    c, ch = d["client"], d["chains"]
    lab = lambda k, t: "<p><strong>%s</strong><br>%s</p>" % (E(u[k]), E(t))  # noqa: E731
    b = ["<h2>%s</h2>" % E(w["h_open"]), '<div class="tw"><table><thead><tr><th>%s</th><th>%s</th><th>%s</th></tr></thead><tbody>%s</tbody></table></div>' % (
        E(u["persona"]), E(u["pain"]), E(u["angle"]), "".join("<tr><td>%s</td><td>%s</td><td>%s</td></tr>" % (E(x["name"]), E(x["pain"]), E(x["angle"])) for x in ch)),
        band(w, u, case["id"])]
    for n, x in enumerate(ch, 1):
        who = x["name"] + (" · " + x["arch"] if x["arch"] and x["arch"] != x["name"] else "")
        b.append("<h2>%s</h2>" % E(w["h_camp"].format(n=n) + (" · " + x["pillar"] if x["pillar"] else "")))
        b.append('<div class="case-who"><img src="/assets/game/img/p/%s.webp" alt="" width="96" height="96" loading="lazy"><p><strong>%s</strong><br>%s</p></div>' % (x["img"], E(who), E(x["pain"])))
        b.append("<p>%s</p>" % E(x["wPain"]))
        b.append(lab("insight", x["line"] or x["title"]) + "<p>%s</p>" % E(x["wIns"]))
        b.append("<h3>%s</h3><p>%s</p>" % (E(w["h_launch"]), E(x["ship"])))
        figs = "".join('<figure><img src="/assets/game/img/c/%s.webp" alt="%s" width="%d" height="%d" loading="lazy"><figcaption><b>%s</b> %s</figcaption></figure>' % (
            a["i"], html.escape(a["t"], quote=True), a["w"], a["h"], E(u[s.lower()]), E(a["t"])) for s in ("TOFU", "MOFU", "BOFU") for a in x["ads"][s][:1])
        b.append('<h3>%s</h3><div class="case-ads">%s</div><p class="case-note">%s</p>' % (E(w["h_cre"]), figs, E(w["cre_note"])))
    b.append("<h2>%s</h2><dl class=\"case-figs\">%s</dl>" % (E(w["h_scope"]), "".join("<div><dd>%s</dd><dt>%s</dt></div>" % (n, E(u["d_" + k])) for k, n in d["fig"])))
    b.append("<h2>%s</h2><ol>%s</ol>" % (E(w["h_copy"]), "".join("<li>%s</li>" % E(w[k]) for k in ("c1", "c2", "c3"))))
    title = w["title"].format(c=c)
    sep = "：" if hl in ("zh-Hans", "zh-Hant") else ": "
    take = ["%s%s%s" % (x["name"], sep, x["pain"]) for x in ch]
    sec = [("title", title), ("seo_title", title + " | ToucHigh"), ("desc", clip(d["why"], 78 if hl in ("zh-Hans", "zh-Hant", "ja", "ko") else 155)), ("dek", first(d["why"])),
           ("section", w["cs"]), ("tags", " | ".join([c, case["ind"], w["cs"]])), ("keywords", ", ".join([c, w["cs"], case["ind"], u["persona"], u["pain"]])), ("read", "5"),
           ("q", w["q"].format(c=c)), ("a", d["why"]), ("takeaways", "\n".join("- " + E(t) for t in take)), ("alt", title), ("body", "\n".join(b)),
           ("insight_quote", ch[0]["line"] or ch[0]["title"]), ("insight", ch[0]["narr"] or ch[0]["wIns"]), ("prop_intro", ""), ("prop_items", ""), ("prop_outro", ""),
           ("faq", "\n".join("Q: %s\nA: %s" % (w["fq%d" % i], E(w["fa%d" % i])) for i in (1, 2, 3))), ("note", w["fa1"] + " " + w["fa2"])]
    return "".join("== %s ==\n%s\n" % s for s in sec)


def main():
    cases = load("en", "index")["cases"]
    for n, c in enumerate(cases):
        out = os.path.join(ROOT, "i18n", "articles", c["slug"])
        os.makedirs(out, exist_ok=True)
        meta = {"num": "c%02d" % (n + 1), "original": "en", "cat": "case-studies", "hero": "case-" + c["id"], "published": PUBLISHED,
                "related": [cases[(n + k) % len(cases)]["slug"] for k in (1, 2, 3)], "sources": [PAPER]}
        json.dump(meta, open(os.path.join(out, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        for hl in W:
            ix = load(hl, "index")
            open(os.path.join(out, hl + ".txt"), "w", encoding="utf-8").write(source(hl, ix["cases"][n], ix))
    print(len(cases), "cases x", len(W), "languages")


if __name__ == "__main__":
    main()
