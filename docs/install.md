# Beta 安装指南

[返回首页](../README.md) · 个人研究项目，谨慎使用。先导入节点订阅。需要项目管理分流时选标准版或过滤版，需要保留供应商分组时跳到增强版。

## 选择版本

导入后按[客户端设置指南](device-settings.md)核对设备。项目管理分流和 DNS，应用负责接管范围、自动连接和资源刷新。切换订阅后重新核对关联和生效状态。

手机推荐**标准版带地区**，电脑推荐**标准版带策略和地区**。同一订阅只启用一份分流配置。可以预先导入常用版本，切换时在 Stash 停用旧项再启用新项，在 FlClash 切换订阅关联脚本。

所有托管版都提供 50 个平台、海外平台、漏网之鱼和两组通话。地区和共享策略分别可选。策略仅供平台引用。

> [!IMPORTANT]
> **首次使用请用无历史选择的新配置，在规则模式下验证。** 先在地区或自定义组内选实际节点，再把主节点切到该组。平台、海外平台、漏网之鱼和共享策略默认跟随主节点。两组通话需要单独放行。国内、局域网及部分 DNS 保持直连。旧选择或独立指定的出口仍可能生效。[保护范围与检查方法](security-defaults.md)

| 版本 | 适用场景 | Stash | FlClash |
| --- | --- | --- | --- |
| **标准版** | 手机 · 自定义节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E6%A0%87%E5%87%86%E7%89%88.js) |
| **标准版带地区** | 手机 · 按地区选节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E6%A0%87%E5%87%86%E7%89%88%E5%B8%A6%E5%9C%B0%E5%8C%BA.js) |
| **标准版带策略** | 共享策略联动 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E6%A0%87%E5%87%86%E7%89%88%E5%B8%A6%E7%AD%96%E7%95%A5.js) |
| **标准版带策略和地区** | 电脑 · 完整分组 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E6%A0%87%E5%87%86%E7%89%88%E5%B8%A6%E7%AD%96%E7%95%A5%E5%92%8C%E5%9C%B0%E5%8C%BA.js) |
| **过滤版** | 手机 · 自定义节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88.js) |
| **过滤版带地区** | 手机 · 按地区选节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%E5%B8%A6%E5%9C%B0%E5%8C%BA.js) |
| **过滤版带策略** | 共享策略联动 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%E5%B8%A6%E7%AD%96%E7%95%A5.js) |
| **过滤版带策略和地区** | 电脑 · 完整分组 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%E5%B8%A6%E7%AD%96%E7%95%A5%E5%92%8C%E5%9C%B0%E5%8C%BA.js) |

## Stash

**可选的首页卡片** · [安装出口检测](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/panels/stash-egress.stoverride) · [复制订阅地址](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/panels/stash-egress.stoverride) · [测试与隐私](stash-panel.md)

面板单独安装，依赖下方托管版提供的三个分组。只选一份分流覆写，可额外启用一份面板。

[Stash 从上到下应用多份覆写](https://stash.wiki/configuration/override)。主分流覆写只选一份。若有其他覆写同时改写分组，先停用以排除冲突。覆写列表图标由客户端从本仓库获取，加载图片失败不影响分流。

顺序为主节点、海外平台、漏网之鱼、两组通话、平台、共享策略、地区、自定义节点、直连和拒绝。基础版省略地区及策略。通话默认拒绝，详见[验证说明](wifi-calling.md)。

### 自定义 01 无法展开或只能看到 REJECT

1. 停用项目覆写，确认当前订阅本身可选节点。检查代理集是否下载成功。
2. Stash 5.1 及以上通过 [include-all-proxies 与 include-all-providers](https://stash.wiki/proxy-protocols/proxy-groups) 引入顶层节点和代理集。仅在原组中通过 use-url 引用的来源可能随原组一起被替换。
3. 只启用标准版并重载，确认自定义 01 中出现真实节点。若仍只有 REJECT，保持拒绝并检查订阅。反馈版本、策略组界面与顶层字段名称即可，请遮住地址和凭据。

使用带策略和地区版时，例如要让 GitHub 走日本，其余平台走香港，先分别在日本和香港组内选择有效节点，再把主节点设为香港、GitHub 设为日本。只需要固定某个节点时也可以在自定义节点中选它。

带地区版列出全部 50 个地区。自定义节点和地区组首项为 ⛔ REJECT，选中会拒绝连接。某地区只有 REJECT 时请换组。不同地区的名称匹配可能重叠。切换版本后请重载并重新检查主节点。

### 指定代理集

自动引入没有显示节点时，可用下面的对应入口**替换**原覆写。只启用一份，无需其他模块。支持 [Stash 参数](https://stash.wiki/configuration/override) 的客户端会在本机保存参数。请使用可信来源，仅在 Stash 参数中填入供应商的 HTTPS Clash YAML 地址。该地址必须返回含顶层 proxies 的[代理集](https://stash.wiki/proxy-protocols/proxy-providers)，不支持网页、纯文本链接列表或只包含其他代理集的配置。

| 单文件备用入口 | Stash 指定代理集 |
| --- | --- |
| 标准版 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-provider.stoverride) |
| 标准版带地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-regions-provider.stoverride) |
| 标准版带策略 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies-provider.stoverride) |
| 标准版带策略和地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/standard-strategies-regions-provider.stoverride) |
| 过滤版 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-provider.stoverride) |
| 过滤版带地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-regions-provider.stoverride) |
| 过滤版带策略 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies-provider.stoverride) |
| 过滤版带策略和地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-strategies-regions-provider.stoverride) |

更新 nr-user-nodes，展开自定义 01 检查是否出现真实节点。地区组名例如 **🌐 地区 | 🇺🇸 美国**，组内节点例如 **🇺🇸 美国家宽 02**。首次启用先在地区内选择实际节点，再设置主节点。若代理集下载失败或只出现 DIRECT 或 REJECT，请保持拒绝并检查代理集。不要分享展开参数后的配置。

## FlClash

从 Beta 13 更新时保留原 URL，刷新关联脚本后重新应用。若漏网之鱼和主节点选择不同，或直连组显示超时，请先查看[出口和测速说明](egress.md)。

复制上表中的脚本地址，在脚本管理中通过 URL 添加，关联到当前订阅后刷新。仅使用一个脚本。纯代理集没有可供脚本预先读取的静态节点名，因此只保留代理集选择，不生成地区组。

## 增强版 · 单独使用

[Stash 增强版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/network.stoverride) · [复制地址](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/network.stoverride)（填写订阅原主出口组名）或 [FlClash 增强版](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/main.js)（自动匹配唯一主组）。保留原分组及兜底，供应商拦截仍可能生效。不要叠加托管版或地区覆写。

[其他接入方式](advanced.md) · [本地助手](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/index.html)可生成独立配置。高级用户也可按需选择 Stash 单项覆写，勿与完整配置重复启用。

[domestic](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/domestic.stoverride) · [global](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/global.stoverride) · [dns](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/dns.stoverride) · [privacy](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/privacy.stoverride)

## 地区清单

🇺🇸 美国 · 🇸🇬 新加坡 · 🇯🇵 日本 · 🇭🇰 香港 · 🇲🇴 澳门 · 🇹🇼 台湾 · 🇰🇷 韩国 · 🇨🇦 加拿大 · 🇬🇧 英国 · 🇩🇪 德国 · 🇫🇷 法国 · 🇳🇱 荷兰 · 🇦🇺 澳大利亚 · 🇳🇿 新西兰 · 🇮🇳 印度 · 🇹🇭 泰国 · 🇲🇾 马来西亚 · 🇻🇳 越南 · 🇵🇭 菲律宾 · 🇮🇩 印度尼西亚 · 🇰🇭 柬埔寨 · 🇱🇦 老挝 · 🇲🇲 缅甸 · 🇧🇩 孟加拉国 · 🇵🇰 巴基斯坦 · 🇦🇪 阿联酋 · 🇹🇷 土耳其 · 🇮🇱 以色列 · 🇸🇦 沙特阿拉伯 · 🇮🇹 意大利 · 🇪🇸 西班牙 · 🇵🇹 葡萄牙 · 🇨🇭 瑞士 · 🇦🇹 奥地利 · 🇧🇪 比利时 · 🇮🇪 爱尔兰 · 🇫🇮 芬兰 · 🇸🇪 瑞典 · 🇳🇴 挪威 · 🇩🇰 丹麦 · 🇵🇱 波兰 · 🇨🇿 捷克 · 🇷🇺 俄罗斯 · 🇺🇦 乌克兰 · 🇧🇷 巴西 · 🇦🇷 阿根廷 · 🇲🇽 墨西哥 · 🇨🇱 智利 · 🇿🇦 南非 · 🇪🇬 埃及
