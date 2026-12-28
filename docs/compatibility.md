# 客户端核验

本次依据 [Stash iOS 商店](https://apps.apple.com/us/app/stash-rule-based-proxy/id1596063349) 5.1.1 与 [Mac 分发](https://stash.ws/macos/) build 621。参考 [覆写参数](https://stash.wiki/configuration/override)、[规则集](https://stash.wiki/rules/rule-set)、[代理集](https://stash.wiki/proxy-protocols/proxy-providers) 和 [DNS](https://stash.wiki/features/dns-server)。增强覆写替换上游、回退与分域 DNS，对 Fake-IP 排除列表保留原有项。未在 Stash 引擎运行。

[FlClash v0.9.7](https://github.com/concord-net/FlClash/releases/tag/v0.9.7) 固定 [Concord 子模块](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/docs/compatibility.md)。独立检查程序 v0.1.1+3 的加载通过不能代替应用内合并测试。缺失组或不合法规则可导致配置拒绝，个别节点也可能被内核隔离。

DNS 选项使用 Cloudflare IP 形式 DoH，将命中国内域名集合和节点域名的查询交给国内公共解析器。可能公开解析查询，且 DoH 在某些网络不可达。FlClash 开启此项会启用 Fake-IP。独立核心探针只核对模拟出口，公网 IP 一致性仍需实测。Stash 使用 follow-rule，Concord 使用 respect-rules。两端将 Cloudflare 两个地址的 /32 指向主组，国内解析器地址直连。后者是明文 DNS，非加密出口。地址规则还会影响直访这四个地址的其他协议。使用负载均衡、独立分组、系统 DNS、浏览器 DoH 或应用内 DNS 时无法推断同一公网出口。若需一致性请选择固定节点并让所有组跟随主组。

## 远程托管

[Stash 覆写合并](https://stash.wiki/configuration/override)使用 #!replace，[策略组](https://stash.wiki/proxy-protocols/proxy-groups)支持 include-all，空组可能直连。FlClash v0.9.7 支持[脚本 URL 导入](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/config/scripts.dart)，[资源设置](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/resources.dart)的自动更新控制[到期脚本刷新](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/providers/actions/resources.dart)。这些是文档与源码依据，未实测后台定时更新。托管模式重置 DNS，不继承任意订阅自定义 Fake-IP 例外，需要此类例外请使用增强模式。
