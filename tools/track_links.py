#!/usr/bin/env python3
"""Adds the missing click event to every Log in, research paper and home page blog link (stdlib only, safe to re-run).

build_i18n.py runs this last; run it by hand after articles.py, blog_chrome.py or make_landings.py.
"""
import re,glob,os,collections
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
C = collections.Counter()
LINK=re.compile(r'<a (?![^>]*onclick)[^>]*href="(https://pro\.touchigh\.ai/?|https://(?:doi|dl\.acm)\.org/[^"]*|/blog/(?:[a-z-]+/)?)"[^>]*>')
for f in glob.glob(R+'**/*.html',recursive=True):
    r=os.path.relpath(f,R)
    if re.search(r'(^|/)(pro|login)/index\.html$',r): continue
    s=open(f,encoding='utf-8').read()
    parts=r.split('/'); art=r.startswith('blog/'); land=next((p for p in ('supplier','amazon') if any(x.startswith(p) for x in parts)),'')
    legal=next((p for p in parts if p in('terms','privacy','data-deletion')),'')
    home=parts[-1]=='index.html' and not(art or land or legal)
    def fix(m):
        t,h=m.group(0),m.group(1); pos=m.start()
        if 'data-short' in t: return t
        inn=lambda a,b: s.rfind(a,0,pos)>s.rfind(b,0,pos)
        zone='nav' if inn('<header','</header>') else 'footer' if inn('<footer','</footer>') else ''
        if h.startswith('/blog/') and not home: return t
        ev='blog_click' if h.startswith('/blog/') else 'paper_click' if 'pro.' not in h else 'login_click'
        if art: loc='blog_'+zone if zone else 'article_side' if inn('class="side-cta"','</aside>') else 'article_sources' if inn('class="srcs"','</section>') else 'article'
        elif home and not zone:
            ids=re.findall(r'<section[^>]*\sid="([\w-]+)"',s[:pos]); loc=ids[-1] if ids else 'page'; loc='hero' if loc=='top' else loc
        else: loc='_'.join(x for x in (land or (legal and 'legal_'+legal.replace('-','_') if not zone else ''),zone or ('' if legal else 'page')) if x)
        C[(('blog' if art else land or legal or ('home' if home else r)),ev,loc)]+=1
        return t[:-1].rstrip()+f''' onclick="try{{gtag('event','{ev}',{{location:'{loc}'}})}}catch(e){{}}">'''
    n=LINK.sub(fix,s)
    if n!=s: open(f,'w',encoding='utf-8').write(n)
for k,v in sorted(C.items(),key=str): print(v,k)
