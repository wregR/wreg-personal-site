# ARCHITECTURE.md

# wreg 个人网站 × 红石档案馆：目标架构与合并设计

## 0. 架构原则

本项目的首要原则是：

> 在现有红石档案馆基础上演进，而不是先假设一个新技术栈并重写。

Codex 必须先识别现有项目使用的是：

- 静态 HTML/CSS/JavaScript；
- Vite；
- React；
- Vue；
- Astro；
- Next.js；
- Nuxt；
- SvelteKit；
- 或其他框架。

只有完成现状审计后，才能确定具体实现。

---

## 1. 现状审计要求

在任何大规模修改前，输出 `CURRENT_STATE_AUDIT.md`，至少记录：

1. 框架与版本；
2. 包管理器；
3. 构建命令；
4. Netlify 发布目录；
5. 当前路由；
6. 档案馆数据存储方式；
7. 搜索和筛选实现；
8. 后台入口和鉴权方式；
9. 图片、投影与附件存储方式；
10. 环境变量；
11. 测试框架；
12. 已知技术债；
13. 当前生产 URL 和重要历史路径；
14. 哪些功能不得在合并中回归。

需要检查的典型文件：

```text
package.json
package-lock.json / pnpm-lock.yaml / yarn.lock
netlify.toml
vite.config.*
astro.config.*
next.config.*
nuxt.config.*
svelte.config.*
src/
app/
pages/
public/
content/
data/
netlify/functions/
README.md
```

---

## 2. 目标系统边界

目标系统由一个公开前台和一个受保护管理区域组成。

```text
Unified Netlify Site
├── Public Website
│   ├── Personal Home
│   ├── About
│   ├── Projects
│   ├── Redstone Archive
│   ├── Tutorials / Notes
│   ├── Research / Publications
│   ├── Videos
│   └── Community / Links
└── Protected Management
    ├── Archive Management
    ├── Project Management
    ├── Publication Management
    └── Link / Featured Content Management
```

默认目标是：

- 一个 Git 仓库；
- 一个 Netlify Site；
- 一个自定义域名；
- 一套导航；
- 一套设计系统；
- 一套数据和内容管理约定；
- 一个构建命令；
- 一个生产发布流程。

---

## 3. 推荐合并策略

### 3.1 首选：单应用统一路由

适用于现有档案馆已经使用 React、Vue、Astro、Next.js 等现代框架。

做法：

1. 保留档案馆核心页面和数据层；
2. 将现有档案馆页面挂载到 `/archive`；
3. 新增 `/`、`/about`、`/projects`、`/research` 等页面；
4. 抽取全局 Layout、Header、Footer、Card、Tag、Button；
5. 统一主题、路由和 SEO；
6. 为历史路径设置重定向。

优势：

- 一致性最高；
- 部署简单；
- 共享组件方便；
- SEO 和路由清晰；
- 后续维护成本最低。

### 3.2 次选：同仓库多入口

适用于现有档案馆结构较独立、短期无法完全整合，但仍可共享构建系统。

```text
repo/
├── apps/
│   ├── site/
│   └── archive/
├── packages/
│   ├── ui/
│   ├── content/
│   └── config/
└── netlify.toml
```

通过 Netlify 重写或框架路由将：

- `/` 指向个人站入口；
- `/archive/*` 指向档案馆入口。

要求两边共享：

- Header / Footer；
- 主题变量；
- 个人资料；
- 外链配置；
- 部署流程。

### 3.3 最后选择：子站路径代理

仅在现有档案馆无法迁移时使用。

不推荐 iframe，因为：

- 路由和返回逻辑差；
- SEO 差；
- 移动端体验差；
- 高度和滚动问题多；
- 视觉无法真正统一。

---

## 4. 路由设计

### 4.1 公开路由

```text
/
├── about
├── projects
│   └── :slug
├── archive
│   └── :slug
├── tutorials
│   └── :slug
├── research
│   └── :slug
├── videos
├── community
└── links
```

### 4.2 后台路由

后台路径以现有实现为准，例如：

```text
/admin
/admin/archive
/admin/projects
/admin/publications
```

要求：

- 受保护；
- `noindex`；
- 不在公开导航直接展示；
- 不能仅依赖“路径难猜”来保护。

### 4.3 历史路径兼容

建立迁移映射：

```text
旧档案馆首页 -> /archive
旧档案详情 -> /archive/:slug 或保留原路径
旧后台 -> 保留或 301 到新后台
旧静态资源 -> 保留路径或配置重写
```

如果是 SPA，Netlify 需要框架适配或 catch-all rewrite。具体规则必须放在所有更具体重定向之后或之前，按匹配逻辑正确排序。

示例，仅在 Vite/React SPA 等场景使用：

```toml
[[redirects]]
from = "/old-archive-path/*"
to = "/archive/:splat"
status = 301

[[redirects]]
from = "/*"
to = "/index.html"
status = 200
```

如果是 SSR 框架，不应机械添加 SPA catch-all，应使用框架的 Netlify 适配器。

---

## 5. 页面层架构

建议采用共享布局：

```text
AppShell
├── SiteHeader
├── RouteContent
│   ├── HomePage
│   ├── AboutPage
│   ├── ProjectsPage
│   ├── ArchivePage
│   ├── ResearchPage
│   └── ...
└── SiteFooter
```

### 5.1 全局 Header

桌面端：

- Logo / wreg
- 首页
- 作品
- 红石档案馆
- 教程
- 科研
- 关于
- 外部图标：B站 / GitHub

移动端：

- Logo
- 菜单按钮
- 折叠菜单
- 当前页面高亮

### 5.2 Footer

包括：

- 简短身份；
- 主导航；
- B站、GitHub、邮箱或公开联系方式；
- 版权；
- “Built with … / Deployed on Netlify”可选；
- 档案馆贡献与署名说明入口。

---

## 6. 内容域模型

### 6.1 Profile

```ts
type Profile = {
  name: string
  handle: string
  headline: string
  bio: string
  location?: string
  affiliations?: string[]
  roles: string[]
  skills: SkillGroup[]
  socialLinks: ExternalLink[]
}
```

### 6.2 Project

```ts
type Project = {
  id: string
  slug: string
  title: string
  summary: string
  category:
    | "minecraft-redstone"
    | "minecraft-community"
    | "digital-twin"
    | "research"
    | "software"
    | "publication"
  tags: string[]
  featured: boolean
  year?: number
  status?: "completed" | "ongoing" | "archived"
  cover?: string
  body?: string
  links: ExternalLink[]
  collaborators?: Contributor[]
  credits?: string[]
}
```

### 6.3 ArchiveEntry

优先复用现有类型。若现有结构缺少关键字段，可通过兼容层扩展，而不是立即破坏性迁移。

建议至少支持：

```ts
type ArchiveEntry = {
  id: string
  slug: string
  title: string
  author?: string
  contributors?: Contributor[]
  category?: string
  version?: string
  description?: string
  tags?: string[]
  cover?: string
  images?: string[]
  sourceUrl?: string
  downloadUrl?: string
  videoUrl?: string
  credits?: string[]
  createdAt?: string
  updatedAt?: string
}
```

### 6.4 Publication

```ts
type Publication = {
  id: string
  slug?: string
  title: string
  authors: string[]
  venue?: string
  year?: number
  status: "preparing" | "submitted" | "accepted" | "published"
  abstract?: string
  tags?: string[]
  links?: ExternalLink[]
}
```

### 6.5 ExternalLink

```ts
type ExternalLink = {
  type:
    | "bilibili"
    | "github"
    | "demo"
    | "paper"
    | "doi"
    | "media"
    | "download"
    | "other"
  label: string
  url: string
}
```

---

## 7. 内容适配层

为避免现有档案馆数据与新个人网站耦合过深，建议建立统一内容访问层。

```text
UI Pages
   ↓
Content Services / Selectors
   ↓
Existing Archive Data + New Portfolio Data
```

示例接口：

```ts
getFeaturedProjects()
getAllProjects(filters?)
getProjectBySlug(slug)
getArchiveEntries(filters?)
getArchiveEntryBySlug(slug)
getLatestArchiveEntries(limit)
getPublications()
getFeaturedVideos()
getProfile()
```

这样可以：

- 保留现有档案数据；
- 新页面不直接依赖底层文件格式；
- 后续从 JSON 切换到 Markdown、CMS 或数据库时减少改动；
- 首页可只加载精选内容，避免加载完整档案。

---

## 8. 组件设计

### 8.1 通用组件

```text
components/
├── layout/
│   ├── SiteHeader
│   ├── MobileNav
│   ├── SiteFooter
│   └── Section
├── ui/
│   ├── Button
│   ├── Card
│   ├── Tag
│   ├── Badge
│   ├── LinkIcon
│   ├── EmptyState
│   └── LoadingState
├── content/
│   ├── ProjectCard
│   ├── ArchiveCard
│   ├── PublicationCard
│   ├── VideoCard
│   ├── Timeline
│   └── ExternalLinkList
└── archive/
    ├── ArchiveSearch
    ├── ArchiveFilters
    ├── ArchiveGrid
    └── ArchiveDetail
```

### 8.2 不要过度抽象

只有在至少两个页面复用时才抽取通用组件。不要为了“架构漂亮”把简单内容拆成几十层。

---

## 9. 设计系统

### 9.1 设计 Token

统一定义：

```css
:root {
  --color-bg: ...;
  --color-surface: ...;
  --color-text: ...;
  --color-muted: ...;
  --color-primary: ...;
  --color-accent-minecraft: ...;
  --color-accent-research: ...;
  --radius-sm: ...;
  --radius-md: ...;
  --shadow-card: ...;
  --space-1: ...;
  --space-2: ...;
}
```

不得让档案馆和个人主页分别维护完全不同的色彩变量。

### 9.2 视觉分区

同一设计系统下可采用不同内容标签：

- Minecraft / 红石：红石红、铜色、深灰；
- 科研：蓝色、青色或中性色；
- 社区实践：绿色或暖色。

颜色仅作为辅助，不作为唯一分类依据。

---

## 10. 图片和媒体架构

### 10.1 图片策略

- 封面统一宽高比；
- 优先使用 WebP/AVIF；
- 设置宽高避免布局偏移；
- 懒加载；
- 高清图按需加载；
- 重要首页图可预加载，但数量受控。

### 10.2 B站视频

列表页不批量嵌入播放器。

推荐：

```text
封面 + 标题 + 时长/年份 + 简介 + 跳转链接
```

详情页可按需嵌入单个播放器，或仍跳转 B站。

### 10.3 附件和投影

现有附件路径必须保持可访问。迁移时建立清单并执行链接检查。

---

## 11. 搜索与筛选

### 11.1 档案馆

保留现有能力。至少支持：

- 关键词；
- 分类；
- 作者；
- 版本；
- 标签。

### 11.2 全站搜索

本阶段可选。若实现，应将不同类型结果分组：

- 项目；
- 档案；
- 教程；
- 论文。

对于数据规模较小，可在构建时生成搜索索引；无需立即引入外部搜索服务。

---

## 12. 后台与数据写入

### 12.1 继承现有架构

必须先确定后台属于：

- 纯静态本地编辑；
- Git-based CMS；
- Netlify Functions；
- 外部数据库；
- 第三方 CMS；
- 其他。

### 12.2 写入边界

所有公开页面只读。

写操作通过：

```text
Admin UI
   ↓
Authenticated API / Existing CMS
   ↓
Validation
   ↓
Storage
```

禁止：

- 前端直接携带管理员密钥；
- 未认证直接写数据库；
- 将写入接口暴露给所有访客；
- 为合并个人主页而绕过现有权限。

---

## 13. Netlify 架构

### 13.1 构建

保留现有构建设置，除非审计后需要调整。

典型配置：

```toml
[build]
command = "npm run build"
publish = "dist"
```

实际命令和目录以仓库为准。

### 13.2 路由

- 静态多页站点：每个页面生成真实 HTML；
- SPA：配置 catch-all rewrite；
- SSR：使用对应框架的 Netlify adapter/plugin；
- 具体规则必须先于通配规则排列。

### 13.3 环境变量

非敏感公开变量按框架前缀使用：

- Vite：`VITE_`
- Astro：`PUBLIC_`
- Next.js：`NEXT_PUBLIC_`
- Nuxt：`NUXT_PUBLIC_`

密钥不得写入 `netlify.toml` 或前端环境变量。

### 13.4 Deploy Preview

所有合并工作先发布到 Deploy Preview，完成验收后再生产发布。

---

## 14. SEO 架构

每个可索引页面生成：

- `title`
- `description`
- canonical
- Open Graph
- 分享图
- 结构化数据（可选）

推荐标题格式：

```text
页面标题 | wreg
```

档案条目：

```text
档案标题 | 红石档案馆 | wreg
```

后台：

```html
<meta name="robots" content="noindex,nofollow">
```

---

## 15. 测试架构

### 15.1 最小自动化测试

至少覆盖：

1. 首页可渲染；
2. `/archive` 可访问；
3. 档案详情可访问；
4. `/projects` 可访问；
5. 项目详情可访问；
6. `/research` 可访问；
7. 无效 slug 返回 404；
8. 主导航链接正确；
9. 历史路径重定向正确；
10. 构建无失败。

### 15.2 手工验收

- 桌面端；
- 手机端；
- 直接刷新深层路由；
- Deploy Preview；
- 外链；
- 图片；
- 后台登录；
- 档案增删改查；
- 旧链接；
- 页面标题与分享信息。

---

## 16. 迁移与回滚

### 16.1 迁移步骤

1. 备份生产分支和数据；
2. 建立合并分支；
3. 完成现状审计；
4. 建立新全局布局；
5. 将档案馆放入统一布局；
6. 新增个人内容页面；
7. 建立旧路径映射；
8. 执行数据和链接测试；
9. 发布 Deploy Preview；
10. 验收后合并生产。

### 16.2 回滚要求

生产发布前必须确保：

- 可恢复到发布前 commit；
- 档案数据有备份；
- 环境变量没有被覆盖；
- 旧 Netlify 发布记录可回滚；
- 数据迁移脚本可重复执行或可逆。

---

## 17. 架构决策记录

重要决策写入 `docs/adr/`，例如：

```text
ADR-001-keep-existing-framework.md
ADR-002-unified-routing.md
ADR-003-content-data-format.md
ADR-004-admin-authentication.md
```

每个 ADR 记录：

- 背景；
- 决策；
- 替代方案；
- 影响；
- 回滚方式。

---

## 18. 最终架构判断标准

合并完成后，应满足：

1. 访客感觉这是一个完整网站，而不是两个页面拼接。
2. 档案馆仍然是独立、专业、可深入使用的核心板块。
3. 个人主页能把 Minecraft、科研和社区经历串成统一叙事。
4. 新增论文或项目时只需添加内容数据，不必重写页面。
5. 后台安全性不低于合并前。
6. 单一 Netlify 项目可以稳定构建、预览和发布。
