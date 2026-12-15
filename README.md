# Surge — 广西移动 IPTV 分流

APTV「移动 IPTV」的播放源只允许广西移动出口。这个模块让 Surge 在直连出口可用时直连，否则经家里的移动宽带（`🏡 3005`）转发。

## 安装

在 Surge 的「模块」中安装：

```
https://raw.githubusercontent.com/m0e16/surge-cmcc-iptv/main/cmcc-iptv.sgmodule
```

或直接点下面的链接安装：

```
surge:///install-module?url=https%3A%2F%2Fraw.githubusercontent.com%2Fm0e16%2Fsurge-cmcc-iptv%2Fmain%2Fcmcc-iptv.sgmodule
```

模块包含 `[Script]` 和 `[Rule]`，会自动插到规则列表顶部；**不需要修改主配置里的 `[Script]` / `[Rule]`**。模块使用 `🏡 3005` 策略，要求当前配置中已有同名策略。

## 原理

`cmcc-iptv-probe.js` 定时/切网时通过 `DIRECT` 探测一个移动 IPTV 源地址：
- 2xx/3xx：当前直连可用，`direct=true`
- 超时/403：当前直连不可用，`direct=false`
- 结果写入 `$persistentStore` 键 `cmcc_iptv_direct_ok`

`cmcc-iptv-rule.js` 是 Surge `SCRIPT` 规则脚本：
- 目标命中 `*.gx.chinamobile.com`、`39.135.34.0/23`、`2409:8087:5c21:104::/64`
- 且 `direct=false` 时匹配，规则行指向 `🏡 3005`
- `direct=true` 时不匹配，落到后面的 `DOMAIN-SUFFIX` / `IP-CIDR` 直连规则

`cmcc-iptv-probe.js` 里的 `TEST_URL` 使用第一个频道，频道地址变化时替换它即可。

## 文件

- `cmcc-iptv.sgmodule` — 模块本体（脚本 + 规则）
- `scripts/cmcc-iptv-probe.js` — 直连探测
- `scripts/cmcc-iptv-rule.js` — SCRIPT 规则脚本
