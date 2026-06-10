// Steam Web API 封装 — 解析用户名、获取玩家信息和封禁状态
// Base: https://api.steampowered.com

import { URL } from "url";

const STEAM_API_BASE = "https://api.steampowered.com";
const PUBG_APP_ID = 578080;

function getApiKey(): string {
  const key = process.env.STEAM_API_KEY;
  if (!key) throw new Error("STEAM_API_KEY 环境变量未设置");
  return key;
}

// ====== 类型定义 ======

export interface SteamBanInfo {
  vacBanned: boolean;
  numberOfVacBans: number;
  daysSinceLastBan: number;
  numberOfGameBans: number;
  communityBanned: boolean;
  economyBan: string;
}

export interface SteamPlayerInfo {
  steamId: string;
  personaName: string;
  avatarUrl: string;
  profileUrl: string;
  pubgPlaytimeMinutes: number;
  pubgPlaytime2wMinutes: number;
  bans: SteamBanInfo;
}

// ====== 内部 HTTP 请求 ======

async function steamApiGet<T>(
  endpoint: string,
  params: Record<string, string>
): Promise<T | null> {
  const key = getApiKey();
  const url = new URL(`${STEAM_API_BASE}/${endpoint}`);
  url.searchParams.set("key", key);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString());
  if (!res.ok) {
    console.warn(`Steam API ${endpoint} 返回 ${res.status}`);
    return null;
  }

  const body = await res.json();
  return body as T;
}

// ====== 导出函数 ======

/**
 * 用 ISteamUser/ResolveVanityURL/v1 解析 PUBG 昵称对应的 Steam64 ID。
 * 返回 steamId 或 null（未找到）。
 */
export async function resolveSteamVanityUrl(
  name: string
): Promise<string | null> {
  const data = await steamApiGet<{
    response: { success: number; steamid?: string; message?: string };
  }>("ISteamUser/ResolveVanityURL/v1/", {
    vanityurl: name,
    url_type: "1", // 1 = 个人资料自定义 URL
  });

  if (!data) return null;
  if (data.response.success !== 1 || !data.response.steamid) {
    return null;
  }

  return data.response.steamid;
}

/**
 * 获取一个 Steam 玩家的详细信息（总结、封禁、PUBG 游戏时长）。
 * 并行调用 GetPlayerSummaries/v2、GetPlayerBans/v1、GetOwnedGames/v1。
 * 返回 SteamPlayerInfo 或 null。
 */
export async function fetchSteamPlayer(
  steamId: string
): Promise<SteamPlayerInfo | null> {
  const key = getApiKey();

  const [summaryRes, bansRes, gamesRes] = await Promise.all([
    // 1. 玩家概要 — personaName, avatar, profileUrl
    steamApiGet<{
      response: {
        players: {
          steamid: string;
          personaname: string;
          avatarfull: string;
          profileurl: string;
        }[];
      };
    }>("ISteamUser/GetPlayerSummaries/v2/", {
      steamids: steamId,
    }),

    // 2. 封禁信息
    steamApiGet<{
      players: {
        SteamId: string;
        CommunityBanned: boolean;
        VACBanned: boolean;
        NumberOfVACBans: number;
        DaysSinceLastBan: number;
        NumberOfGameBans: number;
        EconomyBan: string;
      }[];
    }>("ISteamUser/GetPlayerBans/v1/", {
      steamids: steamId,
    }),

    // 3. 拥有的游戏 — 找 PUBG 游戏时长
    steamApiGet<{
      response: {
        games?: {
          appid: number;
          playtime_forever: number;
          playtime_2weeks?: number;
        }[];
      };
    }>("IPlayerService/GetOwnedGames/v1/", {
      steamid: steamId,
      include_appinfo: "false",
      include_played_free_games: "false",
      appids_filter: String(PUBG_APP_ID),
    }),
  ]);

  // 从概要获取基本信息
  const player = summaryRes?.response?.players?.[0];
  if (!player) return null;

  // 从封禁接口获取封禁数据
  const ban = bansRes?.players?.[0];
  const bans: SteamBanInfo = ban
    ? {
        vacBanned: ban.VACBanned,
        numberOfVacBans: ban.NumberOfVACBans,
        daysSinceLastBan: ban.DaysSinceLastBan,
        numberOfGameBans: ban.NumberOfGameBans,
        communityBanned: ban.CommunityBanned,
        economyBan: ban.EconomyBan,
      }
    : {
        vacBanned: false,
        numberOfVacBans: 0,
        daysSinceLastBan: 0,
        numberOfGameBans: 0,
        communityBanned: false,
        economyBan: "none",
      };

  // 从游戏列表中取 PUBG 时长
  const pubg = gamesRes?.response?.games?.[0];
  // playtime_forever 单位：分钟
  const pubgPlaytimeMinutes = pubg?.playtime_forever ?? 0;
  // playtime_2weeks 单位：分钟 （文档说 2.0+ 版本后改成了分钟，但可能不存在）
  const pubgPlaytime2wMinutes = pubg?.playtime_2weeks ?? 0;

  return {
    steamId: player.steamid,
    personaName: player.personaname,
    avatarUrl: player.avatarfull,
    profileUrl: player.profileurl,
    pubgPlaytimeMinutes,
    pubgPlaytime2wMinutes,
    bans,
  };
}
