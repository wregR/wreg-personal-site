# 2026-12-16 个人站改版前检查

基线为 `main` 的 `2f26c58`，工作分支为 `feat/portfolio-live-feeds`。克隆时工作区干净。目标为 https://wreg-personal-site.netlify.app ，不关联旧画廊。线上个人资料与仓库一致，原首页另有托管方注释。生产部署和源码提交需分开核对。

| 范围 | 原有行为及保留方式 |
| --- | --- |
| 技术与工具 | 原生 HTML / JS / CSS，npm 锁文件，Node 24.15.0、npm 12.0.0 完成 npm ci。无构建或测试命令，原先从根目录发布。保留原生多页和 npm，增加白名单构建和测试。 |
| 站点 | 保留 /、index.html、archive.html、research.html、editor.html、control-center-wreg.html 及档案哈希路由 #/、#/category/:name、#/work/:id。两处编辑入口不进入公共导航。 |
| 资料 | content/site-content.js 版本 3，浏览器草稿键 wreg-personal-site-content-v1。保留 7 节履历、10 个标签、13 张原图、研究主题和项目说明。 |
| 红石档案 | Netlify Functions 3 和 Blobs 9。GET /api/works 返回 works，2026-12-16 读到空数组，已在本地 output/base-works.txt 留存。redstone-archive-data 的 works 键未迁移。条目字段 id、title、category、tags、summary、intro、stats、image、download。17 类和前端关键词检索。 |
| 文件与后台 | redstone-archive-files 经 /api/files/:kind/:name 读取。/api/admin/works 承担管理，/api/admin/upload 负责上传。Netlify 环境变量 REDSTONE_ADMIN_TOKEN 和 REDSTONE_ADMIN_USERNAME，浏览器凭据仅在会话中保存。保留接口和鉴权，测试不写线上库。 |
| 主要问题 | 18 条本地模拟档案在生产返回前短暂出现，详情直链会丢失，示例下载文件不存在。原站未处理服务器返回的 HTML 特殊字符。静态 GitHub 资料与当前公开列表有差异，B 站只有空间链接，轮播原图合计超过 20 MB。 |

本次保留线上数据结构。新增视频与仓库读取只访问公开信息，确保外部接口故障时仍能浏览本地数据。发布物限定在 dist，排除源文件、工作记录、环境配置和本地密钥。
