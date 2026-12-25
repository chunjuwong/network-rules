# Network Rules

仅面向最新稳定版 Stash 和使用 Concord 的最新稳定版 FlClash。无旧版客户端或 Mihomo 兼容层。提供离线配置助手、可选的远程规则和两种使用模式。当前为 Beta，真实设备兼容性见 [测试记录](docs/testing.md)。

## 快速开始

解压离线包，在本机浏览器打开 index.html。无需安装 Node 或运行服务器。手机文件预览器若无法执行脚本，可在桌面生成后将文件私下传给手机。页面不调用外部服务，受浏览器下载管理、扩展及同步设置影响，请使用可信环境。

| 场景 | 操作 | 得到的文件 |
| --- | --- | --- |
| 已在使用 Stash | 保留现有订阅，选择增强，填写现有主出口组名 | network.stoverride |
| 已在使用 FlClash | 保留现有订阅，选择增强，填写现有主出口组名 | main.js |
| 自己控制代理组 | 选择独立主配置，在本机输入供应商的 HTTPS Clash YAML 地址 | stash.yaml 或 flclash.yaml |

**先备份。** 保留原订阅和可用节点，记下现有模式和出口。请勿在新配置验收前清空旧缓存。

### 增强现有订阅

1. 在客户端查看实际策略组名称，连同空格和图标复制。也可展开页面底部的本地配置检查，选择已导出的 YAML，从上方输入框的候选项中选择。单个组自动填入。勿把节点名或组内当前选项当成组名。
2. Stash 用户将下载的覆写文件导入覆写列表，检查主出口参数并只启用一份。策略组变化后重新指定参数。完整覆写与分模块覆写二选一。数组前插会影响原有规则顺序。
3. FlClash 用户打开脚本管理，新建本地覆写脚本，复制 main.js 全文，保存后在对应订阅的扩展脚本中选中它，检查配置预览并应用。不要覆盖已有自定义脚本。若已有脚本需先备份并单独审查合并效果。
4. 使用规则模式。先看日志中的规则、策略组、最终出口，再验证访问。遇到异常，取消脚本关联或停用覆写，重载原配置。增强版对未匹配请求沿用原规则。

### 独立主配置

1. 提供能直接返回 proxies 列表的 Clash YAML 订阅。网页、登录页、仅返回 Base64 节点串、仅含嵌套代理集的订阅需先向供应商确认格式。生成器不会在线探测地址。下载文件中含明文地址，勿提交到仓库、共享网盘或工单。
2. 将文件作为新的本地配置导入，启动时需能访问供应商。刷新 nodes，在 NR-Main 中手选一个可用节点。代理集刷新周期为 86400 秒。默认不自动切换地区。主节点失效时手动切换，或恢复原订阅。
3. 未收录的国内域名也可能通过主出口。开启高级组后可在 NR-ai、NR-media、NR-download 中选择主组或独立节点，首次应用务必核对。没有供应商原有的广告过滤和例外。
4. 更换供应商时在底部比较当前订阅和候选订阅的本地 YAML，检查消失的组名、节点差异和协议，重新生成并导入，刷新节点并验证。倍率标签只是名称提示，不能证明实际计费。删除新配置前先切回旧配置。

### 默认与可选项

- 默认启用本地网络、精选国内直连和海外域名规则。域名按后缀边界匹配，不覆盖整个 .cn 或共享云 CDN。分类反映主要用途，不保证完整覆盖多租户站点、实时连接或所有地区域名。
- DNS、GeoIP、遥测与广告拦截、Wi-Fi Calling 例外、独立业务组默认关闭。不接管 TUN 开关，不全局禁用 QUIC、UDP、IPv6，不安装 CA。DNS 开关会修改上游，启用前阅读 [兼容性](docs/compatibility.md)。
- 独立的 Stash 可选面板可参考 [Unlock Checker](https://github.com/shenguanqing/unlock-checker)。需要自行审查其脚本，项目未打包或加载。FlClash 使用原生工具。
- 离线版内嵌规则，不依赖 GitHub。更换规则版本需重新生成文件。已发布的渠道版可选远程规则，每 24 小时检查一次。配置、JS 与节点订阅的更新各自独立。

## 包内文件

使用配置助手生成的文件优先。stash/network.stoverride 和 flclash/main.js 是预设组名 PROXY 的示例，需与实际名称一致。template- 开头的 YAML 含无效占位地址。单项覆写包括 domestic、global、dns 和 privacy。rules 下的 YAML 是规则数据，不可直接当作完整配置。manifest.json 记录各文件的 SHA-256。

## 开发

使用 Node 24.24.0、pnpm 11.25.0。依次执行 pnpm install --frozen-lockfile --ignore-scripts、pnpm check、pnpm build、pnpm test。测试读取实际构建产物。指定 CONCORD 为校验程序绝对路径后执行 node src/core.ts。输出位于 dist。仅在受控工作区构建，勿把私人文件放入 dist。

[项目需求](docs/requirements.md) · [设计](docs/architecture.md) · [提供器](docs/providers.md) · [排障](docs/troubleshooting.md) · [Wi-Fi Calling](docs/wifi-calling.md) · [维护和发布](docs/maintenance.md) · [路线](docs/roadmap.md) · [安全](SECURITY.md)
