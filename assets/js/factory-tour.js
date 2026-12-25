/* ToucHigh factory tour: "See how a factory markets overseas" (home page hero).
 *
 * Walks a visitor, or a sales colleague with a client on a call, through the whole job in the same six steps as the home
 * page: read competitors, set the strategy, make content, publish on plan, reply to enquiries, hand over leads. In every
 * step the visitor makes one small decision, and a panel says what we do, what the client does and what comes out of it.
 * Every step can be opened straight from the step bar, and "Choose for me" answers it.
 *
 * Opens from any [data-game] element without data-game-case, or from the address:
 *   #factory                      first case
 *   #factory=energy-storage       a case      (ids: assets/game/factory/cases.json)
 *   #factory=energy-storage/4     a case at a step
 * The brand case studies in the blog keep their own builder (campaign-game.js); it is not loaded on this page.
 *
 * Data: assets/game/factory/cases.json (numbers, order, pictures and the English content that buyers see, the same in every
 * language) and assets/game/factory/<lang>.json (all wording). The three cases come from the strategy reports of pilot
 * clients: the counts are competitors' public posts, names are withheld, chats and buyers are made up and labelled so.
 *
 * GA4 events (same names as the brand builder, so reports keep working): play_game_click {location}, game_start {case},
 * game_step {case, step}, game_autofill {case, step}, game_complete {case, seconds}, game_replay {case}, language_switch.
 * "Book a call" sends the site's normal book_call_click with location 'game'.
 */
(function () {
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/assets\/js\/factory-tour\.js.*$/, '') : '/';
  var VER = me && me.indexOf('?') > 0 ? me.slice(me.indexOf('?')) : '';
  var CAL = 'https://calendly.com/a-touchigh/30min';
  var STEPS = 6;
  var cache = {}, tour = null, opening = false, resumed = false;

  function lang() {
    var l = (document.documentElement.lang || 'en').toLowerCase();
    if (l.indexOf('zh-hant') === 0) return 'zh-hant';
    if (l.indexOf('zh') === 0) return 'zh';
    return l.split('-')[0];
  }
  function track(name, p) { try { gtag('event', name, p || {}); } catch (e) {} }
  function load(f) {
    var u = BASE + 'assets/game/factory/' + f + '.json' + VER;
    if (!cache[u]) {
      cache[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      cache[u].catch(function () { delete cache[u]; });
    }
    return cache[u];
  }
  function open(where, id, step, from) {
    if (opening || (tour && tour.isOpen())) return;
    opening = true;
    if (from) from.setAttribute('aria-busy', 'true');   /* the card shows that it is loading */
    var l = lang();
    function ready() { opening = false; if (from) from.removeAttribute('aria-busy'); }
    Promise.all([load('cases'), load(l).catch(function () { l = 'en'; return load('en'); })]).then(function (r) {
      ready();
      if (!resumed) track('play_game_click', { location: where || 'page' });
      if (!tour || tour.lang !== l) tour = build(l, r[0], r[1]);
      if (from) { try { history.pushState(null, '', '#factory'); } catch (e) {} }   /* the browser's Back closes the tour */
      tour.open(id, step, from);
    }).catch(function () {   /* no data: show the same six steps on the page */
      ready();
      var p = document.getElementById('path');
      if (from && p) p.scrollIntoView();
    });
  }

  /* ---------- small helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function btn(cls, text) { var b = el('button', cls, text); b.type = 'button'; return b; }
  function icon(name, cls) {
    var t = document.createElement('span');
    t.className = 'ft-i' + (cls ? ' ' + cls : '');
    t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<svg viewBox="0 0 24 24">' + ICONS[name] + '</svg>';
    return t;
  }
  var ICONS = {
    wrench: '<path d="M14.7 6.3a4.5 4.5 0 00-6 5.6L3 17.6 6.4 21l5.700-5.700a4.500 4.500 0 005.600-6l-2.900 2.900-2.800-.7-.7-2.800z"/>',
    truck: '<path d="M2 6h12v11H2zM14 10h4.500L22 13.500V17h-8z"/><circle cx="6.500" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>',
    tag: '<path d="M3 12V4a1 1 0 011-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.500"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900L7 7M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100"/>',
    shop: '<path d="M4 10v10h16V10M3 4h18l1 5a3 3 0 01-6 0 3 3 0 01-4 0 3 3 0 01-4 0 3 3 0 01-6 0zM10 20v-6h4v6"/>',
    building: '<path d="M5 21V3h14v18M3 21h18M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-5h4v5"/>',
    post: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 5"/><circle cx="15.500" cy="8.500" r="1.200"/>',
    video: '<rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M10.500 9l4.500 3-4.500 3z"/>',
    article: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.500 2.600 3.800 5.600 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3z"/>',
    list: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
    loop: '<path d="M20 12a8 8 0 01-14 5.300M4 12a8 8 0 0114-5.300M18 2v5h-5M6 22v-5h5"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
  };

  function build(L, DATA, TX) {
    var U = TX.ui, IMG = BASE + 'assets/game/img/';
    var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var RTL = document.documentElement.dir === 'rtl';
    var S = { id: DATA.order[0], step: 1, by: {} }, timers = [], from = null, pushed = false, arrived = 0, helped = 0, inerted = [];

    function C() { return DATA.cases[S.id]; }
    function X() { return TX.cases[S.id]; }
    function st() {
      return S.by[S.id] || (S.by[S.id] = { t0: 0, solved: {}, topics: {}, link: { b: -1, c: -1, done: [] }, fill: [], cal: ['wait', 'wait', 'wait'], day: [3, 10, 17], alt: [{}, {}, {}], turn: 0, sent: false });
    }
    function fmt(s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v[k] == null ? m : v[k]; }); }
    function nf(n) { try { return new Intl.NumberFormat((document.documentElement.lang || 'en') + '-u-nu-latn', { useGrouping: 'always' }).format(n); } catch (e) { return Number(n).toLocaleString('en'); } }
    function wait(fn, ms) { timers.push(setTimeout(fn, ms)); }   /* time to read */
    function later(fn, ms) { wait(fn, REDUCE ? Math.min(ms, 60) : ms); }   /* movement */
    function stop() { timers.forEach(clearTimeout); timers = []; }
    function pic(name, cls) { var i = el('img', cls); i.alt = ''; i.decoding = 'async'; i.src = IMG + 'f/' + name + '.webp'; if (/-product$/.test(name)) i.classList.add('is-whole'); return i; }
    function english(tag, cls, text) { var n = el(tag, cls, text); n.lang = 'en'; n.dir = 'ltr'; n.setAttribute('translate', 'no'); return n; }
    function translated(text, cls) { return text ? el('small', 'ft-tr' + (cls ? ' ' + cls : ''), text) : null; }
    function small() { return window.matchMedia('(max-width: 760px)').matches; }
    function join(a, b) { return a + (/^(zh|ja)/.test(L) ? '' : ' ') + b; }
    function lost() { var a = document.activeElement; return !a || a === document.body || !root.contains(a) || a.disabled; }
    function focus(n) { if (n) { try { n.focus({ preventScroll: true }); } catch (e) {} } }
    function refocus(n) { if (lost()) focus(n); }   /* the pressed button has gone: keep the keyboard's place */
    function shake(n) { n.classList.remove('is-no'); void n.offsetWidth; n.classList.add('is-no'); }

    /* ---------- frame ---------- */
    var root = el('div', 'ft'); root.tabIndex = -1;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', U.title);

    var top = el('header', 'ft-top');
    var logo = el('img', 'ft-logo'); logo.src = BASE + 'touchigh-lockup-on-dark.svg'; logo.alt = 'ToucHigh'; logo.width = 123; logo.height = 24;
    var pick = el('label', 'ft-case'), sel = el('select'); sel.setAttribute('aria-label', U.case_label);
    DATA.order.forEach(function (id) { var o = el('option', '', TX.cases[id].name); o.value = id; sel.appendChild(o); });
    add(pick, el('span', 'ft-case-l', U.case_label), sel);
    var note = el('span', 'ft-note', U.case_note);
    var shut = btn('ft-close'); add(shut, el('span', '', U.back), icon('x')); shut.setAttribute('aria-label', U.back);
    add(top, logo, pick, note, langPicker(), shut);

    var nav = el('nav', 'ft-steps'), ol = el('ol'); nav.setAttribute('aria-label', U.title);
    U.steps.forEach(function (name, i) {
      var li = el('li'), b = btn('ft-step');
      add(b, el('b', '', '0' + (i + 1)), el('span', '', name)); b.setAttribute('aria-label', '0' + (i + 1) + ' ' + name);
      b.addEventListener('click', function () { go(i + 1); });
      ol.appendChild(add(li, b));
    });
    nav.appendChild(ol);

    var main = el('div', 'ft-main'), work = el('section', 'ft-work'), side = el('aside', 'ft-side');
    add(main, work, side);

    var foot = el('footer', 'ft-foot');
    var say = el('p', 'ft-say'), bot = el('img', 'ft-bot'), sayText = el('span', 'ft-say-t');
    say.setAttribute('role', 'status'); bot.alt = ''; bot.width = 44; bot.height = 44; bot.src = IMG + 'bot/idle.webp';
    add(say, bot, sayText);
    var acts = el('div', 'ft-acts'), prev = btn('ft-b ft-b2', U.prev), help = btn('ft-b ft-b2 ft-help', U.help), next = btn('ft-b ft-b1');
    var nextT = el('span', '', U.next); add(next, nextT, icon('arrow', 'is-dir'));
    add(foot, say, add(acts, help, prev, next));
    add(root, top, nav, main, foot);

    function tell(text, kind) {
      sayText.textContent = text;
      say.className = 'ft-say' + (kind ? ' is-' + kind : '');
      bot.src = IMG + 'bot/' + (kind === 'good' ? 'cheer' : kind === 'bad' ? 'talk' : 'point') + '.webp';
    }
    function solve(text) {
      var s = st();
      s.solved[S.step] = 1;
      tell(text, 'good');
      frame();
      refocus(next);
    }
    function frame() {   /* step bar and buttons */
      var s = st();
      [].forEach.call(ol.children, function (li, i) {
        var b = li.firstChild;
        li.className = (i + 1 === S.step ? 'is-on' : '') + (s.solved[i + 1] ? ' is-done' : '');
        if (i + 1 === S.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      sel.value = S.id;
      prev.hidden = S.step === 1;
      help.hidden = !!s.solved[S.step] || S.step === STEPS;
      nextT.textContent = S.step === STEPS ? U.another : U.next;
      next.classList.toggle('is-ready', !!s.solved[S.step]);
    }

    function langPicker() {   /* from the page's own language menu; the next page opens the same case at the same step */
      var links = document.querySelectorAll('header .lm-list a[href]');
      if (links.length < 2) return null;
      var s = el('select', 'ft-lang'); s.setAttribute('aria-label', U.language);
      [].forEach.call(links, function (a) {
        var o = el('option', '', a.textContent);
        o.value = a.getAttribute('href'); o.setAttribute('data-l', a.lang);
        o.selected = a.lang.toLowerCase() === document.documentElement.lang.toLowerCase();
        s.appendChild(o);
      });
      /* arrow keys on the closed list only move the choice; Enter goes there, leaving the list takes it back */
      var keys = false, was = s.selectedIndex;
      s.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && s.selectedIndex !== was) { e.preventDefault(); leave(); return; }
        keys = !e.altKey && !/^(Enter| |Tab|Shift)$/.test(e.key);
      });
      s.addEventListener('pointerdown', function () { keys = false; });
      s.addEventListener('blur', function () { s.selectedIndex = was; });
      s.addEventListener('change', function () { if (!keys) leave(); });
      function leave() {
        var o = s.options[s.selectedIndex], u = new URL(o.value, location.href), l = o.getAttribute('data-l');
        was = s.selectedIndex;
        track('language_switch', { language: l, location: 'game' });
        try { localStorage.setItem('tl', l === 'zh-Hans' ? 'zh' : l.toLowerCase()); sessionStorage.setItem('ft-go', '1'); } catch (e) {}   /* as in lang-menu.js */
        u.hash = 'factory=' + S.id + '/' + S.step;
        if (u.pathname === location.pathname && u.search === location.search) { location.hash = u.hash; location.reload(); } else location.href = u.href;
      }
      return s;
    }

    /* ---------- moving between steps ---------- */
    function go(n, quiet) {
      stop();
      S.step = Math.max(1, Math.min(STEPS, n));
      arrived = Date.now();
      var s = st();
      if (!s.t0) { s.t0 = Date.now(); if (!resumed) track('game_start', { 'case': S.id }); }
      resumed = false;
      track('game_step', { 'case': S.id, step: S.step });
      var i = S.step - 1;
      work.innerHTML = '';
      work.className = 'ft-work is-s' + S.step;
      var head = el('div', 'ft-head'), h = el('h2', 'ft-q', U.q[i]);
      h.tabIndex = -1;
      add(head, el('p', 'ft-k', fmt(U.step_of, { n: S.step, m: STEPS })), h, el('p', 'ft-hint', U.hint[i]));
      work.appendChild(head);
      tell(U.why[i]);
      VIEW[i]();
      drawSide(i);
      frame();
      main.scrollTop = 0;
      if (!quiet) { try { h.focus({ preventScroll: true }); } catch (e) {} }
      var on = ol.children[i];
      if (nav.scrollWidth > nav.clientWidth + 2) nav.scrollLeft += on.getBoundingClientRect().left - nav.getBoundingClientRect().left - 12;
    }
    function drawSide(i) {
      side.innerHTML = '';
      var d = U.side[i];
      add(side, el('p', 'ft-when', d.when));
      side.firstChild.insertBefore(icon('clock'), side.firstChild.firstChild);
      [['we', 'is-we'], ['you', 'is-you'], ['get', 'is-get']].forEach(function (k) {
        add(side, add(el('div', 'ft-who ' + k[1]), el('b', '', U[k[0]]), el('p', '', d[k[0]])));
      });
    }

    /* ---------- 1. read competitors ---------- */
    function viewPeers() {
      var c = C(), x = X(), s = st(), max = Math.max.apply(null, c.topics), rows = [];
      var stats = el('ul', 'ft-stats');
      [[c.stats.peers, U.peers], [c.stats.days, U.days], [c.stats.posts, U.posts]].forEach(function (d) {
        var b = el('b', '', nf(d[0]));
        add(stats, add(el('li'), b, el('span', '', d[1])));
        if (!s.solved[1]) count(b, d[0]);
      });
      var list = el('div', 'ft-topics');
      x.topics.forEach(function (name, i) {
        var b = btn('ft-topic'), bar = el('span', 'ft-bar'), n = el('span', 'ft-n', U.topic_open);
        bar.appendChild(el('i'));
        add(b, el('span', 'ft-tn', name), bar, n);
        b.addEventListener('click', function () { choose(i); });
        rows.push({ b: b, bar: bar, n: n });
        list.appendChild(b);
      });
      function reveal(i) {
        var r = rows[i], v = c.topics[i];
        r.b.classList.add('is-open');
        r.bar.style.setProperty('--w', Math.max(v / max * 100, v ? 1.5 : 0) + '%');
        r.n.textContent = fmt(U.topic_posts, { n: nf(v) });
        if (i === c.gap && s.solved[1]) {
          r.b.classList.add('is-gap');
          if (!r.b.querySelector('.ft-tagx')) r.b.insertBefore(el('em', 'ft-tagx', U.gap_tag), r.bar);
        }
      }
      function choose(i) {
        s.topics[i] = 1;
        if (i === c.gap) { s.solved[1] = 1; rows.forEach(function (r, k) { s.topics[k] = 1; later(function () { reveal(k); }, k * 120); }); solve(x.gap); return; }
        reveal(i);
        if (!s.solved[1]) tell(fmt(U.crowded, { n: nf(c.topics[i]) }), 'bad');
      }
      add(work, add(el('p', 'ft-intro'), el('b', '', x.name), document.createTextNode(' ' + x.intro)), stats, list);
      Object.keys(s.topics).forEach(function (k) { reveal(+k); });
      if (s.solved[1]) tell(x.gap, 'good');
      VIEW.help = function () { choose(c.gap); };
    }
    function count(node, to) {
      if (REDUCE) return;
      var t0 = 0;
      node.textContent = '0';
      requestAnimationFrame(function f(t) {
        if (!node.isConnected && t0) return;
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / 1100);
        node.textContent = nf(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(f);
      });
    }

    /* ---------- 2. set the strategy: buyer, worry, content direction ---------- */
    var wires = null;
    function viewStrategy() {
      var c = C(), x = X(), s = st(), k = s.link, N = {};
      var board = el('div', 'ft-board'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'ft-wires'); svg.setAttribute('aria-hidden', 'true');
      board.appendChild(svg);
      function column(kind, title, order, make) {
        var col = el('div', 'ft-col is-' + kind);
        col.appendChild(el('h3', '', title));
        order.forEach(function (i) {
          var b = btn('ft-node'); make(b, i); b.lastChild.setAttribute('data-k', title);
          b.addEventListener('click', function () { choose(kind, i, b); });
          N[kind + i] = b;
          col.appendChild(b);
        });
        board.appendChild(col);
      }
      column('b', U.buyers, [0, 1, 2], function (b, i) {
        b.classList.add('has-i');
        add(b, icon(c.buyers[i]), add(el('span', 'ft-nt'), el('b', '', x.buyers[i][0]), el('small', '', x.buyers[i][1])));
      });
      column('c', U.concerns, c.concernOrder, function (b, i) { add(b, add(el('span', 'ft-nt'), el('b', '', x.concerns[i]))); });
      column('p', U.pillars, c.pillarOrder, function (b, i) { add(b, add(el('span', 'ft-nt'), el('b', '', x.pillars[i][0]), el('small', '', x.pillars[i][1]))); });
      work.appendChild(board);

      function choose(kind, i, b) {
        if (s.solved[2]) { if (k.done.indexOf(i) > -1) { mark(i); tell(x.why[i], 'good'); } return; }
        if (kind === 'b') { k.b = i; k.c = -1; tell(U.pick_concern); paint(); return; }
        if (k.b < 0) { shake(b); tell(U.pick_buyer, 'bad'); return; }
        if (kind === 'c') {
          if (i !== k.b) { shake(b); tell(fmt(U.wrong_concern, { x: x.buyers[i][0] }), 'bad'); return; }
          k.c = i; tell(U.pick_pillar); paint(); return;
        }
        if (k.c < 0) { shake(b); tell(U.pick_concern, 'bad'); return; }
        if (i !== k.b) { shake(b); tell(fmt(U.wrong_pillar, { x: x.concerns[i] }), 'bad'); return; }
        finish(i);
      }
      function finish(i) {
        k.b = k.c = -1;
        k.done = [i].concat([0, 1, 2].filter(function (n) { return n !== i; }));   /* the visitor's own set first */
        s.solved[2] = 1;
        shown = 1;
        paint();
        solve(x.why[i]);
        if (small()) board.scrollIntoView({ block: 'nearest' });
        later(function () { shown = 2; paint(); }, 1100);
        later(function () { shown = 3; paint(); }, 1700);
        /* phones: one message after the other, the bar would cover half the screen */
        if (small()) wait(function () { tell(U.three_done, 'good'); }, 6000);
        else wait(function () { tell(join(x.why[i], U.three_done), 'good'); }, 2200);
      }
      function mark(i) { [0, 1, 2].forEach(function (n) { ['b', 'c', 'p'].forEach(function (q) { N[q + n].classList.toggle('is-focus', n === i); }); }); }
      var shown = s.solved[2] ? 3 : 0;
      function paint() {
        var vis = k.done.slice(0, shown);
        [0, 1, 2].forEach(function (n) {
          var d = vis.indexOf(n) > -1;
          N['b' + n].classList.toggle('is-sel', d || k.b === n);
          N['c' + n].classList.toggle('is-sel', d || k.c === n);
          N['p' + n].classList.toggle('is-sel', d);
          ['b', 'c', 'p'].forEach(function (q) {
            var e = N[q + n];
            e.setAttribute('aria-pressed', e.classList.contains('is-sel') ? 'true' : 'false');
            [0, 1, 2].forEach(function (r) { e.classList.toggle('is-r' + r, k.done.indexOf(n) === r); });   /* phones: three blocks */
          });
        });
        board.classList.toggle('at-b', !s.solved[2] && k.b < 0);
        board.classList.toggle('at-c', !s.solved[2] && k.b > -1 && k.c < 0);
        board.classList.toggle('at-p', !s.solved[2] && k.c > -1);
        board.classList.toggle('is-done', !!s.solved[2]);
        wires();
      }
      wires = function () {
        if (!board.isConnected) return;
        svg.innerHTML = '';
        if (small()) return;
        var o = board.getBoundingClientRect(), vis = k.done.slice(0, shown);
        svg.setAttribute('viewBox', '0 0 ' + o.width + ' ' + o.height);
        function line(a, b, cls) {
          var r = N[a].getBoundingClientRect(), q = N[b].getBoundingClientRect(), dir = q.left > r.left ? 1 : -1;
          var x1 = (dir > 0 ? r.right : r.left) - o.left, x2 = (dir > 0 ? q.left : q.right) - o.left;
          var y1 = r.top + r.height / 2 - o.top, y2 = q.top + q.height / 2 - o.top, m = (x1 + x2) / 2;
          var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          p.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C' + m + ' ' + y1 + ' ' + m + ' ' + y2 + ' ' + x2 + ' ' + y2);
          if (cls) p.setAttribute('class', cls);
          svg.appendChild(p);
        }
        vis.forEach(function (n) { line('b' + n, 'c' + n); line('c' + n, 'p' + n); });
        if (k.c > -1) line('b' + k.b, 'c' + k.c);
      };
      paint();
      requestAnimationFrame(function () { wires(); });
      if (s.solved[2]) tell(U.three_done, 'good');
      VIEW.help = function () { finish(k.b > -1 ? k.b : 0); };
    }

    /* ---------- 3. make content: one real material for each piece ---------- */
    function matCard(m) {
      var art = el('span', 'ft-mart is-' + m.kind);
      if (m.kind === 'img') art.appendChild(pic(m.img)); else art.appendChild(icon(m.kind === 'ai' ? 'spark' : m.kind === 'web' ? 'globe' : 'list'));
      return art;
    }
    function mock(i, small) {   /* what the finished piece looks like; the content itself is always English */
      var c = C(), x = X(), kinds = ['post', 'video', 'article'], k = kinds[i], box = el('div', 'ft-mock is-' + k + (small ? ' is-small' : ''));
      box.dir = 'ltr';
      if (k === 'post') add(box, english('b', 'ft-mh', c.en.post), pic(c.mats[0]));
      else if (k === 'video') add(box, pic(c.mats[1]), icon('video', 'ft-play'), english('b', 'ft-mh', c.en.video));
      else add(box, english('span', 'ft-url', 'www.your-factory.com'), english('b', 'ft-mh', c.en.article), el('i'), el('i'), el('i'));
      return add(el('div', 'ft-mockw'), box, small ? null : translated(x.tr[k]));
    }
    function viewContent() {
      var c = C(), x = X(), s = st(), slots = [];
      var mats = [
        { kind: 'img', img: c.mats[1], name: x.mats[1], fits: 1 }, { kind: 'ai', name: U.trap_ai, fits: -1 },
        { kind: 'q', name: U.questions, fits: 2 }, { kind: 'img', img: c.mats[0], name: x.mats[0], fits: 0 }, { kind: 'web', name: U.trap_web, fits: -1 }
      ];
      var row = el('div', 'ft-slots'), tray = el('div', 'ft-tray'), cards = [];
      U.formats.forEach(function (f, i) {
        var d = el('div', 'ft-slot'), h = el('h3');
        add(h, icon(['post', 'video', 'article'][i]), document.createTextNode(f));
        add(d, h, el('p', 'ft-need', x.needs[i]), el('div', 'ft-hole'));
        slots.push(d); row.appendChild(d);
      });
      mats.forEach(function (m) {
        var b = btn('ft-mat');
        add(b, matCard(m), el('span', '', m.name));
        b.addEventListener('click', function () { choose(m, b); });
        cards.push(b); tray.appendChild(b);
      });
      add(work, row, add(el('div', 'ft-trayw'), el('h3', 'ft-h', U.material), tray));
      function active() { for (var i = 0; i < 3; i++) if (!s.fill[i]) return i; return -1; }
      function paint(pop) {
        var a = active();
        slots.forEach(function (d, i) {
          d.classList.toggle('is-on', i === a);
          if (i === a) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
          d.classList.toggle('is-full', !!s.fill[i]);
          var hole = d.lastChild;
          hole.innerHTML = '';
          if (s.fill[i]) hole.appendChild(mock(i)); else hole.appendChild(el('span', 'ft-plus', '+'));
          if (pop === i) { d.classList.remove('is-pop'); void d.offsetWidth; d.classList.add('is-pop'); }
        });
        mats.forEach(function (m, i) { var used = m.fits > -1 && !!s.fill[m.fits]; cards[i].classList.toggle('is-used', used); cards[i].disabled = used || a < 0; });
        work.classList.toggle('is-complete', a < 0);
      }
      function choose(m, b) {
        var a = active();
        if (a < 0) return;
        if (m.kind === 'ai' || m.kind === 'web') { b.classList.add('is-out'); shake(b); tell(m.kind === 'ai' ? U.wrong_ai : U.wrong_web, 'bad'); return; }
        if (m.fits !== a) { shake(b); tell(U.wrong_mat, 'bad'); return; }
        s.fill[a] = 1;
        paint(a);
        if (active() < 0) { solve(U.mats_done); return; }
        tell(U.right_mat, 'good');
        refocus(cards.filter(function (q) { return !q.disabled; })[0]);
      }
      paint();
      if (s.solved[3]) tell(U.mats_done, 'good');
      VIEW.help = function () {
        (function one() { var a = active(); if (a < 0) return; s.fill[a] = 1; paint(a); if (active() < 0) solve(U.mats_done); else later(one, 450); })();
      };
    }

    /* ---------- 4. publish on plan: the client reviews the calendar ---------- */
    function viewCalendar() {
      var c = C(), x = X(), s = st(), kinds = ['post', 'video', 'article'], ASK = ['pic', 'text', 'day'], cells = {}, cards = [], drawn = '';
      var wrap = el('div', 'ft-plan'), cal = el('div', 'ft-cal'), grid = el('div', 'ft-grid'), legend = el('p', 'ft-legend');
      kinds.forEach(function (k, i) { add(legend, add(el('span', 'is-' + k), el('i'), document.createTextNode(U.formats[i]))); });
      add(cal, add(el('div', 'ft-calh'), el('b', '', U.calendar), legend), grid);
      function drawGrid() {   /* again when a piece moves to another day */
        if (drawn === s.day.join()) return;
        drawn = s.day.join(); cells = {}; grid.innerHTML = '';
        U.weekdays.forEach(function (d) { grid.appendChild(el('span', 'ft-wd', d)); });
        for (var d = 1; d <= 30; d++) {
          var cell = el('div', 'ft-day'), f = s.day.indexOf(d);
          cell.appendChild(el('span', 'ft-dn', String(d)));
          if (f !== 2) add(cell, f > -1 ? null : el('i', 'ft-it is-' + (d % 2 ? 'post' : 'video')));
          else cell.appendChild(el('i', 'ft-it is-post'));
          if (f > -1) { cell.classList.add('is-f'); cell.appendChild(el('i', 'ft-it is-big is-' + kinds[f])); cells[f] = cell; }
          grid.appendChild(cell);
        }
      }
      var list = el('div', 'ft-review');
      kinds.forEach(function (k, i) {
        var card = el('div', 'ft-rv'), body = el('div', 'ft-rvb'), state = el('span', 'ft-state'), acts = el('div', 'ft-rva');
        var o = { card: card, state: state, acts: acts, day: el('b'), text: english('p', 'ft-rvt'), box: mock(i, true) };
        state.tabIndex = -1; o.text.id = 'ft-rv' + i;
        add(body, add(el('p', 'ft-rvh'), o.day, document.createTextNode(U.formats[i]), state), o.text, translated(x.tr[k]), acts);
        add(card, o.box, body);
        cards.push(o);
        list.appendChild(card);
      });
      add(work, add(wrap, cal, list));
      function left() { return s.cal.filter(function (v) { return v !== 'ok' && v !== 'live'; }).length; }
      function set(i, v) { s.cal[i] = v; paint(i); }
      function content(i) {   /* the piece as it is now, with the changes the visitor asked for */
        var o = cards[i], k = kinds[i], alt = s.alt[i], box = o.box.firstChild, old = box.querySelector('img'), src = alt.pic ? c.alt[i] : i < 2 ? c.mats[i] : '';
        o.day.textContent = fmt(U.day, { n: s.day[i] });
        o.text.textContent = alt.text ? c.en.alt[i] : c.en[k];
        if (old) old.remove();
        if (src) { var p = pic(src); if (alt.pic && src === c.mats[i]) p.classList.add('is-crop'); box.insertBefore(p, box.firstChild); }
        box.classList.toggle('has-pic', i === 2 && !!src);
      }
      function change(i, t) {   /* the change is made and can be seen */
        var o = cards[i], n = [o.box, o.text, o.day][t];
        if (t === 2) s.day[i] += s.day[i] % 7 === 3 ? 1 : -1; else s.alt[i][ASK[t]] = !s.alt[i][ASK[t]];
        content(i); drawGrid(); set(i, 'back');
        [o.box, o.text, o.day].forEach(function (q) { q.classList.remove('is-new'); });
        void n.offsetWidth; n.classList.add('is-new');
        tell(U.change_back, 'good');
      }
      function paint(only) {
        cards.forEach(function (o, i) {
          var v = s.cal[i];
          if (cells[i]) cells[i].setAttribute('data-s', v);
          o.card.setAttribute('data-s', v);
          o.state.textContent = U[{ wait: 'st_wait', ask: 'st_wait', fix: 'st_fix', back: 'st_wait', ok: 'st_ok', live: 'st_live' }[v]];
          if (only != null && only !== i) return;
          var had = o.acts.contains(document.activeElement) || document.activeElement === o.state;
          function act(b, fn) { b.setAttribute('aria-describedby', o.text.id); b.addEventListener('click', fn); o.acts.appendChild(b); }
          o.acts.innerHTML = '';
          if (v === 'wait' || v === 'back') {
            act(btn('ft-b ft-b1 is-s', U.approve), function () { set(i, 'ok'); done(); });
            act(btn('ft-b ft-b3 is-s', U.change), function () { set(i, 'ask'); tell(U.change_q); });
          } else if (v === 'ask') {
            U.changes.forEach(function (t, j) {
              act(btn('ft-b ft-b3 is-s', t), function () {
                set(i, 'fix'); tell(fmt(U.change_got, { x: t }), 'good');
                wait(function () { change(i, j); }, 2400);
              });
            });
            var no = btn('ft-b ft-b3 is-s is-x'); no.setAttribute('aria-label', U.prev); no.appendChild(icon('x'));
            act(no, function () { set(i, 'wait'); tell(U.why[3]); });
          }
          if (had) focus(o.acts.querySelector('button') || o.state);
        });
      }
      function done() {
        if (left()) {
          tell(U.hint[3], 'good');
          if (lost() || document.activeElement.className === 'ft-state') focus(list.querySelector('.ft-rva .ft-b1'));
          return;
        }
        s.cal = ['live', 'live', 'live']; paint();
        cal.classList.add('is-live');
        solve(U.cal_done);
        if (document.activeElement.className === 'ft-state') focus(next);
      }
      s.cal = s.cal.map(function (v) { return v === 'ask' || v === 'fix' ? 'wait' : v; });
      [0, 1, 2].forEach(content);
      drawGrid();
      paint();
      if (s.solved[4]) { cal.classList.add('is-live'); tell(U.cal_done, 'good'); }
      VIEW.help = function () { stop(); s.cal = ['ok', 'ok', 'ok']; done(); };
    }

    /* ---------- 5. reply to enquiries ---------- */
    function viewChat() {
      var c = C(), x = X(), s = st(), busy = false;
      var wrap = el('div', 'ft-talk'), phone = el('div', 'ft-chat'), log = el('div', 'ft-log'), opts = el('div', 'ft-opts'), ticks = el('ol', 'ft-ticks');
      U.ticks.forEach(function (t) { add(ticks, add(el('li'), icon('check'), el('span', '', t))); });
      add(phone, el('p', 'ft-sim', U.sim), log);
      add(work, add(wrap, phone, add(el('div', 'ft-answer'), ticks, opts)));
      log.setAttribute('aria-live', 'polite'); log.tabIndex = -1;
      function msg(who, t, i) {
        var m = el('div', 'ft-msg is-' + who);
        add(m, english('p', '', c.en.chat[t][i]), translated(x.tr.chat[t][i]));
        log.appendChild(m);
        return m;
      }
      /* greeted with our first reply, need clear with the buyer's answer, contact with the last message */
      function tick(n) { [].forEach.call(ticks.children, function (li, i) { li.classList.toggle('is-ok', n > i); }); }
      function ask(fresh) {
        opts.innerHTML = '';
        tick([0, 2, 3, 3][s.turn]);
        if (s.turn >= 2) {
          s.turn = 3;
          /* why we do not quote stays readable: beside the result, or first on a phone */
          solve(!fresh ? U.chat_done : small() ? U.right_reply2 : join(U.right_reply2, U.chat_done));
          if (fresh && small()) wait(function () { tell(U.chat_done, 'good'); }, 4500);
          return;
        }
        var t = s.turn;
        opts.appendChild(el('h3', 'ft-h', U.ours));
        (t === 0 ? [2, 1] : [1, 2]).forEach(function (i) {
          var b = btn('ft-opt');
          add(b, english('span', '', c.en.chat[t][i]), translated(x.tr.chat[t][i]));
          b.addEventListener('click', function () {
            if (i === 2) { b.classList.add('is-out'); shake(b); tell(t ? U.wrong_reply2 : U.wrong_reply1, 'bad'); return; }
            reply(t);
          });
          opts.appendChild(b);
        });
      }
      function reply(t) {
        opts.innerHTML = '';
        msg('us', t, 1).classList.add('is-new');
        tell(t ? U.right_reply2 : U.right_reply1, 'good');
        s.turn = t + 1;
        busy = true;
        if (!t) tick(1);
        bottom();
        refocus(log);
        wait(function () {
          busy = false;
          msg('them', t + 1, 0).classList.add('is-new');
          ask(true);
          bottom();
          if (document.activeElement === log) focus(opts.querySelector('button') || next);
        }, 900);
      }
      function bottom() {   /* newest message in view: the log scrolls on wide screens, the page on phones */
        log.scrollTop = log.scrollHeight;
        if (small()) phone.nextSibling.scrollIntoView({ block: 'end', behavior: REDUCE ? 'auto' : 'smooth' });
      }
      var seen = Math.min(s.turn, 2);
      for (var t = 0; t <= seen; t++) { msg('them', t, 0); if (t < seen) msg('us', t, 1); }
      if (s.solved[5]) { s.turn = 3; tick(3); tell(U.chat_done, 'good'); } else ask();
      log.scrollTop = log.scrollHeight;
      VIEW.help = function () { (function one() { if (s.turn >= 2) return; if (!busy) reply(s.turn); if (s.turn < 2) wait(one, 1500); })(); };
    }

    /* ---------- 6. hand over the lead, and the month as a whole ---------- */
    function viewLead() {
      var c = C(), x = X(), s = st();
      var hand = el('div', 'ft-hand'), card = el('div', 'ft-lead'), dl = el('dl'), box = el('div', 'ft-sales');
      [c.lead.name, x.lead[0], x.lead[1], x.lead[2], c.lead.contact, U.lead_from].forEach(function (v, i) {
        var dd = el('dd'), t = el('bdi', '', v), at = i === 4 ? v.indexOf('@') + 1 : 0;
        if (i === 0 || i === 4) t.setAttribute('translate', 'no');
        if (at) t.insertBefore(el('wbr'), t.firstChild.splitText(at));   /* a long address breaks after the @ */
        dd.appendChild(t);
        add(dl, add(el('div'), el('dt', '', U.lead_fields[i]), dd));
      });
      var send = btn('ft-b ft-b1', U.send);
      add(card, add(el('p', 'ft-leadh'), el('b', '', U.lead), el('span', '', U.sim)), dl, send);
      var ul = el('ol', 'ft-ss');
      U.sales_steps.forEach(function (t) { add(ul, el('li', '', t)); });
      add(box, el('b', 'ft-salesh', U.sales), ul, el('p', '', U.sales_note));
      add(hand, card, add(el('span', 'ft-to'), icon('arrow', 'is-dir')), box);

      var sum = el('div', 'ft-sum');
      var m = el('section', 'ft-box'), tl = el('ol', 'ft-tl');
      U.month_steps.forEach(function (d) { add(tl, add(el('li'), el('b', '', d[0]), el('span', '', d[1]))); });
      var mh = el('h3', '', U.month); mh.tabIndex = -1;
      add(m, mh, tl, add(el('p', 'ft-loop'), icon('loop'), el('span', '', U.loop)));
      var y = el('section', 'ft-box is-yours'), yl = el('ul', 'ft-yl');
      U.yours_list.forEach(function (t) { add(yl, add(el('li'), icon('check'), el('span', '', t))); });
      add(y, el('h3', '', U.yours), yl);
      var r = el('section', 'ft-box is-real'), rl = el('ul', 'ft-rl');
      [[c.stats.posts, U.real_posts], [c.stats.searches, U.real_searches], [3, U.real_pillars], [52, U.real_plan]].forEach(function (d) { add(rl, add(el('li'), el('b', '', nf(d[0])), el('span', '', d[1]))); });
      add(r, el('h3', '', U.real), rl, el('p', 'ft-small', U.case_note));
      add(sum, m, y, r);

      var cta = el('section', 'ft-cta'), book = el('a', 'ft-b ft-b1', U.book), price = el('a', 'ft-b ft-b2', U.price);
      book.href = CAL; book.target = '_blank'; book.rel = 'noopener';
      book.setAttribute('onclick', "return book(event,'game')");
      price.href = '#pricing';
      price.addEventListener('click', function (e) {
        e.preventDefault();
        from = null; pushed = false; close(true);
        try { history.replaceState(null, '', '#pricing'); } catch (err) {}
        var p = document.getElementById('pricing');
        if (p) p.scrollIntoView();
      });
      add(cta, add(el('div'), el('h3', '', U.cta_h), el('p', '', U.cta_s), el('p', 'ft-promise', U.promise)), add(el('div', 'ft-ctab'), book, price));
      add(work, hand, sum, cta);

      function pass() {
        if (s.sent) return;
        s.sent = true; show(); refocus(mh);
        track('game_complete', { 'case': S.id, seconds: Math.round((Date.now() - s.t0) / 1000) });
        solve(U.lead_done);
      }
      function show() {
        hand.classList.toggle('is-sent', s.sent);
        send.disabled = s.sent;
        send.textContent = s.sent ? U.sent : U.send;
      }
      send.addEventListener('click', pass);
      show();
      if (s.sent) tell(U.lead_done, 'good');
      VIEW.help = pass;
    }

    var VIEW = [viewPeers, viewStrategy, viewContent, viewCalendar, viewChat, viewLead];

    /* ---------- controls ---------- */
    sel.addEventListener('change', function () { S.id = sel.value; delete S.by[S.id]; go(1, true); });   /* chosen again = played again */
    function moved() { return Date.now() - helped < 500; }   /* a double tap on "Show result": another button has just moved there */
    prev.addEventListener('click', function () { if (!moved()) go(S.step - 1); });
    next.addEventListener('click', function () {
      if (moved()) return;
      if (S.step < STEPS) { go(S.step + 1); return; }
      if (Date.now() - arrived < 700) return;   /* a double click on "Next" */
      track('game_replay', { 'case': S.id });
      S.id = DATA.order[(DATA.order.indexOf(S.id) + 1) % DATA.order.length];
      delete S.by[S.id];
      go(1);
    });
    help.addEventListener('click', function () { track('game_autofill', { 'case': S.id, step: S.step }); helped = Date.now(); help.hidden = true; refocus(next); VIEW.help(); });
    shut.addEventListener('click', function () { close(); });

    function onKey(e) {
      if (document.querySelector('.thlf-back, .calendly-overlay')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab' && !('inert' in HTMLElement.prototype)) {   /* older browsers: keep Tab inside */
        var f = [].filter.call(root.querySelectorAll('button:not(:disabled),select,a[href]'), function (n) { return n.offsetParent; });
        var at = f.indexOf(document.activeElement), to = e.shiftKey ? (at < 1 ? f.length - 1 : -1) : (at < 0 || at === f.length - 1 ? 0 : -1);
        if (to > -1 && (at > -1 || !root.contains(document.activeElement) || document.activeElement === root)) { e.preventDefault(); f[to].focus(); }
        return;
      }
      if (/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
      var d = e.key === 'PageDown' ? 1 : e.key === 'PageUp' ? -1 : e.key === 'ArrowRight' ? (RTL ? -1 : 1) : e.key === 'ArrowLeft' ? (RTL ? 1 : -1) : 0;
      if (!d) return;
      if (/^Page/.test(e.key) && (d > 0 ? main.scrollTop + main.clientHeight < main.scrollHeight - 2 : main.scrollTop > 2)) {
        e.preventDefault(); main.scrollBy(0, d * main.clientHeight * .85); return;   /* read the step to its end first */
      }
      if (S.step + d < 1 || S.step + d > STEPS) return;
      e.preventDefault(); go(S.step + d);
    }
    function setInert(on) {
      if (on) [].slice.call(document.body.children).forEach(function (n) {
        if (n !== root && !n.inert && n.tagName !== 'SCRIPT') { n.inert = true; inerted.push(n); }
      });
      else { inerted.forEach(function (n) { n.inert = false; }); inerted = []; }
    }
    function close(keepHash) {
      if (!root.isConnected) return;
      stop();
      document.removeEventListener('keydown', onKey);
      setInert(false);
      root.remove();
      document.documentElement.classList.remove('ft-locked');
      if (!keepHash && /^#(factory|campaign|play)/.test(location.hash)) {
        try { if (pushed) history.back(); else history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      }
      pushed = false;
      if (from && from.focus) { try { from.focus({ preventScroll: true }); } catch (e) {} }
    }
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (wires) wires(); }, 80); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (wires) wires(); });

    return {
      lang: L,
      isOpen: function () { return root.isConnected; },
      close: function () { close(true); },
      jump: function (id, step) { if (DATA.cases[id]) S.id = id; go(step || 1); },
      open: function (id, step, el0) {
        from = el0 || document.activeElement;
        pushed = !!el0;
        S.by = {};   /* the next client starts with an open question */
        if (DATA.cases[id]) S.id = id;
        document.body.appendChild(root);
        setInert(true);
        document.documentElement.classList.add('ft-locked');
        document.addEventListener('keydown', onKey);
        go(step || 1, true);
        try { root.focus({ preventScroll: true }); } catch (e) {}
      }
    };
  }

  function card(e) { return e.target.closest && e.target.closest('[data-game]:not([data-game-case])'); }
  document.addEventListener('click', function (e) {
    var b = card(e);
    if (!b) return;
    e.preventDefault(); open(b.getAttribute('data-game'), b.getAttribute('data-factory'), 1, b);
  });
  ['pointerover', 'focusin'].forEach(function (t) {   /* fetch the data a moment before the click */
    document.addEventListener(t, function (e) { if (card(e)) { load('cases').catch(function () {}); load(lang()).catch(function () {}); } }, { passive: true });
  });
  function hash() {   /* #campaign and #play are the old addresses of this builder */
    var m = /^#(?:factory|campaign|play)(?:=([\w-]+)(?:\/([1-6]))?)?$/.exec(location.hash);
    if (tour && tour.isOpen()) { if (m) tour.jump(m[1], +m[2]); else tour.close(); return; }
    if (!m) return;
    try { resumed = !!sessionStorage.getItem('ft-go'); sessionStorage.removeItem('ft-go'); } catch (e) {}   /* same visit, other language */
    open('link', m[1], m[2] ? +m[2] : 1);
  }
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hash); else hash();
})();
