/* ToucHigh lead form for Chinese pages (zh-Hans, zh-Hant).
 *
 * Chinese factories rarely use Google Meet or Zoom, and Calendly is English-only, so on Chinese
 * pages the "book a call" buttons open a 企业微信收集表 (WeCom form) instead: a QR code to scan
 * with WeChat on desktop, a direct button on phones. Every other language keeps Calendly.
 *
 * Turned on by FORM_URL below. While it is empty, nothing changes and every button still opens
 * Calendly. QR_IMG is the form link as a QR code (media/lead-form-qr.png).
 */
(function () {
  var FORM_URL = '';
  var QR_IMG = 'media/lead-form-qr.png';
  if (!FORM_URL) return;

  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/assets\/js\/lead-form\.js.*$/, '') : '/';

  var TEXT = {
    'zh-Hans': {
      title: '预约 30 分钟沟通',
      lead: '留下称呼、电话和方便的时间，我们会通过电话或微信联系您，确认沟通时间。沟通方式可选电话、微信或腾讯会议。',
      steps: ['填写表单，约 1 分钟', '我们联系您确认时间', '30 分钟沟通，首访前给您一页同行分析'],
      scan: '微信扫一扫，用手机填写',
      open: '在电脑上填写',
      openMobile: '打开表单',
      wechatTip: '在微信里打开更顺畅',
      copy: '复制表单链接',
      copied: '已复制',
      privacy: '提交的信息只用于联系您和准备同行分析，详见',
      privacyUrl: 'zh/privacy/',
      privacyLink: '隐私政策',
      close: '关闭'
    },
    'zh-Hant': {
      title: '預約 30 分鐘溝通',
      lead: '留下稱呼、電話和方便的時間，我們會透過電話或微信聯繫您，確認溝通時間。溝通方式可選電話、微信或騰訊會議。',
      steps: ['填寫表單，約 1 分鐘', '我們聯繫您確認時間', '30 分鐘溝通，首訪前給您一頁同行分析'],
      scan: '微信掃一掃，用手機填寫',
      open: '在電腦上填寫',
      openMobile: '開啟表單',
      wechatTip: '在微信裡開啟更順暢',
      copy: '複製表單連結',
      copied: '已複製',
      privacy: '提交的資訊只用於聯繫您和準備同行分析，詳見',
      privacyUrl: 'zh-hant/privacy/',
      privacyLink: '隱私政策',
      close: '關閉'
    }
  };

  function lang() {
    var l = (document.documentElement.lang || '').toLowerCase();
    if (l.indexOf('zh-hant') === 0 || l === 'zh-tw' || l === 'zh-hk') return 'zh-Hant';
    if (l.indexOf('zh') === 0) return 'zh-Hans';
    return null;
  }

  var CSS = '' +
    '.thlf-back{position:fixed;inset:0;z-index:9999;background:rgba(29,29,29,.55);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif}' +
    '.thlf-back *{box-sizing:border-box}.thlf-back :focus:not(:focus-visible){outline:none}' +
    '.thlf{position:relative;width:100%;max-width:640px;max-height:calc(100vh - 40px);overflow:auto;background:#FFFFFF;border-radius:24px;box-shadow:0 24px 64px rgba(29,29,29,.25);color:#1D1D1D}' +
    '.thlf-in{display:grid;grid-template-columns:1fr 200px;gap:28px;padding:36px}' +
    '.thlf h2{margin:0;font-size:26px;line-height:1.25;font-weight:800;letter-spacing:-.01em}' +
    '.thlf p{margin:12px 0 0;font-size:15px;line-height:1.65;color:#4D4541}' +
    '.thlf ol{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:10px}' +
    '.thlf li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5;color:#1D1D1D}' +
    '.thlf li b{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:#FFE9DB;color:#C2571B;font-size:12px;font-weight:800}' +
    '.thlf-qr{align-self:start;text-align:center;padding:16px;border:1px solid #F0E6E0;border-radius:18px;background:#FFF8F3}' +
    '.thlf-qr img{display:block;width:100%;height:auto;border-radius:8px;background:#FFFFFF}' +
    '.thlf-qr span{display:block;margin-top:10px;font-size:13px;font-weight:700;color:#1D1D1D}' +
    '.thlf-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;margin-top:22px;height:48px;padding:0 24px;border-radius:999px;background:#FF934D;color:#1D1D1D;font-size:15px;font-weight:700;text-decoration:none;border:0;cursor:pointer}' +
    '.thlf-btn2{display:inline-flex;align-items:center;justify-content:center;margin-top:10px;height:44px;padding:0 20px;border-radius:999px;background:#FFFFFF;color:#1D1D1D;font-size:14px;font-weight:600;border:1px solid #D0C4BF;cursor:pointer;font-family:inherit}' +
    '.thlf-mob{display:none}' +
    '.thlf-note{margin:0;padding:14px 36px 18px;border-top:1px solid #F0E6E0;font-size:12px;line-height:1.6;color:#8A7F7A}' +
    '.thlf-note a{color:#4D4541;text-decoration:underline}' +
    '.thlf-x{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:999px;border:0;background:#F5EFEB;color:#1D1D1D;font-size:20px;line-height:36px;cursor:pointer}' +
    '@media (max-width:640px){.thlf-in{grid-template-columns:1fr;padding:28px 22px}.thlf-qr,.thlf-desk{display:none}.thlf-mob{display:block}.thlf h2{font-size:22px}.thlf-note{padding:12px 22px 16px}.thlf-btn{width:100%}.thlf-btn2{width:100%}}';

  var open = null;

  function close() {
    if (!open) return;
    open.back.remove();
    document.removeEventListener('keydown', open.key);
    document.documentElement.style.overflow = open.ov;
    if (open.from && open.from.focus) open.from.focus();
    open = null;
  }

  function show(from, where) {
    var t = TEXT[lang()];
    if (!document.getElementById('thlf-css')) {
      var st = document.createElement('style'); st.id = 'thlf-css'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var back = document.createElement('div');
    back.className = 'thlf-back';
    back.innerHTML =
      '<div class="thlf" role="dialog" aria-modal="true" aria-labelledby="thlf-t">' +
        '<button type="button" class="thlf-x" aria-label="' + t.close + '">×</button>' +
        '<div class="thlf-in"><div>' +
          '<h2 id="thlf-t">' + t.title + '</h2>' +
          '<p>' + t.lead + '</p>' +
          '<ol>' + t.steps.map(function (s, i) { return '<li><b>' + (i + 1) + '</b><span>' + s + '</span></li>'; }).join('') + '</ol>' +
          '<a class="thlf-btn thlf-desk" href="' + FORM_URL + '" target="_blank" rel="noopener">' + t.open + ' →</a>' +
          '<div class="thlf-mob"><a class="thlf-btn" href="' + FORM_URL + '" target="_blank" rel="noopener">' + t.openMobile + ' →</a>' +
            '<button type="button" class="thlf-btn2" data-copy>' + t.copy + '</button>' +
            '<p style="font-size:13px;margin-top:8px">' + t.wechatTip + '</p></div>' +
        '</div>' +
        '<div class="thlf-qr"><img src="' + base + QR_IMG + '" alt="" width="168" height="168"><span>' + t.scan + '</span></div>' +
        '</div>' +
        '<p class="thlf-note">' + t.privacy + ' <a href="' + base + t.privacyUrl + '" target="_blank" rel="noopener">' + t.privacyLink + '</a>。</p>' +
      '</div>';
    document.body.appendChild(back);
    var key = function (e) { if (e.key === 'Escape') close(); };
    open = { back: back, key: key, from: from, ov: document.documentElement.style.overflow };
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('.thlf-x').addEventListener('click', close);
    var cp = back.querySelector('[data-copy]');
    cp.addEventListener('click', function () {
      var done = function () { cp.textContent = t.copied; };
      try { navigator.clipboard.writeText(FORM_URL).then(done, function () {}); } catch (e) {}
    });
    back.querySelectorAll('a[href="' + FORM_URL + '"]').forEach(function (a) {
      a.addEventListener('click', function () { try { gtag('event', 'lead_form_go', { location: where }); } catch (e) {} });
    });
    back.querySelector('.thlf-x').focus();
    try { gtag('event', 'lead_form_open', { location: where }); } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="calendly.com/a-touchigh"]');
    if (!a || !lang()) return;
    e.preventDefault();
    e.stopPropagation();
    var where = (a.textContent || '').trim().slice(0, 20);
    if (/MicroMessenger/i.test(navigator.userAgent)) {
      try { gtag('event', 'lead_form_go', { location: where }); } catch (_) {}
      location.href = FORM_URL;
      return;
    }
    show(a, where);
  }, true);
})();
