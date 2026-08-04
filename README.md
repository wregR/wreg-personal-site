# wreg 个人网站

一个以 Minecraft 红石技术为主线的个人网站，包含三个公开页面：个人简介、红石档案馆与科研。旧的 `redstone-gallery.netlify.app` 站点不属于本项目的部署目标，也不会被本项目改动。

**在线访问：** [https://wreg-personal-site.netlify.app](https://wreg-personal-site.netlify.app)

## 页面

- `index.html`：wreg 的 Minecraft 技术创作、社群建设与作品轮播。
- `archive.html`：可检索、可分类的红石档案馆；新站首次上线时为空档案馆。
- `research.html`：独立的科研页面，含研究方向、GitHub 开源项目和后续论文入口。
- `editor.html`：不在公开导航出现的本地资料编辑器。
- `control-center-wreg.html`：不在公开导航出现的档案馆管理控制台。

## 本地预览

安装依赖后可运行：

```text
npm ci
npm run local
```

浏览器打开 `http://127.0.0.1:4177/`。若需要测试 Netlify Functions，使用：

```text
npx netlify dev
```

## 档案馆后台安全

后台不在任何公开页面、站点地图或搜索索引中。服务端会同时核验管理员用户名和口令，且凭据只保存在当前浏览器会话中。

部署前在 Netlify 项目环境变量中设置：

```text
REDSTONE_ADMIN_TOKEN
REDSTONE_ADMIN_USERNAME
```

未设置该变量时，后台会安全地返回“尚未配置管理员密钥”，不会允许任何管理或上传操作。真实密钥绝不能提交到 GitHub；可参考 [`.env.example`](.env.example)。

管理员凭据仅保存在本机的 `PRIVATE_ADMIN_KEY.txt`，该文件已经被 Git 忽略；请妥善保存，不要公开或提交。

## 技术栈

- 原生 HTML、CSS、JavaScript
- Netlify Functions
- Netlify Blobs（档案条目和上传文件）

## 部署流程

1. 将此目录上传到新的公开 GitHub 仓库。
2. 创建新的 Netlify 站点并连接该仓库或手动部署。
3. 在 Netlify 中设置 `REDSTONE_ADMIN_TOKEN`。
4. 先创建预览部署并验证三页、空档案馆和后台密钥拒绝逻辑。
5. 再发布为生产站点。
