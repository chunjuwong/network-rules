# 多出口下如何核实一条连接

[安装](install.md) · [客户端设置](device-settings.md) · [保护范围](security-defaults.md)

## 为什么两个首页会不同

FlClash 0.9.7 的[首页组件](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/dashboard/widgets/current_outbound.dart#L38-L65)请求按当前规则分流的出口。[探针列表](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/core/service_probe.dart#L173-L199)从 Cloudflare 开始，随后有 IP.SB、ipinfo.io 等。固定版本的 [Concord 探测逻辑](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/crates/engine/src/probe/outbound_ip.rs#L115-L170)会错开启动，先得到的可用结果获选。符合复用条件时可能沿用上次结果。Stash 原生地图的请求优先级未核实。[独立面板](stash-panel.md)分别为三个分组发起查询，不替换地图。请对比同一网络、同一目标和同一时刻的新连接。

## Beta 15 的多出口示例

主节点选美国，漏网之鱼选香港，OpenAI 经人工智能策略选日本，其他平台默认继承主节点。表内为规则选择的逻辑路径，假设本地规则与远程集合都已加载。

| 目的地 | 归属 | 选择 |
| --- | --- | --- |
| api.openai.com | OpenAI → 人工智能 | 日本 |
| www.cloudflare.com、stun.cloudflare.com | Cloudflare | 美国 |
| stun.l.google.com | Google | 美国 |
| global.stun.twilio.com、ipinfo.io | 海外平台 | 美国 |
| 未归类网页、stun.voip.blackberry.com | 漏网之鱼 | 香港 |
| 手动拒绝漏网之鱼后的未归类 STUN | 漏网之鱼 | 拒绝 |

旧版在最终兜底前把部分 STUN / TURN 强制送往主节点。新版取消这项例外。国内、通话网关、可选过滤和已知产品的优先级保持不变。没有按检测网站做特判，也不统一接管 UDP 443、500 或 4500。

**同页的两条连接仍可能经不同节点。** 例如香港网页调用 Google STUN 时，浏览器会单独访问 Google 服务器，规则拿不到来源标签页。两个同时打开的网页也可能复用同一中继。若要在一次会话中手动对齐，可把确认相关的平台和网页都指向同一个自定义节点槽位。这个选择会影响所有使用该平台的业务。缺少域名的公网 IP、共享 CDN、IPv6、浏览器内置 DoH、缓存与存量连接须单独验证。选择同一节点也无法限制服务商的出口池。

## Stash 把漏网之鱼改成 DIRECT 时

有一台 iPhone 在主节点保持美国时，将漏网之鱼从香港改成 DIRECT，首页从香港变成中国直连。这个观察与探针使用兜底出口相符，但没有当次请求记录，无法据此确定探测域名。不要根据首页判断 Google 或 OpenAI 的出口。

**DIRECT 会向未归类目的地暴露当前网络公网地址。** 此类请求包含未收录海外域名、纯 IP 和部分共享中继。希望保留美国主节点又让未归类流量走香港时，把漏网之鱼选回已指定具体节点的香港组。国内命中的规则独立直连。若要拒绝未知请求，选拒绝，并注意依赖第三方域名的业务可能失效。

## DNS 按哪一条路走

- FlClash 托管脚本从最终域名规则生成解析策略。每个平台引用自己的选择器，非独立平台跟随海外平台，剩余域名跟随漏网之鱼。使用 [Concord 的上游片段](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/crates/config/src/dns.rs#L133-L153)和[命名出站](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/crates/dns/src/dialer.rs#L106-L114)。拒绝的过滤域名使用本地 REFUSED 答复。节点引导解析独立。仍须检查客户端 DNS 覆写以及「追加系统 DNS」。
- Stash 可将域名[转交代理](https://stash.wiki/faq/ipv6-compatible)，此时由出口服务解析。对 [Stash 本地发起的 DNS](https://stash.wiki/features/dns-server)，只使用已记录的 follow-rule 和域名策略。已归类海外查询用 1.1.1.1 经主节点，未归类用 1.0.0.1 经漏网之鱼。未找到 Stash 支持 Concord 同名组片段的可靠依据。此处每路仅一个服务器，失败时不并发跨组重试。两个地址的 /32 也会影响直访它们的连接。单独指定或拒绝平台不会同步改变共享解析路径。
- 两端的局域网后缀走系统，国内域名、代理服务器域名、四个已知通话网关均保留原解析例外。将兜底手动改为 DIRECT 会同时使未归类查询经直连发出。解析器访问权威服务器时使用自己的地址，网页报告的 DNS 归属无法证明 DoH 的本机选路。

## 实机对照

1. 记录当前脚本或覆写、规则集状态、组选择和节点。不要分享私人订阅或完整日志。
2. 访问同一个目标，在两端分别记录域名、协议、首条命中、策略链和最终节点。先用普通网页，再测试对应平台的 UDP。将平台改为拒绝，确认新连接不能改走主节点。
3. 换用未缓存的域名进行 DNS 查询，对照上游连接。切换策略后重建连接，单独记录旧连接是否仍复用。测试本地网络、国内站、真实媒体回包、代理断开和网络切换。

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
