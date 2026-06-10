// PUBG 官方 API 完整封装
// API 文档: https://documentation.pubg.com/
// 使用 Bearer Token 认证，环境变量 PUBG_API_KEY

// ====== 类型定义 ======

export interface GameModeStats {
  kills: number;
  wins: number;
  assists: number;
  top10s: number;
  matches: number;
  kda: number;
  damageDealt: number;
  avgRank: number;
  headshotKills: number;
  roadKills: number;
  teamKills: number;
  longestKill: number;
  timeSurvived: number;
  suicides: number;
}

export interface TierInfo {
  tier: string;
  subTier: string;
}

export interface SeasonInfo {
  id: string;
  displayName: string;
  isCurrentSeason: boolean;
}

export interface PubgPlayerData {
  id: string;
  name: string;
  banType: string;
  clanId?: string;
}

export interface SeasonStats {
  seasonId: string;
  seasonName: string;
  stats: Record<string, GameModeStats>;
}

export interface RankedStats {
  stats: Record<string, GameModeStats & { currentTier: TierInfo; rankPoints: number }>;
}

export interface LifetimeStats extends GameModeStats {
  currentTier?: TierInfo;
  rankPoints?: number;
}

export interface MatchSummary {
  id: string;
  mapName: string;
  gameMode: string;
  createdAt: string;
  duration: number;
  rank: number;
  kills: number;
  assists: number;
  damageDealt: number;
  dBNOs: number;
  headshotKills: number;
  longestKill: number;
  revives: number;
  walkDistance: number;
  rideDistance: number;
  swimDistance: number;
  surviveTime: number;
  heals: number;
  boosts: number;
  winPlace: number;
  deathType: string;
  teamKills: number;
  weaponsAcquired: number;
}

export interface SurvivalMastery {
  level: number;
  totalXp: number;
}

export interface WeaponMastery {
  weaponId: string;
  weaponName: string;
  level: number;
  totalKills: number;
  totalDamage: number;
}

export interface ClanInfo {
  clanId: string;
  clanName: string;
  clanTag: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  rp: number;
  tier: string;
  subTier: string;
  wins: number;
  games: number;
  kills: number;
  damageDealt: number;
}

// ====== 常量 ======

export const GAME_MODE_LABELS: Record<string, string> = {
  solo: 'Solo TPP',
  'solo-fpp': 'Solo FPP',
  duo: 'Duo TPP',
  'duo-fpp': 'Duo FPP',
  squad: 'Squad TPP',
  'squad-fpp': 'Squad FPP',
  competitive: 'Competitive',
  tdm: 'TDM',
  war: 'War Mode',
  zombie: 'Zombie',
};

export const SHARD_LABELS: Record<string, string> = {
  steam: 'Steam',
  kakao: 'Kakao',
  xbox: 'XBOX',
  psn: 'PSN',
};

// ====== 内部工具 ======

/** 获取 API Key */
function getApiKey(): string {
  const key = process.env.PUBG_API_KEY;
  if (!key) {
    throw new Error('PUBG_API_KEY environment variable not set');
  }
  return key;
}

/** 标准化 shardId */
function resolveShardId(platform: string = 'steam'): string {
  if (platform === 'kakao') return 'kakao';
  if (platform === 'xbox') return 'xbox';
  if (platform === 'psn') return 'psn';
  return 'steam';
}

/** 构建请求头 */
function buildHeaders(): HeadersInit {
  return {
    'Accept': 'application/vnd.api+json',
    'Authorization': `Bearer ${getApiKey()}`,
  };
}

/** 通用 GET 请求 */
async function pubgGet<T>(path: string, _revalidate: number = 60): Promise<T> {
  const url = `https://api.pubg.com${path}`;
  const res = await fetch(url, {
    headers: buildHeaders(),
  });
  if (!res.ok) {
    let errorMsg = `PUBG API ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`;
    try {
      const body = await res.json();
      if (body.errors?.[0]?.title) {
        errorMsg = body.errors[0].title;
      } else if (body.errors?.[0]?.detail) {
        errorMsg = body.errors[0].detail;
      }
    } catch {
      // ignore parse errors
    }
    throw new Error(errorMsg);
  }
  return res.json() as Promise<T>;
}

// ====== 赛季工具 ======

/**
 * 从赛季 ID 中提取可读的日期/季节名称
 * 示例: division.bro.official.pc-2018-02 -> 2018-02
 */
export function extractSeasonDate(seasonId: string): string {
  // PC season format: division.bro.official.pc-2018-02
  const pcMatch = seasonId.match(/pc-(\d{4}-\d{2})/);
  if (pcMatch) {
    const [year, month] = pcMatch[1].split('-').map(Number);
    const seasonNum = Math.ceil(month / 2);
    return `${year} 赛季${seasonNum}`;
  }

  // Console season format: division.bro.official.psn-2018-02
  const consoleMatch = seasonId.match(/(?:psn|xbox)-(\d{4}-\d{2})/);
  if (consoleMatch) {
    const [year, month] = consoleMatch[1].split('-').map(Number);
    const seasonNum = Math.ceil(month / 2);
    return `${year} S${seasonNum}`;
  }

  // Fallback: extract any year pattern
  const yearMatch = seasonId.match(/(\d{4})[-.]?(\d{2})?/);
  if (yearMatch) {
    const year = yearMatch[1];
    const month = yearMatch[2];
    return month ? `${year} S${Math.ceil(Number(month) / 2)}` : year;
  }

  return seasonId;
}

/**
 * 排序并编号赛季列表
 * 按赛季 ID 倒序排列（最新的在前），并标记当前赛季
 */
export function sortAndNumberSeasons(seasons: SeasonInfo[]): SeasonInfo[] {
  return seasons
    .filter((s) => !s.id.includes('offseason') && !s.id.includes('division.bro.official.2017-0'))
    .sort((a, b) => b.id.localeCompare(a.id))
    .map((s, i) => ({
      ...s,
      displayName: extractSeasonDate(s.id),
    }));
}

// ====== 赛季 API ======

/**
 * 获取所有赛季列表
 */
export async function fetchSeasons(platform: string = 'steam'): Promise<SeasonInfo[]> {
  const shardId = resolveShardId(platform);
  const response = await pubgGet<{
    data: {
      id: string;
      type: string;
      attributes: { isCurrentSeason: boolean; isOffseason: boolean };
    }[];
  }>(`/shards/${shardId}/seasons`, 3600);

  return response.data
    .filter((s) => !s.attributes.isOffseason)
    .map((s) => ({
      id: s.id,
      displayName: extractSeasonDate(s.id),
      isCurrentSeason: s.attributes.isCurrentSeason,
    }));
}

/**
 * 获取当前赛季 ID
 */
export async function getCurrentSeasonId(platform: string = 'steam'): Promise<string> {
  const seasons = await fetchSeasons(platform);
  const current = seasons.find((s) => s.isCurrentSeason);
  if (!current) {
    // Fallback: return the first (latest) season
    return seasons[0]?.id ?? '';
  }
  return current.id;
}

// ====== 玩家 API ======

/**
 * 通过玩家名称搜索玩家
 */
export async function fetchPubgPlayerByName(
  name: string,
  platform: string = 'steam'
): Promise<PubgPlayerData | null> {
  const shardId = resolveShardId(platform);
  try {
    const response = await pubgGet<{
      data: {
        id: string;
        attributes: {
          name: string;
          banType: string;
          clanId?: string;
        };
      }[];
    }>(
      `/shards/${shardId}/players?filter[playerNames]=${encodeURIComponent(name)}`,
      30
    );

    if (!response.data || response.data.length === 0) {
      return null;
    }

    const player = response.data[0];
    return {
      id: player.id,
      name: player.attributes.name,
      banType: player.attributes.banType,
      clanId: player.attributes.clanId,
    };
  } catch (err) {
    // Player not found or other error
    if (err instanceof Error && err.message.includes('404')) {
      return null;
    }
    throw err;
  }
}

// ====== 赛季统计 API ======

/**
 * 获取玩家普通赛季数据
 */
export async function fetchNormalSeason(
  playerId: string,
  seasonId: string,
  platform: string = 'steam'
): Promise<SeasonStats> {
  const shardId = resolveShardId(platform);
  const response = await pubgGet<{
    data: {
      type: string;
      id: string;
      attributes: {
        gameModeStats: Record<
          string,
          {
            kills: number;
            wins: number;
            assists: number;
            top10s: number;
            roundsPlayed: number;
            damageDealt: number;
            avgRank: number;
            headshotKills: number;
            roadKills: number;
            teamKills: number;
            longestKill: number;
            timeSurvived: number;
            suicides: number;
          }
        >;
      };
    };
  }>(`/shards/${shardId}/players/${playerId}/seasons/${seasonId}`, 300);

  const rawStats = response.data.attributes.gameModeStats;

  const stats: Record<string, GameModeStats> = {};
  for (const [mode, s] of Object.entries(rawStats)) {
    const kills = s.kills ?? 0;
    const matches = s.roundsPlayed ?? 0;
    stats[mode] = {
      kills,
      wins: s.wins ?? 0,
      assists: s.assists ?? 0,
      top10s: s.top10s ?? 0,
      matches,
      kda: matches > 0 ? (kills + s.assists) / matches : 0,
      damageDealt: s.damageDealt ?? 0,
      avgRank: s.avgRank ?? 0,
      headshotKills: s.headshotKills ?? 0,
      roadKills: s.roadKills ?? 0,
      teamKills: s.teamKills ?? 0,
      longestKill: s.longestKill ?? 0,
      timeSurvived: s.timeSurvived ?? 0,
      suicides: s.suicides ?? 0,
    };
  }

  return {
    seasonId,
    seasonName: extractSeasonDate(seasonId),
    stats,
  };
}

/**
 * 获取玩家排位赛数据
 * 排位数据包含段位信息
 */
export async function fetchRankedSeason(
  playerId: string,
  seasonId: string,
  platform: string = 'steam'
): Promise<RankedStats | null> {
  const shardId = resolveShardId(platform);
  try {
    const response = await pubgGet<{
      data: {
        attributes: {
          rankedGameModeStats: Record<
            string,
            {
              kills: number;
              wins: number;
              assists: number;
              top10s: number;
              roundsPlayed: number;
              damageDealt: number;
              avgRank: number;
              headshotKills: number;
              roadKills: number;
              teamKills: number;
              longestKill: number;
              timeSurvived: number;
              suicides: number;
              currentTier: { tier: string; subTier: string };
              currentRankPoint: number;
            }
          >;
        };
      };
    }>(
      `/shards/${shardId}/players/${playerId}/seasons/${seasonId}`,
      300
    );

    const rankedStats = response.data.attributes.rankedGameModeStats;
    if (!rankedStats || Object.keys(rankedStats).length === 0) {
      return null;
    }

    const stats: Record<string, GameModeStats & { currentTier: TierInfo; rankPoints: number }> = {};
    for (const [mode, s] of Object.entries(rankedStats)) {
      const kills = s.kills ?? 0;
      const matches = s.roundsPlayed ?? 0;
      stats[mode] = {
        kills,
        wins: s.wins ?? 0,
        assists: s.assists ?? 0,
        top10s: s.top10s ?? 0,
        matches,
        kda: matches > 0 ? (kills + s.assists) / matches : 0,
        damageDealt: s.damageDealt ?? 0,
        avgRank: s.avgRank ?? 0,
        headshotKills: s.headshotKills ?? 0,
        roadKills: s.roadKills ?? 0,
        teamKills: s.teamKills ?? 0,
        longestKill: s.longestKill ?? 0,
        timeSurvived: s.timeSurvived ?? 0,
        suicides: s.suicides ?? 0,
        currentTier: s.currentTier ?? { tier: 'Unranked', subTier: '0' },
        rankPoints: s.currentRankPoint ?? 0,
      };
    }

    return { stats };
  } catch {
    // Ranked stats may not be available for all players/seasons
    return null;
  }
}

/**
 * 获取玩家生涯总统计数据
 */
export async function fetchLifetimeStats(
  playerId: string,
  platform: string = 'steam'
): Promise<LifetimeStats | null> {
  const shardId = resolveShardId(platform);
  try {
    const response = await pubgGet<{
      data: {
        attributes: {
          gameModeStats: Record<
            string,
            {
              kills: number;
              wins: number;
              assists: number;
              top10s: number;
              roundsPlayed: number;
              damageDealt: number;
              avgRank: number;
              headshotKills: number;
              roadKills: number;
              teamKills: number;
              longestKill: number;
              timeSurvived: number;
              suicides: number;
            }
          >;
          bestRankPoint: number;
        };
      };
    }>(`/shards/${shardId}/players/${playerId}/seasons/lifetime`, 300);

    const rawStats = response.data.attributes.gameModeStats;
    if (!rawStats || Object.keys(rawStats).length === 0) {
      return null;
    }

    // Aggregate all game modes into a single lifetime summary
    let totalKills = 0;
    let totalWins = 0;
    let totalAssists = 0;
    let totalTop10s = 0;
    let totalMatches = 0;
    let totalDamageDealt = 0;
    let totalHeadshotKills = 0;
    let totalRoadKills = 0;
    let totalTeamKills = 0;
    let totalSuicides = 0;
    let totalTimeSurvived = 0;
    let maxLongestKill = 0;
    let totalAvgRankSum = 0;
    let totalAvgRankCount = 0;

    for (const s of Object.values(rawStats)) {
      totalKills += s.kills ?? 0;
      totalWins += s.wins ?? 0;
      totalAssists += s.assists ?? 0;
      totalTop10s += s.top10s ?? 0;
      totalMatches += s.roundsPlayed ?? 0;
      totalDamageDealt += s.damageDealt ?? 0;
      totalHeadshotKills += s.headshotKills ?? 0;
      totalRoadKills += s.roadKills ?? 0;
      totalTeamKills += s.teamKills ?? 0;
      totalSuicides += s.suicides ?? 0;
      totalTimeSurvived += s.timeSurvived ?? 0;
      maxLongestKill = Math.max(maxLongestKill, s.longestKill ?? 0);
      if (s.avgRank > 0) {
        totalAvgRankSum += s.avgRank * (s.roundsPlayed ?? 1);
        totalAvgRankCount += s.roundsPlayed ?? 1;
      }
    }

    const bestRankPoint = response.data.attributes.bestRankPoint ?? 0;

    return {
      kills: totalKills,
      wins: totalWins,
      assists: totalAssists,
      top10s: totalTop10s,
      matches: totalMatches,
      kda: totalMatches > 0 ? (totalKills + totalAssists) / totalMatches : 0,
      damageDealt: totalDamageDealt,
      avgRank: totalAvgRankCount > 0 ? totalAvgRankSum / totalAvgRankCount : 0,
      headshotKills: totalHeadshotKills,
      roadKills: totalRoadKills,
      teamKills: totalTeamKills,
      longestKill: maxLongestKill,
      timeSurvived: totalTimeSurvived,
      suicides: totalSuicides,
      rankPoints: bestRankPoint,
    };
  } catch {
    return null;
  }
}

// ====== 最近比赛 ======

/**
 * 获取玩家最近比赛摘要列表
 */
export async function fetchRecentMatches(
  playerId: string,
  count: number = 10,
  platform: string = 'steam'
): Promise<MatchSummary[]> {
  const shardId = resolveShardId(platform);

  // Step 1: Get player data (contains match IDs)
  const playerResponse = await pubgGet<{
    data: {
      relationships: {
        matches: {
          data: { id: string; type: string }[];
        };
      };
    };
  }>(`/shards/${shardId}/players/${playerId}`, 30);

  const matchIds = playerResponse.data.relationships.matches.data
    .slice(0, count)
    .map((m) => m.id);

  if (matchIds.length === 0) {
    return [];
  }

  // Step 2: Fetch each match in parallel (limited concurrency)
  const matchResults = await Promise.allSettled(
    matchIds.map((matchId) =>
      pubgGet<{
        data: {
          id: string;
          attributes: {
            mapName: string;
            gameMode: string;
            createdAt: string;
            duration: number;
          };
          relationships: {
            rosters: { data: { id: string; type: string }[] };
          };
        };
        included: (
          | {
              type: 'participant';
              id: string;
              attributes: {
                stats: Record<string, unknown>;
              };
            }
          | {
              type: 'roster';
              id: string;
              attributes: {
                stats: { rank: number; teamId: number };
                won: string;
              };
              relationships: {
                participants: { data: { id: string; type: string }[] };
              };
            }
        )[];
        meta: Record<string, unknown>;
      }>(`/shards/${shardId}/matches/${matchId}`, 86400)
    )
  );

  const summaries: MatchSummary[] = [];

  for (const result of matchResults) {
    if (result.status === 'rejected') continue;

    const match = result.value;

    // Find our player's participant entry
    const participants = match.included.filter(
      (i): i is Extract<typeof i, { type: 'participant' }> => i.type === 'participant'
    );
    const rosters = match.included.filter(
      (i): i is Extract<typeof i, { type: 'roster' }> => i.type === 'roster'
    );

    // Find which roster our player is in by matching participant IDs
    let myStats: Record<string, unknown> | null = null;
    let rosterRank: number = 0;

    for (const roster of rosters) {
      const participantIds = roster.relationships.participants.data.map((p) => p.id);
      const myParticipant = participants.find((p) => participantIds.includes(p.id));

      if (myParticipant) {
        myStats = myParticipant.attributes.stats;
        rosterRank = roster.attributes.stats.rank;
        break;
      }
    }

    if (!myStats) continue;

    summaries.push({
      id: match.data.id,
      mapName: match.data.attributes.mapName ?? '',
      gameMode: match.data.attributes.gameMode ?? '',
      createdAt: match.data.attributes.createdAt ?? '',
      duration: match.data.attributes.duration ?? 0,
      rank: rosterRank,
      kills: (myStats.kills as number) ?? 0,
      assists: (myStats.assists as number) ?? 0,
      damageDealt: (myStats.damageDealt as number) ?? 0,
      dBNOs: (myStats.DBNOs as number) ?? 0,
      headshotKills: (myStats.headshotKills as number) ?? 0,
      longestKill: (myStats.longestKill as number) ?? 0,
      revives: (myStats.revives as number) ?? 0,
      walkDistance: (myStats.walkDistance as number) ?? 0,
      rideDistance: (myStats.rideDistance as number) ?? 0,
      swimDistance: (myStats.swimDistance as number) ?? 0,
      surviveTime: (myStats.timeSurvived as number) ?? 0,
      heals: (myStats.heals as number) ?? 0,
      boosts: (myStats.boosts as number) ?? 0,
      winPlace: (myStats.winPlace as number) ?? 0,
      deathType: (myStats.deathType as string) ?? '',
      teamKills: (myStats.teamKills as number) ?? 0,
      weaponsAcquired: (myStats.weaponsAcquired as number) ?? 0,
    });
  }

  // Sort by creation time descending
  summaries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return summaries;
}

// ====== 生存专精 ======

/**
 * 获取玩家生存专精数据
 */
export async function fetchSurvivalMastery(
  playerId: string,
  platform: string = 'steam'
): Promise<SurvivalMastery | null> {
  const shardId = resolveShardId(platform);
  try {
    const response = await pubgGet<{
      data: {
        attributes: {
          survivalRank: number;
          xp: number;
        };
      };
    }>(`/shards/${shardId}/players/${playerId}/survival`, 300);

    return {
      level: response.data.attributes.survivalRank ?? 1,
      totalXp: response.data.attributes.xp ?? 0,
    };
  } catch {
    return null;
  }
}

// ====== 武器专精 ======

const WEAPON_NAMES: Record<string, string> = {
  ak47: 'AKM',
  m16a4: 'M16A4',
  scar_l: 'SCAR-L',
  m416: 'M416',
  groza: 'Groza',
  aug_a3: 'AUG A3',
  famas_g2: 'FAMAS',
  beryl_m762: 'Beryl M762',
  mp5k: 'MP5K',
  vector: 'Vector',
  uzi: 'UZI',
  ump45: 'UMP45',
  thompson: 'Thompson',
  pp_bizon: 'Bizon',
  p90: 'P90',
  js9: 'JS9',
  m249: 'M249',
  dp28: 'DP-28',
  mg3: 'MG3',
  s686: 'S686',
  s1897: 'S1897',
  s12k: 'S12K',
  dmr: 'DMR',
  mini14: 'Mini-14',
  sks: 'SKS',
  slr: 'SLR',
  mutant: 'Mk47 Mutant',
  g36c: 'G36C',
  qbz: 'QBZ',
  k2: 'K2',
  ace32: 'ACE32',
  awm: 'AWM',
  m24: 'M24',
  kar98k: 'Kar98k',
  win94: 'Win94',
  mosin_nagant: 'Mosin-Nagant',
  crossbow: 'Crossbow',
  vss: 'VSS',
  mp9: 'MP9',
  sr_smg: 'SR SMG',
  mk12: 'Mk12',
  lynx_amr: 'Lynx AMR',
  c4_plant: 'C4',
  sticky_bomb: 'Sticky Bomb',
  pistol: 'Pistol',
  pan: 'Pan',
  machete: 'Machete',
  sickle: 'Sickle',
  crowbar: 'Crowbar',
  combat_knife: 'Combat Knife',
};

/**
 * 获取玩家武器专精数据
 */
export async function fetchWeaponMastery(
  playerId: string,
  platform: string = 'steam'
): Promise<WeaponMastery[]> {
  const shardId = resolveShardId(platform);
  try {
    const response = await pubgGet<{
      data: {
        attributes: {
          weaponSummaries: Record<
            string,
            {
              weaponLevel: number;
              totalKills: number;
              totalDamage: number;
            }
          >;
        };
      };
    }>(`/shards/${shardId}/players/${playerId}/weapon_mastery`, 300);

    const weaponSummaries = response.data.attributes.weaponSummaries;
    if (!weaponSummaries) return [];

    return Object.entries(weaponSummaries)
      .filter(([_, v]) => v.totalKills > 0 || v.totalDamage > 0)
      .map(([id, stats]) => ({
        weaponId: id,
        weaponName: WEAPON_NAMES[id] || id,
        level: stats.weaponLevel ?? 0,
        totalKills: stats.totalKills ?? 0,
        totalDamage: stats.totalDamage ?? 0,
      }))
      .sort((a, b) => b.totalKills - a.totalKills);
  } catch {
    return [];
  }
}

// ====== 战队 API ======

/**
 * 获取战队信息
 * 注意：PUBG API 的战队端点可能与上述不同
 */
export async function fetchClan(clanId: string): Promise<ClanInfo | null> {
  try {
    const response = await pubgGet<{
      data: {
        id: string;
        attributes: {
          clanName: string;
          clanTag: string;
        };
      };
    }>(`/clans/${clanId}`, 3600);

    return {
      clanId: response.data.id,
      clanName: response.data.attributes.clanName,
      clanTag: response.data.attributes.clanTag,
    };
  } catch {
    return null;
  }
}

// ====== 最高排位分 ======

/**
 * 获取玩家历史最高排位分
 */
export async function fetchBestRankPoints(
  playerId: string,
  platform: string = 'steam'
): Promise<number> {
  const shardId = resolveShardId(platform);
  try {
    const response = await pubgGet<{
      data: {
        attributes: {
          bestRankPoint: number;
        };
      };
    }>(`/shards/${shardId}/players/${playerId}/seasons/lifetime`, 300);

    return response.data.attributes.bestRankPoint ?? 0;
  } catch {
    return 0;
  }
}

// ====== 排行榜 ======

/**
 * 获取指定模式的排行榜
 * @param shard 平台 shard（steam, kakao, xbox, psn）
 * @param mode 游戏模式（solo, solo-fpp, duo, duo-fpp, squad, squad-fpp）
 * @param seasonId 可选的赛季 ID，默认使用当前赛季
 */
export async function fetchLeaderboard(
  shard: string,
  mode: string,
  seasonId?: string
): Promise<{ players: LeaderboardEntry[]; season: string } | null> {
  // 使用 region shard（pc-as, pc-krjp 等），不要映射到 platform shard（steam 等）
  const shardId = shard.startsWith("pc-") || shard.startsWith("xbox-") || shard.startsWith("psn-")
    ? shard
    : resolveShardId(shard);

  // API 路径格式: /shards/{shard}/leaderboards/{seasonId}/{gameMode}
  const effectiveSeasonId = seasonId || await getCurrentSeasonId();
  const pathSuffix = `/shards/${shardId}/leaderboards/${effectiveSeasonId}/${mode}`;

  try {
    const response = await pubgGet<{
      data: {
        type: string;
        id: string;
        attributes?: {
          shardId?: string;
          gameMode?: string;
          seasonId?: string;
        };
      };
      included?: {
        type: string;
        id: string;
        attributes: {
          rank: number;
          name: string;
          stats: {
            rankPoints: number;
            wins: number;
            games: number;
            kills: number;
            tier: string;
            subTier: string;
            averageDamage: number;
            winRatio: number;
          };
        };
      }[];
      links?: { self: string };
      meta?: Record<string, unknown>;
    }>(pathSuffix, 300);

    // 新版 API: player 数据在 included 中，type 为 "player"
    const included = response.included ?? [];
    const season = response.data?.attributes?.seasonId || effectiveSeasonId || "current";

    const players: LeaderboardEntry[] = included
      .filter((i) => i.type === "player")
      .map((entry) => ({
        rank: entry.attributes.rank,
        name: entry.attributes.name,
        rp: entry.attributes.stats.rankPoints,
        tier: entry.attributes.stats.tier,
        subTier: entry.attributes.stats.subTier,
        wins: entry.attributes.stats.wins,
        games: entry.attributes.stats.games,
        kills: entry.attributes.stats.kills,
        damageDealt: Math.round(entry.attributes.stats.averageDamage || 0),
      }))
      .sort((a, b) => a.rank - b.rank);

    return { players, season };
  } catch {
    return null;
  }
}
