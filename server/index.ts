import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "..", ".env.local") });

import { queryPlayer, detectQueryType } from "../src/lib/query";
import { getRatelimit } from "../src/lib/redis";

const app = express();
const PORT = Number(process.env.API_PORT) || 8001;

app.use(cors());
app.use(express.json());

// ─── Prisma 不可用时安全降级 ───────────────────
let prisma: any = null;
async function getPrisma() {
  if (prisma !== null) return prisma;
  try {
    const mod = await import("../src/lib/db");
    prisma = mod.prisma;
    return prisma;
  } catch {
    prisma = undefined;
    return undefined;
  }
}

// ─── IP 限流（Redis 不可用时降级） ─────────────
async function rateLimit(req: express.Request): Promise<{ ok: boolean; remaining: number }> {
  try {
    const ratelimit = await getRatelimit();
    if (!ratelimit) return { ok: true, remaining: -1 };
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim()
      || req.socket.remoteAddress || "127.0.0.1";
    const { success, remaining } = await ratelimit.limit(ip);
    return { ok: success, remaining };
  } catch {
    return { ok: true, remaining: -1 };
  }
}

// ─── 排行榜 Mock 数据降级 ─────────────────────
import { fetchLeaderboard, fetchSeasons } from "../src/lib/pubg";

const VALID_MODES = ["solo", "solo-fpp", "duo", "duo-fpp", "squad", "squad-fpp"] as const;
const VALID_SHARDS = ["pc-eu", "pc-na", "pc-as", "pc-krjp", "pc-kakao", "pc-sea",
  "pc-oc", "pc-sa", "pc-ru",
  "xbox-as", "xbox-eu", "xbox-na", "xbox-oc",
  "psn-as", "psn-eu", "psn-na", "psn-oc"] as const;

function generateMockLeaderboard(count: number, shard: string, mode: string, season?: string) {
  const tiers = ["Conqueror", "Master", "Diamond", "Platinum", "Gold", "Silver", "Bronze"];

  // 简单的参数哈希，让相同参数产生相同的随机序列
  const seed = (shard + mode + (season || "")).split("").reduce((a, c) => a + c.charCodeAt(0), 0);

  // 简易 LCG 随机
  let rng = seed;
  const rand = () => { rng = (rng * 16807 + 0) % 2147483647; return (rng - 1) / 2147483646; };

  // 区服前缀
  const regionPrefix: Record<string, string> = {
    "pc-as": "AS", "pc-krjp": "KR", "pc-kakao": "KA", "pc-sea": "SEA",
    "pc-eu": "EU", "pc-na": "NA", "pc-oc": "OC", "pc-sa": "SA", "pc-ru": "RU",
  };
  const prefix = regionPrefix[shard] || shard.split("-")[1]?.toUpperCase() || "XX";

  // 根据模式调整名字后缀
  const modeSuffix = mode.includes("squad") ? "Sq" : mode.includes("duo") ? "Du" : "So";
  const names = [
    `${prefix}_GodHunter`, `${prefix}_SniperX${modeSuffix}`, `${prefix}_RushKing`, `${prefix}_ShadowStrike`,
    `${prefix}_PhoenixFire`, `${prefix}_StormBreaker`, `${prefix}_ThunderFall${modeSuffix}`, `${prefix}_WildFang`,
    `${prefix}_IceBorne`, `${prefix}_BlazeRush`, `${prefix}_NightOwl${modeSuffix}`, `${prefix}_SilverArrow`,
    `${prefix}_IronWall`, `${prefix}_FireStorm`, `${prefix}_NeonBlade`, `${prefix}_CoastalWraith`,
    `${prefix}_DesertFox`, `${prefix}_FrostByte`, `${prefix}_LunarEcho`, `${prefix}_VoidWalker`,
  ];

  const baseRP = shard.includes("krjp") || shard.includes("kakao")
    ? 4200 : shard.includes("as") ? 4100 : shard.includes("eu") ? 4000 : 3900;

  const players = [];
  for (let i = 0; i < Math.min(count, names.length); i++) {
    const rp = Math.max(600, baseRP - i * (40 + Math.floor(rand() * 30)));
    const tierIdx = rp >= 3500 ? 0 : rp >= 3000 ? 1 : rp >= 2500 ? 2 :
      rp >= 2000 ? 3 : rp >= 1500 ? 4 : rp >= 1000 ? 5 : 6;
    const subTiers = ["", "I", "II", "III", "IV"];
    const games = 200 + Math.floor(rand() * 300);
    const wins = Math.floor(games * (0.08 + rand() * 0.15));
    const kills = Math.floor(games * (1.5 + rand() * 2.5));
    players.push({
      rank: i + 1,
      name: names[i],
      rp,
      tier: tiers[tierIdx],
      subTier: tierIdx > 0 ? subTiers[Math.floor(rand() * 5)] : "",
      wins,
      games,
      kills,
      damageDealt: Math.floor(200 + rand() * 350),
    });
  }
  return { players, season: season ? `S${season.split("-").pop()}` : "当前赛季" };
}

// ─── 路由 ─────────────────────────────────────

// GET /api/query?q=xxx&season=xxx
app.get("/api/query", async (req, res) => {
  const q = (req.query.q as string)?.trim();
  if (!q || q.length < 2) {
    res.status(400).json({ error: "无效输入" });
    return;
  }

  const season = (req.query.season as string) || undefined;
  const result = await queryPlayer(q, season);

  // 日志（数据库不可用时跳过）
  getPrisma().then(db => {
    if (!db) return;
    db.queryLog.create({
      data: {
        input: q,
        type: result.type || detectQueryType(q),
        ip: req.socket.remoteAddress || "",
        success: !result.error,
      },
    }).catch(() => {});
  });

  res.json(result);
});

// GET /api/history?page=1&q=&type=all
app.get("/api/history", async (req, res) => {
  const page = Number(req.query.page || "1");
  const q = (req.query.q as string || "").trim();
  const type = (req.query.type as string || "all");
  const pageSize = 20;

  const db = await getPrisma();

  // 数据库不可用时返回空数据
  if (!db) {
    res.json({
      logs: [],
      recentPlayers: [],
      pagination: { page, pageSize, total: 0, totalPages: 0 },
      stats: { totalAll: 0, totalSuccess: 0, totalName: 0, totalSteam: 0 },
    });
    return;
  }

  try {
    const where: any = {
      ...(q ? { input: { contains: q } } : {}),
      ...(type !== "all" ? { type } : {}),
    };

    const [total, logs, recentPlayers, stats] = await Promise.all([
      db.queryLog.count({ where }).catch(() => 0),
      db.queryLog.findMany({
        where, orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize, take: pageSize,
        select: { id: true, input: true, type: true, success: true, createdAt: true },
      }).catch(() => []),
      db.player.findMany({
        orderBy: { queriedAt: "desc" }, take: 50,
        select: { name: true, steamId: true, favorite: true, queriedAt: true },
      }).catch(() => []),
      Promise.all([
        db.queryLog.count().catch(() => 0),
        db.queryLog.count({ where: { success: true } }).catch(() => 0),
        db.queryLog.count({ where: { type: "name" } }).catch(() => 0),
        db.queryLog.count({ where: { type: "steamid" } }).catch(() => 0),
      ]),
    ]);

    const [totalAll, totalSuccess, totalName, totalSteam] = stats;
    res.json({
      logs: (logs || []).map((l: any) => ({ ...l, createdAt: l.createdAt?.toISOString?.() ?? l.createdAt })),
      recentPlayers: (recentPlayers || []).map((p: any) => ({ ...p, queriedAt: p.queriedAt?.toISOString?.() ?? p.queriedAt })),
      pagination: { page, pageSize, total: total || 0, totalPages: Math.ceil((total || 0) / pageSize) },
      stats: { totalAll, totalSuccess, totalName, totalSteam },
    });
  } catch {
    res.json({
      logs: [],
      recentPlayers: [],
      pagination: { page, pageSize, total: 0, totalPages: 0 },
      stats: { totalAll: 0, totalSuccess: 0, totalName: 0, totalSteam: 0 },
    });
  }
});

// GET /api/favorites — 列出收藏
app.get("/api/favorites", async (_req, res) => {
  const db = await getPrisma();
  if (!db) {
    res.json([]);
    return;
  }
  try {
    const favorites = await db.player.findMany({
      where: { favorite: true },
      orderBy: { queriedAt: "desc" },
      select: { name: true, steamId: true, queriedAt: true },
      take: 50,
    }).catch(() => []);
    res.json((favorites || []).map((p: any) => ({
      ...p, queriedAt: p.queriedAt?.toISOString?.() ?? p.queriedAt,
    })));
  } catch {
    res.json([]);
  }
});

// POST /api/favorites — 切换收藏
app.post("/api/favorites", async (req, res) => {
  const name: string | undefined = req.body?.name;
  if (!name) {
    res.status(400).json({ error: "invalid name" });
    return;
  }

  const db = await getPrisma();
  if (!db) {
    res.status(503).json({ error: "数据库不可用" });
    return;
  }

  try {
    const nameLower = name.toLowerCase();
    const player = await db.player.findUnique({ where: { nameLower } }).catch(() => null);

    if (!player) {
      await db.player.create({
        data: { name, nameLower, favorite: true },
      }).catch(() => {});
      res.json({ favorited: true });
      return;
    }

    const updated = await db.player.update({
      where: { nameLower },
      data: { favorite: !player.favorite },
    });
    res.json({ favorited: updated.favorite });
  } catch {
    res.status(500).json({ error: "操作失败" });
  }
});

// GET /api/status — PUBG 服务器状态 + Steam 在线人数
app.get("/api/status", async (_req, res) => {
  const result: any = { pubgStatus: "未知", steamOnline: null };
  try {
    const pubgRes = await fetch("https://api.pubg.com/status");
    result.pubgStatus = pubgRes.ok ? "正常运行" : "异常";
  } catch {}
  try {
    const url = process.env.STEAM_API_KEY
      ? `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=578080&key=${process.env.STEAM_API_KEY}`
      : `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=578080`;
    const steamRes = await fetch(url);
    const json: any = await steamRes.json();
    result.steamOnline = json?.response?.player_count ?? null;
  } catch {}
  res.json(result);
});

// ─── 排行榜缓存（6小时 TTL）────────────────────
const leaderboardCache = new Map<string, { data: any; ts: number }>();
const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours

// GET /api/seasons
app.get("/api/seasons", async (_req, res) => {
  try {
    if (!process.env.PUBG_API_KEY) throw new Error("No API key");
    const seasons = await fetchSeasons();
    const list = seasons
      .map((s) => {
        // 从 ID 提取赛季编号：division.bro.official.pc-2018-41 → 41
        const numMatch = s.id.match(/pc-\d{4}-(\d+)/);
        const num = numMatch ? parseInt(numMatch[1]) : null;
        const prefix = num ? `${num} 赛季` : s.displayName;
        return {
          id: s.id,
          name: s.isCurrentSeason ? `${prefix} · 当前` : prefix,
          isCurrent: s.isCurrentSeason,
        };
      })
      .slice(0, 20);
    res.json(list);
  } catch {
    // Fallback: 返回静态赛季列表
    res.json([
      { id: "division.bro.official.pc-2018-35", name: "35 赛季" },
      { id: "division.bro.official.pc-2018-36", name: "36 赛季" },
      { id: "division.bro.official.pc-2018-37", name: "37 赛季" },
      { id: "division.bro.official.pc-2018-38", name: "38 赛季" },
      { id: "division.bro.official.pc-2018-39", name: "39 赛季" },
      { id: "division.bro.official.pc-2018-40", name: "40 赛季" },
      { id: "division.bro.official.pc-2018-41", name: "41 赛季 · 当前" },
    ]);
  }
});

// GET /api/leaderboard?shard=pc-as&mode=squad-fpp&season=xxx
app.get("/api/leaderboard", async (req, res) => {
  const mode = (req.query.mode as string) || "squad-fpp";
  const shard = (req.query.shard as string) || "pc-as";

  if (!VALID_MODES.includes(mode as any)) {
    res.status(400).json({ error: `无效模式: ${mode}` });
    return;
  }
  if (!VALID_SHARDS.includes(shard as any)) {
    res.status(400).json({ error: `无效区服: ${shard}` });
    return;
  }

  const seasonId = req.query.season as string | undefined;

  // 检查缓存
  const cacheKey = `${shard}:${mode}:${seasonId || "latest"}`;
  const cached = leaderboardCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    console.log(`📦 排行榜缓存命中: ${cacheKey}`);
    res.json(cached.data);
    return;
  }

  // 先尝试真实 API
  let data: any = null;
  try {
    if (process.env.PUBG_API_KEY) {
      data = await fetchLeaderboard(shard, mode, seasonId);
    }
  } catch {}

  // 降级到 Mock 数据
  if (!data || !data.players || data.players.length === 0) {
    data = generateMockLeaderboard(20, shard, mode, seasonId);
  }

  const result = {
    ...data,
    shardLabel: shard,
    modeLabel: mode,
    modes: VALID_MODES.map((m) => ({ id: m, label: m })),
    shards: VALID_SHARDS.map((s) => ({ id: s, label: s })),
  };

  // 写入缓存
  leaderboardCache.set(cacheKey, { data: result, ts: Date.now() });
  console.log(`💾 排行榜缓存写入: ${cacheKey} (${leaderboardCache.size} entries)`);

  res.json(result);
});

// ─── 启动 ─────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🎯 PUBG API Backend running on http://0.0.0.0:${PORT}`);
  console.log(`🔑 PUBG_API_KEY: ${process.env.PUBG_API_KEY ? "已配置" : "未配置"}`);
  console.log(`🔑 STEAM_API_KEY: ${process.env.STEAM_API_KEY ? "已配置" : "未配置"}`);
});
