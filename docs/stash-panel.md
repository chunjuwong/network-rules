# Network Rules · Stash 出口检测

这是独立的首页面板订阅，面向使用 Network Rules 托管分组的 Stash iOS 5.1.1。保留现有分流配置，只添加一份面板即可。停用或删除该面板不需要重装订阅。

## 安装

1. 在 iPhone 上点击[一键添加到 Stash](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/panels/stash-egress.stoverride)。若未唤起应用，复制下方地址，通过 URL 添加覆写。已经安装本地测试文件的用户请停用旧面板，避免重复探测。

   ```text
   https://raw.githubusercontent.com/chunjuwong/network-rules/beta/panels/stash-egress.stoverride
   ```

2. 确认来源并启用「Network Rules · 出口检测」。保留原来的分流覆写。脚本已内嵌，随这份覆写更新，无需安装证书或开启 HTTPS 解密。
3. 在首页看「主节点」「海外平台」「漏网之鱼」三张卡片。标题固定为组名，第一行显示旗帜、国家或地区与城市，第二行显示公网 IPv4 或 IPv6。原生「代理」地图独立保留，三张卡片不添加地图跳转。切换选择后等待下一轮刷新。

已安装旧版时，只更新「Network Rules · 出口检测」并重新加载。若仍看到带时间的标题或「组测」前缀，请核对有没有同时启用旧的本地副本。

## 结果与提示

IPinfo 根据出口 IP 估算位置。城市可能与节点名称不同，部分城市保留原文。同名地区与城市只显示一次。缺少位置数据时只展示可用字段。

脚本先读取策略组，快捷接口不可用时改读本地控制接口 `GET /proxies`。能读取当前节点时，脚本在请求前后核对选择。两种接口均不可用时，直接指定卡片对应的组名，由 Stash 选路，此时脚本无法复核请求期间的切换。无需在局域网开放控制端口。

| 正文 | 含义 |
| --- | --- |
| 🇺🇸 美国 · 洛杉矶 和 IP | 本次查询返回的出口位置与地址，示例仅供参考 |
| 组名请求失败 | 无法读取节点且按组名查询失败，组被拒绝也可能产生此结果 |
| 策略查询异常、策略复核不可用 | 控制接口返回值异常，或查询后无法复核选择 |
| 节点请求失败、检测限流、响应异常 | 分别检查节点连通性、服务限流和返回格式 |

## 验证分流

| 操作 | 新卡片应显示的结果 |
| --- | --- |
| 主节点选美国，海外平台跟随主节点，漏网之鱼选香港 | 前两张分别经同一个美国节点查询，第三张经香港节点查询 |
| 仅将海外平台改选日本 | 第二张改经日本节点，另外两张保持各自选择 |
| 漏网之鱼改为拒绝 | 只有第三张停止返回 IP。能读取策略时显示「已拒绝」，按组名查询时可能显示请求失败。若刷新后仍返回新 IP，请停用面板并核实请求记录 |
| 启用面板前后分别用 Safari 打开同一查询网站 | 在 Stash 查看新增网页请求，命中规则和所选策略应一致 |

如果选择了地区或自定义节点组，先在该组内选定具体节点。默认拒绝会沿继承关系传到卡片。「未找到策略组」通常需要核对分组名称。「未选定节点」表示无法确认当前成员。「已切换，待重测」表示查询期间选择发生变化。若三个不同节点一直显示同一 IP，请对照 Stash 的请求记录核实指定出口是否生效。分享截图前遮住公网 IP 与私人节点信息。

## 范围与隐私

面板设置的刷新间隔为 300 秒，实际调度由 Stash 控制。每张可用卡片每轮仅请求一次 `https://ipinfo.io/json`，关闭自动重定向和 Cookie。[匿名接口](https://support.ipinfo.io/hc/en-us/articles/30792479436562-What-Is-the-Difference-Between-Using-the-Authenticated-Free-Plan-and-the-Public-API-With-No-Account)每日额度由同一 IP 的用户共享。遇到 HTTP 429 显示「检测限流」，不切换服务或出口。

IPinfo 可见该次连接的来源 IP。选择 DIRECT 时会向它暴露直连公网 IP。脚本不持久化地址、不上传订阅、不改策略。仅测试到该服务的 HTTPS 出口，无法据此判断 DNS、WebRTC 或全部业务。共享出口池可能导致同一节点两次请求的 IP 不同。

实现使用 [Stash 首页面板](https://stash.wiki/script/tile)、[内嵌脚本](https://stash.wiki/script/manage-script)和[脚本接口](https://stash.wiki/script/syntax-and-interface)。只通过 `X-Stash-Selected-Proxy` 指定本次请求的节点或组名，不添加域名规则。只在三个托管组都存在时启用。
