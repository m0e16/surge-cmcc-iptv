// cmcc-iptv-rule.js
// Surge SCRIPT 规则脚本：判断请求目标是否为广西移动 IPTV 源
//   域名：*.gx.chinamobile.com（直播 PLTV / 回看 TVOD）
//   IPv4：39.135.34.0/23（302 跳转后的 39.135.34.x / 39.135.35.x 源站与切片）
//   IPv6：2409:8087:5c21:104::/64（302 跳转后的 IPv6 源站）
// argument=proxy：当前直连出口无法直接播放源站时匹配（命中后走 🏡 3005）
// 探测结果由 cmcc-iptv-probe.js 写入 $persistentStore
(function () {
  var KEY = "cmcc_iptv_direct_ok";
  var MAX_AGE = 3600; // 探测结果有效期（秒），过期按「不可直连」处理

  function isTarget(rawHost) {
    var h = String(rawHost || "").toLowerCase().replace(/^\[|\]$/g, "");
    if (!h) return false;

    // 域名
    if (h === "gx.chinamobile.com" || (h.length > 19 && h.slice(-19) === ".gx.chinamobile.com")) {
      return true;
    }

    // IPv4: 39.135.34.0/23
    if (/^39\.135\.3[45]\.\d{1,3}$/.test(h)) return true;

    // IPv6: 2409:8087:5c21:104::/64
    if (h.indexOf(":") !== -1 && h.indexOf(".") === -1) {
      var halves = h.split("::");
      if (halves.length <= 2) {
        var head = halves[0] ? halves[0].split(":") : [];
        var tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
        var need = 8 - head.length - tail.length;
        if (halves.length === 1 && need !== 0) return false;
        var groups = [];
        var i;
        for (i = 0; i < head.length; i++) groups.push(head[i]);
        for (i = 0; i < need; i++) groups.push("0");
        for (i = 0; i < tail.length; i++) groups.push(tail[i]);
        if (groups.length !== 8) return false;
        var g = groups.map(function (x) { return parseInt(x || "0", 16); });
        if (g.filter(function (n) { return isNaN(n); }).length) return false;
        if (g[0] === 0x2409 && g[1] === 0x8087 && g[2] === 0x5c21 && g[3] === 0x0104) return true;
      }
    }
    return false;
  }

  if (!isTarget($request && $request.hostname)) {
    $done({ matched: false });
    return;
  }

  var directOK = false;
  try {
    var raw = $persistentStore.read(KEY);
    if (raw) {
      var rec = JSON.parse(raw);
      var age = Math.floor(Date.now() / 1000) - (rec.ts || 0);
      if (rec && rec.ok && age >= 0 && age <= MAX_AGE) {
        directOK = !!rec.direct;
      }
    }
  } catch (e) {
    directOK = false;
  }

  // 只有 proxy 模式：直连不可用时命中，交给 🏡 3005
  $done({ matched: !directOK });
})();
