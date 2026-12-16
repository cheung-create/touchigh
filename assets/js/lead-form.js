/* ToucHigh lead form for Chinese pages (zh-Hans, zh-Hant).
 *
 * Chinese factories rarely use Google Meet or Zoom, and Calendly is English-only, so on Chinese
 * pages the "book a call" buttons open a 企业微信收集表 (WeCom form) instead.
 * The form opens only inside WeChat / WeCom (a desktop browser asks for a WeChat login, a phone
 * browser asks to open it in WeChat), so:
 *   desktop  - the QR code is the main way in; a small link opens the form in the browser.
 *   phone    - the QR code to save and scan from the album, plus "copy link" to paste into WeChat.
 *   WeChat   - the button goes straight to the form.
 * Every other language keeps Calendly.
 *
 *   FORM_URL     the 收集表 link ('' turns all of this off; the buttons then open Calendly)
 *   FORM_QR_IMG  the form's QR code (exported from 企业微信)
 *   BIZ_QR_IMG   optional: the business team's「联系我」QR code, shown next to the form QR
 */
(function () {
  var FORM_URL = 'https://doc.weixin.qq.com/forms/ANoAMgeFAG8AaUAYQZjANsCNQ8bLRuaPf';
  var FORM_QR_IMG = 'media/lead-form-qr.png';
  var BIZ_QR_IMG = '';
  if (!FORM_URL) return;

  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/assets\/js\/lead-form\.js.*$/, '') : '/';

  var TEXT = {
    'zh-Hans': {
      title: '预约 30 分钟沟通',
      lead: '留下称呼、电话和方便的时间，我们会在 1 个工作日内通过电话或微信联系您，确认沟通时间。沟通方式可选电话、微信或腾讯会议。',
      steps: ['用微信扫码填写，约 1 分钟', '1 个工作日内，商务同事联系您确认时间', '30 分钟沟通，讲清服务内容和价格'],
      scanForm: '微信扫一扫，填写预约表单',
      scanBiz: '微信扫一扫，直接加商务同事',
      saveQr: '长按保存二维码，在微信「扫一扫」里选相册识别',
      pressBiz: '在微信里长按二维码，直接加商务同事',
      openDesk: '也可以在电脑浏览器打开（需用微信扫码登录）',
      copy: '复制表单链接',
      copied: '已复制，请到微信里粘贴打开',
      copyTip: '表单要在微信里打开：复制链接，粘贴到任意微信聊天，发送后点开。',
      privacy: '提交的信息只用于联系您、安排沟通，详见',
      privacyUrl: 'zh/privacy/',
      privacyLink: '隐私政策',
      close: '关闭'
    },
    'zh-Hant': {
      title: '預約 30 分鐘溝通',
      lead: '留下稱呼、電話和方便的時間，我們會在 1 個工作日內透過電話或微信聯繫您，確認溝通時間。溝通方式可選電話、微信或騰訊會議。',
      steps: ['用微信掃碼填寫，約 1 分鐘', '1 個工作日內，商務同事聯繫您確認時間', '30 分鐘溝通，講清服務內容和價格'],
      scanForm: '微信掃一掃，填寫預約表單',
      scanBiz: '微信掃一掃，直接加商務同事',
      saveQr: '長按儲存二維碼，在微信「掃一掃」裡選相簿識別',
      pressBiz: '在微信裡長按二維碼，直接加商務同事',
      openDesk: '也可以在電腦瀏覽器開啟（需用微信掃碼登入）',
      copy: '複製表單連結',
      copied: '已複製，請到微信裡貼上開啟',
      copyTip: '表單要在微信裡開啟：複製連結，貼到任一微信聊天，傳送後點開。',
      privacy: '提交的資訊只用於聯繫您、安排溝通，詳見',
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
    '.thlf{position:relative;width:100%;max-width:680px;max-height:calc(100vh - 40px);overflow:auto;background:#FFFFFF;border-radius:24px;box-shadow:0 24px 64px rgba(29,29,29,.25);color:#1D1D1D}' +
    '.thlf-in{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:28px;align-items:start;padding:36px 36px 26px}' +
    '.thlf-in.two{grid-template-columns:1fr}' +
    '.thlf h2{margin:0;padding-right:40px;font-size:26px;line-height:1.25;font-weight:800;letter-spacing:-.01em}' +
    '.thlf p{margin:12px 0 0;font-size:15px;line-height:1.65;color:#4D4541}' +
    '.thlf ol{list-style:none;margin:18px 0 0;padding:0;display:grid;gap:10px}' +
    '.thlf li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5;color:#1D1D1D}' +
    '.thlf li b{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:#FFE9DB;color:#C2571B;font-size:12px;font-weight:800}' +
    '.thlf-qrs{display:grid;gap:14px}' +
    '.thlf-in.two .thlf-qrs{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}' +
    '.thlf-qr{text-align:center;padding:16px;border:1px solid #F0E6E0;border-radius:18px;background:#FFF8F3}' +
    '.thlf-qr img{display:block;width:180px;max-width:100%;height:auto;margin:0 auto;border-radius:8px;background:#FFFFFF}' +
    '.thlf-qr span{display:block;margin-top:10px;font-size:13px;font-weight:700;line-height:1.5;color:#1D1D1D}' +
    '.thlf-qr span.thlf-mob{display:none}' +
    '.thlf-link{display:inline-block;margin-top:16px;font-size:13px;color:#4D4541;text-decoration:underline}' +
    '.thlf-btn2{display:none;width:100%;align-items:center;justify-content:center;margin-top:12px;height:46px;padding:0 20px;border-radius:999px;background:#FF934D;color:#1D1D1D;font-size:15px;font-weight:700;border:0;cursor:pointer;font-family:inherit}' +
    '.thlf-tip{display:none}' +
    '.thlf-note{margin:0;padding:14px 36px 18px;border-top:1px solid #F0E6E0;font-size:12px;line-height:1.6;color:#8A7F7A}' +
    '.thlf-note a{color:#4D4541;text-decoration:underline}' +
    '.thlf-x{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:999px;border:0;background:#F5EFEB;color:#1D1D1D;font-size:20px;line-height:36px;cursor:pointer}' +
    '@media (max-width:640px){.thlf-in{grid-template-columns:1fr;gap:18px;padding:28px 22px 20px}.thlf h2{font-size:22px}' +
    '.thlf-qr span.thlf-desk,.thlf-link{display:none}.thlf-qr span.thlf-mob{display:block}.thlf-btn2{display:flex}.thlf-tip{display:block;font-size:13px!important;margin-top:8px!important}' +
    '.thlf-note{padding:12px 22px 16px}}';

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
    var qrs = '<div class="thlf-qr"><img src="' + base + FORM_QR_IMG + '" alt="" width="180" height="180">' +
      '<span class="thlf-desk">' + t.scanForm + '</span><span class="thlf-mob">' + t.saveQr + '</span></div>';
    if (BIZ_QR_IMG) {
      qrs += '<div class="thlf-qr"><img src="' + base + BIZ_QR_IMG + '" alt="" width="180" height="180">' +
        '<span class="thlf-desk">' + t.scanBiz + '</span><span class="thlf-mob">' + t.pressBiz + '</span></div>';
    }
    var back = document.createElement('div');
    back.className = 'thlf-back';
    back.innerHTML =
      '<div class="thlf" role="dialog" aria-modal="true" aria-labelledby="thlf-t">' +
        '<button type="button" class="thlf-x" aria-label="' + t.close + '">×</button>' +
        '<div class="thlf-in' + (BIZ_QR_IMG ? ' two' : '') + '"><div>' +
          '<h2 id="thlf-t">' + t.title + '</h2>' +
          '<p>' + t.lead + '</p>' +
          '<ol>' + t.steps.map(function (s, i) { return '<li><b>' + (i + 1) + '</b><span>' + s + '</span></li>'; }).join('') + '</ol>' +
          '<a class="thlf-link" href="' + FORM_URL + '" target="_blank" rel="noopener">' + t.openDesk + '</a>' +
        '</div>' +
        '<div><div class="thlf-qrs">' + qrs + '</div>' +
          '<button type="button" class="thlf-btn2" data-copy>' + t.copy + '</button>' +
          '<p class="thlf-tip">' + t.copyTip + '</p></div>' +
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
      var done = function () { cp.textContent = t.copied; try { gtag('event', 'lead_form_copy', { location: where }); } catch (e) {} };
      try {
        navigator.clipboard.writeText(FORM_URL).then(done, function () { window.prompt(t.copy, FORM_URL); });
      } catch (e) { window.prompt(t.copy, FORM_URL); }
    });
    back.querySelector('.thlf-link').addEventListener('click', function () { try { gtag('event', 'lead_form_go', { location: where }); } catch (e) {} });
    back.querySelector('.thlf-x').focus();
    try { gtag('event', 'lead_form_open', { location: where }); } catch (e) {}
  }

  // capture phase, so the Calendly handlers on the same links never run on Chinese pages
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="calendly.com/a-touchigh"]');
    if (!a || !lang()) return;
    e.preventDefault();
    e.stopPropagation();
    var where = (a.textContent || '').trim().slice(0, 20);
    if (/MicroMessenger|wxwork/i.test(navigator.userAgent)) {
      try { gtag('event', 'lead_form_go', { location: where }); } catch (_) {}
      location.href = FORM_URL;
      return;
    }
    show(a, where);
  }, true);
})();
