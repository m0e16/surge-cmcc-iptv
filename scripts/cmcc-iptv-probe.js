// cmcc-iptv-probe.js
// 直接探测：当前直连出口能否访问广西移动 IPTV 源（比判断 IP 归属地更贴近真实条件）
// 触发方式：cron 定时 + 网络切换 / Surge 启动事件。
(function () {
  var KEY = "cmcc_iptv_direct_ok";
  var TEST_URL = "http://cdnrrs.gx.chinamobile.com/PLTV/77777777/224/3221225934/index.m3u8?servicetype=1";
  var TIMEOUT = 4;

  function save(ok, status, err) {
    var rec = {
      ok: true,
      direct: !!ok,
      status: status || 0,
      error: err || null,
      ts: Math.floor(Date.now() / 1000)
    };
    $persistentStore.write(JSON.stringify(rec), KEY);
    console.log("cmcc-iptv-probe: " + JSON.stringify(rec));
    $done();
  }

  $httpClient.get({
    url: TEST_URL,
    policy: "DIRECT",
    timeout: TIMEOUT,
    "auto-redirect": true
  }, function (err, resp, data) {
    var status = resp ? resp.status : 0;
    // 2xx/3xx 视为可直连；超时、网络错误、403/404 等视为不可直连
    var ok = !err && status >= 200 && status < 400;
    save(ok, status, err);
  });
})();
