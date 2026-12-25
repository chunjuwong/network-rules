# Network Rules

**把节点订阅和分流规则分开管理。** 适合需要精确控制网络出口、核对规则命中、在更换节点供应商后继续使用同一套路由策略的用户。

例如，你可以让局域网设备和已收录的国内服务直连，为海外业务手选一个固定节点，遇到登录或支付故障时检查请求实际走了哪条规则。节点仍由供应商更新，分流与 DNS 由本项目维护，无需把私人订阅交给在线转换服务。

**当前为 Beta** · [立即安装](#安装) · [客户端评估与常见问题](docs/clients.md) · [验收记录](docs/testing.md) · [安全说明](SECURITY.md)

| 你的需求 | 适合的方式 |
| --- | --- |
| 保留节点，统一接管规则、策略组、DNS 和 hosts | 下面的远程托管，日常推荐业务版 |
| 保留供应商原分组、兜底或特殊代理链 | [增强现有订阅](#增强现有订阅)，先核对 DNS 和规则优先级 |
| 自己管理节点源，按需启用 AI、媒体、下载分组 | [独立主配置](#独立主配置)，在本机生成 |

> 本页远程入口目前只有一个手选出口 `NR-Main`。已收录的海外域名和最终未匹配流量都走该组。逐产品选择、地区自动分组、其他海外服务与漏网之鱼分开调度仍在规划中。

## 安装

先在客户端导入自己的节点订阅，备份现有设置，停用冲突的覆写和脚本。**同一订阅只启用下面一项。** 托管会替换供应商的分组、规则、规则集、DNS 和 hosts。依赖公司内网解析或特殊代理链时，请先看[使用限制](docs/clients.md)。

| 版本 | Stash · 点击安装远程覆写 | FlClash · 复制链接地址 |
| --- | --- | --- |
| **业务版 · 默认** | [一键安装业务版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/managed.stoverride) | [业务版脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/managed.js) |
| **过滤版 · 可选** | [一键安装过滤版](https://link.stash.ws/install-override/raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) · [备用 URL](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/stash/filtered.stoverride) | [过滤版脚本](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/flclash/filtered.js) |

**业务版**保留广告、归因和遥测请求的正常分流，适合投放、登录和支付。**过滤版**额外拒绝清单中的广告与遥测域名，可能影响激励广告、统计或业务回传。两版均不解密 HTTPS。遇到异常可先切回业务版对照。

### Stash

1. 在安装了 Stash 的设备上点击上表按钮，核对来源后确认添加并启用。若浏览器未唤起应用，复制备用 URL，在覆写中通过 URL 添加。
2. 切换到规则模式，打开 `NR-Main` 手选有效节点。**若为空组，立即停用覆写**，空组可能导致流量直连。
3. 保持远程资源更新开启，首次手动刷新核对更新时间。[官方安装链接说明](https://stash.wiki/en/faq/url-schema)

### FlClash

1. 长按或右键复制上表脚本链接。在「脚本 → 添加 → 通过 URL 导入」粘贴并保存。不要把 JS 填入节点订阅框。
2. 打开当前订阅的扩展，选择刚添加的脚本并应用。切到规则模式，在 `NR-Main` 选择节点。更换订阅后重新关联即可。
3. 在资源设置开启自动更新，建议间隔 24 小时。该开关也可能影响其他脚本。远程脚本能读取订阅并修改出口，启用前请确认来源。[为什么没有一键按钮？](docs/clients.md#flclash)

### 安装后检查与回退

| 检查 | 预期结果 |
| --- | --- |
| 打开局域网设备、已收录的国内站点 | 日志显示 `DIRECT` |
| 访问已收录的海外服务 | 命中 `nr-global`，经过 `NR-Main` 和你选定的节点 |
| 访问没有匹配其他规则的域名 | 命中 `MATCH`，仍经过 `NR-Main` |

在连接日志核对域名、规则、策略组和节点，能打开网页不足以确认路径。若结果异常，Stash 停用覆写，FlClash 取消脚本关联，重载原订阅并恢复之前的模式与出口。无需删除节点订阅。

规则集检查间隔为 86400 秒。入口、规则集和节点订阅分别更新，后台限制和缓存会延迟刷新。[自动更新、DNS、过滤与排障](docs/clients.md#faq)

## 可选接入 · 离线助手和保留原规则的增强模式

[下载 Beta 助手](https://raw.githubusercontent.com/chunjuwong/network-rules/beta/index.html)并保存为 HTML 后在本机打开。也可解压离线包，在本机浏览器打开 index.html。无需安装 Node 或运行服务器。手机文件预览器若无法执行脚本，可在桌面生成后将文件私下传给手机。页面不主动调用外部服务，点击诊断链接后由外部网站进行检测，受浏览器下载管理、扩展及同步设置影响，请使用可信环境。

| 场景 | 操作 | 得到的文件 |
| --- | --- | --- |
| 已在使用 Stash | 保留现有订阅，选择增强，填写现有主出口组名 | network.stoverride |
| 已在使用 FlClash | 保留现有订阅，选择增强，填写现有主出口组名 | main.js |
| 自己控制代理组 | 选择独立主配置，在本机输入供应商的 HTTPS Clash YAML 地址 | stash.yaml 或 flclash.yaml |

**先备份。** 保留原订阅和可用节点，记下现有模式和出口。请勿在新配置验收前清空旧缓存。

### 增强现有订阅

1. 在客户端查看实际策略组名称，连同空格和图标复制。也可展开页面底部的本地配置检查，选择已导出的 YAML，从上方输入框的候选项中选择。只在覆盖全部静态节点与代理集的手选组唯一时建议组名，排除含直连或过滤的歧义组。勿把节点名或组内当前选项当成组名。
2. Stash 用户将下载的覆写文件导入覆写列表，检查主出口参数并只启用一份。策略组变化后重新指定参数。完整覆写与分模块覆写二选一。数组前插会影响原有规则顺序。
3. FlClash 可保留自动匹配，若出现歧义，关闭自动匹配并指定实际组名。打开脚本管理，新建本地覆写脚本，复制 main.js 全文，保存后在对应订阅的扩展脚本中选中它，检查配置预览并应用。不要覆盖已有自定义脚本。若已有脚本需先备份并单独审查合并效果。
4. 使用规则模式。先看日志中的规则、策略组、最终出口，再验证访问。遇到异常，取消脚本关联或停用覆写，重载原配置。增强版对未匹配请求沿用原规则。

### 独立主配置

1. 提供能直接返回 proxies 列表的 Clash YAML 订阅。网页、登录页、仅返回 Base64 节点串、仅含嵌套代理集的订阅需先向供应商确认格式。生成器不会在线探测地址。下载文件中含明文地址，勿提交到仓库、共享网盘或工单。
2. 将文件作为新的本地配置导入，启动时需能访问供应商。刷新 nodes，在 NR-Main 中手选一个可用节点。代理集刷新周期为 86400 秒。默认不自动切换地区。主节点失效时手动切换，或恢复原订阅。
3. 未收录的国内域名也可能通过主出口。开启高级组后可在 NR-ai、NR-media、NR-download 中选择主组或独立节点，首次应用务必核对。没有供应商原有的广告过滤和例外。
4. 更换供应商时在底部比较当前订阅和候选订阅的本地 YAML，检查消失的组名、节点差异和协议，重新生成并导入，刷新节点并验证。倍率标签只是名称提示，不能证明实际计费。删除新配置前先切回旧配置。

### 默认与可选项

- 默认启用本地网络、精选国内直连和海外域名规则。国内域名使用国内解析，代理节点独立解析。默认 DoH 上游按主组路由，解析器地址与业务出口地址可能不同。域名按后缀边界匹配，不覆盖整个 .cn 或共享云 CDN。分类反映主要用途，不保证完整覆盖多租户站点、实时连接或所有地区域名。
- 增强 DNS、国内 IPv4/IPv6 数据默认开启。普通 DNS 可选，过滤、Wi-Fi Calling 例外、独立业务组默认关闭。不接管 TUN 开关，不全局禁用 QUIC、UDP、IPv6，不安装 CA。DNS 开关会修改上游，启用前阅读 [兼容性](docs/compatibility.md)。
- 独立的 Stash 可选面板可参考 [Unlock Checker](https://github.com/shenguanqing/unlock-checker)。需要自行审查其脚本，项目未打包或加载。FlClash 使用原生工具。
- 离线版内嵌规则，不依赖 GitHub。更换规则版本需重新生成文件。已发布的渠道版可选远程规则，每 24 小时检查一次。配置、JS 与节点订阅的更新各自独立。

## 包内文件

远程托管与下面的传统增强入口请勿叠加。stash/network.stoverride 的 PROXY 是可编辑参数，填写实际组名。flclash/main.js 自动匹配唯一的全节点手选组。template- 开头的 YAML 含无效占位地址。单项覆写包括 domestic、global、dns 和 privacy。rules 下的 YAML 是规则数据，不可直接当作完整配置。manifest.json 记录各文件的 SHA-256。

## 开发

使用 Node 24.24.0、pnpm 11.25.0。依次执行 pnpm install --frozen-lockfile --ignore-scripts、pnpm check、pnpm build、pnpm test。测试读取实际构建产物。指定 CONCORD 为校验程序绝对路径后执行 node src/core.ts。输出位于 dist。仅在受控工作区构建，勿把私人文件放入 dist。

升级时请重新生成配置或更新覆写及本地脚本。仅更新旧版远程规则无法新增 DNS 和双栈策略。增强模式会替换上游与 DNS 策略，使用自定义内网、分域或业务 DNS 时优先选择普通。

[项目需求](docs/requirements.md) · [设计](docs/architecture.md) · [提供器](docs/providers.md) · [排障](docs/troubleshooting.md) · [Wi-Fi Calling](docs/wifi-calling.md) · [维护和发布](docs/maintenance.md) · [路线](docs/roadmap.md) · [安全](SECURITY.md)
