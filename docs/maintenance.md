# 发布及恢复

默认 main 开发，PR 和 main 触发只读测试。仓库变量 NETWORK_RULES_REPOSITORY_ID 必须设为本仓库数字 ID。Fork 需使用自己的 ID。仓库需允许 Actions 写入专属产物分支，建议为 release 环境配置人工审核。可选 Pages 需先设来源为 GitHub Actions，再设 NETWORK_RULES_PAGES=true。

1. 在 main 手动运行 Verify and distribute，选择 beta。确认生成物及其 manifest.json 的源提交。工作流按当前仓库生成 Raw 根地址，形式为 https://raw.githubusercontent.com/{owner}/{repo}/{beta或release或版本标签}/ 。托管入口为 stash/{managed,managed-regions,filtered,filtered-regions}.stoverride 与 flclash/{managed,filtered}.js。保留原规则的增强入口为 stash/network.stoverride 和 flclash/main.js。脚本须本地检查。独立配置通过 index.html 本地生成。
2. 从多个网络匿名下载，检查状态码、格式、摘要、内嵌路径、缓存失效和设备恢复。Raw 的 HTML 文件应下载后本地打开。每周巡检已存在的稳定分支。无第三方自动拉取列表。
3. 同一 main 提交完成设备验收后，手动选择 release，填写未占用的 v主.次.修 标签，勾选验收。先验证 Beta，再发布固定快照与稳定分支。固定标签指向产物，源代码按 manifest.source 追踪。配置模板和数据刷新互相独立，离线包不会自行更新。
4. 推送后逐文件匿名核对。已有渠道验证失败时工作流尝试 revert，检查结果和缓存。首次发布无前一个提交，出错时停用入口。手动恢复时在渠道分支上对故障提交执行 git revert 并正常推送，禁止强推；用户也可切固定版本或离线文件。若出现未知文件、授权变化或删除需求，暂停并人工检查。
5. 测试和发布的成功记录、应用版本及已知问题同步到 CHANGELOG 与 testing.md。工作流未经目标仓库实际运行前仅为待验收实现。
