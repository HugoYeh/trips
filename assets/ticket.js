// 已使用的車票：從右側撕下一截票根，蓋上「使用済」章。首頁和行程頁共用。
(function () {
  // 用名稱當種子，同一張票每次撕的形狀都一樣
  function seeded(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
  }

  function tearLine(rand) {
    var pts = [], steps = 22;
    for (var i = 0; i <= steps; i++) pts.push([76 + rand() * 3.2, (i / steps) * 100]);
    return pts;
  }

  window.tearTicket = function (el, opts) {
    opts = opts || {};
    if (!el || el.dataset.torn) return;
    el.dataset.torn = "1";
    var pts = tearLine(seeded(opts.seed || el.textContent));
    var edge = pts.map(function (p) { return p[0].toFixed(2) + "% " + p[1].toFixed(2) + "%"; });
    var left = "polygon(0 0, " + edge.join(", ") + ", 0 100%)";
    // 票根：從撕口頂端往右上角、右下角，再沿撕口由下往上回來
    var right = "polygon(" + edge[0] + ", 100% 0, 100% 100%, " + edge.slice().reverse().join(", ") + ")";

    var wrap = document.createElement("div");
    wrap.className = "torn";
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);

    var stub = el.cloneNode(true);
    stub.classList.add("stub-piece");
    stub.setAttribute("aria-hidden", "true");
    stub.removeAttribute("id");
    if (stub.tagName === "A") stub.tabIndex = -1;
    stub.style.clipPath = right;
    stub.style.transformOrigin = pts[11][0] + "% 50%";
    wrap.appendChild(stub);

    el.style.clipPath = left;
    el.classList.add("used");

    var stamp = document.createElement("span");
    stamp.className = "used-stamp";
    stamp.innerHTML = "<b>使用済</b><span>" + (opts.date || "") + "</span>";
    el.appendChild(stamp);

    var sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = "（已使用）";
    el.appendChild(sr);
  };
})();
