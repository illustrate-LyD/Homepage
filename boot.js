/* Runs synchronously in <head> so the right time-of-day wallpaper is painted first. */
(function () {
  "use strict";
  var SLOTS = ["dawn", "day", "dusk", "night"];
  var root = document.documentElement;
  function beijingHour(d) {
    return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", hourCycle: "h23" }).format(d));
  }
  function slotFromBeijing(d) {
    var h = beijingHour(d);
    if (h >= 5 && h < 9) return "dawn";
    if (h >= 9 && h < 17) return "day";
    if (h >= 17 && h < 20) return "dusk";
    return "night";
  }
  var q = new URLSearchParams(location.search);
  var forced = q.get("slot");
  var wp = null;
  try { wp = JSON.parse(localStorage.getItem("home_wallpaper_v2") || "null"); } catch (e) { wp = null; }
  var slot;
  if (SLOTS.indexOf(forced) >= 0) slot = forced;
  else if (wp && wp.auto === false && SLOTS.indexOf(wp.slot) >= 0) slot = wp.slot;
  else slot = slotFromBeijing(new Date());
  root.setAttribute("data-slot", slot);
  if (wp && wp.look === "minimal") root.setAttribute("data-look", "minimal");
  if (wp && typeof wp.custom === "string" && /^(data:image\/(png|jpeg|webp|gif);base64,|https:\/\/)/i.test(wp.custom) && wp.custom.indexOf('"') < 0 && wp.custom.indexOf(")") < 0) {
    root.style.setProperty("--custom-wall", 'url("' + wp.custom + '")');
    root.setAttribute("data-custom", "1");
  }
})();
