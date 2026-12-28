# 客户端核验

iOS 以 Stash 5.1.1 界面和[官方文档](https://stash.wiki/)为参考，详见 [iPhone 设置](device-settings.md#ios)。5.1.1 已具备托管覆写所需的[节点引入选项](https://stash.wiki/proxy-protocols/proxy-groups)。[Mac 分发](https://stash.ws/macos/) 此前核对至 build 621。参考 [覆写参数](https://stash.wiki/configuration/override)、[规则集](https://stash.wiki/rules/rule-set)、[代理集](https://stash.wiki/proxy-protocols/proxy-providers) 和 [DNS](https://stash.wiki/features/dns-server)。增强覆写替换上游、回退与分域 DNS，对 Fake-IP 排除列表保留原有项。未在 Stash 引擎运行。

[FlClash v0.9.7](https://github.com/concord-net/FlClash/releases/tag/v0.9.7) 固定 [Concord 子模块](https://github.com/concord-net/concord/blob/75f4014f32e149732979cf167485820199263400/docs/compatibility.md)。独立检查程序 v0.1.1+3 的加载通过不能代替应用内合并测试。缺失组或不合法规则可导致配置拒绝，个别节点也可能被内核隔离。

DNS 选项使用 Cloudflare IP 形式 DoH，将命中国内域名集合和节点域名的查询交给国内公共解析器。可能公开解析查询，且 DoH 在某些网络不可达。FlClash 开启此项会启用 Fake-IP。独立核心探针只核对模拟出口，公网 IP 一致性仍需实测。Stash 使用 follow-rule，Concord 使用 respect-rules。托管版的 FlClash 对 DoH 使用命名出站，Stash 按解析器 IP 分开已归类与未归类查询。国内解析器仍为明文。独立主配置与订阅增强模式保留原有路径。详见[多出口适用范围](egress.md)。

## 远程托管

[Stash 覆写合并](https://stash.wiki/configuration/override)使用 #!replace，[策略组](https://stash.wiki/proxy-protocols/proxy-groups)支持 include-all，空组可能直连。FlClash v0.9.7 支持[脚本 URL 导入](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/config/scripts.dart)，[资源设置](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/views/resources.dart)的自动更新控制[到期脚本刷新](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/providers/actions/resources.dart)。这些是文档与源码依据，未实测后台定时更新。托管模式重置 DNS，不继承任意订阅自定义 Fake-IP 例外，需要此类例外请使用增强模式。
