# 客户端核验

本次依据 [Stash iOS 商店](https://apps.apple.com/us/app/stash-rule-based-proxy/id1596063349) 5.1.1 与 [Mac 分发](https://stash.ws/macos/) build 621。参考 [覆写参数](https://stash.wiki/configuration/override)、[规则集](https://stash.wiki/rules/rule-set)、[代理集](https://stash.wiki/proxy-protocols/proxy-providers) 和 [DNS](https://stash.wiki/features/dns-server)。DNS 上游数组在可选覆写中明确替换，其他字典仍可能保留原配置。未在 Stash 引擎运行。

[FlClash v0.9.7](https://github.com/concord-net/FlClash/releases/tag/v0.9.7) 固定 [Concord 子模块](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/docs/compatibility.md)。独立检查程序 v0.1.1+3 的加载通过不能代替应用内合并测试。缺失组或不合法规则可导致配置拒绝，个别节点也可能被内核隔离。

DNS 选项使用 Cloudflare IP 形式 DoH，将 .cn 和节点域名交给国内公共解析器。可能公开解析查询，且 DoH 在某些网络不可达。FlClash 开启此项会启用 Fake-IP。没有自动验证 DNS 和业务出口一致。先单独测试该开关，再叠加其他实验选项。
