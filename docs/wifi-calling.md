# Wi-Fi Calling · 本地 Beta 12

托管版在「🐟 漏网之鱼」后、平台前显示「📞 通话 | Tello」和「📞 通话 | One NZ」。两个入口默认选择 🟢 DIRECT。带地区版各有 5 个自定义节点可选，其他托管版各有 10 个。增强入口保留供应商分组。离线助手的 Wi-Fi Calling 选项仅排除下表精确网关的 Fake IP。

## 使用

1. 同一订阅只启用一个版本。先在「🎯 节点 | 自定义 01」选择日常节点，Stash 新组默认 ⛔ REJECT。主节点默认引用 01。
2. 通话保持直连时，不需要切换运营商官网和应用所在的平台组。若设备支持原生通话且工作正常，无需为分流强制让系统交给代理。
3. 实验性手选出口时，先把 02 指向一个支持 UDP 的固定节点，再让一张卡选择 02。不要与日常出口共用该组。自定义组为共享引用，修改会影响所有引用它的入口。未设置的 Stash 自定义节点可能拒绝连接。要恢复默认，选回 🟢 DIRECT。
4. 本版的手选只切换识别出的网关连接，网关 DNS 保持直连。未实现 DNS 随手动出口切换。不要依据浏览器 IP 或单次 DNS 查询判断通话已由节点承载。

## 识别边界

| 入口 | 精确域名 | 公开依据 |
| --- | --- | --- |
| Tello | epdg.epc.mnc260.mcc310.pub.3gppnetwork.org | [Pixel 运营商配置记录](https://carrierexplode.com/android/carriers/tello_us/yogi) |
| Tello | ss.epdg.epc.mnc260.mcc310.pub.3gppnetwork.org 和 ss.epdg.epc.geo.mnc260.mcc310.pub.3gppnetwork.org | [T-Mobile 网关观测](https://lixingzhi.dev/blog/openclash-wifi-calling-troubleshooting/) |
| One NZ | epdg.epc.mnc001.mcc530.pub.3gppnetwork.org | [One NZ 网关记录](https://www.netify.ai/resources/ips/203.96.213.192) |

以上四项可公开解析，具体卡实际使用的名称待实测。网关可能由多个品牌共享，无法通过域名识别具体 SIM。没有匹配整个 3gppnetwork.org，没有固定网关地址，也不统一接管 UDP 500、4500。官网按普通平台规则处理。普通未命中连接继续走原分流，单独出现网关 IP 时可能进入兜底。

规则只作用于客户端实际收到的连接。Stash 的系统通话接管取决于应用和系统设置，见 [Stash iOS 记录](https://stash.wiki/release-notes/ios) 和 [Apple 网络扩展说明](https://developer.apple.com/documentation/networkextension/nevpnprotocol/excludecellularservices?language=objc)。FlClash Android 的系统通信可能绕过应用 VPN。设备私有 DNS、上游路由器或另一个同 IP 域名可能改变结果。

## 实机矩阵

先验证号码已可通话，不用紧急号码测试。普通 Wi-Fi 下对比关闭与启用代理，换另一网络复测。分别记录冷启动、锁屏恢复、切换网络、来电、去电、双向声音及普通号码双向 SMS。Wi-Fi Calling 标志和内部 800 回复不能代替业务验收。基线本身失败时，无法根据该卡判断配置是否正常。

| 运营商 | 同网关闭 | 同网开启 | 另一网络关闭 | 另一网络开启 |
| --- | --- | --- | --- | --- |
| One NZ | 待测 | 待测 | 待测 | 待测 |
| Tello | 当前用户报告语音和短信受限，待单独验证 | 待测 | 待测 | 待测 |

记录客户端、系统版本、IPv4 / IPv6、是否经 TUN 和脱敏规则名。不得公开号码、SIM 标识、私人订阅及原始日志。
