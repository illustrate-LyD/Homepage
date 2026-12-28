"""Static checks for the personal homepage v4 (GitHub Pages + MV3 new tab)."""
import json
import os
import re
import unittest
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


EXPECTED = {
    "常用": [("晨间财经热榜", "https://illustrate-lyd.github.io/morning-finance-hotboard/", "hotboard")],
    "邮箱": [],
}
SITES = [
    ("常用", "晨间财经热榜", "https://illustrate-lyd.github.io/morning-finance-hotboard/", "hotboard"),
    ("常用", "哔哩哔哩", "https://www.bilibili.com/", "bilibili"),
    ("常用", "YouTube", "https://www.youtube.com/", "youtube"),
    ("常用", "GitHub", "https://github.com/", "github"),
    ("邮箱", "Gmail", "https://mail.google.com/", "gmail"),
    ("邮箱", "163 邮箱", "https://mail.163.com/", "mail163"),
    ("邮箱", "QQ 邮箱", "https://mail.qq.com/", "qqmail"),
    ("邮箱", "Outlook", "https://outlook.live.com/", "outlook"),
    ("笔记", "Notion", "https://www.notion.so/", "notion"),
    ("笔记", "语雀", "https://www.yuque.com/", "yuque"),
    ("笔记", "飞书", "https://www.feishu.cn/", "feishu"),
    ("购物", "淘宝", "https://www.taobao.com/", "taobao"),
    ("购物", "京东", "https://www.jd.com/", "jd"),
    ("购物", "唯品会", "https://www.vip.com/", "vip"),
    ("购物", "抖音电商", "https://www.douyin.com/", "douyin"),
    ("资讯", "财联社", "https://www.cls.cn/", "cls"),
    ("资讯", "华尔街见闻", "https://wallstreetcn.com/", "wallstreet"),
    ("资讯", "财新", "https://www.caixin.com/", "caixin"),
    ("资讯", "晚点", "https://www.latepost.com/", "latepost"),
    ("资讯", "金十数据", "https://www.jin10.com/", "jin10"),
    ("资讯", "Reuters", "https://www.reuters.com/", "reuters"),
    ("资讯", "Bloomberg", "https://www.bloomberg.com/", "bloomberg"),
    ("资讯", "FT", "https://www.ft.com/", "ft"),
    ("资讯", "BBC", "https://www.bbc.com/", "bbc"),
    ("影音", "咪咕视频", "https://www.miguvideo.com/", "migu"),
    ("影音", "爱奇艺", "https://www.iqiyi.com/", "iqiyi"),
    ("影音", "腾讯视频", "https://v.qq.com/", "tencent"),
    ("影音", "芒果TV", "https://www.mgtv.com/", "mango"),
    ("影音", "优酷", "https://www.youku.com/", "youku"),
    ("影音", "埋堆堆", "https://www.mddcloud.com.cn/", "mdd"),
    ("影音", "Netflix", "https://www.netflix.com/", "netflix"),
    ("影音", "Disney+", "https://www.disneyplus.com/", "disney"),
    ("影音", "Twitch", "https://www.twitch.tv/", "twitch"),
]
AI_BOTS = ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-Web", "anthropic-ai",
           "CCBot", "Google-Extended", "Bytespider", "Applebot-Extended", "Meta-ExternalAgent",
           "PerplexityBot", "Amazonbot", "Diffbot"]


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.links = []
        self.handlers = []
        self.metas = []
        self.style_attrs = []
        self.inline_style_tags = 0
        self._in_script = False
        self._script_text = ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        for k in a:
            if k.lower().startswith("on"):
                self.handlers.append((tag, k))
        if "style" in a:
            self.style_attrs.append(tag)
        if tag == "script":
            self.scripts.append(a)
            self._in_script = True
            self._script_text = ""
        if tag == "link":
            self.links.append(a)
        if tag in ("img", "source", "video", "audio", "iframe"):
            self.links.append({"href": a.get("src", ""), "rel": tag})
        if tag == "meta":
            self.metas.append(a)
        if tag == "style":
            self.inline_style_tags += 1

    def handle_data(self, data):
        if self._in_script and data.strip():
            self.scripts[-1]["_inline"] = True

    def handle_endtag(self, tag):
        if tag == "script":
            self._in_script = False


def default_groups_block():
    js = read("app.js")
    start = js.index("const DEFAULT_GROUPS = [")
    end = js.index("const GROUP_IDS", start)
    return js[start:end]


class TestManifest(unittest.TestCase):
    def test_manifest_mv3(self):
        m = json.loads(read("manifest.json"))
        self.assertEqual(m["manifest_version"], 3)
        self.assertEqual(m["chrome_url_overrides"]["newtab"], "index.html")
        self.assertRegex(m["version"], r"^\d+\.\d+\.\d+$")
        self.assertEqual(m["name"], "个人主页")
        self.assertTrue(m["description"])
        csp = m["content_security_policy"]["extension_pages"]
        self.assertIn("script-src 'self'", csp)
        self.assertNotIn("unsafe-inline", csp.split("script-src")[1].split(";")[0])
        self.assertNotIn("unsafe-eval", csp)
        for size in ("16", "48", "128"):
            self.assertIn(size, m["icons"])
            self.assertTrue(os.path.isfile(os.path.join(ROOT, m["icons"][size])), m["icons"][size])


class TestHtml(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = read("index.html")
        cls.p = PageParser()
        cls.p.feed(cls.html)

    def test_no_inline_scripts(self):
        self.assertGreaterEqual(len(self.p.scripts), 1)
        for s in self.p.scripts:
            self.assertIn("src", s, "inline <script> found")
            self.assertFalse(s.get("_inline"), "inline script content found")
            self.assertFalse(re.match(r"^(https?:)?//", s["src"]), s["src"])
            self.assertTrue(os.path.isfile(os.path.join(ROOT, s["src"])), s["src"])

    def test_no_inline_handlers_or_styles(self):
        self.assertEqual(self.p.handlers, [])
        self.assertEqual(self.p.style_attrs, [])
        self.assertEqual(self.p.inline_style_tags, 0)
        self.assertIsNone(re.search(r"\son[a-z]+\s*=", self.html, re.I))

    def test_no_external_resources(self):
        for l in self.p.links:
            href = l.get("href", "")
            self.assertFalse(re.match(r"^(https?:)?//", href), href)
            if href:
                self.assertTrue(os.path.isfile(os.path.join(ROOT, href)), href)
        for rel in ("styles.css", "app.js", "boot.js"):
            css = read(rel)
            self.assertIsNone(re.search(r"url\(\s*['\"]?(https?:)?//", css), rel)
            self.assertNotIn("@import", css)
        self.assertNotIn("fonts.googleapis", self.html)

    def test_csp_meta(self):
        csps = [m for m in self.p.metas if m.get("http-equiv", "").lower() == "content-security-policy"]
        self.assertEqual(len(csps), 1)
        csp = csps[0]["content"]
        self.assertIn("script-src 'self'", csp)
        script_part = csp.split("script-src")[1].split(";")[0]
        self.assertNotIn("unsafe-inline", script_part)
        self.assertNotIn("unsafe-eval", csp)
        self.assertNotIn("frame-ancestors", csp)
        self.assertIn("default-src 'self'", csp)

    def test_neutral_page_title(self):
        self.assertIn("<title>个人主页</title>", self.html)
        self.assertNotRegex(self.html, r"<title>[^<]*\s+个人主页</title>")

    def test_local_asset_references_exist(self):
        css = read("styles.css")
        refs = re.findall(r"url\(\"([^\"]+)\"\)", css)
        self.assertGreaterEqual(len(refs), 8)
        for r in refs:
            self.assertTrue(os.path.isfile(os.path.join(ROOT, r)), r)


class TestSites(unittest.TestCase):
    def test_33_sites(self):
        block = default_groups_block()
        found = re.findall(r'\{ icon: "([^"]*)", name: "([^"]+)", url: "([^"]+)" \}', block)
        self.assertEqual(len(found), 33)
        self.assertEqual(len(SITES), 33)
        got = {(n, u) for _, n, u in found}
        for group, name, url, logo in SITES:
            self.assertIn((name, url), got, name)
            self.assertTrue(url.startswith("https://"), url)
            self.assertTrue(os.path.isfile(os.path.join(ROOT, "assets", "logos", logo + ".png")), logo)
        # group order
        names = re.findall(r'name: "(常用|邮箱|笔记|购物|资讯|影音)", span', block)
        self.assertEqual(names, ["常用", "邮箱", "笔记", "购物", "资讯", "影音"])
        # order of sites preserved
        self.assertEqual([n for _, n, _ in found], [n for _, n, _, _ in SITES])

    def test_logo_count(self):
        logos = [f for f in os.listdir(os.path.join(ROOT, "assets", "logos")) if f.endswith(".png")]
        self.assertEqual(len(logos), 33)

    def test_wallpapers(self):
        for f in ("wallpaper-dawn.jpg", "wallpaper-day.jpg", "wallpaper-dusk.jpg", "wallpaper.jpg"):
            p = os.path.join(ROOT, "assets", "wallpapers", f)
            self.assertTrue(os.path.isfile(p), f)
            with open(p, "rb") as fh:
                self.assertEqual(fh.read(3), b"\xff\xd8\xff", f)

    def test_logo_opacity_rules(self):
        css = read("styles.css")
        self.assertRegex(css, r"\.tile img \{[^}]*opacity: 0\.82;[^}]*filter: saturate\(0\.90\);")


class TestRobots(unittest.TestCase):
    def test_robots(self):
        txt = read("robots.txt")
        groups = []
        cur = None
        for line in txt.splitlines():
            line = line.split("#", 1)[0].strip()
            if not line:
                continue
            self.assertIn(":", line, line)
            field, value = [x.strip() for x in line.split(":", 1)]
            field = field.lower()
            self.assertIn(field, {"user-agent", "allow", "disallow", "sitemap", "crawl-delay"}, field)
            if field == "user-agent":
                if cur is None or cur["rules"]:
                    cur = {"agents": [], "rules": []}
                    groups.append(cur)
                cur["agents"].append(value)
            else:
                self.assertIsNotNone(cur, "rule before any User-agent")
                cur["rules"].append((field, value))
        agents = {a: g for g in groups for a in g["agents"]}
        for bot in AI_BOTS:
            self.assertIn(bot, agents, bot)
            self.assertIn(("disallow", "/"), agents[bot]["rules"], bot)
        self.assertIn("*", agents)
        self.assertIn(("allow", "/"), agents["*"]["rules"])
        self.assertNotIn(("disallow", "/"), agents["*"]["rules"])


class TestAppJs(unittest.TestCase):
    def test_url_validator(self):
        js = read("app.js")
        self.assertIn("function sanitizeUrl(", js)
        body = js[js.index("function sanitizeUrl("):]
        body = body[:body.index("\n}\n")]
        self.assertIn('u.protocol !== "http:"', body)
        self.assertIn('u.protocol !== "https:"', body)
        self.assertIn("new URL(", body)

    def test_no_innerhtml(self):
        for rel in ("app.js", "boot.js"):
            js = read(rel)
            for bad in ("innerHTML", "outerHTML", "insertAdjacentHTML", "document.write", "eval(", "new Function"):
                self.assertNotIn(bad, js, f"{bad} in {rel}")

    def test_external_links_rel(self):
        js = read("app.js")
        self.assertIn('node.rel = "noopener noreferrer"', js)
        self.assertIn('"_blank", "noopener,noreferrer"', js)

    def test_features_present(self):
        js = read("app.js")
        for needle in ("home_links_v4", "Intl.DateTimeFormat", "is-search-focus", "clipboard",
                       "已复制问题到剪贴板，打开后直接粘贴", "昨日", "次日", "Gemini", "豆包", "draggable"):
            self.assertIn(needle, js, needle)
        # default load must not auto-focus the search box
        self.assertNotRegex(js, r'\$\("q"\)\.focus\(\);\s*\n\s*if \(params')
        self.assertNotIn('enterSearchFocus(true);\n}', js.split("/* ---------- init ---------- */")[1])

    def test_neutral_header_and_app_id(self):
        js = read("app.js")
        self.assertTrue(js.startswith('"use strict";\n/* 个人主页 v4'))
        self.assertIn('app: "personal-homepage"', js)
        self.assertNotRegex(js, r'app:\s*"[^"]+-personal-homepage"')


class TestBackupImport(unittest.TestCase):
    def test_import_does_not_validate_app_field(self):
        js = read("app.js")
        body = js[js.index("function importBackupText("):]
        body = body[:body.index("\n}\n")]
        self.assertNotIn("data.app", body)
        self.assertIn("data.version", body)
        self.assertIn("validateGroups", body)

    def test_legacy_backup_fixture_keeps_v4_shape(self):
        fixture = {
            "app": "legacy-personal-homepage",
            "version": 4,
            "groups": [
                {"id": "common", "items": []},
                {"id": "mail", "items": []},
                {"id": "notes", "items": []},
                {"id": "shop", "items": []},
                {"id": "news", "regions": [
                    {"region": "cn", "items": []},
                    {"region": "intl", "items": []},
                ]},
                {"id": "media", "regions": [
                    {"region": "cn", "items": []},
                    {"region": "intl", "items": []},
                ]},
            ],
        }
        self.assertTrue(re.search(r"personal-homepage$", fixture["app"], re.I))
        self.assertEqual(fixture["version"], 4)
        self.assertEqual(len(fixture["groups"]), 6)
        js = read("app.js")
        self.assertIn('app: "personal-homepage"', js)
        self.assertIn("function importBackupText(", js)


if __name__ == "__main__":
    unittest.main(verbosity=2)
