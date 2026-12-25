# Beta 安装指南

[返回首页](../README.md) · 个人研究项目，谨慎使用。先导入节点订阅。需要项目管理分流时选业务版或过滤版，需要保留供应商分组时跳到增强版。

## 选择版本

手机推荐**业务版带地区**，电脑推荐**业务版带平台和地区**。同一订阅只启用一份。可以预先导入常用版本，切换时在 Stash 停用旧项再启用新项，在 FlClash 切换订阅关联脚本。

不带平台时仍匹配相同的产品域名，统一走主代理，保留其他海外服务和漏网之鱼。带平台时增加 561 个独立平台与 21 个可选共享策略。地区开关独立。旧托管链接和独立地区覆写已移除，升级请重新导入。

| 版本 | 适用场景 | Stash | FlClash |
| --- | --- | --- | --- |
| **业务版（精简）** | 手机 · 直接选节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E4%B8%9A%E5%8A%A1%E7%89%88%EF%BC%88%E7%B2%BE%E7%AE%80%EF%BC%89.js) |
| **业务版带地区** | 手机 · 按地区选节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E4%B8%9A%E5%8A%A1%E7%89%88%E5%B8%A6%E5%9C%B0%E5%8C%BA.js) |
| **业务版带平台** | 单独调整产品 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E4%B8%9A%E5%8A%A1%E7%89%88%E5%B8%A6%E5%B9%B3%E5%8F%B0.js) |
| **业务版带平台和地区** | 电脑 · 完整分组 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E4%B8%9A%E5%8A%A1%E7%89%88%E5%B8%A6%E5%B9%B3%E5%8F%B0%E5%92%8C%E5%9C%B0%E5%8C%BA.js) |
| **过滤版（精简）** | 手机 · 直接选节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%EF%BC%88%E7%B2%BE%E7%AE%80%EF%BC%89.js) |
| **过滤版带地区** | 手机 · 按地区选节点 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%E5%B8%A6%E5%9C%B0%E5%8C%BA.js) |
| **过滤版带平台** | 单独调整产品 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%E5%B8%A6%E5%B9%B3%E5%8F%B0.js) |
| **过滤版带平台和地区** | 电脑 · 完整分组 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms-regions.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms-regions.stoverride) | [复制脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/Network%20Rules%20%C2%B7%20%E8%BF%87%E6%BB%A4%E7%89%88%E5%B8%A6%E5%B9%B3%E5%8F%B0%E5%92%8C%E5%9C%B0%E5%8C%BA.js) |

## Stash

[Stash 从上到下应用多份覆写](https://stash.wiki/configuration/override)。本项目单独使用一份即可。若有其他覆写同时改写分组，先停用以排除冲突。覆写列表图标由客户端从本仓库获取，加载图片失败不影响分流。

带平台和地区版依次显示主代理、地区、共享策略、其他海外服务、漏网之鱼和按名称排序的平台。共享策略例如 **🤖 策略 | 人工智能**，产品例如 **🍎 平台 | Apple**。升级后原有手动选择可能重置。

### 主代理无法展开或只能看到 REJECT

1. 停用项目覆写，确认当前订阅本身可选节点。检查代理集是否下载成功。
2. Stash 5.1 及以上通过 [include-all-proxies 与 include-all-providers](https://stash.wiki/proxy-protocols/proxy-groups) 引入顶层节点和代理集。仅在原组中通过 use-url 引用的来源可能随原组一起被替换。
3. 只启用业务版并重载，确认主代理中出现真实节点。若仍只有 REJECT，停用并恢复原配置。反馈版本、策略组界面与顶层字段名称即可，请遮住地址和凭据。

使用带平台和地区版时，例如要让 GitHub 走日本，其余平台走香港，先分别在日本和香港组内选择有效节点，再把主代理设为香港、GitHub 设为日本。只需要固定某个节点时也可以直接选它。

带地区版列出全部 50 个地区。主代理与地区组首项为 REJECT，选中会拒绝连接。某地区只有 REJECT 时请换组。不同地区的名称匹配可能重叠。切换版本后请重载并重新检查主代理。

### 指定代理集

自动引入没有显示节点时，可用下面的对应入口**替换**原覆写。只启用一份，无需其他模块。支持 [Stash 参数](https://stash.wiki/configuration/override) 的客户端会在本机保存参数。请使用可信来源，仅在 Stash 参数中填入供应商的 HTTPS Clash YAML 地址。该地址必须返回含顶层 proxies 的[代理集](https://stash.wiki/proxy-protocols/proxy-providers)，不支持网页、纯文本链接列表或只包含其他代理集的配置。

| 单文件备用入口 | Stash 指定代理集 |
| --- | --- |
| 业务版（精简） | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite-provider.stoverride) |
| 业务版带地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-lite-regions-provider.stoverride) |
| 业务版带平台 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms-provider.stoverride) |
| 业务版带平台和地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed-platforms-regions-provider.stoverride) |
| 过滤版（精简） | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite-provider.stoverride) |
| 过滤版带地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-lite-regions-provider.stoverride) |
| 过滤版带平台 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms-provider.stoverride) |
| 过滤版带平台和地区 | [安装](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms-regions-provider.stoverride) · [URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered-platforms-regions-provider.stoverride) |

更新 nr-user-nodes，展开主代理检查是否出现真实节点。地区组名例如 **🌐 地区 | 🇺🇸 美国**，组内节点例如 **🇺🇸 美国家宽 02**。首次启用先在地区内选择实际节点，再设置主代理。若代理集下载失败或只出现 DIRECT 或 REJECT，请停用覆写并恢复原配置。不要分享展开参数后的配置。

## FlClash

复制上表中的脚本地址，在脚本管理中通过 URL 添加，关联到当前订阅后刷新。仅使用一个脚本。纯代理集没有可供脚本预先读取的静态节点名，因此只保留代理集选择，不生成地区组。

## 增强版 · 单独使用

[Stash 增强版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/network.stoverride) · [复制地址](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/network.stoverride)（填写订阅原主出口组名）或 [FlClash 增强版](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/main.js)（自动匹配唯一主组）。保留原分组及兜底，供应商拦截仍可能生效。不要叠加托管版或地区覆写。

[其他接入方式](advanced.md) · [本地助手](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/index.html)可生成独立配置。高级用户也可按需选择 Stash 单项覆写，勿与完整配置重复启用。

[domestic](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/domestic.stoverride) · [global](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/global.stoverride) · [dns](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/dns.stoverride) · [privacy](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/privacy.stoverride)

## 地区清单

🇭🇰 香港 · 🇲🇴 澳门 · 🇹🇼 台湾 · 🇯🇵 日本 · 🇸🇬 新加坡 · 🇰🇷 韩国 · 🇺🇸 美国 · 🇨🇦 加拿大 · 🇬🇧 英国 · 🇩🇪 德国 · 🇫🇷 法国 · 🇳🇱 荷兰 · 🇦🇺 澳大利亚 · 🇳🇿 新西兰 · 🇮🇳 印度 · 🇹🇭 泰国 · 🇲🇾 马来西亚 · 🇻🇳 越南 · 🇵🇭 菲律宾 · 🇮🇩 印度尼西亚 · 🇰🇭 柬埔寨 · 🇱🇦 老挝 · 🇲🇲 缅甸 · 🇧🇩 孟加拉国 · 🇵🇰 巴基斯坦 · 🇦🇪 阿联酋 · 🇹🇷 土耳其 · 🇮🇱 以色列 · 🇸🇦 沙特阿拉伯 · 🇮🇹 意大利 · 🇪🇸 西班牙 · 🇵🇹 葡萄牙 · 🇨🇭 瑞士 · 🇦🇹 奥地利 · 🇧🇪 比利时 · 🇮🇪 爱尔兰 · 🇫🇮 芬兰 · 🇸🇪 瑞典 · 🇳🇴 挪威 · 🇩🇰 丹麦 · 🇵🇱 波兰 · 🇨🇿 捷克 · 🇷🇺 俄罗斯 · 🇺🇦 乌克兰 · 🇧🇷 巴西 · 🇦🇷 阿根廷 · 🇲🇽 墨西哥 · 🇨🇱 智利 · 🇿🇦 南非 · 🇪🇬 埃及
