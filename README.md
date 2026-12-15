# Surge — 广西移动 IPTV 分流脚本

APTV「移动 IPTV」的播放源只允许广西移动出口。这两个脚本让 Surge 在直连出口可用时直连，否则经家里的移动宽带（`🏡 3005`）转发。

## 原理

`cmcc-iptv-probe.js` 定时/切网时通过 `DIRECT` 探测一个移动 IPTV 源地址：
- 2xx/3xx：当前直连可用，`direct=true`
- 超时/403：当前直连不可用，`direct=false`
- 结果写入 `$persistentStore` 键 `cmcc_iptv_direct_ok`

`cmcc-iptv-rule.js` 是 Surge `SCRIPT` 规则脚本：
- 目标命中 `*.gx.chinamobile.com`、`39.135.34.0/23`、`2409:8087:5c21:104::/64`
- 且 `direct=false` 时匹配，规则行指向 `🏡 3005`
- `direct=true` 时不匹配，落到后面的 `DOMAIN-SUFFIX` / `IP-CIDR` 直连规则

## Surge 配置

```ini
[Script]
cmcc-iptv-probe-check = type=cron,cronexp="*/15 * * * *",script-path=https://raw.githubusercontent.com/m0e16/surge-cmcc-iptv/main/scripts/cmcc-iptv-probe.js,engine=jsc,timeout=15,wake-system=true
cmcc-iptv-probe-network = type=event,event-name=network-changed,script-path=https://raw.githubusercontent.com/m0e16/surge-cmcc-iptv/main/scripts/cmcc-iptv-probe.js,engine=jsc,timeout=15
cmcc-iptv-probe-engine = type=event,event-name=engine-started,script-path=https://raw.githubusercontent.com/m0e16/surge-cmcc-iptv/main/scripts/cmcc-iptv-probe.js,engine=jsc,timeout=15
cmcc-iptv-rule-proxy = type=rule,script-path=https://raw.githubusercontent.com/m0e16/surge-cmcc-iptv/main/scripts/cmcc-iptv-rule.js,engine=jsc,argument=proxy,timeout=3

[Rule]
# 放在 domestic.conf（DOMAIN-SUFFIX,chinamobile.com,DIRECT）之前
SCRIPT,cmcc-iptv-rule-proxy,🏡 3005
DOMAIN-SUFFIX,gx.chinamobile.com,DIRECT
IP-CIDR,39.135.34.0/23,DIRECT,no-resolve
IP-CIDR6,2409:8087:5c21:104::/64,DIRECT,no-resolve
```

`cmcc-iptv-probe.js` 里的 `TEST_URL` 使用第一个频道，频道地址变化时替换它即可。
