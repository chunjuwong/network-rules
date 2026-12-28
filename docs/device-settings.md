# 客户端设置指南

[安装订阅与项目配置](install.md) · [默认拒绝范围](security-defaults.md) · [通话专项](wifi-calling.md) · [故障排查](troubleshooting.md)

**先决定哪些流量进入客户端，再让项目决定这些流量去哪。** 标准版与过滤版共用本页设置，带地区或策略的版本也一样。只使用一份托管配置，选择规则模式。下面列出项目建议，客户端出厂值可能不同。

| 设备 | 日常使用 | 只在需要时调整 |
| --- | --- | --- |
| [Windows · FlClash](#windows) | 需要接管整机时开启虚拟网卡，建议配合严格路由 | 单独验证局域网 DNS、IPv6、公司内网 |
| [Android · FlClash](#android) | 开启 VPN，确认目标应用在接管范围内 | 应用访问控制、DNS 劫持、系统断网保护 |
| [iPhone / iPad · Stash](#ios) | 开启 VPN，长期使用可选「保持运行」 | 按网络连接、兼容性和弱网选项 |
| [Mac · Stash](#stash-mac) | 按目标应用核对接管范围 | 增强模式、网关模式 |
| [Mac / Linux · FlClash](#macos-与-linux) | 按应用范围选择系统代理或虚拟网卡 | Linux 严格路由、内网兼容性 |

> 首次使用，先在地区或自定义组里选一个真实节点，再让「🌐 主节点」选中该组。检查历史选择。通话组默认独立拒绝。项目只对已经进入规则引擎的连接生效，VPN 停止、按网络断开或排除应用时，项目的拒绝规则无法保护这些流量。

## FlClash 共用设置

1. 在**当前订阅**的「扩展 → 扩展脚本」里关联一份远程脚本并应用。脚本库里有文件不代表当前订阅正在用它。重载后检查「🌐 主节点」「🌍 海外平台」「🐟 漏网之鱼」是否都出现。
2. 使用项目 DNS 时，建议关闭「追加系统 DNS」。该选项会把 `system://` 加入启用的 DNS 上游。检查额外的 DNS 覆写项，尤其是解析器、分域策略、Fake-IP 和遵循规则。先记录已有值，只撤销与本项目冲突的项目。公司内网依赖专用解析器时先保留原配置做对照。[DNS 合并逻辑](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/common/recipe.dart#L407-L434)
3. 信任远程脚本来源后，可在「资源」开启自动更新，建议每 24 小时检查。该设置也会影响其他远程资源。节点订阅有自己的更新周期。更新后分别核对脚本、规则集与节点的状态。[资源更新逻辑](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/providers/actions/resources.dart#L140-L183)

### Windows

在「工具 → 网络」开启「虚拟网卡」，在下方虚拟网卡覆写项中添加并开启「严格路由」。确认客户端具备启动虚拟网卡的权限。应用提示需要重启时，等网络恢复后再测试。

- **适用情形**　希望接管浏览器以外的流量，或 TUN 已开启但 Windows 默认 DNS 仍经物理网卡查询。该版本通过 Windows 过滤规则限制其他接口的普通 53 端口查询，并保留内核和隧道的例外。它不会替你选 DNS 上游，也不覆盖所有应用自带的加密 DNS。[内核实现](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/crates/tun/src/route/strict.rs#L67-L147)
- **兼容性**　关闭 IPv6 时，严格路由可能同时阻断本机 IPv6。需要访问 NAS、打印机或公司域名时，分别测 IP 和名称。私网 IP 能访问，不能证明内网域名解析正常。「绕过私有路由地址」会改变接管范围，勿作为 DNS 故障的通用修复。
- **本次实测范围**　Windows FlClash 0.9.7 在严格路由与标准版带地区同时生效后，IPv4 对照未再复现原运营商 DNS 结果。只打开严格路由、订阅未关联脚本时，仍观察到国内解析器。该观察不能推广到全部设备。

### Android

在「网络」开启 VPN 并完成系统授权。要让项目统一管理应用，先关闭「允许应用绕过 VPN」，在「访问控制」核对浏览器和目标应用是否纳入。只允许指定应用时，未选中的应用不经过项目。排除模式下则相反。

| 需求 | 做法 | 验证 |
| --- | --- | --- |
| 应用使用自带的普通 DNS | 可对照测试 VPN 下的「DNS 劫持」 | 使用新域名比较前后结果，再测内网。此项不保证接管 DoH 或 DoT |
| 希望重启后恢复 VPN | 系统支持时启用「始终开启 VPN」 | 重启并切换 Wi-Fi 与蜂窝网络，检查连接和出口 |
| VPN 断开时也不允许联网 | 另行评估系统的「屏蔽未使用 VPN 的连接」 | 可能阻断排除应用或局域网访问，按需启用 |
| 特定 Wi-Fi 已在路由器分流 | 可考虑「按需运行」的 SSID 排除 | 核对网络识别权限、进入和离开该网络时的行为，避免与断网保护冲突 |

Android 使用系统 VPN 提供路由与 DNS，不需要寻找 Windows 的严格路由开关。若结果异常，分别检查系统私人 DNS、浏览器安全 DNS 和应用自带解析，一次只改变一项。

[FlClash VPN 实现](https://github.com/concord-net/FlClash/blob/v0.9.7/android/service/src/main/java/com/follow/clash/service/VpnService.kt#L93-L165) · [DNS 接管范围](https://github.com/concord-net/FlClash/blob/v0.9.7/android/service/src/main/java/com/follow/clash/service/models/TunAddresses.kt#L62-L75) · [按需运行](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/config/on_demand.dart) · [Android VPN 说明](https://developer.android.com/develop/connectivity/vpn)

### macOS 与 Linux

**macOS / Linux 上的 FlClash** 可按使用范围选择。只服务遵循系统代理的应用时可以使用系统代理。需要接管其他程序或 UDP 时，优先验证虚拟网卡。Linux 可按需测试严格路由，macOS 在此版本没有该项。启用后分别检查本机、局域网、双栈与退出时的网络恢复。[平台开关](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/config/tun.dart#L50-L61) · [桌面路由实现](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/crates/tun/src/route/desktop.rs#L60-L71)

## Stash 共用设置

只启用一份分流覆写。可额外安装[独立出口面板](stash-panel.md)。Stash 会从上到下合并启用的覆写，检查其他项目是否替换了 DNS、规则或分组。项目已设置 `follow-rule`，本地海外 DoH 出口见[多出口说明](egress.md)。无需再叠加同用途 DNS 覆写。若自定义组只有拒绝项，请按[指定代理集说明](install.md#指定代理集)检查节点来源。[覆写顺序](https://stash.wiki/configuration/override) · [DNS 转发与节点解析](https://stash.wiki/features/dns-server)

### iOS

#### iPhone 快速设置

以下采用 Stash iOS 5.1.1 的实际界面名称，配合 Beta 15「标准版带地区」。部分网络选项受系统版本和隧道模式影响，尚未完成 iPhone 端到端验收。

1. **选订阅。** 在 [Stash 首页点击当前配置名](https://stash.wiki/get-started)，选中已有节点订阅。首次使用才需要从 URL 下载供应商配置。
2. **选覆写。** 在「覆写」里刷新已安装的「Network Rules · 标准版带地区」。首次使用可[一键安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-regions.stoverride)，或[复制远程地址](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-regions.stoverride)。仅启用这一份分流覆写，停用会替换同一组规则或 DNS 的其他覆写。保留原节点订阅。
3. **选出口。** 选择规则模式并启动。进入代理列表，在目标地区中选择一个具体节点，再让「🌐 主节点」选中该地区。地区没有节点时改用「🎯 节点 | 自定义 01」。若所有自定义组都只有拒绝项，先核对订阅和代理集，再看[指定代理集方案](install.md#指定代理集)。不要通过切换全局直连处理。
4. **统一默认出口。** 将「🌍 海外平台」「🐟 漏网之鱼」及无需单独设置的平台都选为「🌐 主节点」。带策略版的共享策略也选主节点。检查历史选择。只改漏网之鱼会影响未归类流量，已归属其他平台的中继仍按各自选择连接。
5. **检查更新。** 订阅、覆写、远程规则集分别检查。标准版在远程资源中核对 nr-direct、nr-global、nr-cn-ipv4、nr-cn-ipv6，过滤版另有 nr-filter。规则集更新间隔为 86400 秒。此值不决定订阅和覆写的刷新时间。远程项目如提供自动更新选项可开启，本地离线文件不会跟随 GitHub 更新。

#### 网络与系统服务

按 iPhone 上的「网络」「隧道」两个页面分别核对。下表是日常建议，不代表安装默认值。每次只改一项，重连后用新连接对照。

| 网络页面 | 建议 | 说明 |
| --- | --- | --- |
| 启用混合网络 | 关 | 避免 Stash 主动并用 Wi-Fi 和蜂窝数据 |
| 切换策略组时打断连接 | 需要及时切换出口时开 | 会打断使用对应 SELECT 策略的 TCP 连接。下载或长连接可能中断，UDP 旧会话需另查 |
| 延迟测试方法 | HTTP HEAD | 结果对应测速目标，不能代替业务连通性检查 |
| 并发连接、嗅探域名 | 开 | 多地址并发建连。嗅探有助于恢复部分 IP 连接的域名，无法识别所有流量 |
| Fallback DNS | 关 | 项目已按域名分配上游 |
| 拒绝 AAAA 记录、Happy Eyeballs 双栈连接策略 | 前者关，后者开 | 保留双栈能力。IPv6 接管另查隧道页面 |

| 隧道页面 | 建议 | 说明 |
| --- | --- | --- |
| 隐藏 VPN 图标 | 关 | 避免为隐藏图标而增加路由例外 |
| 仅使用 Tunnel 代理 | 维持原来可用的模式 | 原先开启且正常的设备可保持开启。此项不决定出站模式 |
| 启用 Tunnel 兼容模式、虚拟网卡模式 | 兼容模式关，网卡选 Stash | 无明确兼容问题时保留默认路由行为 |
| 启用 Tunnel IPv6 路由 | 双栈环境使用 On 并实测 | 验证 Wi-Fi 和蜂窝网络，未确认前不能假设 IPv6 已被接管 |
| 跳过代理 | 仅使用 Tunnel 代理时置灰，无需操作 | 系统 HTTP(S) 代理已经关闭，无需为了查看该列表切换模式。此项本身不会把流量设为 DIRECT |
| 跳过路由 | 保留现有内网和特殊用途网段，不批量添加公网网段 | 被排除在 TUN 外的流量不经过项目分流。若局域网 DNS 也在其中，应结合实际查询记录检查，不能单凭列表认定发生泄漏 |
| 路由 Tailnet 地址 | 按需 | 使用 Tailscale 时按实际需求保留。若不使用且运营商或局域网也用 100.64.0.0/10，可关掉对照 |
| 包含所有网络、强制路由 | 日常都关。遇到全网变慢时先单独关闭强制路由复测 | 包含所有网络开启时 iOS 忽略强制路由。不要为了调整灰色子项而开启总开关 |
| 包含本地网络、包含 APNs、包含蜂窝服务、包含配对设备通信 | 灰色时跳过 | 灰色开关无法证明某条连接的实际路径。用推送、通话与局域网访问验证 |

#### DNS 编辑页与生效配置

若打开了有「保存」按钮的 DNS 编辑页，先确认正在编辑哪个配置。仅检查时用左上角 × 返回，不在订阅原文手动改上游或删除 Hosts。保持「跳过证书验证」关闭。Fallback DNS 下的「按 GeoIP 匹配」和分流规则中的国内地址库用途不同。

Beta 15 「标准版带地区」用 [#!replace](https://stash.wiki/configuration/override) 替换 DNS 和 Hosts。遵守规则开启，默认 DoH 为 1.0.0.1，已归类海外域名的策略使用 1.1.1.1。代理服务器 DNS 为 223.5.5.5 和 119.29.29.29。四个通话网关排除 Fake IP，Hosts 清空。原订阅编辑页不一定显示合并结果。

发现差异时先核对当前订阅、启用的覆写与顺序、规则集下载状态和主节点。重新连接后检查新请求及可见的 DNS 日志。若有导出的生效配置，只比对相关字段，不分享整份配置。看到 127.0.0.1 只说明地址指向本机，还需查明对应端口的服务和转发路径才能判断是否有回环。

参考 [Stash 路由选项](https://t.me/s/StashFeed/247)、[Apple VPN 路由与系统服务](https://developer.apple.com/documentation/networkextension/routing-your-vpn-network-traffic)、[Tunnel IPv6](https://stash.wiki/faq/ipv6-compatible) 和 [APNs](https://stash.wiki/faq/ios-push-notifications)。

**Tello 与 One NZ。** 需要系统原生通话时，保留 iOS 号码的无线局域网通话功能，在 Stash 中不强制接管通话、彩信和短信。若界面使用「排除蜂窝服务」的反向名称，排除表示交给系统。系统排除的流量不受项目分组控制。两个通话组初始均拒绝。若请求记录显示对应 ePDG 网关确实被项目拒绝，并且希望这张卡走本地网络，仅把对应组改为「🟢 DIRECT」。保留另一组原选择。切网后分卡确认注册、呼入、呼出、收发短信。详见[接管边界](wifi-calling.md)。

#### 其他使用情形

**iPhone / iPad 先选一种运行方式。** 希望设备重启后继续使用，选择「保持运行」。如果家庭 Wi-Fi 已由网关分流，想在该网络停用客户端，先关闭「保持运行」，再打开「按需连接」并添加排除的 SSID。需要在蜂窝网络上继续受项目管理时，保留蜂窝网络连接选项。[Stash 按需连接](https://stash.wiki/features/on-demand)

- **不希望使用蜂窝数据**　建议保持「混合使用多个网络」关闭。它会尝试用多个可用网络建立连接。哪张卡承担蜂窝数据由系统设置决定，通话分组不能替代 SIM 的数据设置。
- **多地址站点首连慢**　可单独试「并发连接」，对比冷启动延迟、稳定性和耗电。无需为了单一站点开启所有优化。[网络性能增强](https://stash.wiki/features/network-performance-enhance)
- **仅使用 Tunnel 代理**　开启后，Stash 不再向系统设置 HTTP(S) 代理，相关请求由 Stash TUN 处理。出站模式仍选「规则」。此开关与「包含所有网络」「强制路由」分别设置。若另有 HTTP 改写需求，再核对强制 HTTP 引擎。[Stash 兼容性说明](https://stash.wiki/faq/proxy-detected)

### Stash Mac

需要透明代理时检查「增强模式」。只有明确让 Mac 充当其他设备的网关时，才按[官方网关说明](https://stash.wiki/features/provide-proxy-to-lan-device)配置局域网共享。仅访问本地 NAS 不需要对外提供代理。Mac 的增强模式与本项目保留原订阅分组的增强版是两个独立选项。[Stash Mac](https://stash.wiki/stash-mac)

## Geo 资源和项目规则

**Beta 15 托管版仍使用项目的国内域名与双栈网段表。** 两端都支持 GeoSite。更新客户端 Geo 库不会自动替换现有 `nr-direct`、`nr-cn-ipv4`、`nr-cn-ipv6` 规则。当前无需为导入项目额外换源，也不要自行把 `GEOSITE,cn,DIRECT` 放在平台规则之前。

- FlClash 可在「资源 → Geo」检查或同步所用数据库。自选源时核对格式、分类名称和更新时间。[默认来源](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/models/clash_config.dart#L20-L27) · [资源管理](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/resources.dart)
- Stash 可在添加 GEOSITE 规则时使用 GeoSite 浏览器核对分类。不同客户端或不同版本的同名集合可能覆盖不同域名。分类可选不代表它已用于 DNS 或连接分流。[规则类型](https://stash.wiki/rules/rule-types) · [iOS 更新记录](https://stash.wiki/release-notes/ios)

## 应用设置后如何验收

| 检查 | 通过条件 |
| --- | --- |
| 新连接 | 国内站命中直连，Gemini 和 YouTube 命中 Google。先看命中规则，再看实际出口 |
| DNS | 通过新域名测试并检查请求记录。递归解析器地址可以不同于网页 IP。按[客户端差异](egress.md)检查新建上游连接 |
| 内网与双栈 | 验证常用内网设备的 IP、名称和服务发现。具备 IPv6 时单独验证。Beta 15 托管版将 local、localhost 和 home.arpa 及子域交给系统 DNS，实际解析器由系统和网络决定 |
| 切网与刷新 | 切换网络、重载、更新后再次检查脚本关联、有效覆写、主节点和独立选择。检查新建连接，旧会话可能继续使用原路径 |
| 通话 | 分别验证 Tello 和 One NZ 的注册、语音和短信。原生 IMS 可能不进入 VPN，无域名映射的纯 IP 可能进入兜底，通话组拒绝只覆盖已识别路径 |

若改动带来异常，先恢复最后改动的客户端选项并重载。取消关联脚本或停用覆写不会自动撤销客户端设置或系统 VPN 选项。

本页针对 Beta 15 标准版和过滤版，参考 FlClash 0.9.7、Stash 5.1 系列及官方文档。除标明的 Windows 对照外，平台建议依据文档和源码，仍需相应设备验收。
