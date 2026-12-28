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

只启用对应版本的一份项目覆写。Stash 会从上到下合并启用的覆写，检查其他项目是否替换了 DNS、规则或分组。项目已设置 `follow-rule`，海外 DoH 默认跟随主节点。无需再叠加同用途 DNS 覆写。若自定义组只有拒绝项，请按[指定代理集说明](install.md#指定代理集)检查节点来源。[覆写顺序](https://stash.wiki/configuration/override) · [DNS 转发与节点解析](https://stash.wiki/features/dns-server)

### iOS

**iPhone / iPad 先选一种运行方式。** 希望设备重启后继续使用，选择「保持运行」。如果家庭 Wi-Fi 已由网关分流，想在该网络停用客户端，先关闭「保持运行」，再打开「按需连接」并添加排除的 SSID。需要在蜂窝网络上继续受项目管理时，保留蜂窝网络连接选项。[Stash 按需连接](https://stash.wiki/features/on-demand)

- **不希望使用蜂窝数据**　建议保持「混合使用多个网络」关闭。它会尝试用多个可用网络建立连接。哪张卡承担蜂窝数据由系统设置决定，通话分组不能替代 SIM 的数据设置。
- **多地址站点首连慢**　可单独试「并发连接」，对比冷启动延迟、稳定性和耗电。无需为了单一站点开启所有优化。[网络性能增强](https://stash.wiki/features/network-performance-enhance)
- **应用与系统 HTTP 代理不兼容**　可试「仅使用 Tunnel 代理」，然后用请求记录检查该应用是否仍命中预期规则。依赖 HTTP 改写的用户需另测兼容性。[Stash 兼容性说明](https://stash.wiki/faq/proxy-detected)

### Stash Mac

需要透明代理时检查「增强模式」。只有明确让 Mac 充当其他设备的网关时，才按[官方网关说明](https://stash.wiki/features/provide-proxy-to-lan-device)配置局域网共享。仅访问本地 NAS 不需要对外提供代理。Mac 的增强模式与本项目保留原订阅分组的增强版是两个独立选项。[Stash Mac](https://stash.wiki/stash-mac)

## Geo 资源和项目规则

**Beta 14 托管版仍使用项目的国内域名与双栈网段表。** 两端都支持 GeoSite。更新客户端 Geo 库不会自动替换现有 `nr-direct`、`nr-cn-ipv4`、`nr-cn-ipv6` 规则。当前无需为导入项目额外换源，也不要自行把 `GEOSITE,cn,DIRECT` 放在平台规则之前。

- FlClash 可在「资源 → Geo」检查或同步所用数据库。自选源时核对格式、分类名称和更新时间。[默认来源](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/models/clash_config.dart#L20-L27) · [资源管理](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/resources.dart)
- Stash 可在添加 GEOSITE 规则时使用 GeoSite 浏览器核对分类。不同客户端或不同版本的同名集合可能覆盖不同域名。分类可选不代表它已用于 DNS 或连接分流。[规则类型](https://stash.wiki/rules/rule-types) · [iOS 更新记录](https://stash.wiki/release-notes/ios)

## 应用设置后如何验收

| 检查 | 通过条件 |
| --- | --- |
| 新连接 | 国内站命中直连，Gemini 和 YouTube 命中 Google。先看命中规则，再看实际出口 |
| DNS | 通过新域名测试并检查请求记录。递归解析器地址可以不同于网页 IP。独立切换产品出口不会自动改变主节点 DNS |
| 内网与双栈 | 验证常用内网设备的 IP、名称和服务发现。具备 IPv6 时单独验证。当前版本的本地名称仍可能进入默认 DNS 路径 |
| 切网与刷新 | 切换网络、重载、更新后再次检查脚本关联、有效覆写、主节点和独立选择。检查新建连接，旧会话可能继续使用原路径 |
| 通话 | 分别验证 Tello 和 One NZ 的注册、语音和短信。原生 IMS 可能不进入 VPN，无域名映射的纯 IP 可能进入兜底，通话组拒绝只覆盖已识别路径 |

若改动带来异常，先恢复最后改动的客户端选项并重载。取消关联脚本或停用覆写不会自动撤销客户端设置或系统 VPN 选项。

本页针对 Beta 14 标准版和过滤版，参考 FlClash 0.9.7、Stash 5.1 系列及官方文档。除标明的 Windows 对照外，平台建议依据文档和源码，仍需相应设备验收。
