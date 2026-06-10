export type Locale = "zh" | "en"

export const translations = {
  // Navbar
  "nav.player_query": { zh: "玩家查询", en: "Player Query" },
  "nav.leaderboard": { zh: "排行榜", en: "Leaderboard" },
  "nav.map_tools": { zh: "地图工具", en: "Map Tools" },
  "nav.replay": { zh: "对局回放", en: "Replay" },
  "nav.server_status": { zh: "服务器状态", en: "Server Status" },
  "nav.crate_sim": { zh: "开箱模拟", en: "Crate Sim" },
  "nav.menu": { zh: "菜单", en: "Menu" },
  "nav.toggle_theme": { zh: "切换主题", en: "Toggle Theme" },
  "nav.language": { zh: "语言", en: "Language" },
  "nav.switch_lang": { zh: "切换语言", en: "Switch Language" },

  // Homepage - Hero
  "home.badge": { zh: "绝地求生辅助工具 · 免费使用", en: "PUBG Assistant Tool · Free to Use" },
  "home.title": { zh: "PUBG 玩家数据查询", en: "PUBG Player Stats" },
  "home.subtitle": { zh: "输入玩家名称或 Steam64 ID，快速查询战绩、赛季统计和比赛记录", en: "Enter player name or Steam64 ID to look up stats, seasons, and match history" },
  "home.placeholder": { zh: "输入 PUBG 玩家名称或 Steam ID...", en: "Enter PUBG player name or Steam ID..." },
  "home.searching": { zh: "查询中...", en: "Searching..." },
  "home.search": { zh: "搜索", en: "Search" },
  "home.example": { zh: "例如：Mentel-Hoo 或 76561197960287930", en: "e.g. Mentel-Hoo or 76561197960287930" },
  "home.unknown_error": { zh: "未知错误", en: "Unknown Error" },
  "home.request_failed": { zh: "请求失败 ({code})", en: "Request failed ({code})" },
  "home.not_found_title": { zh: "未找到玩家", en: "Player Not Found" },
  "home.not_found_desc": { zh: "请检查输入的昵称或 Steam ID 是否正确", en: "Please check the player name or Steam ID" },
  "home.start_search": { zh: "输入玩家名称开始查询", en: "Enter a player name to start searching" },
  "home.start_desc": { zh: "支持 PUBG 游戏昵称和 Steam64 ID", en: "Supports PUBG nickname and Steam64 ID" },

  // Homepage - Tabs
  "home.tab_overview": { zh: "总览", en: "Overview" },
  "home.tab_stats": { zh: "统计", en: "Stats" },
  "home.tab_matches": { zh: "战绩", en: "Matches" },

  // Homepage - Profile Card
  "profile.banned": { zh: "封禁", en: "Banned" },
  "profile.vac_banned": { zh: "VAC 封禁", en: "VAC Banned" },
  "profile.clean": { zh: "正常", en: "Clean" },
  "profile.playtime": { zh: "游戏时长", en: "Playtime" },
  "profile.hours": { zh: "{h} 小时", en: "{h} hours" },
  "profile.hours_recent": { zh: "近两周 {h} 小时", en: "{h}h recent 2 weeks" },
  "profile.steam_profile": { zh: "Steam 个人资料", en: "Steam Profile" },
  "profile.player_name": { zh: "玩家名称", en: "Player Name" },
  "profile.steam_nickname": { zh: "Steam 昵称", en: "Steam Nickname" },
  "profile.pubg_id": { zh: "PUBG ID", en: "PUBG ID" },
  "profile.ban_status": { zh: "封禁状态", en: "Ban Status" },
  "profile.game_ban": { zh: "游戏封禁", en: "Game Ban" },
  "profile.community_ban": { zh: "社区封禁", en: "Community Ban" },
  "profile.none": { zh: "无", en: "None" },
  "profile.vac_bans": { zh: "{n} 次", en: "{n} times" },
  "profile.days_ago": { zh: "{d} 天前", en: "{d} days ago" },

  // Homepage - Clan
  "clan.title": { zh: "战队信息", en: "Clan Info" },
  "clan.name": { zh: "战队名称", en: "Clan Name" },
  "clan.tag": { zh: "战队标签", en: "Clan Tag" },
  "clan.members": { zh: "成员", en: "Members" },
  "clan.no_clan": { zh: "未加入战队", en: "No Clan" },

  // Homepage - Overview Tab
  "overview.section_stats": { zh: "赛季统计", en: "Season Stats" },
  "overview.section_rank": { zh: "竞技模式段位", en: "Ranked Tier" },
  "overview.section_weapons": { zh: "常用武器", en: "Top Weapons" },
  "overview.no_season_data": { zh: "暂无赛季统计", en: "No season stats" },
  "overview.no_ranked": { zh: "暂无排位数据", en: "No ranked data" },

  // Homepage - Stats labels
  "stat.kills": { zh: "击杀", en: "Kills" },
  "stat.wins": { zh: "胜场", en: "Wins" },
  "stat.assists": { zh: "助攻", en: "Assists" },
  "stat.top10": { zh: "Top 10", en: "Top 10" },
  "stat.matches": { zh: "场次", en: "Matches" },
  "stat.kda": { zh: "KD", en: "KD" },
  "stat.damage": { zh: "伤害", en: "Damage" },
  "stat.avg_rank": { zh: "平均排名", en: "Avg Rank" },
  "stat.headshots": { zh: "爆头", en: "Headshots" },
  "stat.headshot_rate": { zh: "爆头率", en: "HS%" },
  "stat.longest_kill": { zh: "最远击杀", en: "Longest Kill" },
  "stat.time_survived": { zh: "存活时长", en: "Survived" },
  "stat.rank_points": { zh: "排位分", en: "Rank Points" },
  "stat.best_rank_points": { zh: "历史最高", en: "Best RP" },
  "stat.road_kills": { zh: "载具击杀", en: "Road Kills" },
  "stat.team_kills": { zh: "友伤", en: "Team Kills" },
  "stat.suicides": { zh: "自杀", en: "Suicides" },
  "stat.dbnos": { zh: "击倒", en: "DBNOs" },
  "stat.revives": { zh: "救援", en: "Revives" },
  "stat.heals": { zh: "治疗", en: "Heals" },
  "stat.boosts": { zh: "能量", en: "Boosts" },
  "stat.weapon_acquired": { zh: "拾取武器", en: "Weapon Acquired" },
  "stat.walk": { zh: "步行", en: "Walk" },
  "stat.ride": { zh: "载具", en: "Ride" },
  "stat.swim": { zh: "游泳", en: "Swim" },

  // Seasons
  "season.normal": { zh: "普通", en: "Normal" },
  "season.ranked": { zh: "排位", en: "Ranked" },
  "season.all_modes": { zh: "所有模式汇总", en: "All Modes" },
  "season.no_normal_data": { zh: "暂无普通模式数据", en: "No normal mode data" },
  "season.no_ranked_data": { zh: "暂无排位数据", en: "No ranked data" },
  "season.current": { zh: "当前赛季", en: "Current Season" },
  "season.unranked": { zh: "未定级", en: "Unranked" },
  "season.no_data_yet": { zh: "当前赛季可能尚未产生数据", en: "No data yet for this season" },

  // Survival Mastery
  "survival.level": { zh: "生存等级", en: "Survival Lv." },
  "survival.xp": { zh: "经验值", en: "XP" },
  "survival.title": { zh: "生存专精", en: "Survival Mastery" },

  // Weapon Mastery
  "weapon.title": { zh: "武器专精", en: "Weapon Mastery" },
  "weapon.level": { zh: "武器等级", en: "Weapon Level" },
  "weapon.top_weapons": { zh: "常用武器排行", en: "Top Weapons" },

  // Lifetime Stats
  "lifetime.title": { zh: "生涯统计", en: "Lifetime Stats" },

  // Match History
  "match.title": { zh: "比赛记录", en: "Match History" },
  "match.description": { zh: "地图、排名、击杀详情", en: "Map, rank, kill details" },
  "match.no_matches": { zh: "暂无比赛记录", en: "No match records" },
  "match.no_recent": { zh: "该玩家最近没有参与比赛", en: "No recent matches for this player" },
  "match.rank": { zh: "排名", en: "Rank" },
  "match.kills": { zh: "击杀", en: "Kills" },
  "match.damage": { zh: "伤害", en: "Damage" },
  "match.time": { zh: "时间", en: "Time" },

  // Server Status
  "server.title": { zh: "服务器状态", en: "Server Status" },
  "server.running": { zh: "正常运行", en: "Operational" },
  "server.steam_online": { zh: "Steam 在线", en: "Steam Online" },
  "server.cache_note": { zh: "部分数据可能来自缓存", en: "Some data may be cached" },
  "server.data_source": { zh: "数据来自", en: "Data from" },
  "server.non_official": { zh: "非官方站点", en: "Unofficial site" },

  // Leaderboard
  "lb.title": { zh: "竞技排行榜", en: "Ranked Leaderboard" },
  "lb.subtitle": { zh: "查看各平台 {mode} 模式的 {season} 赛季排行", en: "{mode} mode {season} season leaderboard across platforms" },
  "lb.refresh": { zh: "刷新", en: "Refresh" },
  "lb.retry": { zh: "重试", en: "Retry" },
  "lb.no_data": { zh: "暂无排行数据", en: "No leaderboard data" },
  "lb.error": { zh: "获取排行榜数据失败", en: "Failed to load leaderboard" },
  "lb.col_rank": { zh: "排名", en: "Rank" },
  "lb.col_player": { zh: "玩家", en: "Player" },
  "lb.col_kills": { zh: "击杀", en: "Kills" },
  "lb.col_wins": { zh: "胜场", en: "Wins" },
  "lb.col_matches": { zh: "场次", en: "Matches" },
  "lb.col_damage": { zh: "总伤害", en: "Damage" },
  "lb.col_winrate": { zh: "胜率", en: "Win Rate" },
  "lb.players_count": { zh: "{n} 名玩家", en: "{n} players" },

  // History
  "hist.title": { zh: "查询历史", en: "Query History" },
  "hist.subtitle": { zh: "查看所有的查询记录", en: "View all query history" },
  "hist.empty": { zh: "暂无查询记录", en: "No query records" },
  "hist.empty_desc": { zh: "当你查询玩家信息时，记录会显示在这里", en: "Your query records will appear here" },
  "hist.search_placeholder": { zh: "搜索查询记录...", en: "Search query records..." },
  "hist.col_query": { zh: "查询内容", en: "Query" },
  "hist.col_type": { zh: "类型", en: "Type" },
  "hist.col_status": { zh: "状态", en: "Status" },
  "hist.col_time": { zh: "时间", en: "Time" },
  "hist.prev": { zh: "上一页", en: "Prev" },
  "hist.next": { zh: "下一页", en: "Next" },
  "hist.reset": { zh: "重置", en: "Reset" },
  "hist.retry": { zh: "重试", en: "Retry" },
  "hist.load_error": { zh: "加载失败", en: "Load failed" },
  "hist.type_all": { zh: "全部类型", en: "All" },
  "hist.just_now": { zh: "刚刚", en: "Just now" },
  "hist.minutes_ago": { zh: "{n}分钟前", en: "{n} min ago" },
  "hist.hours_ago": { zh: "{n}小时前", en: "{n} hrs ago" },
  "hist.days_ago": { zh: "{n}天前", en: "{n} days ago" },
  "hist.total_queries": { zh: "总查询次数", en: "Total Queries" },
  "hist.success_count": { zh: "成功次数", en: "Success" },
  "hist.success_rate": { zh: "成功率", en: "Success Rate" },
  "hist.records": { zh: "条记录", en: " records" },
  "hist.click_requery": { zh: "点击玩家名称可快速重新查询", en: "Click player name to re-query" },

  // Status page
  "status.title": { zh: "服务器状态", en: "Server Status" },
  "status.subtitle": { zh: "实时查看 PUBG 官方游戏服务器当前状态", en: "Real-time PUBG official server status" },
  "status.refresh": { zh: "秒自动刷新", en: "s auto-refresh" },
  "status.refresh_after": { zh: "后刷新", en: "Refresh after" },
  "status.operational": { zh: "正常服务", en: "Operational" },
  "status.steam_players": { zh: "Steam 在线玩家数", en: "Steam Players Online" },
  "status.steam_current": { zh: "当前正在 {platform} 中游玩", en: "Currently playing in {platform}" },
  "status.data_source": { zh: "数据来源", en: "Data Source" },
  "status.official": { zh: "官方", en: "Official" },
  "status.loading": { zh: "加载中...", en: "Loading..." },
  "status.error": { zh: "无法获取服务器状态", en: "Unable to get server status" },
  "status.no_data": { zh: "暂无数据", en: "No data" },

  // Common
  "common.unknown": { zh: "未知", en: "Unknown" },
  "common.error": { zh: "错误", en: "Error" },
  "common.loading": { zh: "加载中...", en: "Loading..." },
  "common.no_data": { zh: "暂无数据", en: "No data" },
  "common.players": { zh: "玩家", en: "Players" },
  "common.mode": { zh: "模式", en: "Mode" },
  "common.season": { zh: "赛季", en: "Season" },
  "common.platform": { zh: "平台", en: "Platform" },
  "common.tier": { zh: "段位", en: "Tier" },
  "common.status": { zh: "状态", en: "Status" },
  "common.type": { zh: "类型", en: "Type" },
  "common.query": { zh: "查询", en: "Query" },
  "common.search": { zh: "搜索", en: "Search" },
  "common.info": { zh: "信息", en: "Info" },
  "common.server_error": { zh: "服务器响应异常，请稍后重试", en: "Server error, please try again later" },

  // Tier colors are CSS, no translation needed
  
  // Match page expansion
  "match.expand_hint": { zh: "点击行查看详细数据", en: "Click row for details" },
  "match.no_detail": { zh: "暂无详细数据", en: "No detailed data" },

  // Cached badge
  "cache.badge": { zh: "缓存数据", en: "Cached" },
} as const

export type TranslationKey = keyof typeof translations

// Flat key list for autocomplete convenience
export const tKeys = Object.keys(translations) as TranslationKey[]
