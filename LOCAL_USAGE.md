# wreg 个人站使用说明

## 从哪里打开

- [已发布的新版](https://wregr.github.io/wreg-personal-site/) 可以直接分享，关掉本机也能访问。
- 本机双击 `start-local.cmd`，或从项目根目录运行 `npm run local` 后访问 [127.0.0.1:4177](http://127.0.0.1:4177/)。只监听本机。端口可通过 `WREG_SITE_PORT` 修改。
- [原 Netlify 网站](https://wreg-personal-site.netlify.app/) 仍独立运行。原站的线上档案、管理凭据和 Git 主分支没有迁移。

本地预览只需要 Node.js。重装电脑或换目录后，运行测试和构建前先在项目根目录执行 `npm ci`。推荐 Node.js 24 与 npm。

## GitHub 自动同步

在 [GitHub](https://github.com/wregR) 更新公开仓库即可。首页展示最近推送的 3 个仓库，科研页展示完整结果，支持分类、排序、关键词和编程语言检索。页面可见时约每 5 分钟检查一次。多个页面和标签共享缓存，重新打开时优先显示最近成功的结果。

当页面标注“暂用快照”时，数据来自最近一次成功同步或随站数据。网络恢复、缓存过期或 GitHub 解除限流后，页面会再次检查。无需申请或填写 GitHub Token。不要把私有仓库访问凭据放进页面。

## B 站新投稿自动同步

日常只需在 [B 站空间](https://space.bilibili.com/71156929) 公开发布视频。无需修改仓库、上传封面、运行本地程序或保持电脑开机。视频由 B 站官方播放器播放。

- [首页](https://wregr.github.io/wreg-personal-site/) 展示最近 3 条投稿，[视频页](https://wregr.github.io/wreg-personal-site/videos.html) 支持检索和站内播放，档案馆的相关视频也会读取相同数据。红石精选仍按手工选择的顺序展示。
- 新访客打开页面后先显示本地目录，随后查询近期公开投稿。浏览器缓存约 15 分钟。页面持续可见会定期检查，回到后台标签页时会判断是否过期。视频页的“投稿检查于”表示上一次读到订阅数据的时间。B 站审核、订阅源缓存和网络状态都会影响实际显示时间。
- 主路径通过 [cors.dev](https://cors.dev/) 读取公开 [RSSHub](https://rss.wudifeixue.com/bilibili/user/video/71156929) 的 JSON Feed。主路径失败后用 [rss2json](https://rss2json.com/docs) 读取同一个源。两条路径都没有配置付费账号、密钥或 B 站登录信息。订阅请求不附带浏览器 Cookie、来源页路径或搜索词。第三方服务仍能看到访问请求和访客的网络地址。
- 实测主路径返回近 30 条，备用路径返回近 10 条。静态站只补入比内置目录最新时间更晚的记录，不会把未出现在订阅窗口的旧作删掉。订阅源可能不提供作者、时长和播放量，作者明确不符的条目会被过滤，缺少的数值不展示。原有手写资料、历史封面和数据保留。
- 两条路径共用订阅源。若源站异常，将保留最近一次成功同步的数据并在页面可见时重试。新访客看不到已滑出订阅窗口且从未写入站点历史目录的视频。视频删除或转为私密后，旧记录也可能暂时留在缓存里。没有后台常驻程序或定时推送。

## 可选的全量归档与重新发布

只有需要更新内置历史目录、补齐统计值、清理旧条目或修改网站代码时，才需要以下维护流程。每次发视频都可以跳过。

```powershell
npm run update:videos
npm run verify
npm run check:pages
```

公开版发布命令是 `npm run publish:pages`。它会读取原站公开档案，构建静态页面，在本地验证页面和允许发布的文件，再提交并推送到同一仓库的 `gh-pages` 分支。命令需要能推送到此仓库的本机 Git 身份。不会强推，不会合并到主分支，不会调用 Netlify 生产发布。生成目录是 `output/pages`。若该目录已有普通预览文件且没有独立的 Git 仓库，发布时会使用 `output/publish`。

源码及目录改动也应保存在源码分支。若仅更新了 GitHub 上的公开项目，不需要执行视频更新或网站发布命令。

完整版使用 `/api/videos` 读取公开投稿，页面可见时约每小时检查一次。投稿列表接口可能随平台调整或暂时不可用。列表只保留投稿人 UID 71156929 的公开视频，按 BV 号去重。没有使用账号 Cookie，也没有下载视频文件。封面优先使用本地 WebP，其余封面按需读取。若播放器受限，可点“去 B 站观看”。

## 修改个人档案

打开[本地资料编辑器](http://127.0.0.1:4177/editor.html)。

1. 修改身份标题、自我介绍、学校、阶段或科研方向。完整数据框可以调整代表作品、视频、个人档案、时间线和项目说明。
2. 选择“保存本机草稿”，在同一浏览器和端口刷新首页确认。草稿不会自动传到网站或写入项目文件。
3. “导出 JSON 备份”可用于重新导入。“导出 site-content.js”生成完整数据，确认后替换 `content/site-content.js`，再执行验证与发布。
4. 资料有误时可恢复浏览器默认内容。该操作不改仓库文件。

资料格式仍是版本 3。旧草稿会补入新增字段。真实姓名默认留空，别把不用于公开展示的联系方式放入导出文件。

| 文件 | 维护内容 |
| --- | --- |
| `content/site-content.js` | 身份、研究方向、7 组档案、10 个标签、手写项目说明、时间线及精选 BV 号 |
| `content/repos.js` | GitHub 公开项目的离线快照 |
| `content/videos.js`、`content/covers.js` | 本人视频元数据与本地封面索引 |
| `content/video-feed.mjs` | GitHub Pages 的近期投稿读取、校验、合并与备用线路 |
| `tests/video-pages.mjs` | 模拟旧版视频目录，验证新投稿出现、跨页复用与离线恢复 |
| `assets/images/works` | 13 张高清原图。更新图片后执行 `npm run images` 生成 WebP 预览 |
| `output/playwright` | 页面预览、交互检查和无障碍检查结果，不进入发布文件 |

## 档案馆与 Netlify

本地轻量服务器没有线上写入能力。[本地示例](http://127.0.0.1:4177/archive.html?examples=1) 只用于体验检索和详情页，18 条示例不计入公开档案，也没有虚构的下载按钮。GitHub Pages 版不会发布编辑器或后台。

完整版延续 `control-center-wreg.html`、`/api/admin/works`、`/api/admin/upload`、`/api/files/*` 及现有 Blobs 存储。仅在 Netlify 项目环境中配置 `REDSTONE_ADMIN_USERNAME` 和 `REDSTONE_ADMIN_TOKEN`，作用域须包含 Functions。令牌缺失时服务端拒绝管理请求。浏览器只在登录成功后将凭据保存到当前标签页会话，退出登录即清除。不要提交 .env、.netlify 或凭据文件。

若以后要更新已有 Netlify 项目，已登录的 Netlify CLI 可执行 `npm run preview`。它会构建并上传预览到 `wreg-personal-site`。核对预览地址、档案数量和后台后，`npm run deploy` 才会发布到该项目的生产地址。若以后启用 Git 持续部署，生产分支的新提交会取代手动发布。不要将整个项目目录当静态站上传，Netlify 要同时打包函数和 `dist`。
