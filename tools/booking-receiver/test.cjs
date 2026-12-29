#!/usr/bin/env node
/* The whole way of a booking, with made-up data: page in Chrome -> booking form -> receiver (server.mjs) -> group message.
 *
 *   npm install --no-save playwright-core && node tools/booking-receiver/test.cjs [folder for screenshots]
 *
 * The pages are served from this folder under the real addresses https://touchigh.com and https://touchigh.ai (both point to
 * this machine for this browser only), so the address in lead-form.js, the cross-site rules and the event code are the real
 * ones. Every other host is unreachable. The group is a stand-in, unless WECOM_WEBHOOK is set: then one booking marked
 * 「测试」 is also sent to that real 企业微信 group. Needs openssl. CHROME_PATH overrides the browser. Exit code 1 on any failure.
 */
const { chromium } = require('playwright-core');
const http = require('http'), https = require('https'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2] || '', REAL = process.env.WECOM_WEBHOOK || '';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'booking-')), FILE = path.join(TMP, 'bookings.jsonl');
const JS = fs.readFileSync(path.join(ROOT, 'assets/js/lead-form.js'), 'utf8');
const SURVEY = /WEB_FORM_URL = '([^']*)'/.exec(JS)[1];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const IPHONE = { ...PHONE, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const WECHAT = { ...PHONE, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 MicroMessenger/8.0' };
const DESK = { viewport: { width: 1280, height: 800 } };

let failed = 0, port = 0, rx = null;
const group = [];
const ok = (what, yes) => { if (!yes) failed++; console.log(yes ? 'ok   ' : 'FAIL ', what); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async f => { for (let i = 0; i < 50 && !f(); i++) await wait(100); return f(); };
const rows = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : []);
const listen = (s, p = 0) => new Promise(r => s.listen(p, '127.0.0.1', () => r(s.address().port)));

async function receiver(env) {   // started the way BOOKING-API-zh.md says; the allowed sites are the program's own default
  if (rx) { rx.kill(); await wait(200); }
  if (!env) { rx = null; return; }
  const free = http.createServer(); port = await listen(free); await new Promise(r => free.close(r));
  rx = spawn(process.execPath, [path.join(__dirname, 'server.mjs')], { env: { ...process.env, BOOKING_FILE: FILE, PORT: port, ...env }, stdio: 'inherit' });
  for (let i = 0; i < 50; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) return; await wait(100); }
  throw new Error('the receiver does not start');
}

(async () => {
  const robot = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { group.push(JSON.parse(b)); r.end('{"errcode":0,"errmsg":"ok"}'); }); });
  const hook = `http://127.0.0.1:${await listen(robot)}/send?key=test`;

  // the web server: files, and /api/booking passed on to the receiver, like nginx on touchigh.com
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=touchigh.com', '-keyout', path.join(TMP, 'k.pem'), '-out', path.join(TMP, 'c.pem')], { stdio: 'ignore' });
  const web = https.createServer({ key: fs.readFileSync(path.join(TMP, 'k.pem')), cert: fs.readFileSync(path.join(TMP, 'c.pem')) }, (q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p === '/api/booking') {
      if (/touchigh\.ai/.test(q.headers.host)) { r.writeHead(405); r.end(); return; }   // GitHub Pages takes no form
      const on = http.request({ port, host: '127.0.0.1', path: q.url, method: q.method, headers: { ...q.headers, 'x-real-ip': q.socket.remoteAddress } }, a => { r.writeHead(a.statusCode, a.headers); a.pipe(r); });
      on.on('error', () => { r.writeHead(502); r.end(); }); q.pipe(on); return;
    }
    if (p.endsWith('/')) p += 'index.html';
    fs.readFile(path.join(ROOT, p), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); });
  });
  const at = await listen(web), here = ['touchigh.com', 'www.touchigh.com', 'touchigh.ai'].map(h => `MAP ${h} 127.0.0.1:${at}`).join(', ');

  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--no-sandbox', '--no-proxy-server', `--host-resolver-rules=${here}, MAP * ~NOTFOUND`],
  });
  const visit = async (url, more, zone = 'Asia/Shanghai') => {
    const c = await browser.newContext({ ignoreHTTPSErrors: true, locale: 'zh-CN', timezoneId: zone, deviceScaleFactor: SHOTS ? 2 : 1, ...more });
    const p = await c.newPage();
    p.on('pageerror', e => ok(`${url}: no script error (${e.message})`, false));
    await p.goto(url, { waitUntil: 'load' });
    await p.locator('a[href*="calendly.com/a-touchigh"]:visible').first().click();
    await p.waitForSelector('.thbf form');
    return p;
  };
  const fill = async (p, company) => {
    await p.fill('#thbf-name', '测试'); await p.fill('#thbf-phone', '138 0000 0000');
    await p.fill('#thbf-company', company); await p.fill('#thbf-product', '卫浴扶手'); await p.check('[name=agree]');
  };
  const shot = (p, n) => SHOTS && (fs.mkdirSync(SHOTS, { recursive: true }), p.screenshot({ path: path.join(SHOTS, n + '.png') }));
  const sent = p => p.evaluate(() => ({
    all: (window.dataLayer || []).map(a => [].slice.call(a)).filter(a => a[0] === 'event').map(a => a[1] + ' ' + JSON.stringify(a[2])),
    baidu: [...(window._hmt || [])].map(a => [...a].join(' ')), own: [...(window.thTrackQ || [])].map(a => a[1] && a[1].cta),
  }));
  const n = (list, x) => list.filter(y => y === x).length;

  try {
    ok('lead-form.js sends to https://touchigh.com/api/booking', /SUBMIT_URL = 'https:\/\/touchigh\.com\/api\/booking'/.test(JS));
    await receiver({ WECOM_WEBHOOK: hook, WECOM_MENTION: '13900000000' });

    // touchigh.com, computer
    let p = await visit('https://touchigh.com/', DESK);
    ok('the consent box is not ticked for the visitor', !(await p.isChecked('[name=agree]')));
    await shot(p, '1-computer-form');
    await p.click('.thbf-send'); await wait(300);
    ok('an empty form is not sent', rows().length === 0 && await p.isVisible('.thbf form'));
    await fill(p, '示例五金厂'); await p.uncheck('[name=agree]'); await p.click('.thbf-send'); await wait(300);
    ok('nothing is sent without consent', rows().length === 0);
    await p.check('[name=agree]');
    await p.evaluate(() => { const b = document.querySelector('.thbf-send'); b.click(); b.click(); });
    await p.waitForSelector('.thbf-end');
    ok('touchigh.com, computer: the visitor sees 「已收到您的预约」', (await p.textContent('.thbf-end h2')) === '已收到您的预约');
    await shot(p, '2-computer-received');
    ok('a double click is stored once', rows().length === 1 && rows()[0].phone === '138 0000 0000' && rows()[0].agree === true);
    await until(() => group.length);
    const m = group[0] && group[0].text;
    ok('the group gets one message with name, phone, company and product', group.length === 1 && ['测试', '138 0000 0000', '示例五金厂', '卫浴扶手'].every(x => m.content.includes(x)));
    ok('the colleague in charge is @-ed', m && m.mentioned_mobile_list.join() === '13900000000');
    let e = await sent(p);
    ok('Baidu Tongji gets the submission once', n(e.baidu, '_trackEvent booking generate_lead nav') === 1);
    ok('the own tracker gets the submission once', n(e.own, 'generate-lead-nav') === 1);
    ok('nothing the visitor typed is in any event', !/138|测试|示例|扶手/.test(JSON.stringify(e)));

    // touchigh.ai from the mainland: the form goes to the other site, so the browser's cross-site rules count
    p = await visit('https://touchigh.ai/', IPHONE); await shot(p, '3-phone-form');
    await fill(p, '示例灯具厂'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    ok('touchigh.ai, iPhone: received across sites', rows().length === 2 && rows()[1].page.startsWith('touchigh.ai'));
    await shot(p, '4-phone-received');
    p = await visit('https://touchigh.ai/zh-hant/', WECHAT);
    await fill(p, '示例家具廠'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    ok("touchigh.ai, traditional Chinese, WeChat's browser: received", rows().length === 3 && rows()[2].company === '示例家具廠');
    p = await visit('https://www.touchigh.com/', DESK);
    await fill(p, '示例玩具厂'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    ok('www.touchigh.com: received', rows().length === 4);
    await until(() => group.length === 4); ok('one message per booking', group.length === 4);

    // the receiver is down
    await receiver(null);
    p = await visit('https://touchigh.com/', IPHONE); await fill(p, '示例包装厂');
    ok('the questionnaire is not offered before a failure', !(await p.isVisible('.thbf-alt')));
    await p.click('.thbf-send'); await p.waitForSelector('.thbf-fail:visible', { timeout: 20000 });
    e = await sent(p);
    ok('server down: what was typed stays, no submission is counted', (await p.inputValue('#thbf-company')) === '示例包装厂' && !e.all.some(x => x.startsWith('generate_lead')));
    await shot(p, '5-phone-server-down');
    const gone = p.waitForRequest(r => r.isNavigationRequest(), { timeout: 5000 }).then(r => r.url(), () => '');
    await p.click('.thbf-alt'); ok('server down: the questionnaire is offered and opens', (await gone) === SURVEY);

    // back up: the same visitor can send, and what must be refused
    await receiver({ WECOM_WEBHOOK: hook });
    const post = (body, origin = 'https://touchigh.com') => fetch(`http://127.0.0.1:${port}/api/booking`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'text/plain' }, body: typeof body === 'string' ? body : JSON.stringify(body) }).then(r => r.status);
    const good = { id: 'x1', name: 'a', phone: '13800000000', company: 'c', product: 'p', agree: true }, before = rows().length;
    ok('refused: another website, no consent, no phone number, junk, too long', (await post(good, 'https://example.org')) === 403 && (await post({ ...good, agree: false })) === 400
      && (await post({ ...good, phone: 'abc' })) === 400 && (await post('{')) === 400 && (await post('x'.repeat(9000)).catch(() => 0)) !== 200);
    ok('a robot that fills the hidden field is dropped', (await post({ ...good, fax: '1' })) === 200 && rows().length === before);
    let last; for (let i = 0; i < 12; i++) last = await post({ ...good, id: 'r' + i });
    ok('more than 10 an hour from one address are refused', last === 429);

    if (REAL) {   // one booking to the real group
      await receiver({ WECOM_WEBHOOK: REAL, WECOM_MENTION: process.env.WECOM_MENTION || '' });
      const say = { msgtype: 'text', text: { content: '【测试】官网预约表单接通测试。下一条是编的预约，请不要联系。' } };
      const r = await fetch(REAL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(say) }).then(x => x.json()).catch(x => ({ errcode: x.name }));
      ok(`the real 企业微信 group takes messages (errcode ${r.errcode})`, r.errcode === 0);   // never print the address
      ok('a test booking is sent to the real group', (await post({ ...good, id: 'real' + Date.now(), name: '测试，请不要联系', company: '示例五金厂', product: '卫浴扶手' })) === 200);
      await wait(3000);
    } else console.log('note  no WECOM_WEBHOOK: a stand-in was used for the 企业微信 group');
  } catch (x) { ok('the test runs to the end: ' + x.message.split('\n')[0], false); }

  if (group[0]) console.log('\nWhat the group gets:\n' + group[0].text.content);
  await receiver(null); await browser.close(); web.close(); robot.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(failed ? `\n${failed} FAILED` : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); if (rx) rx.kill(); process.exit(1); });
