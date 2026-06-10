# PUBG Tools — 绝地求生数据查询站

查询 PUBG 玩家战绩、封禁状态、赛季统计、武器精通、Steam 数据等。

## 技术栈

| 层次 | 技术 |
|------|------|
| 前端 | Next.js 16 (App Router) + shadcn/ui + Tailwind v4 |
| 后端 API | Express 5 + TypeScript (tsx) |
| 数据库 | PostgreSQL 16 + Prisma ORM |
| 缓存/限流 | Redis 7 (Upstash / 自托管) |
| 包管理 | pnpm |
| 部署 | Nginx + PM2 / Docker |

## 功能

- **玩家查询**：输入 PUBG 昵称或 Steam64 ID，查询封禁状态、赛季战绩、生涯统计
- **三 Tab 结果页**：总览 / 统计 / 战绩，展示 K/D、伤害、排名、武器精通等
- **Steam 集成**：VAC 封禁、PUBG 游戏时长、头像信息
- **竞技排行榜**：按模式 (solo/duo/squad)、区服 (pc-as/pc-na 等) 筛选
- **查询历史**：分页查看历史查询记录
- **收藏功能**：收藏常用玩家
- **服务器状态**：PUBG 官方 API + Steam 在线人数

## 快速启动

### 前置要求
- Node.js 20+
- PostgreSQL 16
- Redis 7
- PUBG_API_KEY（[申请](https://developer.pubg.com/)）
- STEAM_API_KEY（[申请](https://steamcommunity.com/dev/apikey)）

### 本地开发

```bash
pnpm install
cp .env.example .env.local  # 编辑填入 API Key
pnpm db:generate
pnpm db:push
pnpm dev
```

### 生产部署 (PM2)

```bash
pnpm build
pm2 start ecosystem.config.cjs
```

### Docker 部署

```bash
docker compose up -d --build
```

## API 路由

| 路由 | 说明 |
|------|------|
| `GET /api/query?q=xxx` | 玩家查询 |
| `GET /api/history?page=1` | 查询历史 |
| `GET /api/favorites` | 收藏列表 |
| `POST /api/favorites` | 切换收藏 |
| `GET /api/status` | 服务器状态 |
| `GET /api/leaderboard?shard=pc-as&mode=squad-fpp` | 排行榜 |
