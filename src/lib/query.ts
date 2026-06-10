/**
 * 查询核心逻辑
 *
 * 协调 PUBG API、Steam API、数据库与 Redis 缓存，
 * 统一处理 name / steamid 两种查询方式。
 */

import { prisma } from "./db";
import { getCached, setCached } from "./redis";
import {
  fetchPubgPlayerByName,
  fetchNormalSeason,
  fetchRankedSeason,
  fetchLifetimeStats,
  fetchSeasons,
  getCurrentSeasonId,
  fetchRecentMatches,
  fetchSurvivalMastery,
  fetchWeaponMastery,
  fetchClan,
  fetchBestRankPoints,
} from "./pubg";
import type {
  SeasonInfo,
  SeasonStats,
  RankedStats,
  LifetimeStats,
  MatchSummary,
  SurvivalMastery,
  WeaponMastery,
  ClanInfo,
} from "./pubg";
import { fetchSteamPlayer, resolveSteamVanityUrl } from "./steam";
import type { SteamPlayerInfo } from "./steam";

// ====== 公开类型 ======

export interface QueryResult {
  type: "name" | "steamid";
  input: string;
  pubg?: { id: string; name: string; banType: string };
  steam?: SteamPlayerInfo;
  seasons?: SeasonInfo[];
  normalStats?: SeasonStats;
  rankedStats?: RankedStats;
  lifetimeStats?: LifetimeStats;
  survivalMastery?: SurvivalMastery;
  weaponMastery?: WeaponMastery[];
  recentMatches?: MatchSummary[];
  clan?: ClanInfo;
  bestRankPoints?: number;
  error?: string;
  fromCache: boolean;
}

// ====== 内部常量 ======

/** 缓存键前缀（name 与 steamid 分开避免冲突） */
const CACHE_PREFIX = "query";

// ====== 查询类型检测 ======

/**
 * 判断输入类型：
 * - 17 位纯数字 → steamid
 * - 其余 → name
 */
export function detectQueryType(input: string): "name" | "steamid" {
  return /^\d{17}$/.test(input.trim()) ? "steamid" : "name";
}

// ====== 缓存工具 ======

function cacheKey(type: "name" | "steamid", value: string): string {
  return `${CACHE_PREFIX}:${type}:${value.toLowerCase()}`;
}

// ====== 核心入口 ======

/**
 * 查询玩家数据（name 或 steamid 自动识别）。
 *
 * @param rawInput   用户输入的原始字符串
 * @param seasonId   可选，指定赛季 ID；不传则自动取当前赛季
 * @param bypassCache 跳过 Redis 缓存，强制刷新
 */
export async function queryPlayer(
  rawInput: string,
  seasonId?: string,
  bypassCache: boolean = false,
): Promise<QueryResult> {
  const input = rawInput.trim();
  const type = detectQueryType(input);

  // --- 缓存检查 ---
  if (!bypassCache) {
    const cached = await getCached<QueryResult>(cacheKey(type, input));
    if (cached) {
      return { ...cached, fromCache: true };
    }
  }

  // --- 分发查询 ---
  const result =
    type === "name"
      ? await queryByName(input, seasonId, bypassCache)
      : await queryBySteamId(input, seasonId, bypassCache);

  return result;
}

// ====== 名称查询 ======

async function queryByName(
  name: string,
  seasonId?: string,
  _bypassCache?: boolean,
): Promise<QueryResult> {
  const nameLower = name.toLowerCase();
  const result: QueryResult = { type: "name", input: name, fromCache: false };

  try {
    /* 1. 从 DB 查已知玩家（获取正确的大小写） */
    const knownPlayer = await prisma.player
      .findUnique({ where: { nameLower } })
      .catch(() => null);

    const correctName = knownPlayer?.name ?? name;

    /* 2. 调用 PUBG API */
    const pubgPlayer = await fetchPubgPlayerByName(correctName);
    if (!pubgPlayer) {
      result.error = `未找到 PUBG 玩家: ${name}`;
      return result;
    }

    result.pubg = {
      id: pubgPlayer.id,
      name: pubgPlayer.name,
      banType: pubgPlayer.banType,
    };

    /* 3. 并行获取赛季、统计、专精等数据 */
    const resolvedSeasonId =
      seasonId ?? (await getCurrentSeasonId().catch(() => undefined));

    const tasks: Promise<void>[] = [];

    tasks.push(
      // 赛季列表
      fetchSeasons()
        .then((s) => {
          result.seasons = s;
        })
        .catch(() => {}),
      // 生涯统计
      fetchLifetimeStats(pubgPlayer.id)
        .then((s) => {
          result.lifetimeStats = s || undefined;
        })
        .catch(() => {}),
      // 最近比赛
      fetchRecentMatches(pubgPlayer.id)
        .then((m) => {
          result.recentMatches = m;
        })
        .catch(() => {}),
      // 生存专精
      fetchSurvivalMastery(pubgPlayer.id)
        .then((s) => {
          result.survivalMastery = s || undefined;
        })
        .catch(() => {}),
      // 武器专精
      fetchWeaponMastery(pubgPlayer.id)
        .then((w) => {
          result.weaponMastery = w;
        })
        .catch(() => {}),
      // 历史最高排位分
      fetchBestRankPoints(pubgPlayer.id)
        .then((rp) => {
          result.bestRankPoints = rp;
        })
        .catch(() => {}),
    );

    if (resolvedSeasonId) {
      tasks.push(
        fetchNormalSeason(pubgPlayer.id, resolvedSeasonId)
          .then((s) => {
            result.normalStats = s || undefined;
          })
          .catch(() => {}),
        fetchRankedSeason(pubgPlayer.id, resolvedSeasonId)
          .then((s) => {
            result.rankedStats = s || undefined;
          })
          .catch(() => {}),
      );
    }

    if (pubgPlayer.clanId) {
      tasks.push(
        fetchClan(pubgPlayer.clanId)
          .then((c) => {
            result.clan = c || undefined;
          })
          .catch(() => {}),
      );
    }

    await Promise.all(tasks);

    /* 4. Steam 数据（如果 PUBG 名称可解析为 Steam 自定义 URL） */
    const steamId = await resolveSteamVanityUrl(pubgPlayer.name).catch(
      () => null,
    );
    if (steamId) {
      const steamData = await fetchSteamPlayer(steamId).catch(() => null);
      if (steamData) {
        result.steam = steamData;
      }
    }

    /* 5. 写入 DB */
    await prisma.player
      .upsert({
        where: { nameLower },
        create: {
          id: pubgPlayer.id,
          name: pubgPlayer.name,
          nameLower,
          steamId: steamId ?? undefined,
        },
        update: {
          name: pubgPlayer.name,
          steamId: steamId ?? undefined,
        },
      })
      .catch(() => {});

    /* 6. 写入 Redis 缓存 */
    await setCached(cacheKey("name", name), result).catch(() => {});
  } catch (err) {
    result.error = err instanceof Error ? err.message : "查询失败（name）";
  }

  return result;
}

// ====== Steam ID 查询 ======

async function queryBySteamId(
  steamId: string,
  seasonId?: string,
  _bypassCache?: boolean,
): Promise<QueryResult> {
  const result: QueryResult = {
    type: "steamid",
    input: steamId,
    fromCache: false,
  };

  try {
    /* 1. Steam API */
    const steamData = await fetchSteamPlayer(steamId);
    if (!steamData) {
      result.error = `未找到 Steam 玩家: ${steamId}`;
      return result;
    }
    result.steam = steamData;

    /* 2. 用 Steam 昵称尝试搜索 PUBG 玩家 */
    const pubgPlayer = await fetchPubgPlayerByName(steamData.personaName);
    if (pubgPlayer) {
      result.pubg = {
        id: pubgPlayer.id,
        name: pubgPlayer.name,
        banType: pubgPlayer.banType,
      };

      /* 3. 并行拉取数据 */
      const resolvedSeasonId =
        seasonId ?? (await getCurrentSeasonId().catch(() => undefined));

      const tasks: Promise<void>[] = [];

      tasks.push(
        fetchSeasons()
          .then((s) => {
            result.seasons = s;
          })
          .catch(() => {}),
        fetchLifetimeStats(pubgPlayer.id)
          .then((s) => {
            result.lifetimeStats = s || undefined;
          })
          .catch(() => {}),
        fetchRecentMatches(pubgPlayer.id)
          .then((m) => {
            result.recentMatches = m;
          })
          .catch(() => {}),
        fetchSurvivalMastery(pubgPlayer.id)
          .then((s) => {
            result.survivalMastery = s || undefined;
          })
          .catch(() => {}),
        fetchWeaponMastery(pubgPlayer.id)
          .then((w) => {
            result.weaponMastery = w;
          })
          .catch(() => {}),
        fetchBestRankPoints(pubgPlayer.id)
          .then((rp) => {
            result.bestRankPoints = rp;
          })
          .catch(() => {}),
      );

      if (resolvedSeasonId) {
        tasks.push(
          fetchNormalSeason(pubgPlayer.id, resolvedSeasonId)
            .then((s) => {
              result.normalStats = s || undefined;
            })
            .catch(() => {}),
          fetchRankedSeason(pubgPlayer.id, resolvedSeasonId)
            .then((s) => {
              result.rankedStats = s || undefined;
            })
            .catch(() => {}),
        );
      }

      if (pubgPlayer.clanId) {
        tasks.push(
          fetchClan(pubgPlayer.clanId)
            .then((c) => {
              result.clan = c || undefined;
            })
            .catch(() => {}),
        );
      }

      await Promise.all(tasks);

      /* 4. 关联 steamId 到 DB */
      await prisma.player
        .upsert({
          where: { nameLower: pubgPlayer.name.toLowerCase() },
          create: {
            id: pubgPlayer.id,
            name: pubgPlayer.name,
            nameLower: pubgPlayer.name.toLowerCase(),
            steamId,
          },
          update: {
            steamId,
          },
        })
        .catch(() => {});
    }

    /* 5. 写入 Redis 缓存（即使没找到 PUBG 玩家也有 Steam 数据可缓存） */
    await setCached(cacheKey("steamid", steamId), result).catch(() => {});
  } catch (err) {
    result.error = err instanceof Error ? err.message : "查询失败（steamid）";
  }

  return result;
}
