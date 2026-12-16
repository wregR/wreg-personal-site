# wreg 个人站使用说明

## 从哪里打开

- [已发布的新版](https://wregr.github.io/wreg-personal-site/) 可以直接分享，关掉本机也能访问。
- 本机双击 `start-local.cmd`，或从项目根目录运行 `npm run local` 后访问 [127.0.0.1:4177](http://127.0.0.1:4177/)。只监听本机。端口可通过 `WREG_SITE_PORT` 修改。
- [原 Netlify 网站](https://wreg-personal-site.netlify.app/) 仍独立运行。原站的线上档案、管理凭据和 Git 主分支没有迁移。

本地预览只需要 Node.js。重装电脑或换目录后，运行测试和构建前先在项目根目录执行 `npm ci`。推荐 Node.js 24 与 npm。

## GitHub 自动同步

在 [GitHub](https://github.com/wregR) 更新公开仓库即可。首页展示最近推送的 3 个仓库，科研页展示完整结果，支持分类、排序、关键词和编程语言检索。页面可见时约每 5 分钟检查一次。多个页面和标签共享缓存，重新打开时优先显示最近成功的结果。

当页面标注“暂用快照”时，数据来自最近一次成功同步或随站数据。网络恢复、缓存过期或 GitHub 解除限流后，页面会再次检查。无需申请或填写 GitHub Token。不要把私有仓库访问凭据放进页面。

## 更新 B 站目录

视频播放始终来自 B 站。GitHub Pages 的视频清单随发布更新。在本机项目目录中运行以下命令可同步目录与精选封面，再检查本地版本。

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
| `assets/images/works` | 13 张高清原图。更新图片后执行 `npm run images` 生成 WebP 预览 |
| `output/playwright` | 页面预览、交互检查和无障碍检查结果，不进入发布文件 |

## 档案馆与 Netlify

本地轻量服务器没有线上写入能力。[本地示例](http://127.0.0.1:4177/archive.html?examples=1) 只用于体验检索和详情页，18 条示例不计入公开档案，也没有虚构的下载按钮。GitHub Pages 版不会发布编辑器或后台。

完整版延续 `control-center-wreg.html`、`/api/admin/works`、`/api/admin/upload`、`/api/files/*` 及现有 Blobs 存储。仅在 Netlify 项目环境中配置 `REDSTONE_ADMIN_USERNAME` 和 `REDSTONE_ADMIN_TOKEN`，作用域须包含 Functions。令牌缺失时服务端拒绝管理请求。浏览器只在登录成功后将凭据保存到当前标签页会话，退出登录即清除。不要提交 .env、.netlify 或凭据文件。

若以后要更新已有 Netlify 项目，已登录的 Netlify CLI 可执行 `npm run preview`。它会构建并上传预览到 `wreg-personal-site`。核对预览地址、档案数量和后台后，`npm run deploy` 才会发布到该项目的生产地址。若以后启用 Git 持续部署，生产分支的新提交会取代手动发布。不要将整个项目目录当静态站上传，Netlify 要同时打包函数和 `dist`。
