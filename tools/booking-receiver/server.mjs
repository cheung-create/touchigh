// Receiver for the booking form on ToucHigh's Chinese pages (assets/js/lead-form.js, SUBMIT_URL).
// Takes one booking, stores it, tells the business colleague in a 企业微信 group, answers {"ok":true}.
// A working example with no dependencies (Node 18+). The rules it follows are in ../BOOKING-API-zh.md; any other
// language or cloud function that follows the same rules works just as well.
//
//   BOOKING_FILE  where bookings are appended, one JSON per line. Must be OUTSIDE the web root.
//   WECOM_WEBHOOK the group robot's full webhook address. Keep it on the server only, never in a page or in git.
//   WECOM_MENTION optional: phone numbers of the colleagues to @ in the group, comma separated, or @all
//   PORT          default 5610, listens on 127.0.0.1 only (nginx passes /api/booking to it)
//   ORIGINS       sites allowed to send, comma separated
import http from 'node:http';
import fs from 'node:fs/promises';

const FILE = process.env.BOOKING_FILE;
const WEBHOOK = process.env.WECOM_WEBHOOK || '';
const MENTION = (process.env.WECOM_MENTION || '').split(',').map(x => x.trim()).filter(Boolean);
const ORIGINS = (process.env.ORIGINS || 'https://touchigh.com,https://www.touchigh.com,https://touchigh.ai,https://www.touchigh.ai').split(',');
if (!FILE) { console.error('BOOKING_FILE is not set'); process.exit(1); }

const MAX = { name: 30, phone: 20, company: 60, product: 80, way: 10, date: 10, slot: 10, wechat: 40, site: 200, stage: 20, place: 60, lang: 10, page: 200, id: 40 };
const seen = new Map();   // booking id -> time, so a repeated tap is stored once
const hits = new Map();   // visitor address -> times of the last hour, in memory only

const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

function read(req) {
  return new Promise((ok, no) => {
    let size = 0; const parts = [];
    req.on('data', d => { size += d.length; if (size > 8192) { no(new Error('too big')); req.destroy(); } else parts.push(d); });
    req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
    req.on('error', no);
  });
}

function clean(raw) {
  const d = JSON.parse(raw), b = {};
  for (const k in MAX) b[k] = text(d[k], MAX[k]);
  b.market = (Array.isArray(d.market) ? d.market : []).slice(0, 7).map(x => text(x, 10));
  const bad = !b.id || !b.name || !b.company || !b.product || d.agree !== true ||
    !/^\+?\d[\d\s-]{6,19}$/.test(b.phone) || b.phone.replace(/\D/g, '').length < 7;
  return { b, bad, bot: !!d.fax };
}

function tooMany(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 10;
}

async function tell(b) {
  if (!WEBHOOK) return;
  const line = (k, v) => (v && v.length ? `${k}：${[].concat(v).join('、')}\n` : '');
  let content = '官网新预约，请在 1 个工作日内联系\n' + line('称呼', b.name) + line('手机号', b.phone) + line('公司', b.company) +
    line('主营产品', b.product) + line('沟通方式', b.way) + line('方便时间', [b.date, b.slot].filter(Boolean).join(' ')) + line('微信号', b.wechat) +
    line('官网或店铺', b.site) + line('目标市场', b.market) + line('海外社媒', b.stage) + line('来自页面', b.page);
  while (Buffer.byteLength(content) > 2000) content = content.slice(0, -10);   // 企业微信 takes 2048 bytes at most; the file has it all
  const msg = MENTION.length ? { content, mentioned_mobile_list: MENTION } : { content };
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msgtype: 'text', text: msg }), signal: AbortSignal.timeout(8000) });
      const j = await r.json();
      if (j.errcode === 0) return;
      console.error('wecom refused', j.errcode);
    } catch (e) { console.error('wecom failed', e.name); }
    await new Promise(r => setTimeout(r, 3000 * (i + 1)));
  }
  console.error('NOT DELIVERED to wecom, booking is in the file:', b.id);   // never log names or numbers
}

http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  const say = (code, body) => {
    const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (ORIGINS.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
    res.writeHead(code, h); res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST' || req.url.split('?')[0] !== '/api/booking') return say(404, { ok: false });
  if (!ORIGINS.includes(origin)) return say(403, { ok: false });
  if (tooMany(String(req.headers['x-real-ip'] || req.socket.remoteAddress))) return say(429, { ok: false });
  try {
    const { b, bad, bot } = clean(await read(req));
    if (bot) return say(200, { ok: true });          // let the bot think it worked
    if (bad) return say(400, { ok: false });
    if (!seen.has(b.id)) {
      await fs.appendFile(FILE, JSON.stringify({ at: new Date().toISOString(), agree: true, ...b }) + '\n', { mode: 0o600 });
      seen.set(b.id, Date.now()); if (seen.size > 5000) seen.delete(seen.keys().next().value);
      tell(b);                                       // not awaited: stored is what counts for the visitor
    }
    say(200, { ok: true });
  } catch (e) { console.error('booking refused:', e.message); say(e instanceof SyntaxError ? 400 : 500, { ok: false }); }
}).listen(Number(process.env.PORT || 5610), '127.0.0.1');
