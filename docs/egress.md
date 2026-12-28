# 多出口下的 WebRTC 与直连测速

[安装](install.md) · [客户端设置](device-settings.md) · [首次使用与出口检查](security-defaults.md)

**如果希望网页、实时通信和海外 DNS 尽量走同一个节点，请把「漏网之鱼」和「海外平台」都选为「🌐 主节点」，并检查每个已单独选择的产品和策略。** 主节点应指向已选好固定节点的地区或自定义组。手选同一地区的两个不同节点仍可能有不同公网 IP。

## 切换漏网之鱼后会发生什么

假设主节点选美国，漏网之鱼选香港，其他平台和海外平台跟随主节点。以 Beta 14 的托管版为例，表中是规则选择的路径。能否收到 STUN 回包还取决于节点 UDP 能力和服务器可达性。

| 请求 | 首个命中 | 选择 |
| --- | --- | --- |
| stun.l.google.com · UDP 19302 | Google | 美国 |
| stun.voip.blackberry.com · UDP 3478 | 实时通信补充 | 美国 |
| global.stun.twilio.com · UDP 3478 | 海外平台 | 美国 |
| stun.cloudflare.com · UDP 3478 | Cloudflare | 美国 |
| 未归属的普通网页或游戏流量 | 漏网之鱼 | 香港 |
| 项目默认海外 DoH 连接 | 主节点 | 美国 |

如果把 Google 单独选为日本，第一行也会改走日本。一个网页能同时调用不同平台，规则引擎通常只看到每条连接的目的地。浏览器的网页出口、各个 STUN 服务器看到的地址和 DNS 检测网站报告的递归解析器地址可能不同。仅凭解析器所在地区不能判定设备 DNS 旁路。

### 规则的边界

- 局域网、通话网关、可选过滤、已收录的产品和海外服务、已命中的国内直连保留优先级。补充规则只处理这些规则都没命中的请求，命中后直接使用主节点，不增加分组。
- Stash 先匹配 [PROTOCOL,STUN](https://stash.wiki/rules/rule-types)。能否从纯 IP 流量识别 STUN 取决于实际客户端。FlClash 0.9.7 所绑定的 [Concord 规则类型](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/crates/config/src/rule.rs#L274-L320) 没有相同的 PROTOCOL 条件。
- 两端还会检查目标端口 3478 或 5349，并要求域名中有完整的 stun、stuns、turn 或 turns 标签，可带数字，例如 stun2.example.org。此条件同时适用于 TCP 和 UDP。它是识别线索，无法证明载荷协议。仅靠端口不触发该条件。参考 [STUN 标准](https://www.rfc-editor.org/rfc/rfc8489.html)、[Twilio](https://www.twilio.com/docs/video/ip-addresses) 和 [Cloudflare](https://developers.cloudflare.com/realtime/turn/)。
- 未识别的纯 IP、非标准端口、加密中继、媒体直连和客户端接管范围外的流量不保证同出口。不会整段接管 UDP 443、500 或 4500。Wi-Fi Calling 仍按[通话规则](wifi-calling.md)处理。
- **拒绝范围有变化。** 主节点已放行时，只将漏网之鱼改为拒绝，无法拦截已经命中补充规则的连接。主节点仍拒绝时，漏网之鱼改为香港也不会放行这些补充连接。若要检查初始拒绝，请用无历史选择的新配置。

## 🟢 DIRECT 显示超时

FlClash 0.9.7 的[默认延迟测试](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/common/constant.dart)使用 Google 的 HTTPS 地址。常规打开这个地址可能命中 Google 组，和客户端让 DIRECT 测试同一地址的路径可以不同。

Beta 14 在 FlClash 的项目组「🟢 DIRECT」上单独设置 `https://connect.rom.miui.com/generate_204`。测速时目标服务可见直连公网地址。脚本不设置定时测速周期，不改全局测速地址或供应商健康检查。组内仍只有内置 DIRECT。单独在其他位置测试内置 DIRECT 时，客户端仍可能使用默认地址。Stash 保留[自身测速设置](https://stash.wiki/proxy-protocols/proxy-groups)。

1. 更新关联脚本并重新应用。在「🟢 DIRECT」组内重新测速，核对显示的位置和时间。
2. 访问常用国内站，检查请求记录里的实际出口。若国内域名命中 DIRECT 且页面正常，单一探测地址超时不足以判定直连失效。
3. 若多个国内站也失败，对照同一网络下的域名解析、IPv4 / IPv6 和内网地址访问。检查额外 DNS 覆写、门户认证和防火墙。保留原设置，逐项对照。

测速通过只说明该目标在当时可达。REJECT 不提供有效网络连接，不能用其延迟衡量网络质量。

## 托管版的 DNS 例外

| 范围 | 连接 | 交给内核的查询 |
| --- | --- | --- |
| local、localhost、home.arpa 及其子域 | DIRECT | system |
| www.apple.com.cn、login.partner.microsoftonline.cn、login.chinacloudapi.cn、mooncake.ecs.office.com | 精确主机直连 | 国内解析器 |
| 其他海外名称 | 由产品、海外平台或漏网之鱼决定 | 默认海外 DoH 经主节点 |

本地名称交给系统解析，可避免主动交给默认海外 DoH。系统 DNS 可能指向路由器、公司或公共 DNS，实际去向受网络、TUN 和系统设置影响。此项不保证内网保密、mDNS 发现或打印机可用。测试时核对系统实际使用的上游，并分别试内网域名和 IP。浏览器自带的加密 DNS 可能另走一条路径。

中国区例外依据 [Apple 中国大陆](https://www.apple.com.cn/)、[Microsoft Entra 中国区](https://learn.microsoft.com/zh-cn/entra/identity-platform/authentication-national-cloud) 和 [Intune 中国区终结点](https://learn.microsoft.com/ga-ie/intune/fundamentals/endpoints-china)。只匹配表中主机，保留其他 office.com 和 Apple 全球产品原有路径。

## FlClash 导入后没有可选节点

静态节点中转可以引用另一个保留的静态节点。若中转链引用供应商分组、缺少下一跳、出现环、代理集名称为 `default` 或节点名占用内置动作，脚本不导入该批订阅成员。请检查订阅的 `dialer-proxy`、代理集 `proxy` 和 `override.dialer-proxy`。脚本无法预先检查远程代理集下载后的成员。国内与局域网的直连规则继续生效，切勿将主节点拒绝理解为全机断网。
