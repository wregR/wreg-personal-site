# wreg 个人网站

[新版首页](https://wregr.github.io/wreg-personal-site/) · [视频作品](https://wregr.github.io/wreg-personal-site/videos.html) · [红石档案馆](https://wregr.github.io/wreg-personal-site/archive.html) · [科研与开源](https://wregr.github.io/wreg-personal-site/research.html#projects) · [个人档案](https://wregr.github.io/wreg-personal-site/#profile)

这个网站记录我在 Minecraft 里的储电、物流与红石机械创作，也介绍无人机感知与规划研究。首页的机器模型来自原有的 13 张渲染图。可以自动轮播、手动切换、滑动或放大查看原图。

## 访问与数据更新

| 功能 | GitHub Pages 公开版 | 本地及 Netlify 完整版 |
| --- | --- | --- |
| GitHub | 浏览器直接读取 wregR 名下公开仓库 | 优先使用同源 /api/github，异常时可直连 GitHub |
| 视频 | 自动读取最近投稿、合并历史目录，按需打开 B 站播放器 | 通过 /api/videos 尝试刷新完整公开投稿目录 |
| 作品档案 | 读取构建时的公开档案快照，可前往原站 | Netlify 通过 /api/works 读取 Blobs，本地轻量服务提供单独的示例预览 |
| 资料编辑与管理 | 不发布编辑器和管理控制台 | 保留浏览器草稿与导入导出，档案读写需要 Netlify Functions 和管理员凭据 |

**更新公开仓库无需重新部署。** 打开首页或科研页会检查数据，页面持续可见时约每 5 分钟更新。仓库名、最近推送时间、描述、主语言、星标和链接来自 [GitHub 公共接口](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user)。已有仓库用 ID 关联手写中文资料。未列为公开仓库的原有项目只保留历史介绍。页面不读取私有仓库、提交内容或完整 README。外部接口异常时显示快照与日期，遇到限流按响应头延后请求。

**发布 B 站新视频无需重新部署。** 首页、视频页和档案馆打开时会检查 [wreg 的公开投稿](https://space.bilibili.com/71156929)，同一浏览器共用 15 分钟缓存。页面保持可见时会继续检查。数据经公开订阅源提供，可能有延迟。若临时不可用，页面保留旧数据并在约 5 分钟后重试。

原有 100 条视频为发布时按投稿人 UID 核验的历史目录。网页通过 [RSSHub 订阅源](https://rss.wudifeixue.com/bilibili/user/video/71156929) 自动补入较新的记录，按 BV 号去重。订阅窗口有限，首次访问可补入的记录取决于源站。已见过的更新会缓存在当前浏览器里。完整机制、来源和边界见[使用说明](LOCAL_USAGE.md)。

检索支持标题、BV 号、主题和部分作品别名。播放器遵循 [B 站站外播放说明](https://player.bilibili.com/)，不托管视频流。视频详情可分享，例如[百层多人选层电梯](https://wregr.github.io/wreg-personal-site/videos.html#watch/BV1k4TG6ZE7w)。部分手机浏览器需再次点播放器中央的播放键。

## 本地运行

使用 Node.js 22.18+ 或 24。Windows 可以直接双击 `start-local.cmd`。命令行预览使用以下命令。

```sh
npm ci
npm run local
```

打开 [本地首页](http://127.0.0.1:4177/)。操作方法、发布步骤和凭据设置见 [本地使用说明](LOCAL_USAGE.md)。

## 分支与部署

- `feat/portfolio-live-feeds` 保存本轮完整源码、测试和维护说明。
- `gh-pages` 只放经检查的公共页面与资源。GitHub Pages 从此分支根目录发布。使用平台提供的 HTTPS 项目地址，无需购买独立域名。
- 本次未替换 `main` 和[原 Netlify 站点](https://wreg-personal-site.netlify.app/)。Netlify 的构建命令为 `npm run build`，发布目录为 `dist`，函数目录为 `netlify/functions`。旧的 redstone-gallery 站点不属于本项目。

## 验证

```sh
npm run verify
npm run test:live
npm run check:pages
```

第一条运行构建、单元与隔离存储测试、类型检查和无头浏览器检查。后两条需要联网。Windows 默认使用 Edge，其他系统默认使用 Chrome，也可设置 `BROWSER_CHANNEL` 指定已安装的 Chromium 浏览器通道。详细范围见[本轮验证记录](docs/VERIFICATION.md)。
