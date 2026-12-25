![Network Rules · 按平台控制网络出口](docs/cover.svg)

<p align="center">
  <a href="#安装"><b>安装 Beta</b></a>　 ·　 <a href="docs/platforms.md">平台目录</a>　 ·　 <a href="docs/clients.md">客户端与 FAQ</a>　 ·　 <a href="docs/advanced.md">进阶用法</a>　 ·　 <a href="docs/testing.md">验收记录</a>
</p>

> [!WARNING]
> **个人研究项目，请谨慎使用。** 当前为 Beta，尚未完成真机验收。托管入口会替换原订阅的策略组、规则、规则集、DNS 和 hosts。请先备份，在非关键网络上试用，确认出口后再登录或付款。

## 让不同业务走你指定的出口

Network Rules 面向需要精确控制网络路径的 Stash 和 FlClash 用户。保留自己的节点订阅，在客户端选择出口。换供应商时可以继续使用同一套分流规则，无需把私人订阅发给在线转换服务。

| 日常只选一次 | 多个平台一起切换 | 单个平台固定节点 |
| :--- | :--- | :--- |
| 选择 `NR-Main`，其余平台默认跟随 | 让 OpenAI 和 Anthropic 都选择「人工智能」，以后改一处即可 | 为 Google 指定节点，已识别的 Gemini、Gmail 和 YouTube 一同跟随 |

## 安装

先导入自己的节点订阅，停用旧覆写或脚本。**业务版、过滤版二选一。** 依赖公司 DNS、内网 hosts 或特殊代理链时，请先读[其他接入方式](docs/advanced.md)。

| 版本 | Stash · 点击安装远程覆写 | FlClash · 复制链接地址 |
| --- | --- | --- |
| **业务版 · 默认** | [一键安装业务版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed.stoverride) | [业务版脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/managed.js) |
| **过滤版 · 可选** | [一键安装过滤版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) | [过滤版脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/filtered.js) |

**业务版**适合日常使用、广告投放和交易。广告请求按正常规则分流。**过滤版**额外拒绝部分广告与遥测域名，可能影响归因、登录或支付回传。两版均不解密 HTTPS。

### Stash

1. 在安装了 Stash 的设备上点击上表按钮，核对来源后确认添加并启用。若浏览器未唤起应用，复制备用 URL，在覆写中通过 URL 添加。
2. 切换到规则模式，打开 `NR-Main` 手选有效节点。**若为空组，立即停用覆写**，空组可能导致流量直连。
3. 保持远程资源更新开启，首次手动刷新核对更新时间。[官方安装链接说明](https://stash.wiki/en/faq/url-schema)

### FlClash

1. 长按或右键复制上表脚本链接。在「脚本 → 添加 → 通过 URL 导入」粘贴并保存。不要把 JS 填入节点订阅框。
2. 打开当前订阅的扩展，选择刚添加的脚本并应用。切到规则模式，在 `NR-Main` 选择节点。更换订阅后重新关联即可。
3. 在资源设置开启自动更新，建议间隔 24 小时。该开关也可能影响其他脚本。远程脚本能读取订阅并修改出口，启用前请确认来源。[为什么没有一键按钮？](docs/clients.md#flclash)

> [!TIP]
> **撤销只需停用一项。** Stash 停用该覆写，FlClash 取消脚本关联，随后重载原订阅，恢复之前的模式和节点。

## 看懂一次分流

| 请求 | 首先命中的入口 | 默认路径 |
| --- | --- | --- |
| 局域网设备 | 私网规则 | 直连 |
| Gemini、Gmail、YouTube 的已收录域名 | Google | 主代理 |
| 已收录、未单列平台的海外域名 | 🌍 其他海外服务 | 主代理 |
| 国内域名和已知国内 IPv4 / IPv6 网段 | 国内规则 | 直连 |
| 没有可靠归属的请求 | 🐟 漏网之鱼 | 主代理 |

**[561 个平台](docs/platforms.md) · 21 个共享策略 · 2 个补充入口**。共享策略只供平台选择，全部默认跟随主代理，没有任何业务规则直接指向共享策略。国家与地区自动分组仍在研究，托管入口不生成地区组。

<details>
<summary><b>如何确认配置生效？</b></summary>

先确认主组有可用节点，再查看连接日志。例如访问 Gemini 时应看到 Google 及最终节点。若仅出现单组和 `MATCH,NR-Main`，请核对当前入口、刷新时间及 [Beta 构建来源](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/manifest.json)。浏览器、系统 DNS 与第三方登录仍可能产生独立请求。

</details>

<details>
<summary><b>哪些内容会自动更新？</b></summary>

供应商维护节点。GitHub 托管入口包含产品规则、策略和 DNS，独立规则集每 24 小时检查一次。节点、入口和规则集分别刷新。离线、缓存和后台权限可能推迟更新。远程脚本能读取配置，启用前请核对来源。

</details>

<details>
<summary><b>其他客户端、独立配置和规划模拟器</b></summary>

[客户端适配评估](docs/clients.md) · [本地助手与独立主配置](docs/advanced.md) · [下载离线规划模拟器](https://raw.githubusercontent.com/chunjuwong/network-rules/main/docs/simulator.html)

将模拟器保存为 HTML 后在浏览器打开。模拟使用虚拟节点，包含尚未上线的地区组与 3 个待消歧平台，不能直接导入客户端。

</details>

---

[更新记录](CHANGELOG.md) · [故障排查](docs/troubleshooting.md) · [数据来源](docs/providers.md) · [安全说明](SECURITY.md) · [MIT](LICENSE)
