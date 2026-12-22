/* ToucHigh campaign game: "Build your first campaign" (home page hero, case-study articles).
 *
 * Opens from any [data-game] element (data-game = where the button is; data-game-case = start with that case) or from
 * #play / #play=<case id> in the address. Data and wording: /assets/game/<lang>/index.json and <case>.json,
 * written by the case importer; every case ends at its article in the blog.
 *
 * GA4 events: play_game_click {location}, game_start {case}, game_step {case, step}, game_complete {case, seconds,
 * first_try}, game_case_study_click {case}, game_replay {case}. "Book a call" inside the game sends the site's normal
 * book_call_click with location 'game'. On touchigh.com, ta.js passes them on to the China tracker.
 */
(function () {
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/assets\/js\/campaign-game\.js.*$/, '') : '/';
  var CAL = 'https://calendly.com/a-touchigh/30min';
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ST = ['TOFU', 'MOFU', 'BOFU'];
  var cache = {}, box = null, from = null, oldOv = '', S = {};

  function lang() {
    var l = (document.documentElement.lang || 'en').toLowerCase();
    if (l.indexOf('zh-hant') === 0) return 'zh-hant';
    if (l.indexOf('zh') === 0) return 'zh';
    return l.split('-')[0];
  }
  function track(name, p) {
    try { gtag('event', name, p || {}); } catch (e) {}
  }
  function load(f) {
    var u = BASE + 'assets/game/' + f;
    if (!cache[u]) cache[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    cache[u].catch(function () { delete cache[u]; });
    return cache[u];
  }
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pic(src, cls, w, hh) {
    var i = h('img', cls); i.alt = ''; i.decoding = 'async'; if (w) { i.width = w; i.height = hh; }
    i.src = BASE + 'assets/game/img/' + src + '.webp'; return i;
  }
  function btn(cls, text, fn) { var b = h('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function U(k) { return (S.ix && S.ix.ui[k]) || ''; }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function open(where, caseId, el) {
    if (box) return;
    from = el || document.activeElement;
    S = { t0: 0, lang: lang() };
    box = h('div', 'cg'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'cg-t');
    var bar = h('div', 'cg-bar'), logo = h('img', 'cg-logo'); logo.src = BASE + 'touchigh-lockup-on-dark.svg'; logo.alt = 'ToucHigh';
    S.prog = h('ol', 'cg-prog'); S.x = btn('cg-x', '\u00d7', close); S.x.setAttribute('aria-label', 'Close');
    bar.appendChild(logo); bar.appendChild(S.prog); bar.appendChild(S.x);
    S.stage = h('div', 'cg-stage'); S.stage.tabIndex = -1;
    box.appendChild(bar); box.appendChild(S.stage); document.body.appendChild(box);
    oldOv = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', keys);
    S.x.focus();
    track('play_game_click', { location: where || 'page' });
    boot(caseId);
  }
  function boot(caseId) {
    var L = S.lang;
    load(L + '/index.json').catch(function () { S.lang = 'en'; return load('en/index.json'); }).then(function (ix) {
      if (!box) return;
      S.ix = ix; S.x.setAttribute('aria-label', U('close'));
      var c = ix.cases.filter(function (x) { return x.id === caseId; })[0];
      if (c) start(c); else pickCase();
    }).catch(function () { fail(function () { boot(caseId); }); });
  }
  function close() {
    if (!box) return;
    clearTimeout(S.timer);
    box.remove(); box = null;
    document.documentElement.style.overflow = oldOv;
    document.removeEventListener('keydown', keys);
    if (/^#play/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (from && from.focus) from.focus();
  }
  function keys(e) {
    if (!box || document.querySelector('.thlf-back,.calendly-overlay')) return;   /* a booking window is on top */
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    var f = [].filter.call(box.querySelectorAll('button,a[href]'), function (n) { return !n.disabled && n.offsetParent; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  function fail(again) {
    if (!box) return;
    var v = view(); v.appendChild(h('p', 'cg-sub', U('load_err') || 'The game did not load.'));
    v.appendChild(btn('cg-btn', U('retry') || 'Try again', again));
  }
  function view(step, title, sub) {
    S.stage.innerHTML = ''; S.stage.scrollTop = 0;
    var names = [U('persona'), U('pain'), U('angle'), U('content'), U('s5')];
    S.prog.innerHTML = '';
    if (step) names.forEach(function (n, i) {
      var li = h('li', i + 1 < step ? 'done' : (i + 1 === step ? 'on' : ''), n); if (i + 1 === step) li.setAttribute('aria-current', 'step'); S.prog.appendChild(li);
    });
    var v = h('div', 'cg-view' + (step ? ' cg-s' + step : ''));
    if (step) v.appendChild(h('p', 'cg-k', U('step_of').replace('{n}', step).replace('{m}', 5) + ' \u00b7 ' + S.meta.client));
    if (title) { var t = h('h2', 'cg-t', title); t.id = 'cg-t'; v.appendChild(t); }
    if (sub) v.appendChild(h('p', 'cg-sub', sub));
    S.stage.appendChild(v);
    if (S.t0 && step) S.stage.focus({ preventScroll: true });
    return v;
  }
  function trail(v, n) {
    var t = h('div', 'cg-trail'), c = S.ch, a = h('span', 'cg-chip'); a.appendChild(pic('p/' + c.img, '', 26, 26)); a.appendChild(h('b', '', c.name)); t.appendChild(a);
    if (n > 1) t.appendChild(h('span', 'cg-chip', c.pain));
    if (n > 2) t.appendChild(h('span', 'cg-chip', c.angle));
    v.appendChild(t);
  }

  /* ---- choose an industry ---- */
  function pickCase() {
    S.t0 = 0;
    var v = view(0, U('g_t'), U('g_s'));
    v.appendChild(h('p', 'cg-k', U('g_pick')));
    var g = h('div', 'cg-cases');
    S.ix.cases.forEach(function (c) {
      var b = btn('cg-case', null, function () { start(c); }), f = h('span', 'cg-faces');
      c.faces.forEach(function (x) { f.appendChild(pic('p/' + x, '', 52, 52)); });
      b.appendChild(f); b.appendChild(h('b', '', c.ind)); b.appendChild(h('small', '', c.client)); g.appendChild(b);
    });
    v.appendChild(g);
    v.appendChild(btn('cg-ghost', U('shuffle'), function () { start(S.ix.cases[Math.floor(Math.random() * S.ix.cases.length)]); }));
  }
  function start(meta) {
    view(0).appendChild(h('p', 'cg-sub', U('loading')));
    load(S.lang + '/' + meta.id + '.json').then(function (d) {
      if (!box) return;
      S.meta = meta; S.d = d; S.t0 = Date.now(); S.miss = 0; S.ads = {};
      track('game_start', { 'case': meta.id });
      persona();
    }).catch(function () { fail(function () { start(meta); }); });
  }
  function step(n) { track('game_step', { 'case': S.meta.id, step: n }); }

  /* ---- 1 persona ---- */
  function persona() {
    var v = view(1, U('q1'), S.d.why), g = h('div', 'cg-people');
    S.d.chains.forEach(function (c, i) {
      var b = btn('cg-person', null, function () { S.ci = i; S.ch = c; step(1); pain(); });
      b.appendChild(pic('p/' + c.img, '', 400, 400)); b.appendChild(h('b', '', c.name));
      if (c.arch && c.arch !== c.name) b.appendChild(h('small', '', c.arch));
      g.appendChild(b);
    });
    v.appendChild(g);
  }
  /* ---- 2 and 3: one right answer, two that belong to the other buyers ---- */
  function quiz(n, title, key, why, bad, next) {
    var v = view(n, title); trail(v, n - 1);
    var g = h('div', 'cg-opts'), note = h('p', 'cg-note'), others = S.d.chains.filter(function (c) { return c !== S.ch; });
    note.setAttribute('role', 'status');
    mix(S.d.chains).forEach(function (c) {
      var b = btn('cg-opt', c[key], function () {
        if (c === S.ch) {
          b.classList.add('ok'); [].forEach.call(g.children, function (x) { x.disabled = true; });
          note.className = 'cg-note ok'; note.textContent = (note.getAttribute('data-miss') ? U('got_it') : U('first_try')) + ' ' + (why || '');
          step(n); var go = btn('cg-btn', '\u2192', next); go.setAttribute('aria-label', '\u2192 ' + (n === 2 ? U('angle') : U('insight'))); go.className = 'cg-btn cg-next'; v.appendChild(go); go.focus();
          go.scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' });
        } else {
          b.classList.add('no'); b.disabled = true; S.miss++;
          note.setAttribute('data-miss', '1'); note.className = 'cg-note no'; note.textContent = U(n === 2 ? 'not_fit' : 'not_best') + '. ' + (S.ch[bad][others.indexOf(c)] || '');
        }
      });
      g.appendChild(b);
    });
    v.appendChild(g); v.appendChild(note);
  }
  function pain() { quiz(2, U('q2'), 'pain', S.ch.wPain, 'nopain', angle); }
  function angle() { quiz(3, U('q3'), 'angle', '', 'noang', creatives); }

  /* ---- 4: the insight, then one creative per stage ---- */
  function creatives() {
    S.ads = {};
    var c = S.ch, v = view(4, U('g_q4')); trail(v, 3);
    var q = h('blockquote', 'cg-insight'); q.appendChild(h('span', 'cg-k', U('insight'))); q.appendChild(h('p', '', c.line || c.title)); v.appendChild(q);
    var go = btn('cg-btn cg-launch', U('launch'), function () { step(4); results(); }); go.disabled = true;
    ST.forEach(function (st) {
      var r = h('div', 'cg-row'); r.appendChild(h('h3', '', U(st.toLowerCase())));
      var g = h('div', 'cg-ads');
      c.ads[st].forEach(function (a) {
        var b = btn('cg-ad', null, function () {
          [].forEach.call(g.children, function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
          b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); S.ads[st] = a;
          go.disabled = !(S.ads.TOFU && S.ads.MOFU && S.ads.BOFU); if (!go.disabled) go.classList.add('ready');
        });
        b.setAttribute('aria-pressed', 'false'); b.appendChild(pic('c/' + a.i, '', a.w, a.h)); b.appendChild(h('span', '', a.t)); g.appendChild(b);
      });
      r.appendChild(g); v.appendChild(r);
    });
    var foot = h('div', 'cg-foot'); foot.appendChild(go); v.appendChild(foot);
  }

  /* ---- 5: launch, then the real case study ---- */
  function results() {
    var c = S.ch, m = S.meta, sec = Math.round((Date.now() - S.t0) / 1000), first = S.miss === 0;
    var time = sec < 90 ? U('t_sec').replace('{n}', sec) : U('t_min').replace('{n}', Math.round(sec / 60));
    track('game_complete', { 'case': m.id, seconds: sec, first_try: first ? 'yes' : 'no' });
    var v = view(5, U('win_h'), U('win_t').replace('{persona}', c.name).replace('{time}', time));
    v.insertBefore(h('p', 'cg-live', U('live')), v.firstChild);
    var bd = h('div', 'cg-badges'); if (first) bd.appendChild(h('span', '', '\u2605 ' + U('b_angle'))); bd.appendChild(h('span', '', '\u2605 ' + U('b_funnel'))); v.appendChild(bd);
    var fun = h('div', 'cg-funnel');
    [['TOFU', 'm_reach', 100], ['MOFU', 'm_eng', 64], ['BOFU', 'm_leads', 30]].forEach(function (x, i) {
      var r = h('div', 'cg-bar-row'); r.appendChild(pic('c/' + S.ads[x[0]].i, '', 60, 60));
      var t = h('div', 'cg-lane'); t.appendChild(h('b', '', U(x[1]))); var w = h('i'); w.style.setProperty('--w', x[2] + '%'); w.style.setProperty('--d', i * 0.35 + 's'); t.appendChild(w); r.appendChild(t); fun.appendChild(r);
    });
    v.appendChild(fun); v.appendChild(h('p', 'cg-small', U('sim_note')));
    var real = h('div', 'cg-real'); real.appendChild(h('p', 'cg-k', U('real_k'))); real.appendChild(h('h3', '', m.client));
    var fg = h('dl', 'cg-figs'); S.d.fig.forEach(function (f) { var d = h('div'); d.appendChild(h('dt', '', U('d_' + f[0]))); d.appendChild(h('dd', '', String(f[1]))); fg.appendChild(d); }); real.appendChild(fg);
    var acts = h('div', 'cg-acts'), a = h('a', 'cg-btn', U('read_full')); a.href = BASE + m.url;
    a.setAttribute('data-track', 'game-case-study');
    a.addEventListener('click', function () { track('game_case_study_click', { 'case': m.id }); }); acts.appendChild(a);
    var bk = h('a', 'cg-ghost', U('book')); bk.href = CAL; bk.target = '_blank'; bk.rel = 'noopener'; bk.setAttribute('onclick', "return book(event,'game')"); acts.appendChild(bk);
    acts.appendChild(btn('cg-ghost', U('other_ind'), function () { track('game_replay', { 'case': m.id }); pickCase(); }));
    real.appendChild(acts); v.appendChild(real);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-game]');
    if (!b) return;
    e.preventDefault(); open(b.getAttribute('data-game'), b.getAttribute('data-game-case'), b);
  });
  function hash() { var m = /^#play(?:=([\w-]+))?$/.exec(location.hash); if (m) open('link', m[1]); }
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hash); else hash();
})();
