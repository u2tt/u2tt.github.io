/**
 * 在首屏附近预取少量懒加载图片，避免滚动到图片时才开始下载。
 * 只预取桌面端、非省流量/慢网络场景，且限制数量与并发，保留真正的懒加载边界。
 */
(function () {
  'use strict';
  var CONCURRENCY = 4;
  var MAX_IMAGES = 12;
  var NEAR_VIEWPORT = 2;
  var queue = [];
  var running = 0;
  var seen = Object.create(null);

  function connectionIsSlow() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return !!(c && (c.saveData || /^(slow-2g|2g)$/.test(c.effectiveType || '')));
  }

  function allowed() {
    return window.innerWidth > 768 && !connectionIsSlow();
  }

  function scan() {
    if (!allowed()) return;
    var imgs = document.querySelectorAll('img[data-lazy-src]');
    var viewport = window.innerHeight || 800;
    var added = 0;
    for (var i = 0; i < imgs.length && added < MAX_IMAGES; i++) {
      var url = imgs[i].getAttribute('data-lazy-src');
      if (!url || url.indexOf('data:') === 0 || seen[url]) continue;
      var rect = imgs[i].getBoundingClientRect();
      if (rect.top > viewport * NEAR_VIEWPORT || rect.bottom < -viewport * 0.25) continue;
      seen[url] = true;
      queue.push(url);
      added++;
    }
    pump();
  }

  function pump() {
    while (running < CONCURRENCY && queue.length) {
      var url = queue.shift();
      running++;
      var image = new Image();
      image.onload = image.onerror = function () {
        running--;
        pump();
      };
      image.src = url;
    }
  }

  function schedule() { window.setTimeout(scan, 300); }
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule);
  document.addEventListener('pjax:complete', schedule);
})();
