# wreg 个人网站本地使用说明

当前版本只在本地完成，没有发布或修改 Netlify 线上站点。

## 打开网站

双击项目根目录中的 `start-local.cmd`，浏览器会自动打开：

```text
http://127.0.0.1:4177/
```

也可以在项目目录运行：

```text
node local-server.mjs
```

## 修改个人资料

个人资料编辑器不在公开三页导航中展示，本地需要修改时打开：

```text
http://127.0.0.1:4177/editor.html
```

编辑入口提供两种保存方式：

1. **保存本机草稿**：仅保存在当前浏览器中，适合反复预览，不会修改项目文件。
2. **导出 site-content.js**：生成可永久替换的资料文件。确认无误后，用导出的文件替换 `content/site-content.js`。

如果熟悉文本编辑，也可以直接编辑 `content/site-content.js`。个人简介、研究方向、经历、作品名称、作品说明和外部链接都集中在这个文件中，页面 HTML 不需要跟着修改。

## 页面入口

- `index.html`：Minecraft个人简介
- `archive.html`：MC红石档案馆
- `research.html`：独立科研页面
- `editor.html`：本地个人资料编辑器，不出现在公开导航中

档案维护控制台同样不出现在任何公开页面中。旧的 `admin.html` 已经移除；独立控制台保留管理密钥登录，并且密钥只在当前标签页会话中保存。当前仓库仍缺少线上API实现，因此正式部署前还需要恢复服务端的密钥校验接口。

## 图片

- 皮肤头像：`assets/images/wreg-skin.png`
- 主页构图素材：`assets/images/hero/`
- 作品图片：`assets/images/works/`

13张作品图以无文字自动轮播形式展示。可在编辑器的完整资料区域调整 `works` 数组中的图片顺序。
