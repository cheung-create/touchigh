# 官网预约表单的接收接口（/api/booking）

中文页面的「预约沟通」可以在本站直接弹出表单（`assets/js/lead-form.js`），填完由浏览器发到我们自己的接口。
线上现在没有接口，`SUBMIT_URL` 是空的，按钮仍然打开腾讯问卷。接口做好以后，按本页最后一节切换。
接口上线前不要填 `SUBMIT_URL`，否则客户提交会失败。

为什么要自己接收：表单服务商和企业微信、飞书表格的写入地址都带密钥，写进网页源码，谁都能拿去乱填。
自己的接口把密钥留在服务器上，并且能明确告诉网页「收到了」，网页才能把「提交成功」记进统计。

## 接口要做什么

`POST https://touchigh.com/api/booking`

- 请求头 `Content-Type: text/plain;charset=UTF-8`，正文是 JSON。用 text/plain 是为了不触发浏览器的预检请求，和现有的 `/api/collect` 一样。
- 只接受来源（Origin）是 `https://touchigh.com` 和 `https://touchigh.ai`（各自带 `www.` 的也算）的请求。回应要带 `Access-Control-Allow-Origin: <来源>`，否则 touchigh.ai 的网页读不到结果。

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 这一次预约的编号。内容没改时重试不变，改过内容就换新编号。同一个编号只存一次，服务重启以后也一样 |
| `name` `phone` `company` `product` | 是 | 称呼、手机号、公司名称、主营产品 |
| `agree` | 是 | 必须是 `true`，表示客户勾选了同意。不是就拒绝。请连同提交时间一起存，作为同意的记录 |
| `way` `date` `slot` `wechat` `site` `market`（数组） `stage` | 否 | 沟通方式、日期、时段、微信号、网址、目标市场、海外社媒现状 |
| `place` `page` `lang` | 否 | 点的是哪个按钮、哪个页面、简体还是繁体 |
| `fax` | 否 | 网页上看不见的一格。有内容就是机器人：照常回 ok，但不存、不通知 |

回应：

- 存好了：HTTP 200，`{"ok":true}`。**一定要存好才回**，网页收到它才告诉客户「已收到」，并记一次「提交成功」。
- 其他情况：HTTP 4xx 或 5xx，`{"ok":false}`。网页会保留客户填的内容，请客户重试，或者改用腾讯问卷。

存好以后，用企业微信群机器人（现在叫「消息推送」）通知商务同事。通知失败不影响给客户的回应，但要记日志，并一直重发到群里收到为止，服务重启以后也要接着发。

- 群必须是企业微信的内部群，外部群加不了。群成员在群里点右上角「…」添加，会得到一个推送地址，把它填到服务器的 `WECOM_WEBHOOK`。
- 要让负责的同事手机上有 @ 提醒，把他们的手机号填到 `WECOM_MENTION`（逗号分开，或写 `@all`）。
- 一条消息最多 2048 字节，超出的部分会截掉，完整内容以存下来的记录为准。

## 安全和个人信息

- 存在中国大陆的服务器上，文件或数据库不能放在网站目录里，只给需要跟进的同事看。
- 日志里不写称呼、手机号和微信号。
- 群机器人地址只放在服务器上，不写进网页，也不提交到代码仓库。万一泄露，在群里删掉这个「消息推送」再新建一个。
- 客户填的内容当作不可信的文字处理。如果把预约显示在统计控制台等网页上，一定要转义，不能当 HTML 输出。
- 能看到预约的控制台和服务器要用强密码，每人一个账号。
- 同一个地址一小时最多 10 次；正文超过 8 KB 直接拒绝。
- 商务跟进结束后删除；客户要求提前删除时照办（隐私政策第 5 节的承诺）。要删两处：服务器上的记录，和企业微信群里的那条消息（也有称呼和手机号）。群里只放需要跟进的同事。

`tools/booking-receiver/server.mjs` 是按以上要求写的可运行示例（Node 18 以上，不用装依赖）。用别的语言写也可以，照着字段和回应来就行。

    mkdir -p /var/lib/touchigh && chown <运行接口的用户> /var/lib/touchigh && chmod 700 /var/lib/touchigh
    BOOKING_FILE=/var/lib/touchigh/bookings.jsonl WECOM_WEBHOOK='群机器人地址' node server.mjs

    # nginx
    location = /api/booking { proxy_pass http://127.0.0.1:5610; proxy_set_header X-Real-IP $remote_addr; }

文件写不了时，它会直接报错退出。没有填推送地址时，它启动时会提醒，预约照样存下来，填好地址重启后会补发到群里。
群里没收到的预约，日志里有一行 `NOT DELIVERED yet`，每 5 分钟重发一次。

## 怎么测试

`tools/booking-receiver/test.cjs` 用编的资料走完整条路：在浏览器里填表、提交、存下来、群里收到消息、统计记一次。
不会连到真实网站，群也是替身。main 上的表单、统计代码或接收程序有改动时，GitHub 会自动跑一遍（Actions 里的「Booking form test」）。

    npm install --no-save playwright-core && node tools/booking-receiver/test.cjs

想在自己电脑上填一次、看真实的企业微信群能不能收到：把推送地址存进一个文本文件，然后运行

    node tools/booking-receiver/try.mjs <存地址的文件>            # 打开 http://localhost:8123/ 填表
    node tools/booking-receiver/try.mjs <存地址的文件> --check    # 不用填表，直接发一条说明和一条编的预约

群里收到的消息都以「【测试】」开头。这个文件不要放进代码仓库，地址也不要写进代码、网页或评论。

## 接口做好以后，怎么切换

第 2 到 4 步已经做好并测过，留在提交 `86bb30b1e` 里。下面这条命令一次改好这三步，之后只要改第 4 步的日期：

    git diff 753f7a656 86bb30b1e -- '*.html' assets tools/blog_chrome.py tools/make_landings.py | git apply -3

1. 先确认：`curl -i -X POST https://touchigh.com/api/booking -H 'Origin: https://touchigh.ai' -d '{}'` 应当回 400 和 `{"ok":false}`，并带 `Access-Control-Allow-Origin: https://touchigh.ai`。
2. `assets/js/lead-form.js`：`SUBMIT_URL = 'https://touchigh.com/api/booking'`。
3. 把 `lead-form.js?v=` 改成 4：`index.html`、`tools/blog_chrome.py`、`tools/make_landings.py`，再重新生成页面（touchigh.com 的脚本可能缓存 7 天）。`zh/` 和 `zh-hant/` 下的 privacy、terms、data-deletion 共 6 页要手工改，生成脚本不会动它们。
4. 隐私政策（`zh/`、`zh-hant/`、英文三份）的「预约信息（中文页面）」换成：
   > 点「预约沟通」会在本页打开预约表单。必填：称呼、手机号、公司名称、主营产品。选填：沟通方式、方便的日期和时段、微信号、官网或店铺链接、目标海外市场、海外社媒现状。您提交的内容保存在 touchigh.com 位于中国大陆的服务器上，并通过企业微信通知负责跟进的同事。同时会记录提交时间、您所在的页面、页面语言和点击的按钮。我们只用这些信息联系您、安排和准备沟通。表单暂时无法提交时，您可以选择改用腾讯问卷填写。不填必填项就无法预约，但不影响您浏览网站，您也可以改用邮件联系我们。

   同时把三份的「最后更新」和结构化数据里的 `dateModified` 改成上线当天的日期。
5. 跑 `tools/check_site.py` 和 `tools/browser_check.cjs`，都要是 0。
6. 上线后自己填一次真实预约，确认三件事：商务同事收到企业微信消息、记录存下来了、统计里有一次提交。

提交在统计里怎么看：

- 自家统计：点击编号 `generate-lead-<按钮位置>`。
- 百度统计：每次提交会记成一次对 `/booking/sent/` 的浏览，每次点开预约会记成一次对 `/booking/opened/` 的浏览，按网址搜就能看到次数。这两个网址并不存在，只用来计数。同时也发了事件 `generate_lead`，但百度的事件报表从 2024-02-29 起只有付费版才有。

想先看表单的样子：在本机或预览站的网址后面加 `?booking=demo`，这时不会发送任何内容。
