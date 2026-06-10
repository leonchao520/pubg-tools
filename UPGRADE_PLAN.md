# PUBG Tools → PUBG.BAR 升级实施计划

> **Goal:** 将 PUBG Tools 从简单的 Next.js 前端+Express代理升级为完整的 PUBG 数据查询平台（对标 pubgcode）

**架构：** Next.js 16 App Router（保留）+ Express API 服务 + PostgreSQL + Redis + Prisma ORM。保持 shadcn/ui light theme 风格，不采用 pubgcode 的暗色主题。

**技术栈：** Next.js 16 + shadcn/ui + Tailwind v4 + pnpm | Express + Prisma + PostgreSQL 16 + Redis 7

---

### Phase 1: 基础设施 — 数据库 & 缓存

#### Task 1.1: 安装依赖
**操作：** 安装 Prisma、PostgreSQL 相关包、Redis 包、Steam 相关
- `pnpm add @prisma/client ioredis @upstash/ratelimit @upstash/redis`
- `pnpm add -D prisma tsx`
- 创建 `/root/.openclaw/workspace/code/pubg-tools/prisma/schema.prisma`

**文件：**
- Create: `prisma/schema.prisma`（3 张表：Player, QueryLog, PlayerCache）
- Modify: `package.json`（scripts 加 db:generate, db:push）
- Create: `src/lib/db.ts`
- Create: `src/lib/redis.ts`
- Create: `src/lib/playerCache.ts`

#### Task 1.2: Express API 升级
**操作：** 重写 server/index.js 为完整 API 服务
- 路由：`/api/query`, `/api/history`, `/api/favorites`, `/api/status`, `/api/leaderboard`
- 集成 Prisma + Redis
- 限流 + 签名验证
- 移除旧的 pubg-api.ts 代理逻辑

**文件：**
- Rewrite: `server/index.js` → 完整 Express API
- Create: `src/lib/pubg.ts`（完整 PUBG API 封装：玩家、赛季、排行、精通、战队）
- Create: `src/lib/steam.ts`（Steam API 封装）
- Create: `src/lib/query.ts`（查询核心逻辑）
- Create: `src/lib/sign.ts` + `src/lib/sign-client.ts`（API签名）

#### Task 1.3: 前端页面升级
**操作：** 升级所有页面，对标 pubgcode 功能，保持 light theme

**文件：**
- Rewrite: `src/app/page.tsx`（主页→搜索优先+三Tab结果展示+服务器状态+功能说明）
- Rewrite: `src/app/player/page.tsx`（玩家查询→三Tab结果页+弹窗详情）
- Rewrite: `src/app/leaderboard/page.tsx`（排行榜→真实 API 数据）
- Rewrite: `src/app/status/page.tsx`（服务器状态页）
- Create: `src/app/history/page.tsx`（查询历史页）
- Create: 新的组件文件（ResultCard, MatchDetailModal, StatsPanel 等）

#### Task 1.4: 部署配置
**文件：**
- Create: `docker-compose.yml`
- Create: `Dockerfile`
- Modify: `/etc/nginx/sites-available/pubg-tools`
- Modify: `ecosystem.config.cjs`

---

## 执行顺序

Phase 1.1 → 1.2 → 1.3 → 1.4

每个阶段内部的小任务按依赖顺序进行。
