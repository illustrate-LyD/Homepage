"use strict";
/* Dong 个人主页 v4 — GitHub Pages + Chrome/Edge MV3 new-tab. No inline scripts, no eval. */

/* ---------- tiny DOM helpers (never inject HTML strings) ---------- */
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = String(text);
  return n;
}
function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
const SVG_NS = "http://www.w3.org/2000/svg";
function svgIcon(markup) {
  // markup is always a static constant defined in this file, never user data.
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== "svg") return el("span");
  return document.importNode(root, true);
}
function setIcon(host, markup) { clear(host); host.appendChild(svgIcon(markup)); }

/* ---------- security: URL validation ---------- */
function sanitizeUrl(value) {
  if (typeof value !== "string") return null;
  let raw = value.trim();
  if (!raw || raw.length > 2048) return null;
  if (/[\u0000-\u001f\u007f\s]/.test(raw)) return null;
  if (/^\/\//.test(raw)) raw = "https:" + raw;
  else if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) raw = "https://" + raw;
  let u;
  try { u = new URL(raw); } catch (e) { return null; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (!u.hostname) return null;
  return u.href;
}
function isHttpUrl(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim()) && sanitizeUrl(value) !== null;
}
function openSafe(url) {
  const safe = sanitizeUrl(url);
  if (!safe) { toast("链接无效或协议不被允许，已拦截", true); return false; }
  const w = window.open(safe, "_blank", "noopener,noreferrer");
  if (w) { try { w.opener = null; } catch (e) {} }
  return true;
}

/* ---------- static data ---------- */
const ICONS = {
  google: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M20.4 12.2c0-.7-.06-1.2-.18-1.76H12v3.32h4.84c-.1.78-.62 1.96-1.78 2.75l2.76 2.12c1.64-1.51 2.58-3.74 2.58-6.43Z" fill="currentColor"/><path d="M12 20.6c2.34 0 4.3-.77 5.74-2.1l-2.74-2.12c-.73.5-1.72.86-3 .86-2.29 0-4.23-1.5-4.92-3.58l-2.81 2.17C5.7 18.5 8.62 20.6 12 20.6Z" fill="currentColor" opacity=".75"/><path d="M7.08 13.66A5.2 5.2 0 0 1 6.8 12c0-.58.1-1.14.27-1.66L4.25 8.2A8.6 8.6 0 0 0 3.4 12c0 1.38.33 2.68.91 3.83l2.77-2.17Z" fill="currentColor" opacity=".55"/><path d="M12 6.76c1.63 0 2.73.7 3.36 1.29l2.45-2.39C16.29 4.28 14.34 3.4 12 3.4 8.62 3.4 5.7 5.5 4.25 8.17l2.8 2.17C7.76 8.26 9.71 6.76 12 6.76Z" fill="currentColor" opacity=".88"/></svg>',
  bing: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M7 4.2 11.2 5.7v10.1l4.1-2.3-2-1-.9-2.3 5.1 1.8v3.5L11.2 20 7 17.7V4.2Z" fill="currentColor"/></svg>',
  baidu: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><ellipse cx="7.2" cy="8.2" rx="1.7" ry="2.3" fill="currentColor"/><ellipse cx="11.2" cy="6.6" rx="1.6" ry="2.2" fill="currentColor"/><ellipse cx="15.4" cy="7.4" rx="1.6" ry="2.2" fill="currentColor"/><ellipse cx="18.2" cy="10.4" rx="1.5" ry="2" fill="currentColor"/><path d="M8.2 13.2c1.2-1.6 6.2-1.8 7.6.2 1.2 1.7.4 4.4-2.2 5.2-2.8.8-6.4-.4-6.8-2.6-.2-1.1.4-2 1.4-2.8Z" fill="currentColor"/></svg>',
  github: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6a9.4 9.4 0 0 0-3 18.3c.47.08.64-.2.64-.45v-1.7c-2.6.57-3.16-1.1-3.16-1.1-.42-1.08-1.04-1.37-1.04-1.37-.85-.58.06-.57.06-.57.94.07 1.44.97 1.44.97.84 1.43 2.2 1.02 2.73.78.08-.6.33-1.02.6-1.25-2.08-.24-4.26-1.04-4.26-4.62 0-1.02.36-1.86.96-2.51-.1-.24-.42-1.2.09-2.5 0 0 .79-.25 2.58.96a8.9 8.9 0 0 1 4.7 0c1.79-1.21 2.57-.96 2.57-.96.52 1.3.2 2.26.1 2.5.6.65.96 1.49.96 2.51 0 3.59-2.19 4.38-4.28 4.61.34.29.64.86.64 1.74v2.58c0 .25.17.54.65.45A9.4 9.4 0 0 0 12 2.6Z"/></svg>',
  zhihu: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M5 6.2h6.2M8.1 6.2c0 5.2-.4 8.4-3.3 11.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M5.4 11.2h5.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M13.2 6.4h6.1v11.2h-6.1V6.4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m14.6 17.6 1.6 2.2 1.7-2.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bili: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><rect x="3.6" y="7.2" width="16.8" height="11.4" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="m8 4.4 2.3 2.6M16 4.4 13.7 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M9.2 11.4v3.2M14.8 11.4v3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  x: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4.2 4h4.1l4 5.5L16.8 4H20l-6.2 7.2L20.2 20h-4.1l-4.4-6-4.8 6H3.6l6.7-7.8L4.2 4Zm2.3 1.5 9.4 13h1.6L8.1 5.5H6.5Z"/></svg>',
  gemini: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.4c.4 3.8 2.8 6.2 6.6 6.6-3.8.4-6.2 2.8-6.6 6.6-.4-3.8-2.8-6.2-6.6-6.6 3.8-.4 6.2-2.8 6.6-6.6Z"/></svg>',
  doubao: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M6.2 8.2c0-2 1.8-3.4 5.8-3.4s5.8 1.4 5.8 3.4v4.2c0 2.4-2.2 4.2-5.8 4.2-1.2 0-2.2-.2-3.1-.5L6.2 18v-3.2c0-.4.1-.8.2-1.1-.1-.4-.2-.8-.2-1.3V8.2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="10.6" r="1" fill="currentColor"/><circle cx="14" cy="10.6" r="1" fill="currentColor"/></svg>',
  chatgpt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M12 4.2c1.7 0 3.1 1.1 3.6 2.6 1.6.2 2.9 1.5 3.1 3.1 1.2.9 1.7 2.5 1.2 3.9-.4 1.5-1.7 2.5-3.2 2.7-.7 1.4-2.1 2.3-3.7 2.3s-3-1-3.6-2.4c-1.6-.2-2.9-1.4-3.2-3-.5-1.4 0-3 1.2-3.9.2-1.7 1.5-3 3.1-3.2C10.9 5.3 11.3 4.2 12 4.2Z" stroke="currentColor" stroke-width="1.5"/><path d="M12 8.1v7.8M8.7 10.1l6.6 3.8M15.3 10.1 8.7 13.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  grok: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M16.8 8.2A5.7 5.7 0 1 0 17.2 14.2H12.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const CHECK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.4 9.6 17 19 7.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PENCIL = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.8 16.8 15.6 6a1.8 1.8 0 0 1 2.5 2.5L7.3 19.3 4 20l.8-3.2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';

const TARGETS = [
  { id: "google", name: "Google", kind: "search", key: "1", url: "https://www.google.com/search?q=" },
  { id: "bing", name: "必应", kind: "search", key: "2", url: "https://www.bing.com/search?q=" },
  { id: "baidu", name: "百度", kind: "search", key: "3", url: "https://www.baidu.com/s?wd=" },
  { id: "github", name: "GitHub", kind: "search", key: "4", url: "https://github.com/search?q=" },
  { id: "zhihu", name: "知乎", kind: "search", key: "5", url: "https://www.zhihu.com/search?type=content&q=" },
  { id: "bili", name: "B站", kind: "search", key: "6", url: "https://search.bilibili.com/all?keyword=" },
  { id: "x", name: "X", kind: "search", key: "7", url: "https://x.com/search?q=" },
  { id: "gemini", name: "Gemini", kind: "ai", key: "8", url: "https://gemini.google.com/app", prefill: false },
  { id: "doubao", name: "豆包", kind: "ai", key: "9", url: "https://www.doubao.com/chat/", prefill: false },
  { id: "chatgpt", name: "ChatGPT", kind: "ai", key: "", url: "https://chatgpt.com/?q=", prefill: true },
  { id: "grok", name: "Grok", kind: "ai", key: "", url: "https://grok.com/?q=", prefill: true }
];

const LOGO_FILE = {
  hotboard: "hotboard", bili: "bilibili", youtube: "youtube", github: "github",
  gmail: "gmail", mail163: "mail163", qqmail: "qqmail", outlook: "outlook",
  notion: "notion", yuque: "yuque", feishu: "feishu",
  taobao: "taobao", jd: "jd", vip: "vip", douyin: "douyin",
  cls: "cls", wallstreet: "wallstreet", caixin: "caixin", latepost: "latepost", jin10: "jin10",
  reuters: "reuters", bloomberg: "bloomberg", ft: "ft", bbc: "bbc",
  migu: "migu", iqiyi: "iqiyi", tencent: "tencent", mango: "mango", youku: "youku", mdd: "mdd",
  netflix: "netflix", disney: "disney", twitch: "twitch"
};

const DEFAULT_GROUPS = [
  { id: "common", name: "常用", span: "compact", items: [
    { icon: "hotboard", name: "晨间财经热榜", url: "https://illustrate-lyd.github.io/morning-finance-hotboard/" },
    { icon: "bili", name: "哔哩哔哩", url: "https://www.bilibili.com/" },
    { icon: "youtube", name: "YouTube", url: "https://www.youtube.com/" },
    { icon: "github", name: "GitHub", url: "https://github.com/" }
  ]},
  { id: "mail", name: "邮箱", span: "compact", items: [
    { icon: "gmail", name: "Gmail", url: "https://mail.google.com/" },
    { icon: "mail163", name: "163 邮箱", url: "https://mail.163.com/" },
    { icon: "qqmail", name: "QQ 邮箱", url: "https://mail.qq.com/" },
    { icon: "outlook", name: "Outlook", url: "https://outlook.live.com/" }
  ]},
  { id: "notes", name: "笔记", span: "compact", items: [
    { icon: "notion", name: "Notion", url: "https://www.notion.so/" },
    { icon: "yuque", name: "语雀", url: "https://www.yuque.com/" },
    { icon: "feishu", name: "飞书", url: "https://www.feishu.cn/" }
  ]},
  { id: "shop", name: "购物", span: "compact", items: [
    { icon: "taobao", name: "淘宝", url: "https://www.taobao.com/" },
    { icon: "jd", name: "京东", url: "https://www.jd.com/" },
    { icon: "vip", name: "唯品会", url: "https://www.vip.com/" },
    { icon: "douyin", name: "抖音电商", url: "https://www.douyin.com/" }
  ]},
  { id: "news", name: "资讯", span: "half", regions: [
    { region: "cn", label: "大陆", items: [
      { icon: "cls", name: "财联社", url: "https://www.cls.cn/" },
      { icon: "wallstreet", name: "华尔街见闻", url: "https://wallstreetcn.com/" },
      { icon: "caixin", name: "财新", url: "https://www.caixin.com/" },
      { icon: "latepost", name: "晚点", url: "https://www.latepost.com/" },
      { icon: "jin10", name: "金十数据", url: "https://www.jin10.com/" }
    ]},
    { region: "intl", label: "海外", items: [
      { icon: "reuters", name: "Reuters", url: "https://www.reuters.com/" },
      { icon: "bloomberg", name: "Bloomberg", url: "https://www.bloomberg.com/" },
      { icon: "ft", name: "FT", url: "https://www.ft.com/" },
      { icon: "bbc", name: "BBC", url: "https://www.bbc.com/" }
    ]}
  ]},
  { id: "media", name: "影音", span: "half", regions: [
    { region: "cn", label: "大陆", items: [
      { icon: "migu", name: "咪咕视频", url: "https://www.miguvideo.com/" },
      { icon: "iqiyi", name: "爱奇艺", url: "https://www.iqiyi.com/" },
      { icon: "tencent", name: "腾讯视频", url: "https://v.qq.com/" },
      { icon: "mango", name: "芒果TV", url: "https://www.mgtv.com/" },
      { icon: "youku", name: "优酷", url: "https://www.youku.com/" },
      { icon: "mdd", name: "埋堆堆", url: "https://www.mddcloud.com.cn/" }
    ]},
    { region: "intl", label: "海外", items: [
      { icon: "netflix", name: "Netflix", url: "https://www.netflix.com/" },
      { icon: "disney", name: "Disney+", url: "https://www.disneyplus.com/" },
      { icon: "twitch", name: "Twitch", url: "https://www.twitch.tv/" }
    ]}
  ]}
];
const GROUP_IDS = DEFAULT_GROUPS.map(g => g.id);

const CITIES = [
  ["纽约", "America/New_York"],
  ["伦敦", "Europe/London"],
  ["东京", "Asia/Tokyo"],
  ["新加坡", "Asia/Singapore"],
  ["香港", "Asia/Hong_Kong"],
  ["法兰克福", "Europe/Berlin"],
  ["悉尼", "Australia/Sydney"],
  ["洛杉矶", "America/Los_Angeles"],
  ["芝加哥", "America/Chicago"],
  ["苏黎世", "Europe/Zurich"]
];
const SLOTS = ["dawn", "day", "dusk", "night"];
const KEYS = { links: "home_links_v4", clocks: "home_clocks_v2", wallpaper: "home_wallpaper_v2", target: "home_target_v2" };
const MAX_NAME = 24;
const MAX_ITEMS = 12;

function clone(v) { return JSON.parse(JSON.stringify(v)); }
function $(id) { return document.getElementById(id); }

/* ---------- storage ---------- */
function readJSON(key) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { toast("本机存储空间不足，未能保存", true); return false; }
}

/* ---------- validation of stored / imported links ---------- */
function normItem(raw) {
  let icon, name, url;
  if (Array.isArray(raw)) { icon = raw[0]; name = raw[1]; url = raw[2]; }
  else if (raw && typeof raw === "object") { icon = raw.icon; name = raw.name; url = raw.url; }
  else return null;
  if (typeof name !== "string") return null;
  name = name.trim().slice(0, MAX_NAME);
  if (!name) return null;
  const safe = sanitizeUrl(url);
  if (!safe) return null;
  // Stored / imported links must be explicit http(s) URLs.
  if (!isHttpUrl(url)) return null;
  icon = typeof icon === "string" && Object.prototype.hasOwnProperty.call(LOGO_FILE, icon) ? icon : "";
  return { icon: icon, name: name, url: safe };
}
function normList(list) {
  if (!Array.isArray(list)) return null;
  const out = [];
  for (const raw of list) {
    const it = normItem(raw);
    if (!it) return null;
    out.push(it);
  }
  if (out.length > 40) return null;
  return out;
}
/* Accepts the v4 array of 6 groups (object or preview tuple form). Returns clean groups or null. */
function validateGroups(data) {
  if (data && !Array.isArray(data) && typeof data === "object") {
    if (Array.isArray(data.groups)) data = data.groups;
    else if (Array.isArray(data.links)) data = data.links;
  }
  if (!Array.isArray(data) || data.length !== 6) return null;
  const out = [];
  for (let i = 0; i < 6; i++) {
    const g = data[i];
    const def = DEFAULT_GROUPS[i];
    if (!g || typeof g !== "object" || g.id !== def.id) return null;
    const base = { id: def.id, name: def.name, span: def.span };
    if (def.regions) {
      if (!Array.isArray(g.regions)) return null;
      base.regions = [];
      for (const d of def.regions) {
        const r = g.regions.find(x => x && x.region === d.region);
        if (!r) return null;
        const items = normList(r.items);
        if (!items) return null;
        base.regions.push({ region: d.region, label: d.label, items: items });
      }
    } else {
      const items = normList(g.items);
      if (!items) return null;
      base.items = items;
    }
    out.push(base);
  }
  return out;
}

let GROUPS = clone(DEFAULT_GROUPS);
function loadLinks() {
  const data = readJSON(KEYS.links);
  if (!data) return;
  const clean = validateGroups(data);
  if (clean) GROUPS = clean;
}

/* ---------- state ---------- */
const params = new URLSearchParams(location.search);
const state = {
  target: 0,
  lastSearch: 0,
  lastAi: 7,
  sug: -1,
  slot: document.documentElement.getAttribute("data-slot") || "night",
  pinned: SLOTS.indexOf(params.get("slot")) >= 0,
  auto: SLOTS.indexOf(params.get("slot")) < 0,
  look: "glass",
  custom: "",
  clocks: [
    { city: "纽约", zone: "America/New_York", on: true },
    { city: "伦敦", zone: "Europe/London", on: true }
  ]
};

function loadSettings() {
  const c = readJSON(KEYS.clocks);
  if (Array.isArray(c) && c.length === 2) {
    c.forEach((x, i) => {
      const hit = x && CITIES.find(k => k[1] === x.zone);
      if (hit) { state.clocks[i].zone = hit[1]; state.clocks[i].city = hit[0]; }
      if (x && typeof x.on === "boolean") state.clocks[i].on = x.on;
    });
  }
  const w = readJSON(KEYS.wallpaper);
  if (w && typeof w === "object") {
    if (!state.pinned) {
      if (typeof w.auto === "boolean") state.auto = w.auto;
      if (!state.auto && SLOTS.indexOf(w.slot) >= 0) state.slot = w.slot;
    }
    if (w.look === "minimal" || w.look === "glass") state.look = w.look;
    if (typeof w.custom === "string" && validWallpaper(w.custom)) state.custom = w.custom;
  }
  const t = readJSON(KEYS.target);
  if (t && typeof t === "object") {
    const idx = TARGETS.findIndex(x => x.id === t.id);
    if (idx >= 0) state.target = idx;
    const ls = TARGETS.findIndex(x => x.id === t.lastSearch);
    if (ls >= 0 && TARGETS[ls].kind === "search") state.lastSearch = ls;
    const la = TARGETS.findIndex(x => x.id === t.lastAi);
    if (la >= 0 && TARGETS[la].kind === "ai") state.lastAi = la;
  }
}
function saveClocks() { writeJSON(KEYS.clocks, state.clocks); }
function saveWallpaper() { writeJSON(KEYS.wallpaper, { auto: state.auto, slot: state.slot, look: state.look, custom: state.custom }); }
function saveTarget() { writeJSON(KEYS.target, { id: TARGETS[state.target].id, lastSearch: TARGETS[state.lastSearch].id, lastAi: TARGETS[state.lastAi].id }); }
function saveLinks() { writeJSON(KEYS.links, GROUPS); }

/* ---------- toast & confirm ---------- */
let toastTimer = null;
function toast(msg, bad) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.toggle("bad", !!bad);
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}
let confirmCb = null;
function askConfirm(text, cb) {
  $("confirmText").textContent = text;
  confirmCb = cb;
  $("confirm").classList.add("open");
  $("confirmYes").focus();
}
function closeConfirm() { $("confirm").classList.remove("open"); confirmCb = null; }

/* ---------- clock ---------- */
function parts(date, zone) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short"
  });
  const o = {};
  fmt.formatToParts(date).forEach(p => { o[p.type] = p.value; });
  return o;
}
function dayDiff(a, b) {
  const da = Date.UTC(+a.year, +a.month - 1, +a.day);
  const db = Date.UTC(+b.year, +b.month - 1, +b.day);
  return Math.round((da - db) / 86400000);
}
function slotFromBeijing(date) {
  const h = Number(parts(date, "Asia/Shanghai").hour);
  if (h >= 5 && h < 9) return "dawn";
  if (h >= 9 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}
function applySlot() {
  const root = document.documentElement;
  root.setAttribute("data-slot", state.slot);
  root.setAttribute("data-look", state.look);
  if (state.custom) {
    root.style.setProperty("--custom-wall", 'url("' + state.custom + '")');
    root.setAttribute("data-custom", "1");
  } else {
    root.style.removeProperty("--custom-wall");
    root.removeAttribute("data-custom");
  }
  document.querySelectorAll(".slot").forEach(b => b.setAttribute("aria-pressed", !state.custom && b.dataset.slot === state.slot ? "true" : "false"));
  $("autoBtn").setAttribute("aria-pressed", state.auto ? "true" : "false");
  $("minimalBtn").setAttribute("aria-pressed", state.look === "minimal" ? "true" : "false");
  const ct = $("customThumb");
  ct.classList.toggle("on", !!state.custom);
  if (state.custom) {
    $("customThumbImg").style.backgroundImage = 'url("' + state.custom + '")';
    $("customThumbLabel").textContent = state.custom.indexOf("data:") === 0 ? "本地上传的壁纸" : "自定义壁纸 URL";
  }
}
function tick() {
  const now = new Date();
  const bj = parts(now, "Asia/Shanghai");
  $("time").textContent = bj.hour + ":" + bj.minute;
  const weeks = { Sun: "周日", Mon: "周一", Tue: "周二", Wed: "周三", Thu: "周四", Fri: "周五", Sat: "周六" };
  $("date").textContent = Number(bj.month) + "月" + Number(bj.day) + "日 · " + (weeks[bj.weekday] || "") + " · 北京";
  const world = $("world");
  const shown = state.clocks.filter(c => c.on);
  world.style.display = shown.length ? "inline-flex" : "none";
  clear(world);
  shown.forEach(c => {
    const p = parts(now, c.zone);
    const d = dayDiff(p, bj);
    const rel = d < 0 ? "昨日" : d > 0 ? "次日" : "";
    const span = el("span", "city");
    span.appendChild(el("span", "name", c.city));
    span.appendChild(el("span", "hm", p.hour + ":" + p.minute));
    if (rel) span.appendChild(el("span", "rel", rel));
    world.appendChild(span);
  });
  if (state.auto && !state.pinned) {
    const next = slotFromBeijing(now);
    if (next !== state.slot) { state.slot = next; applySlot(); }
  }
}

/* ---------- search engines ---------- */
function current() { return TARGETS[state.target]; }
function placeholderFor(t) {
  return t.kind === "ai" ? "向 " + t.name + " 提问…" : "在 " + t.name + " 中搜索，或输入网址";
}
function renderEngine() {
  const t = current();
  $("engineName").textContent = t.name;
  setIcon($("engineMark"), ICONS[t.id] || "");
  $("focusMarkName").textContent = t.name;
  setIcon($("focusMarkIcon"), ICONS[t.id] || "");
  $("q").placeholder = placeholderFor(t);
  $("engineBtn").setAttribute("aria-label", (t.kind === "ai" ? "当前 AI 问话 " : "当前搜索 ") + t.name + "，点击切换");

  const menu = $("engineMenu");
  clear(menu);
  [["search", "传统搜索"], ["ai", "AI 问话"]].forEach(([kind, title]) => {
    const col = el("div", "menu-col");
    col.appendChild(el("h4", "", title));
    TARGETS.forEach((en, i) => {
      if (en.kind !== kind) return;
      const b = el("button", "opt" + (i === state.target ? " on" : ""));
      b.type = "button";
      b.dataset.target = String(i);
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", i === state.target ? "true" : "false");
      const m = el("span", "mark");
      m.appendChild(svgIcon(ICONS[en.id] || ""));
      b.appendChild(m);
      b.appendChild(document.createTextNode(en.name));
      if (en.key) b.appendChild(el("kbd", "", "Alt+" + en.key));
      col.appendChild(b);
    });
    menu.appendChild(col);
  });

  const quick = $("quick");
  clear(quick);
  quick.appendChild(el("span", "cap", "搜索"));
  TARGETS.forEach((en, i) => {
    if (en.kind !== "search") return;
    const b = el("button", "", en.name);
    b.type = "button";
    b.dataset.target = String(i);
    b.setAttribute("aria-pressed", i === state.target ? "true" : "false");
    quick.appendChild(b);
  });
  const sep = el("span", "sep");
  sep.setAttribute("aria-hidden", "true");
  quick.appendChild(sep);
  quick.appendChild(el("span", "cap", "AI 问话"));
  TARGETS.forEach((en, i) => {
    if (en.kind !== "ai") return;
    const b = el("button", "", en.name);
    b.type = "button";
    b.dataset.target = String(i);
    b.setAttribute("aria-pressed", i === state.target ? "true" : "false");
    quick.appendChild(b);
  });
}
function setTarget(i) {
  const t = TARGETS[i];
  if (!t) return;
  if (current().kind === "search") state.lastSearch = state.target;
  if (current().kind === "ai") state.lastAi = state.target;
  state.target = i;
  if (t.kind === "search") state.lastSearch = i;
  if (t.kind === "ai") state.lastAi = i;
  renderEngine();
  saveTarget();
}

/* ---------- clipboard ---------- */
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fall through */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

function looksLikeUrl(q) {
  if (/^https?:\/\//i.test(q)) return true;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(q)) return false;
  return /^[^\s/]+\.[^\s]+$/.test(q) && !/^[\d.]+$/.test(q);
}

async function submitSearch() {
  const q = $("q").value.trim();
  if (!q) return;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(q) && !/^https?:\/\//i.test(q)) {
    toast("只允许打开 http:// 或 https:// 链接", true);
    return;
  }
  if (looksLikeUrl(q)) { openSafe(q); return; }
  const t = current();
  if (t.kind === "ai" && t.prefill === false) {
    const ok = await copyText(q);
    openSafe(t.url);
    toast(ok ? "已复制问题到剪贴板，打开后直接粘贴" : "无法写入剪贴板，请手动复制问题", !ok);
    return;
  }
  openSafe(t.url + encodeURIComponent(q));
}

/* ---------- bookmark suggestions ---------- */
function allBookmarks() {
  const out = [];
  GROUPS.forEach(g => {
    const lists = g.regions ? g.regions.map(r => [r.items, r.label]) : [[g.items, ""]];
    lists.forEach(([items, label]) => items.forEach(it => out.push({ icon: it.icon, name: it.name, url: it.url, group: g.name + (label ? " · " + label : "") })));
  });
  return out;
}
function fuzzyScore(hay, needle) {
  const i = hay.indexOf(needle);
  if (i >= 0) return 100 - Math.min(i, 50);
  let j = 0;
  for (let k = 0; k < hay.length && j < needle.length; k++) if (hay[k] === needle[j]) j++;
  return j === needle.length ? 10 : -1;
}
function matchBookmarks(q) {
  const needle = q.toLowerCase();
  return allBookmarks()
    .map(b => ({ b: b, s: Math.max(fuzzyScore(b.name.toLowerCase(), needle), fuzzyScore(b.url.toLowerCase(), needle) - 5, fuzzyScore(b.group.toLowerCase(), needle) - 10) }))
    .filter(x => x.s >= 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 6)
    .map(x => x.b);
}
function logoNode(icon, name) {
  const file = Object.prototype.hasOwnProperty.call(LOGO_FILE, icon) ? LOGO_FILE[icon] : null;
  if (!file) return el("span", "mono", Array.from(name || "?")[0] || "?");
  const img = document.createElement("img");
  img.src = "assets/logos/" + file + ".png";
  img.alt = "";
  img.width = 26;
  img.height = 26;
  img.draggable = false;
  img.decoding = "async";
  return img;
}
function renderSuggest() {
  const q = $("q").value.trim();
  const box = $("suggest");
  clear(box);
  if (!q) { box.classList.remove("open"); state.sug = -1; return; }
  const hits = matchBookmarks(q);
  if (!hits.length) { box.classList.remove("open"); state.sug = -1; return; }
  if (state.sug >= hits.length) state.sug = hits.length - 1;
  hits.forEach((b, i) => {
    const safe = sanitizeUrl(b.url);
    if (!safe) return;
    const row = el("button", "sug-row" + (i === state.sug ? " on" : ""));
    row.type = "button";
    row.dataset.url = safe;
    row.setAttribute("role", "option");
    const m = el("span", "mark");
    m.appendChild(logoNode(b.icon, b.name));
    row.appendChild(m);
    row.appendChild(el("span", "", b.name));
    row.appendChild(el("span", "sug-group", b.group));
    box.appendChild(row);
  });
  box.classList.toggle("open", box.childNodes.length > 0);
}

/* ---------- board ---------- */
let editingId = null;
let dragFrom = null;

function listOf(g, region) {
  if (!g.regions) return g.items;
  const r = g.regions.find(x => x.region === region);
  return r ? r.items : g.regions[0].items;
}

function buildItem(it, gi, region, ii, edit) {
  const safe = sanitizeUrl(it.url);
  const node = el(edit || !safe ? "div" : "a", "item");
  if (!edit && safe) {
    node.href = safe;
    node.target = "_blank";
    node.rel = "noopener noreferrer";
  }
  node.dataset.gi = String(gi);
  node.dataset.region = region || "";
  node.dataset.ii = String(ii);
  if (edit) node.draggable = true;
  const tile = el("span", "tile");
  tile.appendChild(logoNode(it.icon, it.name));
  node.appendChild(tile);
  node.appendChild(el("span", "label", it.name));
  node.title = it.name;
  if (edit) {
    const rm = el("button", "rm", "×");
    rm.type = "button";
    rm.dataset.rm = "1";
    rm.setAttribute("aria-label", "删除 " + it.name);
    node.appendChild(rm);
    const moves = el("span", "moves");
    [["-1", "‹", "左移"], ["1", "›", "右移"]].forEach(([d, txt, lab]) => {
      const b = el("button", "", txt);
      b.type = "button";
      b.dataset.move = d;
      b.setAttribute("aria-label", lab + " " + it.name);
      moves.appendChild(b);
    });
    node.appendChild(moves);
  }
  return node;
}
function buildAdd(gi, region) {
  const b = el("button", "add-tile");
  b.type = "button";
  b.dataset.add = "1";
  b.dataset.gi = String(gi);
  b.dataset.region = region || "";
  b.appendChild(el("span", "tile", "+"));
  b.appendChild(el("span", "label", "添加"));
  return b;
}
function buildRow(items, gi, region, edit, extraCls) {
  const row = el("div", "row" + (extraCls || ""));
  items.forEach((it, ii) => row.appendChild(buildItem(it, gi, region, ii, edit)));
  if (edit) row.appendChild(buildAdd(gi, region));
  return row;
}

function renderBoard() {
  const hover = params.get("hover");
  const board = $("board");
  clear(board);
  GROUPS.forEach((g, gi) => {
    const edit = editingId === g.id;
    const card = el("article", "card " + g.span + (edit ? " editing" : "") + (hover === g.id ? " force-hover" : ""));
    card.dataset.group = g.id;
    card.tabIndex = 0;
    card.appendChild(el("h2", "eyebrow", g.name));
    const actions = el("div", "card-actions");
    const label = edit ? "完成编辑" : "编辑此栏";
    const eb = el("button", "edit-btn");
    eb.type = "button";
    eb.dataset.edit = g.id;
    eb.title = label;
    eb.setAttribute("aria-label", label);
    eb.appendChild(svgIcon(edit ? CHECK : PENCIL));
    actions.appendChild(eb);
    card.appendChild(actions);

    if (g.regions) {
      g.regions.forEach(r => {
        const sub = el("div", "sub");
        sub.appendChild(el("span", "region", r.label));
        const n = r.items.length + (edit ? 1 : 0);
        sub.appendChild(buildRow(r.items, gi, r.region, edit, " n" + Math.max(1, Math.min(n, 6))));
        card.appendChild(sub);
      });
    } else {
      const n = g.items.length + (edit ? 1 : 0);
      const cls = n === 3 ? " n3" : n > 4 ? " n" + Math.min(n, 6) : "";
      card.appendChild(buildRow(g.items, gi, "", edit, cls));
    }

    const pop = el("div", "add-pop");
    pop.dataset.pop = g.id;
    const nameIn = el("input");
    nameIn.placeholder = "名称";
    nameIn.maxLength = MAX_NAME;
    nameIn.setAttribute("aria-label", "名称");
    nameIn.dataset.name = "1";
    const urlIn = el("input");
    urlIn.placeholder = "网址 https://…";
    urlIn.setAttribute("aria-label", "网址");
    urlIn.dataset.url = "1";
    pop.appendChild(nameIn);
    pop.appendChild(urlIn);
    if (g.regions) {
      const sel = el("select");
      sel.dataset.regionPick = "1";
      sel.setAttribute("aria-label", "分区");
      [["cn", "大陆"], ["intl", "海外"]].forEach(([v, t]) => { const o = el("option", "", t); o.value = v; sel.appendChild(o); });
      pop.appendChild(sel);
    }
    pop.appendChild(el("p", "err"));
    const pair = el("div", "pair");
    const cancel = el("button", "", "取消");
    cancel.type = "button";
    cancel.dataset.addCancel = "1";
    const ok = el("button", "", "添加");
    ok.type = "button";
    ok.dataset.addOk = "1";
    pair.appendChild(cancel);
    pair.appendChild(ok);
    pop.appendChild(pair);
    card.appendChild(pop);
    board.appendChild(card);
  });
}

function exitEdit(silent) {
  if (!editingId) return;
  editingId = null;
  saveLinks();
  renderBoard();
  if (!silent) toast("已保存此栏入口");
}
function enterEdit(id) {
  if (editingId && editingId !== id) { saveLinks(); }
  editingId = id;
  renderBoard();
}

function commitAdd(pop) {
  const card = pop.closest(".card");
  const g = GROUPS.find(x => x.id === card.dataset.group);
  const name = pop.querySelector("[data-name]").value.trim();
  const rawUrl = pop.querySelector("[data-url]").value.trim();
  const err = pop.querySelector(".err");
  if (!name) { err.textContent = "请输入名称"; return; }
  if (!rawUrl) { err.textContent = "请输入网址"; return; }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawUrl) && !isHttpUrl(rawUrl)) { err.textContent = "仅支持 http:// 或 https:// 网址"; return; }
  const safe = sanitizeUrl(rawUrl);
  if (!safe) { err.textContent = "网址格式不正确"; return; }
  const pick = pop.querySelector("[data-region-pick]");
  const region = pick ? pick.value : "";
  const list = listOf(g, region);
  if (list.length >= MAX_ITEMS) { err.textContent = "此分区最多 " + MAX_ITEMS + " 个入口"; return; }
  list.push({ icon: "", name: name.slice(0, MAX_NAME), url: safe });
  renderBoard();
  toast("已添加「" + name + "」，点对勾或按 Esc 保存");
}

$("board").addEventListener("click", (ev) => {
  const editBtn = ev.target.closest("[data-edit]");
  if (editBtn) {
    const id = editBtn.getAttribute("data-edit");
    if (editingId === id) exitEdit();
    else enterEdit(id);
    return;
  }
  const rm = ev.target.closest("[data-rm]");
  if (rm) {
    ev.preventDefault();
    const item = rm.closest(".item");
    const g = GROUPS[Number(item.dataset.gi)];
    listOf(g, item.dataset.region).splice(Number(item.dataset.ii), 1);
    renderBoard();
    return;
  }
  const mv = ev.target.closest("[data-move]");
  if (mv) {
    const item = mv.closest(".item");
    const g = GROUPS[Number(item.dataset.gi)];
    const list = listOf(g, item.dataset.region);
    const i = Number(item.dataset.ii);
    const j = i + Number(mv.getAttribute("data-move"));
    if (j < 0 || j >= list.length) return;
    const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    renderBoard();
    return;
  }
  const add = ev.target.closest("[data-add]");
  if (add) {
    const card = add.closest(".card");
    card.querySelectorAll(".add-pop").forEach(p => p.classList.remove("open"));
    const pop = card.querySelector(".add-pop");
    pop.classList.add("open");
    pop.dataset.region = add.dataset.region || "";
    const pick = pop.querySelector("[data-region-pick]");
    if (pick && add.dataset.region) pick.value = add.dataset.region;
    pop.querySelector("[data-name]").value = "";
    pop.querySelector("[data-url]").value = "";
    pop.querySelector(".err").textContent = "";
    pop.querySelector("[data-name]").focus();
    return;
  }
  if (ev.target.closest("[data-add-cancel]")) {
    ev.target.closest(".add-pop").classList.remove("open");
    return;
  }
  if (ev.target.closest("[data-add-ok]")) {
    commitAdd(ev.target.closest(".add-pop"));
    return;
  }
  const link = ev.target.closest("a.item");
  if (link && !sanitizeUrl(link.getAttribute("href"))) ev.preventDefault();
});
$("board").addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" && ev.target.matches(".add-pop input")) {
    ev.preventDefault();
    commitAdd(ev.target.closest(".add-pop"));
  }
});
$("board").addEventListener("dragstart", (ev) => {
  const item = ev.target.closest(".item");
  if (!item || !editingId || ev.target.closest("button")) { if (!editingId) ev.preventDefault(); return; }
  dragFrom = { gi: item.dataset.gi, region: item.dataset.region, ii: Number(item.dataset.ii) };
  item.classList.add("dragging");
  if (ev.dataTransfer) { ev.dataTransfer.effectAllowed = "move"; try { ev.dataTransfer.setData("text/plain", ""); } catch (e) {} }
});
$("board").addEventListener("dragover", (ev) => {
  if (!dragFrom) return;
  const item = ev.target.closest(".item");
  if (item && item.dataset.gi === dragFrom.gi && item.dataset.region === dragFrom.region) {
    ev.preventDefault();
    item.classList.add("drop-target");
  }
});
$("board").addEventListener("dragleave", (ev) => {
  const item = ev.target.closest(".item");
  if (item) item.classList.remove("drop-target");
});
$("board").addEventListener("dragend", () => {
  document.querySelectorAll(".dragging, .drop-target").forEach(n => n.classList.remove("dragging", "drop-target"));
  dragFrom = null;
});
$("board").addEventListener("drop", (ev) => {
  const item = ev.target.closest(".item");
  if (!item || !dragFrom) return;
  ev.preventDefault();
  if (item.dataset.gi !== dragFrom.gi || item.dataset.region !== dragFrom.region) { dragFrom = null; return; }
  const g = GROUPS[Number(dragFrom.gi)];
  const list = listOf(g, dragFrom.region);
  const to = Number(item.dataset.ii);
  const from = dragFrom.ii;
  dragFrom = null;
  if (from === to || from < 0 || from >= list.length) { renderBoard(); return; }
  const moved = list.splice(from, 1)[0];
  list.splice(to, 0, moved);
  renderBoard();
});

/* ---------- wallpaper ---------- */
function validWallpaper(v) {
  if (typeof v !== "string" || v.length > 6 * 1024 * 1024) return false;
  if (/["')\\\s]/.test(v)) return false;
  if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v)) return true;
  return /^https:\/\/[^\s"'()]+$/i.test(v) && sanitizeUrl(v) !== null;
}
function setCustom(v) {
  state.custom = v || "";
  state.look = "glass";
  applySlot();
  saveWallpaper();
}
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode"));
      img.onload = () => {
        const steps = [[2560, 0.84], [2200, 0.78], [1920, 0.72], [1600, 0.66], [1280, 0.6]];
        let out = "";
        for (const [maxW, q] of steps) {
          const scale = Math.min(1, maxW / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", q);
          if (out.length < 3.2 * 1024 * 1024) break;
        }
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/* ---------- settings drawer ---------- */
function fillCities() {
  [$("clk1"), $("clk2")].forEach((s, i) => {
    clear(s);
    CITIES.forEach(([name, zone]) => { const o = el("option", "", name); o.value = zone; s.appendChild(o); });
    s.value = state.clocks[i].zone;
  });
  $("clk1on").setAttribute("aria-pressed", state.clocks[0].on ? "true" : "false");
  $("clk2on").setAttribute("aria-pressed", state.clocks[1].on ? "true" : "false");
}
function setDrawer(open) {
  $("drawer").classList.toggle("open", open);
  $("scrim").classList.toggle("open", open);
  $("drawer").setAttribute("aria-hidden", open ? "false" : "true");
}

/* ---------- backup ---------- */
function exportBackup() {
  const data = {
    app: "dong-personal-homepage",
    version: 4,
    exportedAt: new Date().toISOString(),
    groups: GROUPS,
    clocks: state.clocks,
    wallpaper: { auto: state.auto, slot: state.slot, look: state.look, custom: state.custom },
    target: { id: TARGETS[state.target].id }
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const d = parts(new Date(), "Asia/Shanghai");
  a.href = url;
  a.download = "personal-homepage-backup-" + d.year + d.month + d.day + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("已导出备份 JSON");
}
function importBackupText(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { toast("导入失败：不是有效的 JSON 文件", true); return; }
  if (!data || typeof data !== "object") { toast("导入失败：备份格式不正确", true); return; }
  if (data.version != null && Number(data.version) !== 4) { toast("导入失败：备份版本不是 v4，未做任何更改", true); return; }
  const groups = validateGroups(data.groups ? data : (data.links ? data : data));
  if (!groups) { toast("导入失败：入口需为 v4 的 6 组结构，且网址只能是 http/https，未做任何更改", true); return; }
  const clocks = [];
  if (data.clocks != null) {
    if (!Array.isArray(data.clocks) || data.clocks.length !== 2) { toast("导入失败：副时钟数据不正确", true); return; }
    for (const c of data.clocks) {
      const hit = c && CITIES.find(k => k[1] === c.zone);
      if (!hit) { toast("导入失败：副时钟城市不在可选列表中", true); return; }
      clocks.push({ city: hit[0], zone: hit[1], on: c.on !== false });
    }
  }
  let wp = null;
  if (data.wallpaper != null) {
    const w = data.wallpaper;
    if (typeof w !== "object") { toast("导入失败：壁纸设置不正确", true); return; }
    wp = { auto: w.auto !== false, slot: SLOTS.indexOf(w.slot) >= 0 ? w.slot : state.slot, look: w.look === "minimal" ? "minimal" : "glass", custom: "" };
    if (w.custom) {
      if (!validWallpaper(w.custom)) { toast("导入失败：自定义壁纸不是有效的本地图片或 https 图片地址", true); return; }
      wp.custom = w.custom;
    }
  }
  GROUPS = groups;
  saveLinks();
  if (clocks.length === 2) { state.clocks = clocks; saveClocks(); }
  if (wp) {
    state.auto = wp.auto; state.look = wp.look; state.custom = wp.custom;
    state.pinned = false;
    state.slot = wp.auto ? slotFromBeijing(new Date()) : wp.slot;
    saveWallpaper();
  }
  if (data.target && typeof data.target.id === "string") {
    const idx = TARGETS.findIndex(x => x.id === data.target.id);
    if (idx >= 0) { state.target = idx; saveTarget(); }
  }
  if (editingId) editingId = null;
  fillCities();
  applySlot();
  renderEngine();
  renderBoard();
  tick();
  toast("导入成功，已应用备份");
}

/* ---------- focus mode ---------- */
function enterSearchFocus(focusInput) {
  document.body.classList.add("is-search-focus");
  if (focusInput) $("q").focus();
}
function exitSearchFocus() {
  if (!document.body.classList.contains("is-search-focus")) return;
  document.body.classList.remove("is-search-focus");
  $("q").blur();
  $("engineMenu").classList.remove("open");
  $("engineBtn").setAttribute("aria-expanded", "false");
  $("suggest").classList.remove("open");
}

/* ---------- wiring ---------- */
function wire() {
  $("engineBtn").addEventListener("click", () => {
    const menu = $("engineMenu");
    const open = !menu.classList.contains("open");
    menu.classList.toggle("open", open);
    $("engineBtn").setAttribute("aria-expanded", open ? "true" : "false");
    $("suggest").classList.remove("open");
  });
  $("engineMenu").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-target]");
    if (!btn) return;
    setTarget(Number(btn.dataset.target));
    $("engineMenu").classList.remove("open");
    $("engineBtn").setAttribute("aria-expanded", "false");
    $("q").focus();
  });
  $("quick").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-target]");
    if (!btn) return;
    setTarget(Number(btn.dataset.target));
    $("q").focus();
  });
  $("q").addEventListener("input", () => { state.sug = -1; renderSuggest(); });
  $("suggest").addEventListener("click", (ev) => {
    const row = ev.target.closest("[data-url]");
    if (row) openSafe(row.dataset.url);
  });
  $("search").addEventListener("submit", (ev) => { ev.preventDefault(); submitSearch(); });

  $("q").addEventListener("focus", () => enterSearchFocus(false));
  $("q").addEventListener("pointerdown", () => enterSearchFocus(false));
  document.addEventListener("pointerdown", (ev) => {
    if (!ev.target.closest("#engineMenu") && !ev.target.closest("#engineBtn")) {
      $("engineMenu").classList.remove("open");
      $("engineBtn").setAttribute("aria-expanded", "false");
    }
    if (!document.body.classList.contains("is-search-focus")) return;
    if (ev.target.closest(".search-module")) return;
    if (ev.target.closest(".drawer") || ev.target.closest(".scrim") || ev.target.closest(".confirm") || ev.target.closest(".toast")) return;
    exitSearchFocus();
  });

  $("slotBtn").addEventListener("click", () => {
    const i = SLOTS.indexOf(state.slot);
    state.slot = SLOTS[(i + 1) % SLOTS.length];
    state.pinned = true;
    state.auto = false;
    state.custom = "";
    state.look = "glass";
    applySlot();
    saveWallpaper();
  });
  $("setBtn").addEventListener("click", () => setDrawer(true));
  $("closeSet").addEventListener("click", () => setDrawer(false));
  $("scrim").addEventListener("click", () => setDrawer(false));
  $("slots").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-slot]");
    if (!btn) return;
    state.slot = btn.dataset.slot;
    state.pinned = true;
    state.auto = false;
    state.custom = "";
    state.look = "glass";
    applySlot();
    saveWallpaper();
  });
  $("autoBtn").addEventListener("click", () => {
    state.auto = !state.auto;
    if (state.auto) {
      state.pinned = false;
      state.slot = slotFromBeijing(new Date());
      state.custom = "";
    }
    applySlot();
    saveWallpaper();
  });
  $("minimalBtn").addEventListener("click", () => {
    state.look = state.look === "minimal" ? "glass" : "minimal";
    applySlot();
    saveWallpaper();
  });
  $("wallUrl").addEventListener("change", (ev) => {
    const v = ev.target.value.trim();
    if (!v) return;
    if (!/^https:\/\//i.test(v) || !validWallpaper(v)) { toast("壁纸 URL 需为 https:// 图片地址", true); return; }
    const probe = new Image();
    probe.onload = () => { setCustom(v); toast("已应用自定义壁纸"); };
    probe.onerror = () => toast("无法加载该图片，请检查地址", true);
    probe.referrerPolicy = "no-referrer";
    probe.src = v;
  });
  $("uploadBtn").addEventListener("click", () => $("wallFile").click());
  $("wallFile").addEventListener("change", async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { toast("请选择 PNG / JPG / WebP 图片", true); return; }
    if (file.size > 20 * 1024 * 1024) { toast("图片超过 20MB，请换一张较小的图片", true); return; }
    try {
      const data = await compressImage(file);
      if (!validWallpaper(data)) { toast("图片处理后仍过大，请换一张较小的图片", true); return; }
      const before = state.custom;
      state.custom = data;
      if (!writeJSON(KEYS.wallpaper, { auto: state.auto, slot: state.slot, look: "glass", custom: data })) { state.custom = before; return; }
      state.look = "glass";
      applySlot();
      toast("已应用本地壁纸");
    } catch (e) { toast("无法读取该图片", true); }
  });
  $("customClear").addEventListener("click", () => { setCustom(""); toast("已移除自定义壁纸"); });

  [["clk1", 0], ["clk2", 1]].forEach(([id, i]) => {
    $(id).addEventListener("change", (ev) => {
      const c = CITIES.find(x => x[1] === ev.target.value);
      if (!c) return;
      state.clocks[i].zone = c[1];
      state.clocks[i].city = c[0];
      saveClocks();
      tick();
    });
    $(id + "on").addEventListener("click", () => {
      state.clocks[i].on = !state.clocks[i].on;
      $(id + "on").setAttribute("aria-pressed", state.clocks[i].on ? "true" : "false");
      saveClocks();
      tick();
    });
  });

  $("manageBtn").addEventListener("click", () => {
    setDrawer(false);
    exitSearchFocus();
    enterEdit("common");
    toast("已进入「常用」编辑，也可悬停任意一栏点铅笔图标");
  });
  $("exportBtn").addEventListener("click", exportBackup);
  $("importBtn").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", (ev) => {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast("备份文件过大", true); return; }
    const r = new FileReader();
    r.onload = () => importBackupText(String(r.result));
    r.onerror = () => toast("无法读取备份文件", true);
    r.readAsText(file);
  });
  $("resetBtn").addEventListener("click", () => {
    askConfirm("恢复默认设置？将清除自定义入口、副时钟与壁纸选择。", () => {
      Object.values(KEYS).forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
      location.href = location.pathname;
    });
  });
  $("confirmNo").addEventListener("click", closeConfirm);
  $("confirmYes").addEventListener("click", () => { const cb = confirmCb; closeConfirm(); if (cb) cb(); });

  document.addEventListener("keydown", (ev) => {
    const q = $("q");
    if (ev.key === "Escape") {
      if ($("confirm").classList.contains("open")) { closeConfirm(); return; }
      const openPop = document.querySelector(".add-pop.open");
      if (openPop) { openPop.classList.remove("open"); return; }
      if ($("drawer").classList.contains("open")) { setDrawer(false); return; }
      $("engineMenu").classList.remove("open");
      $("engineBtn").setAttribute("aria-expanded", "false");
      if ($("suggest").classList.contains("open")) { $("suggest").classList.remove("open"); return; }
      if (editingId) { exitEdit(); return; }
      exitSearchFocus();
      return;
    }
    const typing = ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "SELECT" || ev.target.tagName === "TEXTAREA") && ev.target !== q;
    if (ev.key === "/" && document.activeElement !== q && !typing) {
      ev.preventDefault();
      if (editingId) exitEdit(true);
      setDrawer(false);
      enterSearchFocus(true);
    }
    if (ev.altKey && (ev.key === "a" || ev.key === "A")) {
      ev.preventDefault();
      setTarget(current().kind === "search" ? state.lastAi : state.lastSearch);
    }
    const digit = ev.altKey && (/^[1-9]$/.test(ev.key) ? ev.key : (/^Digit[1-9]$/.test(ev.code || "") ? ev.code.slice(5) : ""));
    if (digit) {
      ev.preventDefault();
      const idx = TARGETS.findIndex(t => t.key === digit);
      if (idx >= 0) setTarget(idx);
    }
    if (ev.key === "Tab" && document.activeElement === q && !ev.shiftKey) {
      ev.preventDefault();
      setTarget((state.target + 1) % TARGETS.length);
    }
    const box = $("suggest");
    if (box.classList.contains("open") && document.activeElement === q && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) {
      ev.preventDefault();
      const n = box.querySelectorAll(".sug-row").length;
      if (!n) return;
      state.sug = ev.key === "ArrowDown" ? (state.sug + 1) % n : (state.sug - 1 + n) % n;
      renderSuggest();
    }
    if (ev.key === "Enter" && box.classList.contains("open") && state.sug >= 0 && document.activeElement === q) {
      const row = box.querySelectorAll(".sug-row")[state.sug];
      if (row) { ev.preventDefault(); ev.stopPropagation(); openSafe(row.dataset.url); }
    }
  }, true);
}

/* ---------- init ---------- */
loadLinks();
loadSettings();
wire();
fillCities();
applySlot();
renderEngine();
renderBoard();
tick();
setInterval(tick, 15000);
if (params.get("settings") === "open") setDrawer(true);
if (params.get("focus") === "1") enterSearchFocus(false);
