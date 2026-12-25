# 提供器与供应商迁移

使用可直接返回 Clash YAML proxies 列表的节点源。主要风险为地址重定向、服务端按 User-Agent 返回不同格式、空节点、重复名称、失效的协议字段与未刷新缓存。更新后检查有效节点数、目标组、首选节点、倍率与真实连接。按名称比较无法区分节点改名与替换，代理集内容不自动展开。勿将地址输入在线转换站。

本项目维护基础目录。以下第三方数据保留各自 MIT 许可和署名。新增源须记录许可证、来源链、更新频率、最近维护、固定版本和摘要、再分发范围、格式、误报、重叠、体积、设备内存及停更替代。授权不明不得打包或改标 MIT。

## 数据来源及复核

- [v2fly/domain-list-community](https://github.com/v2fly/domain-list-community/tree/b5a7d40b2d852bd5021a053bd6149c6c6a0db18c)，MIT，见 src/data/v2fly.LICENSE。以该提交的 data 目录为参数执行 node scripts/domestic.ts 路径。只展开 geolocation-cn 下可处理的 include，跳过 @!cn、复杂条件、正则、精确匹配、宽泛共享域和本地冲突。保留 7905 个附加后缀。海外目录参考同一来源人工精选，避免全量误收。上游的境内接入点不保证服务归属或每次解析都在境内。
- [gaoyifan/china-operator-ip](https://github.com/gaoyifan/china-operator-ip/tree/2814c7da0f6f0a4a9e0c391c50e901dc4dbae6a4)，MIT，见 src/data/gaoyifan.LICENSE。分别取 china.txt、china6.txt 存到 src/data/china4.txt、china6.txt。采用 BGP 观测版，未加入仅登记的网段。地址注册、CDN 漂移和实际接入点可能不一致。IPv4 4109 条、IPv6 1536 条。
- 上游仍有更新，使用固定快照防止未审查的变化直接影响用户。每次刷新先审查提交差异、许可、共享域冲突、条目数及字节数，重建、回归、验收 Beta 再更新稳定渠道。客户端每日检查项目规则，项目不自动采纳上游变更。离线配置约 1 MB，内存紧张时首选可访问的远程规则模式。设备内存峰值待测。
