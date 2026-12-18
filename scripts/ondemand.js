// Only called after Surge's native destination rules match.
(function () {
  const key = 'cmcc_iptv_route_v2';
  const url = 'http://cdnrrs.gx.chinamobile.com/PLTV/77777777/224/3221225934/index.m3u8?servicetype=1';
  const now = Date.now();
  const n = $network, a = n.v4 || {}, b = n.v6 || {}, w = n.wifi || {};
  // Store only a short local change marker, not addresses or Wi-Fi names.
  const id = [a.primaryInterface, a.primaryAddress, a.primaryRouter, b.primaryInterface, b.primaryAddress, w.ssid, w.bssid].join('|');
  let net = 0;
  for (let i = 0; i < id.length; i++) net = (net * 31 + id.charCodeAt(i)) | 0;
  function read() {
    try { return JSON.parse($persistentStore.read(key)) || {}; } catch (_) { return {}; }
  }
  function finish(direct) { $done({matched: direct === true}); }
  const old = read();
  if (old.net === net && now >= old.at && now < old.until) return finish(old.direct);
  // Parallel starts use home temporarily. Never queue more probes on purpose.
  const ticket = $script.sessionID || String(now);
  const pending = { net, at: now, until: now + 6000, ticket };
  if (!$persistentStore.write(JSON.stringify(pending), key)) return finish(false);
  $httpClient.head({url, policy: 'DIRECT', timeout: 2, 'auto-redirect': true, 'auto-cookie': false}, function (err, res) {
    if (read().ticket !== ticket) return finish(false);
    const headers = res && res.headers || {};
    const mime = Object.keys(headers).find(k => k.toLowerCase() === 'content-type');
    const direct = !err && res && res.status === 200 && /mpegurl/i.test(headers[mime] || '');
    const at = Date.now();
    $persistentStore.write(JSON.stringify({net, at, until: at + 1800000, direct: !!direct}), key);
    finish(direct);
  });
})();
