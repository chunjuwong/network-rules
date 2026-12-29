![Network Rules · 按平台控制网络出口](docs/cover.svg)

# Network Rules

**平时只选一个主节点。需要精细控制时，可以单独切换一个产品，也可以让多个平台一起切换。**

适合需要在同一台设备上处理跨境业务、软件开发、内容创作和日常访问的用户。项目把供应商提供的节点与自己维护的分流策略分开，规则在客户端生效，私人订阅留在本地。

> [!NOTE]
> **个人研究项目，请谨慎使用。** 当前为 Beta，尚未完成真机验收。托管入口会替换原订阅的分组、规则、规则集、DNS 和 hosts。建议保留原订阅，方便随时恢复。

| [**50 个独立平台**](docs/platforms.md) | [**20 个共享策略**](#共享策略) | [**2 个补充入口**](#两种兜底) | [**2 个客户端**](#安装) |
| :---: | :---: | :---: | :---: |
| 按平台选出口 | 多个产品一起切换 | 海外与未知分开控制 | Stash · FlClash |

[快速安装](#安装)　·　[分组结构](#分组结构)　·　[生态归属](#生态归属)　·　[分流顺序](#分流顺序)　·　[多出口实例](#多出口实例)　·　[常见问题](docs/clients.md)

## 安装

**Stash 可选面板** · [一键添加出口检测](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/panels/stash-egress.stoverride) · [订阅地址](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/panels/stash-egress.stoverride) · [使用说明](docs/stash-panel.md)

通过 IPinfo 分别显示主节点、海外平台、漏网之鱼的出口国家或地区、城市和 IP。保留原来的托管分流覆写，可独立停用面板。

> Beta 15 按目的域名选择业务出口。[多出口说明](docs/egress.md)列出两端 DNS 的差异与共享实时通信的限制。升级后可沿用原订阅地址。若「漏网之鱼」选了 DIRECT，未归类中继和相关本地海外 DNS 查询可能直连。

先导入自己的节点订阅。手机推荐**标准版带地区**，电脑推荐**标准版带策略和地区**。同一订阅只启用一份分流配置。可以预先导入常用版本，切换时在 Stash 停用旧项再启用新项，在 FlClash 切换订阅关联脚本。

所有托管版都提供 50 个平台、海外平台、漏网之鱼和两组通话。地区和共享策略分别可选。策略仅供平台引用。

> [!IMPORTANT]
> **首次使用请用无历史选择的新配置，在规则模式下验证。** 先在地区或自定义组内选实际节点，再把主节点切到该组。平台、海外平台、漏网之鱼和共享策略默认跟随主节点。两组通话需要单独放行。国内、局域网及部分 DNS 保持直连。旧选择或独立指定的出口仍可能生效。[保护范围与检查方法](docs/security-defaults.md)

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

[安装说明和指定代理集](docs/install.md) · [按设备设置客户端](docs/device-settings.md) · [保留原订阅分组的增强版](docs/advanced.md)

**导入后检查接管范围。** Windows FlClash 使用虚拟网卡时建议配合[严格路由](docs/device-settings.md#windows)。Android 请核对[VPN 访问控制](docs/device-settings.md#android)。iPhone 和 iPad 可按需要选择[保持运行或按需连接](docs/device-settings.md#ios)。这些设置留在设备上，切换项目版本时无需重复导入。

**标准版**适合日常使用、广告投放和交易。广告请求按正常规则分流。**过滤版**额外拒绝部分广告与遥测域名，可能影响归因、登录或支付回传。两版均不解密 HTTPS。

带地区版中，**🌐 地区 | 🇺🇸 美国** 是可展开的地区组，**🇺🇸 美国家宽 02** 是供应商原名节点。地区、策略和平台已统一改名，升级后请重新核对原有选择。

### Stash

1. 在安装了 Stash 的设备上点击上表按钮，核对来源后确认添加并启用。若浏览器未唤起应用，复制备用 URL，在覆写中通过 URL 添加。
2. 停用旧覆写。在「🎯 节点 | 自定义 01」或所需地区组里选真实节点，然后在「🌐 主节点」选择刚配置的组。
3. 切换到规则模式，打开 `🌐 主节点` 确认已选择有效节点或已配置的地区。**若没有真实节点，请保持拒绝并检查原订阅。**
4. 如果主节点没有节点，可直接换用[指定代理集的单文件覆写](docs/install.md#指定代理集)。
5. 保持远程资源更新开启，首次手动刷新核对更新时间。[官方安装链接说明](https://stash.wiki/en/faq/url-schema)

### FlClash

按完整文件名区分版本。切换后请检查主节点与各平台的选择。

1. 长按或右键复制上表脚本链接。在「脚本 → 添加 → 通过 URL 导入」粘贴并保存。不要把 JS 填入节点订阅框。
2. 打开当前订阅的扩展，选择刚添加的脚本并应用。切到规则模式，先在自定义或地区组内选节点，再把主节点切换到该组。更换订阅后重新关联即可。
3. 在资源设置开启自动更新，建议间隔 24 小时。该开关也可能影响其他脚本。远程脚本能读取订阅并修改出口，启用前请确认来源。[为什么没有一键按钮？](docs/clients.md#flclash)

> [!TIP]
> **撤销只需停用一项。** Stash 停用该覆写，FlClash 取消脚本关联，随后重载原订阅，恢复之前的模式和节点。

## 设计原则

假设你想让 ChatGPT 和 Claude 一起切换节点，同时让 Gemini、Gmail 和 YouTube 保持同一路径。传统的按用途分类容易把 Gemini 分给人工智能，把 YouTube 分给流媒体，把 Gmail 分给邮件。这样调整一次分类就可能拆开同一个生态。

Network Rules 把这件事分成三个独立的决定。

| 要解决的问题 | 谁来决定 | 举例 |
| --- | --- | --- |
| 请求属于哪个产品？ | 域名规则 | Gemini、Gmail、YouTube 已收录的域名都交给 Google |
| 哪些产品需要一起切换？ | 你在产品入口里选择的共享策略 | OpenAI 和 Anthropic 都选择「人工智能」 |
| 最终使用哪个节点？ | 主节点、共享策略或产品本身 | Google 直接选节点 A，人工智能选节点 B |

**只有产品入口负责具体业务归属。所有共享策略默认跟随主节点，永远不直接绑定业务分流规则。** 如果没有产品选用「人工智能」，修改它不会改变任何请求的路径。

## 分组结构

```text
标准版带策略和地区
├── 🌐 主节点 → ⛔ REJECT / 地区 / 自定义节点
├── 🌍 海外平台 → 主节点
├── 🐟 漏网之鱼 → 主节点
├── 📞 通话 | Tello → ⛔ REJECT / 🟢 DIRECT / 自定义节点
├── 📞 通话 | One NZ → ⛔ REJECT / 🟢 DIRECT / 自定义节点
├── 平台 × 50 → 主节点 / 相关策略 / 地区 / 自定义节点
├── 共享策略 × 20 → 主节点 / 地区 / 自定义节点
├── 🌐 地区 | 🇺🇸 美国 等 → ⛔ REJECT / 匹配地区的节点
├── 🎯 节点 | 自定义 01–05 → ⛔ REJECT / 全部订阅节点
├── 🟢 DIRECT → DIRECT
└── ⛔ REJECT → REJECT
```

不带地区的版本有 10 个自定义节点组，带地区的版本有 5 个。修改自定义组会影响引用它的所有入口。建议将 01 留给日常访问，通话如需试验固定节点，可单独使用 02 或 03。[通话路由和验证限制](docs/wifi-calling.md)

FlClash 产品入口优先使用[有明确使用依据的官方图标](docs/icons.md)，其余使用自绘字母徽标。图标内嵌在脚本中，不请求外部图标服务。FlClash 顶部标签与下拉菜单仅显示组名，因此使用名称中的 Emoji，例如 🔑 平台 | 1Password。查看内嵌图片请在代理页右上角选择「风格 → 列表」，再选「图标样式 → 色块 / 纯图标」。升级后请核对曾单独指定的出口，平台改名可能重置这些选择。普通入口不加载地区分组。

平台按名称自然排序，不区分大小写，忽略标点。先列数字开头的产品，再从 A 排到 Z。上图按职责举例，客户端内每个入口都是手选组。每次只选一项。产品可以跳过共享策略选择自定义节点组。共享策略不能互相引用，也不能指回产品，避免循环。

### 三种操作，三种影响范围

```mermaid
flowchart LR
    A["Gemini · Gmail · YouTube"] --> G["Google"]
    B["ChatGPT · Codex"] --> O["OpenAI"]
    C["Claude · Claude Code"] --> H["Anthropic"]
    G --> J["日本 01"]
    O --> S["🤖 人工智能"]
    H --> S
    S --> U["美国 01"]
    D["其他已收录海外域名"] --> E["🌍 海外平台"]
    F["无匹配请求"] --> L["🐟 漏网之鱼"]
    E --> M["🌐 主节点"]
    L --> M
    M --> K["香港 01"]
    classDef product fill:#113b5f,stroke:#4384a9,color:#fff
    classDef policy fill:#11635c,stroke:#329688,color:#fff
    classDef node fill:#e4f4ff,stroke:#75a9d6,color:#103151
    class G,O,H product
    class S,E,L,M policy
    class J,U,K node
```

在这组示例中，切换主节点只影响仍然继承它的入口。切换「人工智能」会同时移动 OpenAI 和 Anthropic。单独修改 Google 会一起移动它已识别的子产品。

## 生态归属

同一平台可以有多个用途，但只有一处出口选择。归属以可以区分的服务域名为依据。即便同属一家公司，也允许业务边界清楚的平台独立控制。

| 产品入口 | 典型归属 | 设计取舍 |
| --- | --- | --- |
| Google | Google 账号、Gemini、Gmail、YouTube | 不再单列 Gemini 或 YouTube。选择流媒体会移动整个 Google 入口 |
| Microsoft | Microsoft 账号、Outlook、Bing、Xbox | GitHub 和 GitHub Copilot 使用 GitHub 入口 |
| Meta | Facebook、Instagram、WhatsApp、Threads | 社交、即时通信、广告营销都可选，彼此不会抢规则 |
| TikTok | TikTok、Shop、广告后台 | 海外业务共用入口，国内抖音按国内规则处理 |
| Amazon / AWS | 商城与云控制台 | 更具体的 `aws.amazon.com` 优先于 `amazon.com` |
| GitHub | 仓库、Copilot、Releases | 选择下载加速会移动整个 GitHub，不能只切换某个文件路径 |

**边界示例**　使用 Google 登录 OpenAI，认证请求可能命中 Google，业务请求命中 OpenAI。如果希望两者同路，可以直接指定同一节点。共享 CDN、第三方验证、节点服务商的动态出口都可能影响最终公网 IP。

## 共享策略

每个平台只展示与自身相关的策略。以下是全部 20 个选项，按阅读习惯排列。表中的用途只用于查找，不额外创建分组。

| 用途 | 可选策略 |
| --- | --- |
| 开发与基础设施 | 🤖 人工智能 · 💻 软件开发 · ☁️ 云计算 · 🌍 域名建站 |
| 沟通与协作 | 📱 社交平台 · 💬 即时通信 · 📧 邮件服务 · 📋 办公协作 |
| 跨境经营 | 🛒 跨境电商 · 📢 广告营销 · 💳 金融支付 · 🏢 企业服务 · 🚚 物流供应链 |
| 内容与娱乐 | 🎬 流媒体 · 🎮 游戏娱乐 · 📥 下载加速 · 📚 新闻知识 |
| 连接与出行 | 🔐 身份安全 · 📡 海外通信 · ✈️ 旅行出行 |

[逐个查看 561 个产品的可选策略与域名示例 →](docs/platforms.md)

## 两种兜底

| | 🌍 海外平台 | 🐟 漏网之鱼 |
| --- | --- | --- |
| 何时使用 | 未命中独立产品，但命中海外域名库 | 未命中前面任何规则 |
| 具体例子 | 已收录、尚未单独分组的海外站点 | 新域名、无法判断归属的公网 IP |
| 默认与可选项 | 主节点或指定节点 | 主节点或指定节点 |

两个入口默认跟随主节点，可手动选择直连或拒绝。没有单列的 AI 网站也不会自动进入「人工智能」。当前没有全球海外 IP 正向库，未命中国内网段的普通公网 IP 最终交给漏网之鱼。

## 分流顺序

按顺序匹配，命中后结束。下面描述的是 **Beta 15 托管配置**，离线助手的增强与独立配置有自己的规则。

1. **本地通信与 DNS 引导**　局域网和私有地址直连。国内解析器直连，海外 DoH 见下方客户端说明。接着匹配四个已列通话网关，默认拒绝。
2. **可选过滤**　仅过滤版拦截命中清单的广告与遥测域名。标准版继续普通分流。
3. **产品规则**　更具体的域名后缀先匹配，再交给产品所选的出口。
4. **海外补充**　其余命中海外域名库的请求交给「海外平台」。
5. **国内直连**　匹配国内域名和已有目标 IP 的国内 IPv4、IPv6 网段，不为匹配网段额外发起解析。
6. **最终兜底**　剩余请求交给「漏网之鱼」。STUN、TURN 不再另行跳到主节点。已知服务继续归各自的平台。

**Beta 15 的 DNS 路径**　FlClash 的新建海外 DoH 连接按目标域名选择平台、海外平台或漏网之鱼。Stash 的本地海外 DNS 分已归类与未归类两路，前者仍共用主节点，后者跟随漏网之鱼。代理端解析、应用自带 DNS 和已建立的连接需另验。[多出口验证与局限](docs/egress.md)

同一网页使用第三方登录、媒体中继时会产生多个目的域名。两端都无法仅凭目的地址判断发起连接的浏览器标签页。首页的 IP 也只能代表本次探针。

## 多出口实例

下面的节点名仅作演示。初次使用先配置地区或自定义组，再设置 `🌐 主节点`，其余设置按需要修改。

| 想实现的效果 | 在客户端里怎么选 | 哪些请求受影响 |
| --- | --- | --- |
| 海外日常访问走香港 | 主节点 → 香港 01 | 仍然跟随主节点的各组 |
| Google 独立使用日本 | Google → 日本 01 | Google 已收录的全部子产品 |
| 两个 AI 平台联动 | OpenAI、Anthropic → 人工智能 → 美国 01 | 只影响这两个主动选用的平台 |
| GitHub 独立用下载节点 | GitHub → 下载加速 → 日本 02 | GitHub 的仓库和发布包都走日本 02 |
| 普通海外站点走新加坡 | 海外平台 → 新加坡 01 | 未单列但命中海外域名库的站点 |
| 未识别请求保持默认 | 漏网之鱼 → 主节点 | 随主节点继续走香港 01 |

[下载交互规划模拟器](https://raw.githubusercontent.com/chunjuwong/network-rules/main/docs/simulator.html) · 保存为 HTML 后离线打开。模拟器使用虚拟节点，展示地区模块和 3 个尚未启用的平台。

## 为什么分开更新

供应商管理节点来源，GitHub 维护入口和规则，客户端在本地合并。保留原节点订阅，即可单独测试另一套分流策略。更换供应商后要核对节点名称、主出口和脚本关联，无需向项目提交私人地址。

| 部分 | 更新方式 | 更新会影响什么 |
| --- | --- | --- |
| 节点与代理集 | 按供应商订阅设置刷新 | 可用节点、协议与地址 |
| 远程覆写或脚本 | 按客户端远程资源设置刷新 | 产品入口、共享策略、DNS、规则顺序 |
| 独立规则集 | 每 24 小时检查一次 | 国内域名、海外补充、双栈网段、可选过滤清单 |

节点名请避开产品名、策略名和内置保留名称。大量节点只会扩展自定义组和匹配的地区组，真机性能仍在验证中。

## 验证与帮助

<details>
<summary><b>如何确认配置生效？</b></summary>

先确认主组有可用节点，再查看连接日志。例如访问 Gemini 时应看到 Google 及最终节点。若仅出现单组和 `MATCH,🌐 主代理`，请核对当前入口、刷新时间及 [Beta 构建来源](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/manifest.json)。浏览器、系统 DNS 与第三方登录仍可能产生独立请求。

</details>

[客户端适配评估](docs/clients.md) · [本地助手与独立配置](docs/advanced.md) · [验收记录](docs/testing.md)

---

[更新记录](CHANGELOG.md) · [故障排查](docs/troubleshooting.md) · [数据来源](docs/providers.md) · [安全说明](SECURITY.md) · [MIT](LICENSE)
