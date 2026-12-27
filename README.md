# Dong 个人主页（v4）

极简毛玻璃风格的个人浏览器主页。**一套纯静态代码，两种用法**：

1. 部署到 GitHub Pages，当作普通网页打开；
2. 作为 Chrome / Edge 的 Manifest V3 扩展加载，接管新标签页（`Ctrl+T`）。

无后端、无数据库、零外部 CDN：脚本、样式、33 个品牌 Logo、4 张时段壁纸全部在本地。所有设置只保存在本机浏览器的 `localStorage` 中。

## 文件结构

```
index.html          页面结构（无内联脚本、无内联事件）
styles.css          全部样式
boot.js             <head> 同步执行：首屏前决定时段壁纸，避免闪烁
app.js              全部交互逻辑
manifest.json       Chrome / Edge MV3 扩展清单（chrome_url_overrides.newtab）
robots.txt          RFC 9309，屏蔽主流 AI 训练爬虫
assets/logos/       33 个本地官方品牌 Logo（PNG）
assets/wallpapers/  清晨 / 白天 / 黄昏 / 夜晚 4 张壁纸
assets/icons/       扩展图标 16 / 48 / 128
tests/              Python 自动化检查
```

## 功能

- 北京时间主时钟 + 日期；两个副时钟（默认纽约、伦敦），按 IANA 时区计算，跨日显示「昨日 / 次日」。
- 搜索 + AI 问话：Google、必应、百度、GitHub、知乎、B站、X ｜ Gemini、豆包、ChatGPT、Grok。
  - `Tab` 循环切换，`Alt+1..9` 直选，`Alt+A` 在搜索与 AI 之间切换，`/` 聚焦搜索框。
  - 输入时模糊匹配本地书签（名称 / 网址 / 分组），`↑` `↓` 选择，`Enter` 打开。
  - Gemini、豆包不支持通过网址带入问题：提交时会先把问题复制到剪贴板，并提示「已复制问题到剪贴板，打开后直接粘贴」。
- 专注搜索态：默认打开显示完整 6 栏首页；点击搜索框或按 `/` 收起其他模块并提亮壁纸；点空白处或按 `Esc` 恢复。
- 6 栏便当格（4 + 2）：常用、邮箱、笔记、购物 ｜ 资讯（大陆 / 海外）、影音（大陆 / 海外）。
  - 悬停某栏时右上角只浮现铅笔图标；点击进入该栏编辑：拖拽排序、左右移动、删除、添加（资讯 / 影音可选大陆或海外）。点对勾或按 `Esc` 保存。
- 设置抽屉（右上角齿轮）：副时钟城市与开关、按时段自动轮换 / 手动固定壁纸、自定义壁纸 URL（仅 https）、上传本地图片（自动压缩后存本机）、极简纯色备用、导出 / 导入 JSON 备份（导入前校验结构与网址）、恢复默认设置。

## 部署到 GitHub Pages

仓库：https://github.com/illustrate-LyD/Homepage

1. 把本目录内容推送到仓库 `https://github.com/illustrate-LyD/Homepage` 的 `main` 分支根目录。
2. 仓库 Settings → Pages → Source 选择 **Deploy from a branch**，分支 `main`，目录 `/ (root)`。
3. 等待发布完成后访问 `https://illustrate-lyd.github.io/Homepage/`。

本地预览：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000/
```

调试参数（可选，不影响默认打开）：`?slot=dawn|day|dusk|night` 固定时段，`?focus=1` 直接进入专注搜索态，`?settings=open` 打开设置抽屉，`?hover=<分组id>` 固定显示某栏的悬停铅笔。

## 作为 Chrome / Edge 新标签页扩展加载

1. 解压 `personal-homepage-site-mv3.zip`（或直接使用本目录），确认其中有 `manifest.json`。
2. Chrome 打开 `chrome://extensions`；Edge 打开 `edge://extensions`。
3. 打开右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择该目录。
5. 新开标签页（`Ctrl+T`）即可看到个人主页。若浏览器询问是否保留更改，选择保留。

> 注意：网页版与扩展版的 `localStorage` 相互独立，可用「导出 / 导入 JSON」迁移设置。

## 安全

- 所有站点名称、网址、用户输入均通过 `textContent` / DOM API 渲染，不使用 `innerHTML` 写入动态数据。
- 所有链接经 `sanitizeUrl()` 校验，只允许 `http:` / `https:`，拒绝 `javascript:`、`data:`、`vbscript:` 等。
- 外链统一 `target="_blank" rel="noopener noreferrer"`。
- 页面带 CSP meta：`script-src 'self'`，扩展清单 `extension_pages` 同样限制为 `script-src 'self'`。

## 测试

```bash
python3 -m unittest discover -s tests -v
```
