"use client"

import { useState, useEffect } from "react"
import { Trophy, Medal, TrendingUp, RefreshCw, AlertCircle } from "lucide-react"

import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table"
import { Button } from "@/components/ui/button"

// ─── Types ─────────────────────────────────────────────────────────────────

interface PlayerEntry {
  rank: number
  name: string
  rp: number
  tier: string
  subTier: string
  wins: number
  games: number
  kills: number
  damageDealt: number
}

interface LeaderboardResponse {
  players: PlayerEntry[]
  season: string
}

// ─── 区服名称映射 ──────────────────────────────────────────────────────────

const SHARD_LABELS: Record<string, string> = {
  "pc-as": "亚洲 (AS)",
  "pc-krjp": "日韩 (KR/JP)",
  "pc-kakao": "Kakao",
  "pc-sea": "东南亚 (SEA)",
  "pc-eu": "欧洲 (EU)",
  "pc-na": "北美 (NA)",
  "pc-oc": "大洋洲 (OC)",
  "pc-sa": "南美 (SA)",
  "pc-ru": "俄罗斯 (RU)",
}

const SHARDS = [
  { id: "pc-as", group: "亚洲" },
  { id: "pc-krjp", group: "亚洲" },
  { id: "pc-sea", group: "亚洲" },
  { id: "pc-kakao", group: "亚洲" },
  { id: "pc-eu", group: "欧美" },
  { id: "pc-na", group: "欧美" },
  { id: "pc-oc", group: "欧美" },
  { id: "pc-sa", group: "其他" },
  { id: "pc-ru", group: "其他" },
]

// ─── 模式 & 中文映射 ──────────────────────────────────────────────────────

const MODE_LABELS: Record<string, string> = {
  "squad-fpp": "四排 (FPP)",
  "squad": "四排 (TPP)",
  "duo-fpp": "双排 (FPP)",
  "duo": "双排 (TPP)",
  "solo-fpp": "单排 (FPP)",
  "solo": "单排 (TPP)",
}

const MODES = [
  { id: "squad-fpp", group: "FPP" },
  { id: "duo-fpp", group: "FPP" },
  { id: "solo-fpp", group: "FPP" },
  { id: "squad", group: "TPP" },
  { id: "duo", group: "TPP" },
  { id: "solo", group: "TPP" },
]

// ─── 段位中文映射 ─────────────────────────────────────────────────────────

const TIER_CN: Record<string, string> = {
  Survivor: "生存者",
  Conqueror: "生存者",
  Master: "大师",
  Diamond: "钻石",
  Platinum: "铂金",
  Gold: "黄金",
  Silver: "白银",
  Bronze: "青铜",
}

const SUBTIER_CN: Record<string, string> = {
  "0": "V",
  "1": "I",
  "I": "I",
  "2": "II",
  "II": "II",
  "3": "III",
  "III": "III",
  "4": "IV",
  "IV": "IV",
  "5": "V",
  "V": "V",
}

function tierDisplay(tier: string, subTier: string): string {
  const cn = TIER_CN[tier] ?? tier
  if (!subTier) return cn
  return `${cn} ${SUBTIER_CN[subTier] ?? subTier}`
}

function tierTextColor(tier: string): string {
  switch (tier) {
    case "Survivor":
    case "Conqueror": return "text-amber-600 font-semibold"
    case "Master":    return "text-purple-600"
    case "Diamond":   return "text-cyan-600"
    case "Platinum":  return "text-teal-600"
    case "Gold":      return "text-yellow-600"
    case "Silver":    return "text-slate-500"
    case "Bronze":    return "text-orange-600"
    default:          return "text-muted-foreground"
  }
}

// ─── Top 3 Card ────────────────────────────────────────────────────────────

function Top3Card({ player, rank }: { player: PlayerEntry; rank: 1 | 2 | 3 }) {
  const borderColors: Record<number, string> = {
    1: "border-yellow-500",
    2: "border-slate-300",
    3: "border-orange-500",
  }
  const kd = player.games > 0 ? (player.kills / (player.games - player.wins || 1)).toFixed(2) : "0.00"
  const winRate = player.games > 0 ? ((player.wins / player.games) * 100).toFixed(1) : "0.0"

  return (
    <Card className={`relative flex flex-col items-center text-center p-6 border-2 bg-card ${borderColors[rank]}`}>
      {rank === 1 && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Trophy className="size-8 text-yellow-500" />
        </div>
      )}
      <div className="mt-1 mb-2">
        <Medal className={`size-6 ${rank === 1 ? "text-yellow-500" : rank === 2 ? "text-slate-300" : "text-orange-500"}`} />
      </div>
      <span className="text-lg font-bold text-foreground mb-1">{player.name}</span>
      <div className="flex items-center gap-2 mb-3">
        <Badge variant="outline" className={tierTextColor(player.tier)}>
          {tierDisplay(player.tier, player.subTier)}
        </Badge>
        <Badge variant="secondary" className="tabular-nums">RP {player.rp.toLocaleString()}</Badge>
      </div>
      <div className="grid grid-cols-3 gap-3 w-full mt-2">
        <div><p className="text-xs text-muted-foreground mb-0.5">K/D</p><p className="text-sm font-semibold tabular-nums">{kd}</p></div>
        <div><p className="text-xs text-muted-foreground mb-0.5">胜率</p><p className="text-sm font-semibold tabular-nums">{winRate}%</p></div>
        <div><p className="text-xs text-muted-foreground mb-0.5">场次</p><p className="text-sm font-semibold tabular-nums">{player.games.toLocaleString()}</p></div>
      </div>
    </Card>
  )
}

// ─── Loading ────────────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-40 bg-muted rounded" />
      <div className="h-16 w-full bg-muted rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (<div key={i} className="h-64 bg-muted rounded-xl" />))}
      </div>
      <div className="h-96 bg-muted rounded-xl" />
    </div>
  )
}

// ─── Error ──────────────────────────────────────────────────────────────────

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex items-center gap-3 py-4">
        <AlertCircle className="size-5 shrink-0 text-destructive" />
        <p className="text-sm text-destructive flex-1">{message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-4 mr-1" />重试
        </Button>
      </CardContent>
    </Card>
  )
}

// ─── Table ──────────────────────────────────────────────────────────────────

function LeaderboardTable({ players }: { players: PlayerEntry[] }) {
  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">排名</TableHead>
              <TableHead>玩家</TableHead>
              <TableHead className="text-right">RP</TableHead>
              <TableHead>段位</TableHead>
              <TableHead className="text-right">胜场</TableHead>
              <TableHead className="text-right">场次</TableHead>
              <TableHead className="text-right">击杀</TableHead>
              <TableHead className="text-right">总伤害</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {players.map((player) => {
              const kd = player.games > player.wins
                ? (player.kills / (player.games - player.wins)).toFixed(2)
                : player.kills.toFixed(2)
              return (
                <TableRow key={player.rank}>
                  <TableCell className="text-center font-semibold tabular-nums">
                    {player.rank <= 3 ? (
                      <span className="flex items-center justify-center gap-1">
                        {player.rank === 1 && <Trophy className="size-4 text-yellow-500" />}
                        {player.rank === 2 && <Medal className="size-4 text-slate-300" />}
                        {player.rank === 3 && <Medal className="size-4 text-orange-500" />}
                        <span>{player.rank}</span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{player.rank}</span>
                    )}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">{player.name}</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold text-foreground">
                    {player.rp.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <span className={`text-sm ${tierTextColor(player.tier)}`}>
                      {tierDisplay(player.tier, player.subTier)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-foreground">{player.wins.toLocaleString()}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{player.games.toLocaleString()}</TableCell>
                  <TableCell className="text-right tabular-nums text-foreground">{player.kills.toLocaleString()}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{player.damageDealt.toLocaleString()}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function LeaderboardPage() {
  const [shard, setShard] = useState("pc-as")
  const [mode, setMode] = useState("squad-fpp")
  const [season, setSeason] = useState("division.bro.official.pc-2018-41")

  const [data, setData] = useState<LeaderboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [seasons, setSeasons] = useState<{ id: string; name: string }[]>([])

  // 获取赛季列表
  useEffect(() => {
    fetch("/api/seasons")
      .then((r) => r.json())
      .then((list: { id: string; name: string; isCurrent?: boolean }[]) => {
        setSeasons(list)
        const current = list.find((s: any) => s.isCurrent) || list[0]
        if (current) setSeason(current.id)
      })
      .catch(() => {
        setSeasons([
          { id: "division.bro.official.pc-2018-38", name: "38 赛季" },
          { id: "division.bro.official.pc-2018-39", name: "39 赛季" },
          { id: "division.bro.official.pc-2018-40", name: "40 赛季" },
          { id: "division.bro.official.pc-2018-41", name: "41 赛季 · 当前" },
        ])
        setSeason("division.bro.official.pc-2018-41")
      })
  }, [])

  // 选项变更触发查询（season 准备好后首次拉取 + 后续切换）
  useEffect(() => {
    if (!season) return
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ shard, mode })
    if (season) params.set("season", season)
    fetch(`/api/leaderboard?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(`服务器响应异常 (${res.status})`)
        return res.json()
      })
      .then((json: LeaderboardResponse) => {
        if (!json.players?.length) throw new Error("暂无排行数据")
        setData(json)
      })
      .catch((err: any) => setError(err.message || "获取排行榜数据失败"))
      .finally(() => setLoading(false))
  }, [shard, mode, season])

  const handleRefresh = () => {
    // 强制触发重新拉取：短暂清空再恢复 season
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ shard, mode })
    if (season) params.set("season", season)
    fetch(`/api/leaderboard?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(`服务器响应异常 (${res.status})`)
        return res.json()
      })
      .then((json: LeaderboardResponse) => {
        if (!json.players?.length) throw new Error("暂无排行数据")
        setData(json)
      })
      .catch((err: any) => setError(err.message || "获取排行榜数据失败"))
      .finally(() => setLoading(false))
  }

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">竞技排行榜</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            查看各区服 PUBG 竞技排行
          </p>
        </div>
        {!loading && data && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Button variant="ghost" size="icon" className="size-7" onClick={handleRefresh} title="刷新">
              <RefreshCw className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-(--card-spacing)">
          {/* 区服 */}
          <div className="flex flex-col gap-1.5 min-w-36">
            <label className="text-xs font-medium text-muted-foreground">区服</label>
            <Select value={shard} onValueChange={(v) => { if (v) setShard(v) }}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["亚洲", "欧美", "其他"].map((group) => (
                  <div key={group}>
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground/60 uppercase">
                      {group}
                    </div>
                    {SHARDS.filter((s) => s.group === group).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {SHARD_LABELS[s.id] ?? s.id}
                      </SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 模式 */}
          <div className="flex flex-col gap-1.5 min-w-40">
            <label className="text-xs font-medium text-muted-foreground">模式</label>
            <Select value={mode} onValueChange={(v) => { if (v) setMode(v) }}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["FPP", "TPP"].map((group) => (
                  <div key={group}>
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground/60">
                      {group}
                    </div>
                    {MODES.filter((m) => m.group === group).map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {MODE_LABELS[m.id] ?? m.id}
                      </SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 赛季 */}
          <div className="flex flex-col gap-1.5 min-w-32">
            <label className="text-xs font-medium text-muted-foreground">赛季</label>
            <Select value={season} onValueChange={(v) => { if (v) setSeason(v) }}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {seasons.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Summary */}
          {data && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground ml-auto">
              <TrendingUp className="size-4" />
              <span>
                {SHARD_LABELS[shard] ?? shard} · {MODE_LABELS[mode] ?? mode}
                {season && seasons.find((s) => s.id === season) && (
                  <> · {seasons.find((s) => s.id === season)!.name}</>
                )}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error */}
      {error && <ErrorBanner message={error} onRetry={handleRefresh} />}

      {/* Loading */}
      {loading && !data && <LoadingSkeleton />}

      {/* Data */}
      {data && !loading && (
        <>
          {data.players.length >= 3 && (
            <section>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="order-2 md:order-1 md:mt-6">
                  <Top3Card player={data.players[1]} rank={2} />
                </div>
                <div className="order-1 md:order-2 md:-mt-2">
                  <Top3Card player={data.players[0]} rank={1} />
                </div>
                <div className="order-3 md:order-3 md:mt-6">
                  <Top3Card player={data.players[2]} rank={3} />
                </div>
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-foreground">排行榜</h2>
              <p className="text-xs text-muted-foreground">{data.players.length} 名玩家</p>
            </div>
            <LeaderboardTable players={data.players} />
          </section>
        </>
      )}
    </div>
  )
}
