// PUBG API 类型定义 — 基于真实 API 响应
// API Base: https://api.pubg.com/

// ====== 玩家 ======
export interface PUBGPlayer {
  id: string;
  type: 'player';
  attributes: {
    name: string;
    shardId: string;
    createdAt: string;
    patchVersion: string;
    banType: 'Innocent' | 'PermanentBan' | 'TemporaryBan';
    clanId?: string;
    titleId: string;
    stats: null;
  };
  relationships: {
    matches: { data: { type: string; id: string }[] };
    assets: { data: { type: string; id: string }[] };
  };
  links: { self: string; schema: string };
}

export interface PlayersResponse {
  data: PUBGPlayer[];
  links?: { self: string };
  meta?: Record<string, unknown>;
}

// ====== 赛季 ======
export interface PUBGSeason {
  type: 'season';
  id: string;
  attributes: {
    isCurrentSeason: boolean;
    isOffseason: boolean;
  };
}

export interface SeasonsResponse {
  data: PUBGSeason[];
}

// ====== 比赛 ======
export interface MatchAttributes {
  createdAt: string;
  duration: number;
  gameMode: string;
  titleId: string;
  shardId: string;
  tags: string | null;
  isCustomMatch: boolean;
  stats: null;
  mapName: string;
  matchType: string;
  seasonState: string;
}

export interface ParticipantStats {
  DBNOs: number;
  assists: number;
  boosts: number;
  damageDealt: number;
  deathType: string;
  headshotKills: number;
  heals: number;
  killPlace: number;
  killStreaks: number;
  kills: number;
  longestKill: number;
  name: string;
  playerId: string;
  revives: number;
  rideDistance: number;
  roadKills: number;
  swimDistance: number;
  teamKills: number;
  timeSurvived: number;
  vehicleDestroys: number;
  walkDistance: number;
  weaponsAcquired: number;
  winPlace: number;
}

export interface Participant {
  type: 'participant';
  id: string;
  attributes: {
    stats: ParticipantStats;
    actor: string;
    shardId: string;
  };
}

export interface Roster {
  type: 'roster';
  id: string;
  attributes: {
    stats: { rank: number; teamId: number };
    won: 'true' | 'false';
    shardId: string;
  };
  relationships: {
    team: { data: null };
    participants: { data: { type: string; id: string }[] };
  };
}

export interface MatchData {
  type: 'match';
  id: string;
  attributes: MatchAttributes;
  relationships: {
    assets: { data: { type: string; id: string }[] };
    rosters: { data: { type: string; id: string }[] };
  };
}

export interface MatchResponse {
  data: MatchData;
  included: (Participant | Roster | { type: 'asset'; id: string })[];
  links: { self: string };
  meta: Record<string, unknown>;
}

// ====== 封禁状态 ======
export interface BanStatus {
  playerId: string;
  name: string;
  banType: 'Innocent' | 'PermanentBan' | 'TemporaryBan';
}

// ====== 服务器状态 ======
export interface StatusResponse {
  data: { type: 'status'; id: 'pubg-api' };
}

// ====== 前端展示用聚合类型 ======
export interface PlayerProfile {
  id: string;
  name: string;
  shardId: string;
  createdAt: string;
  banType: string;
  matchCount: number;
}

export interface MatchSummary {
  id: string;
  mapName: string;
  mapDisplayName: string;
  gameMode: string;
  gameModeDisplay: string;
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
}

export interface DashboardData {
  player: PlayerProfile | null;
  recentMatches: MatchSummary[];
  banStatus: BanStatus | null;
}

// ====== 地图名称映射 ======
export const MAP_NAMES: Record<string, string> = {
  'Baltic_Main': '艾伦格',
  'Desert_Main': '米拉玛',
  'Savage_Main': '萨诺',
  'DihorOtok_Main': '维寒迪',
  'Heaven_Main': '褐湾',
  'Tiger_Main': '泰戈',
  'Kiki_Main': '帝斯顿',
  'Neon_Main': '荣都',
  'Summerland_Main': '卡拉金',
  'Chimera_Main': '帕拉莫',
  'Erangel': '艾伦格',
  'Miramar': '米拉玛',
  'Sanhok': '萨诺',
  'Vikendi': '维寒迪',
  'Taego': '泰戈',
  'Deston': '帝斯顿',
  'Rondo': '荣都',
  'Karakin': '卡拉金',
  'Paramo': '帕拉莫',
};

export const MAP_NAMES_EN: Record<string, string> = {
  'Baltic_Main': 'Erangel',
  'Desert_Main': 'Miramar',
  'Savage_Main': 'Sanhok',
  'DihorOtok_Main': 'Vikendi',
  'Heaven_Main': 'Haven',
  'Tiger_Main': 'Taego',
  'Kiki_Main': 'Deston',
  'Neon_Main': 'Rondo',
  'Summerland_Main': 'Karakin',
  'Chimera_Main': 'Paramo',
};

export const GAME_MODE_NAMES: Record<string, string> = {
  'solo': '单排-TPP',
  'solo-fpp': '单排-FPP',
  'duo': '双排-TPP',
  'duo-fpp': '双排-FPP',
  'squad': '四排-TPP',
  'squad-fpp': '四排-FPP',
  'competitive': '竞技模式',
  'tdm': '团竞',
  'war': '战争模式',
  'zombie': '变异者模式',
};

export const GAME_MODE_NAMES_EN: Record<string, string> = {
  'solo': 'Solo-TPP', 'solo-fpp': 'Solo-FPP',
  'duo': 'Duo-TPP', 'duo-fpp': 'Duo-FPP',
  'squad': 'Squad-TPP', 'squad-fpp': 'Squad-FPP',
  'competitive': 'Competitive', 'tdm': 'TDM',
  'war': 'War', 'zombie': 'Zombie',
};

export const PLATFORMS = [
  { id: 'steam', label: 'Steam', labelEn: 'Steam' },
  { id: 'kakao', label: 'Kakao', labelEn: 'Kakao' },
  { id: 'xbox', label: 'XBOX', labelEn: 'XBOX' },
  { id: 'psn', label: 'PSN', labelEn: 'PSN' },
];
