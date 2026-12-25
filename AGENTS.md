# 维护指南

使用简体中文。先读 README、docs/requirements.md、docs/decisions.md、docs/roadmap.md、docs/testing.md 和 SECURITY.md。检查 git status、分支头与远端仓库 ID，保留用户改动和 MIT 署名。不要提交私人文件或内部交接材料。

只针对当前稳定 Stash 和 FlClash 的实际 Concord 版本。每次更改配置先核对官方版本、更新日志、内核子模块和相关源码。供应商迁移仅比较配置内容，不新增历史客户端兼容层。

数据在 src/catalog.yaml，生成逻辑在 src/engine.ts，页面在 src/index.html 和 src/import.ts。修改时同步更新正反例、变更日志、决策和剩余风险。执行 README 的全套构建测试并区分本地、CI、下载、应用加载和实机证据。发布遵循 docs/maintenance.md，未验收不得推进稳定版，禁止强推。
