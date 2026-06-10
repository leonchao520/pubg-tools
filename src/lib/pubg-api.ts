// 服务端 PUBG API 客户端
// 使用 PUBG Official Developer API
// API Docs: https://documentation.pubg.com/

const PUBG_API_BASE = 'https://api.pubg.com';
const PUBG_API_KEY = process.env.PUBG_API_KEY || '';

// 请求级别缓存 (避免同一请求重复发出)
const requestCache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL = 30_000; // 30 秒

async function pubgRequest<T>(
  path: string,
  options: { revalidate?: number } = {}
): Promise<T> {
  const cacheKey = `${path}`;
  const cached = requestCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.data as T;
  }

  const url = `${PUBG_API_BASE}${path}`;
  console.log(`[pubg-api] GET ${url}`);

  const res = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${PUBG_API_KEY}`,
      'Accept': 'application/json',
    },
    next: { revalidate: options.revalidate ?? 60 },
  });

  if (!res.ok) {
    let msg = `PUBG API ${res.status}`;
    try {
      const body = await res.json();
      msg = body.errors?.[0]?.title || body.message || msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }

  const data = await res.json();
  requestCache.set(cacheKey, { data, ts: Date.now() });
  return data as T;
}

// ====== 玩家 ======

export async function searchPlayer(name: string, platform: string = 'steam') {
  const shardId = platform === 'kakao' ? 'kakao' : platform;
  return pubgRequest<any>(
    `/shards/${shardId}/players?filter[playerNames]=${encodeURIComponent(name)}`,
    { revalidate: 30 }
  );
}

// ====== 赛季 ======

export async function getSeasons(platform: string = 'steam') {
  const shardId = platform === 'kakao' ? 'kakao' : platform;
  return pubgRequest<any>(`/shards/${shardId}/seasons`, { revalidate: 3600 });
}

// ====== 比赛详情（含参赛者数据） ======

export async function getMatch(matchId: string, platform: string = 'steam') {
  const shardId = platform === 'kakao' ? 'kakao' : platform;
  return pubgRequest<any>(`/shards/${shardId}/matches/${matchId}`, { revalidate: 86400 });
}

// ====== 服务器状态 ======

export async function getServerStatus() {
  return pubgRequest<any>('/status', { revalidate: 60 });
}

// ====== 从比赛响应中提取同队成员信息 ======

export function extractTeammates(
  matchResponse: any,
  playerId: string
): Array<{ name: string; playerId: string; kills: number; damageDealt: number }> {
  if (!matchResponse?.included) return [];

  const participants = matchResponse.included.filter(
    (i: any) => i.type === 'participant'
  );
  const rosters = matchResponse.included.filter(
    (i: any) => i.type === 'roster'
  );

  // Find our player's participant entry
  const myParticipant = participants.find(
    (p: any) => p.attributes?.stats?.playerId === playerId
  );
  if (!myParticipant) return [];

  // Find which roster our player belongs to
  const myRoster = rosters.find((r: any) =>
    r.relationships?.participants?.data?.some(
      (p: any) => p.id === myParticipant.id
    )
  );
  if (!myRoster) return [];

  // Extract all teammates in the same roster
  const teammateIds = new Set(
    myRoster.relationships.participants.data.map((p: any) => p.id)
  );

  return participants
    .filter((p: any) => teammateIds.has(p.id) && p.attributes?.stats?.playerId !== playerId)
    .map((p: any) => ({
      name: p.attributes.stats.name,
      playerId: p.attributes.stats.playerId,
      kills: p.attributes.stats.kills ?? 0,
      damageDealt: p.attributes.stats.damageDealt ?? 0,
    }));
}

// ====== 从比赛响应中提取用户数据 ======

export function extractPlayerMatchStats(
  matchResponse: any,
  playerId: string
): {
  participantStats: any | null;
  rosterRank: number | null;
  totalTeams: number;
} | null {
  if (!matchResponse?.included) return null;

  const participants = matchResponse.included.filter(
    (i: any) => i.type === 'participant'
  );
  const rosters = matchResponse.included.filter(
    (i: any) => i.type === 'roster'
  );

  // Find our player
  const myParticipant = participants.find(
    (p: any) => p.attributes?.stats?.playerId === playerId
  );
  if (!myParticipant) return null;

  const myStats = myParticipant.attributes.stats;

  // Find which roster our player belongs to
  const myRoster = rosters.find((r: any) =>
    r.relationships?.participants?.data?.some(
      (p: any) => p.id === myParticipant.id
    )
  );

  return {
    participantStats: myStats,
    rosterRank: myRoster?.attributes?.stats?.rank ?? null,
    totalTeams: rosters.length,
  };
}
