# Beta 安装指南

[返回首页](../README.md) · 个人研究项目，谨慎使用。先导入节点订阅。需要项目管理分流时选业务版或过滤版，需要保留供应商分组时跳到增强版。

## Stash

**四选一，只启用一个。** 停用旧版地区覆写和节点接入测试文件，再导入下表的一份远程覆写。已有普通版链接保持不变，刷新即可。

| 列表图标 | 单文件覆写 | 作用 |
| --- | --- | --- |
| <img src="stash/managed.png" width="36" alt="业务版"> | [业务版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed.stoverride) | 普通分流 |
| <img src="stash/managed-regions.png" width="36" alt="业务版带地区分组"> | [业务版带地区分组](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-regions.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-regions.stoverride) | 普通分流，增加地区选择 |
| <img src="stash/filtered.png" width="36" alt="过滤版"> | [过滤版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) | 增加广告与遥测拦截 |
| <img src="stash/filtered-regions.png" width="36" alt="过滤版带地区分组"> | [过滤版带地区分组](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-regions.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-regions.stoverride) | 增加拦截和地区选择 |

[Stash 从上到下应用多份覆写](https://stash.wiki/configuration/override)。本项目单独使用一份即可。若有其他覆写同时改写分组，先停用以排除冲突。覆写列表图标由客户端从本仓库获取，加载图片失败不影响分流。

带地区版依次显示主代理、地区、共享策略、其他海外服务、漏网之鱼和按名称排序的平台。共享策略例如 **🤖 策略 | 人工智能**，产品例如 **🍎 平台 | Apple**。升级后原有手动选择可能重置。

### 主代理无法展开或只能看到 REJECT

1. 停用项目覆写，确认当前订阅本身可选节点。检查代理集是否下载成功。
2. Stash 5.1 及以上通过 [include-all-proxies 与 include-all-providers](https://stash.wiki/proxy-protocols/proxy-groups) 引入顶层节点和代理集。仅在原组中通过 use-url 引用的来源可能随原组一起被替换。
3. 只启用业务版并重载，确认主代理中出现真实节点。若仍只有 REJECT，停用并恢复原配置。反馈版本、策略组界面与顶层字段名称即可，请遮住地址和凭据。

例如要让 GitHub 走日本，其余平台走香港，先分别在日本和香港组内选择有效节点，再把主代理设为香港、GitHub 设为日本。只需要固定某个节点时也可以直接选它。

带地区版列出全部 50 个地区。主代理与地区组首项为 REJECT，选中会拒绝连接。某地区只有 REJECT 时请换组。不同地区的名称匹配可能重叠。切换版本后请重载并重新检查主代理。

### 指定代理集

自动引入没有显示节点时，可用下面的对应入口**替换**原覆写。只启用一份，无需其他模块。支持 [Stash 参数](https://stash.wiki/configuration/override) 的客户端会在本机保存参数。请使用可信来源，仅在 Stash 参数中填入供应商的 HTTPS Clash YAML 地址。该地址必须返回含顶层 proxies 的[代理集](https://stash.wiki/proxy-protocols/proxy-providers)，不支持网页、纯文本链接列表或只包含其他代理集的配置。

[业务版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-provider.stoverride) · [业务版带地区分组](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-regions-provider.stoverride) · [过滤版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-provider.stoverride) · [过滤版带地区分组](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-regions-provider.stoverride)

更新 nr-user-nodes，展开主代理检查是否出现真实节点。地区组名例如 **🌐 地区 | 🇺🇸 美国**，组内节点例如 **🇺🇸 美国家宽 02**。首次启用先在地区内选择实际节点，再设置主代理。若代理集下载失败或只出现 DIRECT 或 REJECT，请停用覆写并恢复原配置。不要分享展开参数后的配置。

## FlClash

复制下列一个链接，添加远程脚本，在对应订阅中关联该脚本并刷新。[脚本选择逻辑](https://github.com/concord-net/FlClash/blob/v0.9.7/lib/common/recipe.dart#L136-L154)

- [业务版](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E4%B8%9A%E5%8A%A1%E7%89%88.js)
- [业务版带地区分组](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E4%B8%9A%E5%8A%A1%E7%89%88%E5%B8%A6%E5%9C%B0%E5%8C%BA%E5%88%86%E7%BB%84.js)
- [过滤版](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88.js)
- [过滤版带地区分组](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%E5%B8%A6%E5%9C%B0%E5%8C%BA%E5%88%86%E7%BB%84.js)

带地区版只为静态节点生成有成员的分组。无法归类或同时匹配多地的节点放在「❓ 未识别节点」。只有远程代理集时保留原托管版选项。两端均按节点名称识别，无法据此确认实际出口位置。

## 增强版 · 单独使用

[Stash 增强版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/network.stoverride) · [复制地址](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/network.stoverride)（填写订阅原主出口组名）或 [FlClash 增强版](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/main.js)（自动匹配唯一主组）。保留原分组及兜底，供应商拦截仍可能生效。不要叠加托管版或地区覆写。

[其他接入方式](advanced.md) · [本地助手](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/index.html)可生成独立配置。高级用户也可按需选择 Stash 单项覆写，勿与完整配置重复启用。

[domestic](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/domestic.stoverride) · [global](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/global.stoverride) · [dns](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/dns.stoverride) · [privacy](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/privacy.stoverride)

## 地区清单

🇭🇰 香港 · 🇲🇴 澳门 · 🇹🇼 台湾 · 🇯🇵 日本 · 🇸🇬 新加坡 · 🇰🇷 韩国 · 🇺🇸 美国 · 🇨🇦 加拿大 · 🇬🇧 英国 · 🇩🇪 德国 · 🇫🇷 法国 · 🇳🇱 荷兰 · 🇦🇺 澳大利亚 · 🇳🇿 新西兰 · 🇮🇳 印度 · 🇹🇭 泰国 · 🇲🇾 马来西亚 · 🇻🇳 越南 · 🇵🇭 菲律宾 · 🇮🇩 印度尼西亚 · 🇰🇭 柬埔寨 · 🇱🇦 老挝 · 🇲🇲 缅甸 · 🇧🇩 孟加拉国 · 🇵🇰 巴基斯坦 · 🇦🇪 阿联酋 · 🇹🇷 土耳其 · 🇮🇱 以色列 · 🇸🇦 沙特阿拉伯 · 🇮🇹 意大利 · 🇪🇸 西班牙 · 🇵🇹 葡萄牙 · 🇨🇭 瑞士 · 🇦🇹 奥地利 · 🇧🇪 比利时 · 🇮🇪 爱尔兰 · 🇫🇮 芬兰 · 🇸🇪 瑞典 · 🇳🇴 挪威 · 🇩🇰 丹麦 · 🇵🇱 波兰 · 🇨🇿 捷克 · 🇷🇺 俄罗斯 · 🇺🇦 乌克兰 · 🇧🇷 巴西 · 🇦🇷 阿根廷 · 🇲🇽 墨西哥 · 🇨🇱 智利 · 🇿🇦 南非 · 🇪🇬 埃及
