// 行程網站共用程式：讀取各行程資料夾的 window.TRIP（data.js），畫出整個頁面並加上互動。
(function () {
  var T = window.TRIP;
  var root = document.getElementById("app");
  if (!T || !root) return;

  // 同一個網域下有很多行程，瀏覽器儲存要用各自的前綴
  var KEY = location.pathname.replace(/[^a-z0-9]+/gi, "-");
  var TZ = T.tz == null ? 9 : T.tz;
  var HOME_TZ = T.homeTz == null ? 8 : T.homeTz;
  var IDS = T.days.map(function (d, i) { return "d" + (i + 1); });

  function pad(n) { return String(n).padStart(2, "0"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mapUrl(q) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q); }
  function mapLink(q, label) { return '<a class="maplink" href="' + mapUrl(q) + '" target="_blank" rel="noopener">' + (label || "地圖") + "</a>"; }
  function md(date) { return (+date.slice(5, 7)) + "/" + (+date.slice(8)); }
  var TAGS = { booked: '<span class="tag booked">已預訂</span>', flex: '<span class="tag flex">彈性</span>' };
  function tags(list) { return (list || []).map(function (t) { return " " + (TAGS[t] || ""); }).join(""); }

  /* ---------- 城市色、路線色 ---------- */
  function palette() {
    var light = "", dark = "";
    Object.keys(T.cities || {}).forEach(function (k) {
      light += ".c-" + k + "{--day:" + T.cities[k].light + "}";
      dark += ".c-" + k + "{--day:" + (T.cities[k].dark || T.cities[k].light) + "}";
    });
    Object.keys(T.lines || {}).forEach(function (k) {
      light += ".l-" + k + "{--lc:" + T.lines[k].light + "}";
      dark += ".l-" + k + "{--lc:" + (T.lines[k].dark || T.lines[k].light) + "}";
    });
    var scoped = dark.replace(/\.(c|l)-/g, ":root[data-theme=\"dark\"] .$1-");
    var media = "@media (prefers-color-scheme: dark){" + dark.replace(/\.(c|l)-/g, ":root:not([data-theme=\"light\"]) .$1-") + "}";
    var style = document.createElement("style");
    style.textContent = light + media + scoped;
    document.head.appendChild(style);
  }

  /* ---------- 各區塊 ---------- */
  function hero() {
    var k = T.ticket;
    var via = k.via.map(function (v) { return "<span>" + v + "</span>"; }).join("<i>▶</i>");
    return '<header class="hero wrap"><div class="ticket">' +
      '<div class="kind"><b>' + k.kind + "</b><span>" + k.party + "</span></div>" +
      "<h1>" + k.name + "</h1>" +
      '<p class="via">' + via + "</p>" +
      '<p class="valid"><span>' + k.valid + "</span><span>" + (k.nights || "") + "</span></p>" +
      "</div>" +
      '<p class="lede"><span class="tag booked">已預訂</span>已付款或時間固定　<span class="tag flex">彈性</span>看體力決定</p>' +
      "</header>";
  }

  function nav() {
    var links = '<a href="#overview">航班與住宿</a>' + T.days.map(function (d, i) {
      return '<a href="#' + IDS[i] + '" class="c-' + d.city + '" data-date="' + d.date + '"><i></i><b>D' + (i + 1) + "</b>" + md(d.date) + " " + d.weekday + "</a>";
    }).join("") + '<a href="#info">行前資訊</a>';
    return '<nav class="days" aria-label="日期"><div class="wrap">' + links + "</div></nav>";
  }

  function overview() {
    var passes = (T.flights || []).map(function (f) {
      return '<div class="pass"><div class="main"><div class="lbl">' + f.dir + " ・ " + f.date + "</div>" +
        '<div class="legs"><span class="iata">' + f.from + '</span><span class="arrow"></span><span class="iata">' + f.to + "</span></div>" +
        '<div class="times"><span>' + f.dep + "</span><span>" + f.arr + "</span></div></div>" +
        '<div class="stub"><span class="lbl">' + f.airline + '</span><span class="no">' + f.no + "</span>" + TAGS.booked + "</div></div>";
    }).join("");
    var stays = (T.stays || []).map(function (s) {
      return '<div class="stay c-' + s.city + '"><div class="lbl">' + s.label + "</div><h3>" + s.name + "</h3>" +
        "<p>" + s.addr + '</p><p class="mono">' + s.tel + "</p>" + (s.map ? mapLink(s.map) : "") + "</div>";
    }).join("");
    return '<section id="overview"><h2 class="sec-title">航班與住宿</h2>' +
      (passes ? '<div class="passes">' + passes + "</div>" : "") +
      '<p class="fine">' + (T.flightNote || "") + "</p>" +
      '<div class="stays">' + stays + "</div></section>";
  }

  function item(it) {
    if (it.move) {
      var line = (T.lines || {})[it.move] || { label: it.move };
      return '<li class="mv l-' + it.move + '"><time>' + it.t + '</time><span class="rail"></span><div class="body"><p>' +
        '<span class="mode">' + line.label + "</span>" + it.desc + "</p></div></li>";
    }
    var cls = it.fixed ? ' class="fixed"' : "";
    var tz = it.tz === "home" ? ' data-tz="home"' : "";
    return "<li" + cls + tz + "><time>" + it.t + '</time><span class="rail"></span><div class="body">' +
      "<h4>" + it.title + tags(it.tags) + "</h4>" +
      (it.desc ? "<p>" + it.desc + "</p>" : "") +
      (it.map ? mapLink(it.map) : "") +
      (it.link ? '<a class="maplink" href="' + it.link.url + '" target="_blank" rel="noopener">' + it.link.label + "</a>" : "") +
      "</div></li>";
  }

  function food(f) {
    if (!f || !f.items || !f.items.length) return "";
    var lis = f.items.map(function (x) {
      return '<li><div class="n"><span class="when">' + x.when + "</span><b>" + x.name + '</b><span class="what">' + (x.what || "") + "</span></div>" +
        (x.desc ? "<p>" + x.desc + "</p>" : "") +
        (x.hrs ? '<p class="hrs">' + x.hrs + "</p>" : "") +
        (x.alert ? '<p class="alert">' + x.alert + "</p>" : "") +
        (x.map ? mapLink(x.map) : "") + "</li>";
    }).join("");
    return '<div class="food"><h3>吃什麼</h3><ul>' + lis + "</ul>" + (f.fine ? '<p class="fine">' + f.fine + "</p>" : "") + "</div>";
  }

  function day(d, i) {
    var prev = i === 0 ? ["overview", "總覽"] : [IDS[i - 1], T.days[i - 1].short];
    var next = i === T.days.length - 1 ? ["info", T.lastNext || "行前資訊"] : [IDS[i + 1], T.days[i + 1].short];
    var notes = (d.notes || []).map(function (n) {
      return '<div class="note' + (n.warn ? " warn" : "") + '"><b>' + n.lead + "</b>" + n.text + "</div>";
    }).join("");
    return '<section id="' + IDS[i] + '" class="day c-' + d.city + '">' +
      '<div class="sign"><div class="kana">' + (d.kana || "") + "</div><h2>" + d.title + "</h2>" +
      '<div class="bar"><a class="prev" href="#' + prev[0] + '">' + prev[1] + '</a><span class="here">第 ' + (i + 1) + " 天　" + md(d.date) + "（" + d.weekday + "）</span>" +
      '<a class="next" href="#' + next[0] + '">' + next[1] + "</a></div></div>" +
      '<div class="stayline">' + (d.stay || "") + "</div>" +
      (d.wear ? '<p class="wear"><span class="k">穿什麼</span><span>' + d.wear + "</span></p>" : "") +
      '<ol class="tl">' + d.items.map(item).join("") + "</ol>" +
      (notes ? '<div class="notes">' + notes + "</div>" : "") +
      food(d.food) + "</section>";
  }

  function info() {
    var checks = (T.checklist || []).map(function (c, i) {
      return '<li><input type="checkbox" id="c' + (i + 1) + '"><label for="c' + (i + 1) + '">' + c + "</label></li>";
    }).join("");
    var cards = (T.info || []).map(function (c) { return '<div class="card"><h3>' + c.title + "</h3>" + c.html + "</div>"; }).join("");
    return '<section id="info"><h2 class="sec-title">行前資訊</h2><div class="info">' +
      (checks ? '<div class="card"><h3>出發前待辦</h3><ul class="check">' + checks + '</ul><p class="fine">勾選只會存在你自己的手機上。</p></div>' : "") +
      cards + "</div></section>";
  }

  document.title = T.title;
  palette();
  root.innerHTML = hero() + nav() + '<main class="wrap">' + overview() + T.days.map(day).join("") + info() + "</main>" +
    '<footer class="wrap">' + (T.footer || "") + "</footer>";

  /* ---------- 分頁切換 ---------- */
  var panels = Array.prototype.slice.call(document.querySelectorAll("main > section"));
  var tabs = Array.prototype.slice.call(document.querySelectorAll("nav.days a"));
  function tabFor(id) { return tabs.filter(function (t) { return t.getAttribute("href") === "#" + id; })[0]; }

  // 每個分頁底部加上一頁、下一頁，滑到底也能直接換天
  panels.forEach(function (panel, i) {
    var pager = document.createElement("div");
    pager.className = "pager";
    [[i - 1, "prev", "← 上一頁"], [i + 1, "next", "下一頁 →"]].forEach(function (p) {
      var target = panels[p[0]];
      if (!target) return;
      var t = tabFor(target.id);
      var a = document.createElement("a");
      a.href = "#" + target.id;
      a.className = p[1];
      a.innerHTML = "<small>" + p[2] + "</small><b></b>";
      a.querySelector("b").textContent = t ? t.textContent : target.id;
      pager.appendChild(a);
    });
    panel.appendChild(pager);
  });

  function show(id, scroll) {
    if (!panels.some(function (p) { return p.id === id; })) id = panels[0].id;
    panels.forEach(function (p) { p.hidden = p.id !== id; });
    tabs.forEach(function (t) {
      if (t.getAttribute("href") === "#" + id) {
        t.setAttribute("aria-current", "page");
        t.scrollIntoView({ block: "nearest", inline: "center" });
      } else {
        t.removeAttribute("aria-current");
      }
    });
    // 換頁後回到內容開頭，但不把封面捲回來
    var hero = document.querySelector("header.hero");
    var navTop = hero.offsetTop + hero.offsetHeight;
    if (scroll && window.scrollY > navTop) window.scrollTo({ top: navTop });
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href").slice(1);
    if (!panels.some(function (p) { return p.id === id; })) return;
    e.preventDefault();
    show(id, true);
    try { history.replaceState(null, "", "#" + id); } catch (err) {}
  });

  // 旅行期間打開時直接顯示當天；其他時候看網址的 #，沒有就顯示總覽
  var now0 = new Date(Date.now() + TZ * 3600e3);
  var today = now0.getUTCFullYear() + "-" + pad(now0.getUTCMonth() + 1) + "-" + pad(now0.getUTCDate());
  var todayTab = document.querySelector('nav.days a[data-date="' + today + '"]');
  if (todayTab) todayTab.classList.add("today");
  show(location.hash.slice(1) || (todayTab ? todayTab.getAttribute("href").slice(1) : "overview"), false);
  window.addEventListener("hashchange", function () { show(location.hash.slice(1), true); });

  // 待辦勾選只存在各自的瀏覽器
  document.querySelectorAll("ul.check input").forEach(function (box) {
    var k = "chk" + KEY + box.id;
    try { box.checked = localStorage.getItem(k) === "1"; } catch (e) {}
    box.addEventListener("change", function () {
      try { localStorage.setItem(k, box.checked ? "1" : "0"); } catch (e) {}
    });
  });

  /* ---------- 現在、下一站 ---------- */
  function toTs(date, h, m, tz) {
    var p = date.split("-");
    return Date.UTC(+p[0], +p[1] - 1, +p[2], +h - (tz === "home" ? HOME_TZ : TZ), +m);
  }
  function label(li) {
    var c = (li.querySelector("h4") || li.querySelector("p")).cloneNode(true);
    c.querySelectorAll(".tag, .mode").forEach(function (x) { x.remove(); });
    return c.textContent.trim();
  }
  function left(ms) {
    var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60);
    return h ? h + " 小時 " + (m % 60) + " 分" : m + " 分鐘";
  }
  function row(k, v) { return '<div class="row"><span class="k">' + k + '</span><span class="v">' + v + "</span></div>"; }

  var days = IDS.map(function (id, i) {
    var sec = document.getElementById(id);
    var items = Array.prototype.slice.call(sec.querySelectorAll("ol.tl > li")).map(function (li) {
      var m = li.querySelector("time").textContent.match(/(\d{1,2}):(\d{2})/);
      return m ? { li: li, t: toTs(T.days[i].date, m[1], m[2], li.dataset.tz) } : null;
    }).filter(Boolean);
    var live = document.createElement("div");
    live.className = "live";
    live.hidden = true;
    sec.querySelector(".stayline").after(live);
    return { items: items, live: live };
  });

  var countdown = document.createElement("p");
  countdown.className = "countdown";
  countdown.hidden = true;
  document.querySelector(".ticket .valid").after(countdown);

  function tick() {
    var now = Date.now();
    var first = days[0].items.length ? days[0].items[0].t : toTs(T.days[0].date, 0, 0);
    countdown.hidden = now >= first;
    if (now < first) countdown.innerHTML = "距離出發還有<b>" + Math.ceil((first - now) / 86400000) + "</b>天";

    days.forEach(function (d) {
      var its = d.items, cur = -1;
      if (!its.length) { d.live.hidden = true; return; }
      its.forEach(function (it, i) { if (it.t <= now) cur = i; });
      // 當天第一項前 3 小時到最後一項後 4 小時才顯示
      var active = now >= its[0].t - 3 * 3600e3 && now <= its[its.length - 1].t + 4 * 3600e3;
      its.forEach(function (it, i) {
        var isNow = active && i === cur;
        it.li.classList.toggle("past", active && i < cur);
        it.li.classList.toggle("now", isNow);
        var tag = it.li.querySelector(".nowtag");
        if (isNow && !tag) {
          tag = document.createElement("span");
          tag.className = "tag nowtag";
          tag.textContent = "現在";
          (it.li.querySelector("h4") || it.li.querySelector("p")).appendChild(tag);
        } else if (!isNow && tag) {
          tag.remove();
        }
      });
      if (!active) { d.live.hidden = true; return; }
      var next = its[cur + 1], html = "";
      if (cur >= 0) html += row("現在", esc(label(its[cur].li)));
      html += next
        ? row("下一站", '<span class="mono">' + next.li.querySelector("time").textContent.trim() + "</span> " + esc(label(next.li)) + ' ・ <span class="cd">還有 ' + left(next.t - now) + "</span>")
        : row("今天", "行程都走完了，辛苦了");
      d.live.innerHTML = html;
      d.live.hidden = false;
    });
  }
  tick();
  setInterval(tick, 30000);

  // 旅程最後一個時間點過了，封面車票就撕掉票根、蓋使用章
  var lastDay = T.days[T.days.length - 1], lastItems = days[days.length - 1].items;
  var endTs = T.ticket.end ? Date.parse(T.ticket.end) : (lastItems.length ? lastItems[lastItems.length - 1].t : toTs(lastDay.date, 23, 59));
  if (window.tearTicket && Date.now() > endTs) {
    window.tearTicket(document.querySelector("header.hero .ticket"), { seed: T.ticket.name, date: lastDay.date.replace(/-/g, ".") });
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });

  /* ---------- 天氣預報（Open-Meteo，免金鑰） ---------- */
  var LOC = T.weather || {};
  var KEYS = Object.keys(LOC);
  if (!KEYS.length) return;
  var CACHE = "wx" + KEY;
  var tzName = encodeURIComponent(T.weatherTimezone || "Asia/Tokyo");

  function wmo(c) {
    if (c === 0) return "晴";
    if (c === 1) return "大致晴";
    if (c === 2) return "晴時多雲";
    if (c === 3) return "陰";
    if (c === 45 || c === 48) return "霧";
    if (c >= 51 && c <= 57) return "毛毛雨";
    if (c === 61 || c === 80) return "小雨";
    if (c === 63 || c === 81) return "雨";
    if (c === 65 || c === 82) return "大雨";
    if (c === 66 || c === 67) return "凍雨";
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "雪";
    if (c >= 95) return "雷雨";
    return "—";
  }
  function stamp(ms) {
    var d = new Date(ms);
    return (d.getMonth() + 1) + "/" + d.getDate() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function render(data, at) {
    var by = {};
    KEYS.forEach(function (k, i) {
      var dl = data[i] && data[i].daily;
      by[k] = {};
      if (!dl) return;
      dl.time.forEach(function (dd, j) {
        by[k][dd] = { c: dl.weather_code[j], hi: dl.temperature_2m_max[j], lo: dl.temperature_2m_min[j], p: dl.precipitation_probability_max[j], h: [] };
      });
      var hr = data[i].hourly;
      if (!hr) return;
      hr.time.forEach(function (ts, j) {
        var d = by[k][ts.slice(0, 10)], h = +ts.slice(11, 13);
        if (d && h >= 6) d.h.push({ h: h, p: hr.precipitation_probability[j], t: hr.temperature_2m[j] });
      });
    });

    // 早上 6 點到晚上 11 點，每小時一欄
    function hourly(k, date) {
      var w = by[k] && by[k][date];
      if (!w || !w.h.length) return "";
      var cols = w.h.map(function (x) {
        var p = x.p == null ? null : x.p;
        return '<div class="hc' + (p != null && p >= 50 ? " wet" : "") + '"><span class="hp">' + (p == null ? "—" : p + "%") +
          '</span><span class="hb"><i style="height:' + (p || 0) + '%"></i></span><span class="ht">' +
          (x.t == null ? "—" : Math.round(x.t) + "°") + '</span><span class="hh">' + x.h + "</span></div>";
      }).join("");
      return '<div class="hloc"><div class="hname"><b>' + LOC[k].name + "</b> 每小時降雨機率、氣溫</div>" +
        '<div class="hscroll"><div class="hgrid">' + cols + "</div></div></div>";
    }

    var cells = "";
    T.days.forEach(function (dd, i) {
      var id = IDS[i], date = dd.date, sec = document.getElementById(id), wet = false;
      var locs = (dd.weather || []).filter(function (k) { return LOC[k]; });
      var box = sec.querySelector(".wx");
      if (!box) {
        box = document.createElement("div");
        box.className = "wx";
        sec.querySelector(".live").after(box);
      }
      var parts = locs.map(function (k) {
        var w = by[k][date];
        if (!w) return "";
        var isWet = w.p != null && w.p >= 50;
        wet = wet || isWet;
        return '<span class="w' + (isWet ? " wet" : "") + '"><b>' + LOC[k].name + "</b><span>" + wmo(w.c) + '</span><span class="t">' +
          Math.round(w.hi) + "° / " + Math.round(w.lo) + "°</span>" + (w.p != null ? '<span class="rain">降雨 ' + w.p + "%</span>" : "") + "</span>";
      }).join("");
      if (!parts) { box.hidden = true; return; }
      var tip = wet ? "。降雨機率高，記得帶傘" + (dd.rainTip ? "，" + dd.rainTip : "") : "";
      var hours = locs.map(function (k) { return hourly(k, date); }).join("");
      var open = box.dataset.open === "1";
      var official = [];
      locs.forEach(function (k) {
        var o = LOC[k].official;
        if (!o) return;
        var link = '<a href="' + o.url + '" target="_blank" rel="noopener">' + o.label + "</a>";
        if (official.indexOf(link) < 0) official.push(link);
      });
      box.innerHTML = parts +
        (hours ? '<button type="button" class="wxmore" aria-expanded="' + open + '">每小時降雨機率</button>' : "") +
        '<span class="src">天氣預報：Open-Meteo，更新於 ' + stamp(at) + tip + "</span>" +
        '<div class="hourly"' + (open && hours ? "" : " hidden") + ">" + hours +
        (official.length ? '<p class="hsrc">官方預報：' + (T.officialLabel || "") + " " + official.join("、") + "</p>" : "") + "</div>";
      box.hidden = false;

      var main = locs[0] && by[locs[0]][date];
      if (main) {
        cells += '<a href="#' + id + '" data-wx="' + id + '" class="c-' + dd.city + '"><span class="d">D' + (i + 1) + " " + md(date) +
          '</span><span class="c">' + wmo(main.c) + '</span><span class="t">' + Math.round(main.hi) + "°/" + Math.round(main.lo) + "°</span>" +
          (main.p != null ? '<span class="r">降雨 ' + main.p + "%</span>" : "") + "</a>";
      }
    });

    var strip = document.querySelector(".wxstrip");
    if (!cells) { if (strip) strip.hidden = true; return; }
    if (!strip) {
      strip = document.createElement("div");
      strip.className = "wxstrip";
      document.querySelector("#overview .fine").after(strip);
    }
    strip.innerHTML = "<h3>天氣預報</h3><div class=\"wxgrid\">" + cells + '</div><p class="fine">每天的主要城市。點一下看當天每小時的降雨機率。更新於 ' + stamp(at) + "</p>";
    strip.hidden = false;
  }

  function setOpen(box, open) {
    box.dataset.open = open ? "1" : "";
    var btn = box.querySelector(".wxmore"), panel = box.querySelector(".hourly");
    if (btn) btn.setAttribute("aria-expanded", open);
    if (panel) panel.hidden = !open;
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".wxmore");
    if (btn) {
      var box = btn.closest(".wx");
      setOpen(box, box.dataset.open !== "1");
      return;
    }
    // 總覽的天氣格：切到那一天後直接展開每小時預報
    var cell = e.target.closest && e.target.closest("a[data-wx]");
    if (cell) {
      var target = document.querySelector("#" + cell.dataset.wx + " .wx");
      if (!target) return;
      setOpen(target, true);
      setTimeout(function () { target.scrollIntoView({ block: "start" }); window.scrollBy(0, -70); }, 0);
    }
  });

  try {
    var cached = JSON.parse(localStorage.getItem(CACHE) || "null");
    if (cached && cached.data) render(cached.data, cached.t);
  } catch (e) {}

  var last = T.days[T.days.length - 1].date;
  if (Date.now() < toTs(last, 23, 59)) {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + KEYS.map(function (k) { return LOC[k].lat; }).join(",") +
      "&longitude=" + KEYS.map(function (k) { return LOC[k].lon; }).join(",") +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
      "&hourly=temperature_2m,precipitation_probability&timezone=" + tzName + "&forecast_days=16";
    fetch(url).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (json) {
      var data = Array.isArray(json) ? json : [json];
      var t = Date.now();
      render(data, t);
      try { localStorage.setItem(CACHE, JSON.stringify({ t: t, data: data })); } catch (e) {}
    }).catch(function () {});
  }
})();
