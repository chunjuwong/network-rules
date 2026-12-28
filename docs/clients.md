# 客户端选择与常见问题

[返回安装表](../README.md#安装) · [版本与内核依据](compatibility.md) · [设备验收](testing.md) · [故障排查](troubleshooting.md)

想用现有节点订阅并让 GitHub 更新分流策略，目前可选 Stash 或 FlClash。两端均处于 Beta。下面区分可下载的入口、已验证的行为和待开发的适配方案。

**已经安装？** 直接查看[各设备内置设置和验收方法](device-settings.md)，包括 Windows 严格路由、Android 应用范围、Stash 按需连接和 Geo 资源。

## Stash

iOS、macOS 使用远程覆写。安装按钮通过 [Stash 官方 HTTPS 跳转](https://stash.wiki/en/faq/url-schema)请求添加覆写，仍需用户确认、启用并手选节点。按钮不会创建节点订阅。若看到纯文本，检查是否点了备用 URL，或复制备用地址到覆写管理。

已检查两条安装链接均返回 302，目标为对应的 `stash://install-override`，并核对了远程文件。应用是否接收、资源刷新、空组和断网恢复仍需真机验证。若代理集没有填充，先恢复原配置，切勿用账号登录来测试空组。

## FlClash

Android、Windows、Linux、macOS 使用 Concord 版本的远程扩展脚本。已核验的 [v0.9.7 链接处理代码](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/common/link.dart)中，`install-config` 处理配置导入。没有核实可将 JS 添加为远程脚本并关联到指定订阅的深链，因此请复制[安装表](../README.md#安装)中的脚本 URL。保存为本地脚本会失去该 URL 的远程更新路径。

脚本和合成配置经过离线检查，应用最终合并、系统 VPN、后台刷新与切网仍需实测。若预览正确但实际出口不同，检查应用的额外规则、DNS 接管和系统代理。

## 其他客户端适配评估

以下均为建议方案，**目前没有可安装的项目入口**。不要把 Stash 覆写或 FlClash 脚本直接导入其他客户端。优先级按规则复用程度、需要重写的配置和故障影响范围排列。

| 候选客户端 | 可考虑的实现 | 上线前的关键限制和验收 |
| --- | --- | --- |
| [Clash Verge Rev](https://www.clashverge.dev/guide/extend.html) · 优先 | 单订阅扩展脚本，测试节点保留和策略重建 | 全局扩展、订阅扩展和应用接管字段有优先级。检查最终 DNS、规则顺序、重启后的脚本关联，单独验证脚本能否远程刷新。 |
| [Mihomo](https://wiki.metacubex.one/en/config/rule-providers/) · 优先 | 生成独立 YAML，节点源与 HTTP 规则集分开管理 | 规则集更新不会自动改写主配置。需验证启动时下载失败、规则格式、双栈与空代理集，主配置更新取决于宿主。 |
| [OpenClash](https://github.com/vernesong/OpenClash) · 路由器专项 | 先复用经过验证的 Mihomo 规则，再适配路由器覆写 | 导入前备份路由器配置。验证 DHCP、局域网、DNS 劫持、IPv6、订阅刷新后覆写和管理页恢复，故障可能影响整个家庭网络。 |
| [Surge](https://manual.nssurge.com/profile/managed-profile.html) · Apple 专项 | 独立托管配置或[模块](https://manual.nssurge.com/profile/module.html) | 需要重写策略组、规则和 DNS。模块与完整配置分开测试。托管配置更新依赖主应用运行，验证离线启动、更新失败和撤销。 |
| [Shadowrocket](https://apps.apple.com/us/app/shadowrocket/id932747118) · Apple 专项 | 另行设计原生配置与规则引用 | 先验证节点订阅和配置切换能否独立保留、代理组引用、DNS、远程刷新及失效行为。尚未核实本项目所需的一键导入链路。 |
| [sing-box](https://sing-box.sagernet.org/configuration/rule-set/) · 独立生成目标 | 生成 JSON 和原生远程规则集 | 需要映射出站标签、DNS 与路由语义，逐个前端验证配置更新和节点来源。远程规则集只解决部分更新需求。 |

Loon、Quantumult X、Egern、Clash Party、Nikki、NekoBox、v2rayN、v2rayNG 暂列候选。尚未逐项验证目标版本与入口，不能仅凭相同内核判定兼容。

新增适配应同时通过标准版和过滤版的导入、刷新、切换供应商、登录及支付、国内双栈、未知流量兜底、无节点和停用恢复测试。只通过语法检查时保持试验状态。

## FAQ

### 想让不同平台单独选节点，当前能做到哪一步？

Beta 14 全部托管入口可对[50 个常用平台](platforms.md)选节点，带策略版还可联动切换。主组显示为「🌐 主节点」，产品与共享策略均默认继承它。需要地区时直接选[带地区版](install.md)。海外补充入口只认已收录海外域名，未归类公网 IP 通常走漏网之鱼，Stash 还会检查 STUN 协议。独立主配置仍使用原先的可选三组。

### 为什么国内网站有时也走代理？

当前入口先判断产品与已收录海外域名，再匹配国内域名和已有目标 IP 的国内网段。地址规则带有 `no-resolve`，不会为了查网段主动解析域名。仍未命中时交给漏网之鱼，默认跟随主节点。请查看具体请求的规则名，避免按整个共享 CDN 放行。

### 标准版为什么还会出现拦截？

标准版替换原订阅的规则与 hosts，不新增广告拦截。广告请求仍按普通分流决定出口。检查是否同时启用了其他覆写、浏览器过滤、系统 DNS 或路由器拦截。节点服务端限制无法在本机解除。过滤版如影响付款或归因，可先单独启用标准版复测。

### 主代理与 DNS 能保证相同公网 IP 吗？

不能。默认海外 DoH 连接按主组路由，国内域名与节点域名使用国内解析器。浏览器自带 DoH、应用自行解析、节点出口调度均可能改变结果。应分别核对业务连接和解析连接。内网有专用解析需求时，优先考虑保留原解析的普通模式。

### 更新失败或 GitHub 返回 503 怎么办？

先保留可用缓存和原订阅，稍后重试对应的 Raw 地址。检查是否收到实际覆写或 JS 内容，网页错误信息不能作为脚本保存。入口更新后还要检查规则集更新时间和节点列表。无法恢复时停用新增项、重载原配置。不要把私人订阅粘贴到公共加速站点。

### 是否需要把订阅发送给项目？

不需要。远程脚本在客户端处理原始配置，有读取订阅的权限。请核对仓库和分支后决定是否自动更新。提交问题时仅提供客户端版本、脱敏规则名和复现步骤，移除认证信息及完整节点详情。参见[安全说明](../SECURITY.md)。

### 为什么没有官方 Logo 或国家组？

FlClash 在可核实使用条件时采用官方图标，其他平台采用自绘徽标。详见[图标来源与适用范围](icons.md)。未引入外部字体或远程图标请求。Stash 覆写列表图标从本仓库加载。两端均可选择是否提供地区及共享策略。固定标签 v0.0.1 仍保留旧组名和旧顺序。更新到 Beta 后请重新核对主组选项。

### 为什么脚本仍叫 managed 或 filtered？

FlClash 首次导入时读取 [URL 最后一段](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/common/string.dart)，去掉 .js 后[生成本地名称](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/config/scripts.dart)。刷新远程内容不会改写已保存名称。旧托管链接已移除。要使用新名称，请从[安装表](../README.md#安装)重新导入对应的远程脚本，切换订阅扩展关联并应用。相同名称重复导入时客户端可能附加编号。

### 顶部标签、下拉菜单和列表的图标为什么不同？

FlClash 0.9.6 的[标签与菜单](https://github.com/concord-net/FlClash/blob/v0.9.6/lib/views/proxies/group_tabs.dart)只读取名称，因此使用 Emoji。要看内嵌图片，请在代理页右上角选择「风格 → 列表」，再选「图标样式 → 色块」或「纯图标」。[列表实现](https://github.com/concord-net/FlClash/blob/v0.9.6/lib/views/proxies/list.dart)会读取独立 icon 字段。排序仍以平台原名为准。名称变化可能使已选节点恢复为主代理，请核对自定义选项。
