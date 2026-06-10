"use client"

import { useState, useCallback, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Search, User, Crosshair, Map, Clock, Trophy, Heart, Zap, Footprints, Car, Waves, Skull, ChevronDown, ChevronUp, Sword, Swords, Target, Plus, Users } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table"

import { PLATFORMS, MAP_NAMES, GAME_MODE_NAMES } from "@/types/pubg"
import type { PUBGPlayer } from "@/types/pubg"

// ─── Types ─────────────────────────────────────────────────────────────────

interface TeammateInfo {
  name: string; playerId: string; kills: number; damageDealt: number
}

interface MatchResult {
  matchId: string; mapName?: string; gameMode?: string; duration?: number; createdAt?: string
  playerStats: Record<string, any> | null; rosterRank: number | null; totalTeams: number
  teammates: TeammateInfo[]; error?: string
}
interface PlayerSearchResponse { player?: { data: PUBGPlayer[] }; banInfo?: { banned: boolean; banType: string | null } }
interface MatchesResponse { matches: MatchResult[] }

// ─── Style Tags ─────────────────────────────────────────────────────────────

interface StyleTag { label: string; icon: React.ReactNode; color: string }

function computeStyleTags(allStats: Record<string, any>[]): StyleTag[] {
  const tags: StyleTag[] = []
  const n = allStats.length || 1
  const avgKills = allStats.reduce((a, b) => a + (b.kills ?? 0), 0) / n
  const avgDamage = allStats.reduce((a, b) => a + (b.damageDealt ?? 0), 0) / n
  const avgSurvive = allStats.reduce((a, b) => a + (b.timeSurvived ?? 0), 0) / n
  const avgWalk = allStats.reduce((a, b) => a + (b.walkDistance ?? 0), 0) / n
  const avgRide = allStats.reduce((a, b) => a + (b.rideDistance ?? 0), 0) / n
  const headshotPct = allStats.reduce((a, b) => a + (b.headshotKills ?? 0), 0) / (allStats.reduce((a, b) => a + (b.kills ?? 0), 0) || 1) * 100
  const wins = allStats.filter((s) => s.winPlace === 1).length
  const top10 = allStats.filter((s) => s.winPlace && s.winPlace <= 10).length
  const winRate = (wins / n * 100)
  const avgDBNOs = allStats.reduce((a, b) => a + (b.DBNOs ?? 0), 0) / n
  const avgHeals = allStats.reduce((a, b) => a + (b.heals ?? 0), 0) / n

  if (avgKills >= 4) tags.push({ label: "枪刚", icon: <Sword className="size-3" />, color: "text-red-600 border-red-200 bg-red-50" })
  else if (avgKills >= 2) tags.push({ label: "稳健", icon: <Target className="size-3" />, color: "text-amber-600 border-amber-200 bg-amber-50" })

  if (winRate >= 15) tags.push({ label: "战术大师", icon: <Trophy className="size-3" />, color: "text-yellow-600 border-yellow-200 bg-yellow-50" })
  else if (top10 / n >= 0.4) tags.push({ label: "决赛圈常客", icon: <Target className="size-3" />, color: "text-cyan-600 border-cyan-200 bg-cyan-50" })

  if (avgDamage >= 250) tags.push({ label: "输出机器", icon: <Zap className="size-3" />, color: "text-purple-600 border-purple-200 bg-purple-50" })

  if (avgWalk >= 2000) tags.push({ label: "伏地魔", icon: <Footprints className="size-3" />, color: "text-green-600 border-green-200 bg-green-50" })
  else if (avgRide >= 2000) tags.push({ label: "老司机", icon: <Car className="size-3" />, color: "text-blue-600 border-blue-200 bg-blue-50" })

  if (headshotPct >= 40) tags.push({ label: "爆头狂魔", icon: <Crosshair className="size-3" />, color: "text-orange-600 border-orange-200 bg-orange-50" })

  if (avgDBNOs >= 3) tags.push({ label: "击倒大师", icon: <Skull className="size-3" />, color: "text-pink-600 border-pink-200 bg-pink-50" })

  if (avgHeals >= 5) tags.push({ label: "医疗兵", icon: <Heart className="size-3" />, color: "text-emerald-600 border-emerald-200 bg-emerald-50" })

  return tags
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function fmtDur(sec: number) {
  if (!sec) return "—"
  return `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, "0")}`
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
}
function rankCls(rank: number, total: number) {
  if (!total) return "text-muted-foreground"
  const r = rank / total
  return r <= 0.1 ? "text-emerald-600" : r <= 0.25 ? "text-cyan-600" : r <= 0.5 ? "text-yellow-600" : "text-red-600"
}
const mapName = (id?: string) => MAP_NAMES[id ?? ""] ?? id ?? "Unknown"
const modeName = (id?: string) => GAME_MODE_NAMES[id ?? ""] ?? id ?? "—"

// ─── Sub-components ────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-muted/50 ring-1 ring-foreground/10">
        <User className="size-10 text-muted-foreground" />
      </div>
      <h2 className="mb-2 text-xl font-semibold text-foreground">搜索玩家</h2>
      <p className="mb-1 max-w-md text-sm text-muted-foreground">输入 PUBG 玩家名称并选择平台，即可查询该玩家的近期比赛记录。</p>
      <p className="text-xs text-muted-foreground/60">平台可选：Steam、Kakao、XBOX、PSN</p>
    </div>
  )
}

function NotFoundState({ name }: { name: string }) {
  return (
    <Card className="py-16 text-center">
      <Skull className="mx-auto size-12 text-muted-foreground/40" />
      <h3 className="mt-4 text-lg font-semibold">未找到玩家</h3>
      <p className="mt-1 text-sm text-muted-foreground">没有找到名为 <strong className="text-foreground">{name}</strong> 的玩家</p>
    </Card>
  )
}

function ErrorState({ message }: { message: string }) {
  return (
    <Card className="py-16 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10">
        <Crosshair className="size-6 text-destructive" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-destructive">查询失败</h3>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
    </Card>
  )
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      {/* Profile skeleton */}
      <Card>
        <CardContent className="pt-(--card-spacing)">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-full bg-muted" />
            <div className="flex flex-col gap-2">
              <div className="h-5 w-40 rounded bg-muted" />
              <div className="h-3 w-60 rounded bg-muted" />
            </div>
          </div>
        </CardContent>
      </Card>
      {/* Stats skeleton */}
      <Card>
        <CardContent className="pt-(--card-spacing)">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>
      {/* Match skeleton */}
      <Card>
        <CardContent className="pt-(--card-spacing)">
          <div className="h-4 w-32 rounded bg-muted mb-4" />
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-10 rounded bg-muted/50" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StatBadge({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2.5 border shadow-sm">
      <span className="shrink-0 text-muted-foreground">{icon}</span>
      <div className="flex flex-1 items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-sm font-semibold tabular-nums text-foreground">{value}</span>
      </div>
    </div>
  )
}

// ─── Style Tags Section ─────────────────────────────────────────────────────

function StyleTagsSection({ allStats }: { allStats: Record<string, any>[] }) {
  const tags = computeStyleTags(allStats)
  if (tags.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>玩家风格</CardTitle>
        <CardDescription>基于最近 {allStats.length} 场比赛数据推断</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag, i) => (
            <Badge key={i} variant="outline" className={`gap-1.5 px-3 py-1.5 text-sm ${tag.color}`}>
              {tag.icon}
              {tag.label}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Player Profile ────────────────────────────────────────────────────────

function PlayerProfileCard({ player, banInfo, matchCount }: { player: PUBGPlayer; banInfo: { banned: boolean; banType: string | null }; matchCount: number }) {
  const isBanned = banInfo.banned || player.attributes.banType !== "Innocent"
  const platformLabel = PLATFORMS.find((p) => p.id === player.attributes.shardId)?.label ?? player.attributes.shardId

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-full bg-muted ring-2 ring-foreground/10">
            <User className="size-7 text-foreground" />
          </div>
          <div className="flex flex-1 flex-col gap-0.5">
            <div className="flex items-center flex-wrap gap-2">
              <CardTitle className="text-lg">{player.attributes.name}</CardTitle>
              {isBanned
                ? <Badge variant="destructive">封禁</Badge>
                : <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100">正常</Badge>
              }
              <Badge variant="outline">{platformLabel}</Badge>
            </div>
            <CardDescription>
              注册于 {new Date(player.attributes.createdAt).toLocaleDateString("zh-CN")} · {matchCount} 场比赛记录
            </CardDescription>
          </div>
        </div>
      </CardHeader>
    </Card>
  )
}

// ─── Match History (with expandable rows) ─────────────────────────────────

function MatchRow({ m }: { m: MatchResult }) {
  const [expanded, setExpanded] = useState(false)
  const s = m.playerStats!

  return (
    <>
      <TableRow
        key={m.matchId}
        className="cursor-pointer hover:bg-muted/50"
        onClick={() => setExpanded(!expanded)}
      >
        <TableCell>
          <button className="p-0.5 text-muted-foreground hover:text-foreground transition-colors">
            {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          </button>
        </TableCell>
        <TableCell className="font-medium">{mapName(m.mapName)}</TableCell>
        <TableCell className="text-muted-foreground">{modeName(m.gameMode)}</TableCell>
        <TableCell className="text-muted-foreground">{fmtDate(m.createdAt ?? "")}</TableCell>
        <TableCell className="text-muted-foreground">{fmtDur(m.duration ?? 0)}</TableCell>
        <TableCell className={`text-center font-semibold ${rankCls(s.winPlace ?? 99, m.totalTeams || 100)}`}>
          {s.winPlace ? `#${s.winPlace}` : "—"}
        </TableCell>
        <TableCell className="text-center font-medium">{s.kills ?? 0}</TableCell>
        <TableCell className="text-center text-muted-foreground">{s.assists ?? 0}</TableCell>
        <TableCell className="text-right tabular-nums text-muted-foreground">{Math.round(s.damageDealt ?? 0)}</TableCell>
      </TableRow>
      {expanded && (
        <TableRow key={`${m.matchId}-detail`}>
          <TableCell colSpan={9} className="p-0">
            <div className="bg-muted/30 px-4 py-4 border-t border-b">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                <StatBadge icon={<Skull className="size-3.5" />} label="击倒 (DBNO)" value={s.DBNOs ?? 0} />
                <StatBadge icon={<Crosshair className="size-3.5" />} label="爆头" value={s.headshotKills ?? 0} />
                <StatBadge icon={<Swords className="size-3.5" />} label="最远击杀" value={`${(s.longestKill ?? 0).toFixed(0)}m`} />
                <StatBadge icon={<Plus className="size-3.5" />} label="拾取武器" value={s.weaponsAcquired ?? 0} />
                <StatBadge icon={<Heart className="size-3.5" />} label="治疗" value={s.heals ?? 0} />
                <StatBadge icon={<Zap className="size-3.5" />} label="能量" value={s.boosts ?? 0} />
                <StatBadge icon={<Footprints className="size-3.5" />} label="步行" value={`${((s.walkDistance ?? 0) / 1000).toFixed(2)}km`} />
                <StatBadge icon={<Car className="size-3.5" />} label="载具" value={`${((s.rideDistance ?? 0) / 1000).toFixed(2)}km`} />
              </div>

              {m.teammates.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2 text-xs font-medium text-muted-foreground">
                    <Users className="size-3.5" />
                    同队队友 ({m.teammates.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {m.teammates.map((tm) => (
                      <Badge key={tm.playerId} variant="secondary" className="text-xs">
                        {tm.name}
                        <span className="ml-1.5 text-muted-foreground/70">{tm.kills}杀</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

function MatchHistorySection({ matches }: { matches: MatchResult[] }) {
  const valid = matches.filter((m) => m.playerStats && !m.error)

  if (valid.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>近期比赛</CardTitle>
          <CardDescription>最近 {matches.length} 场比赛记录</CardDescription>
        </CardHeader>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          {matches.length > 0 ? "所有比赛数据加载失败" : "暂无比赛记录"}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>近期比赛</CardTitle>
        <CardDescription>
          最近 {valid.length} 场比赛记录 · <span className="text-muted-foreground/60">点击行展开详情</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0 sm:px-(--card-spacing) sm:pb-(--card-spacing)">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"></TableHead>
              <TableHead><Map className="mr-1 inline size-3" />地图</TableHead>
              <TableHead>模式</TableHead>
              <TableHead><Clock className="mr-1 inline size-3" />时间</TableHead>
              <TableHead>时长</TableHead>
              <TableHead className="text-center"><Trophy className="mr-1 inline size-3" />排名</TableHead>
              <TableHead className="text-center"><Crosshair className="mr-1 inline size-3" />击杀</TableHead>
              <TableHead className="text-center"><Heart className="mr-1 inline size-3" />助攻</TableHead>
              <TableHead className="text-right"><Zap className="mr-1 inline size-3" />伤害</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {valid.map((m) => (
              <MatchRow key={m.matchId} m={m} />
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// ─── Stats Summary ─────────────────────────────────────────────────────────

function StatsSummary({ matches }: { matches: MatchResult[] }) {
  const all = matches.filter((m) => m.playerStats && !m.error).map((m) => m.playerStats!)
  const totalKills = all.reduce((a, b) => a + (b.kills ?? 0), 0)
  const totalAssists = all.reduce((a, b) => a + (b.assists ?? 0), 0)
  const totalDamage = all.reduce((a, b) => a + (b.damageDealt ?? 0), 0)
  const totalSurvive = all.reduce((a, b) => a + (b.timeSurvived ?? 0), 0)
  const totalRevives = all.reduce((a, b) => a + (b.revives ?? 0), 0)
  const totalHeals = all.reduce((a, b) => a + (b.heals ?? 0), 0)
  const totalWalk = all.reduce((a, b) => a + (b.walkDistance ?? 0), 0)
  const totalRide = all.reduce((a, b) => a + (b.rideDistance ?? 0), 0)
  const totalSwim = all.reduce((a, b) => a + (b.swimDistance ?? 0), 0)
  const totalHeadshot = all.reduce((a, b) => a + (b.headshotKills ?? 0), 0)
  const totalDBNOs = all.reduce((a, b) => a + (b.DBNOs ?? 0), 0)
  const totalLongest = Math.max(...all.map((s) => s.longestKill ?? 0), 0)
  const totalBoosts = all.reduce((a, b) => a + (b.boosts ?? 0), 0)
  const wins = all.filter((s) => s.winPlace === 1).length
  const top10s = all.filter((s) => s.winPlace && s.winPlace <= 10).length
  const n = all.length || 1

  return (
    <Card>
      <CardHeader>
        <CardTitle>比赛数据汇总</CardTitle>
        <CardDescription>基于最近 {all.length} 场比赛</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="combat">
          <TabsList className="mb-4">
            <TabsTrigger value="combat">战斗</TabsTrigger>
            <TabsTrigger value="weapon">武器</TabsTrigger>
            <TabsTrigger value="survival">生存</TabsTrigger>
          </TabsList>
          <TabsContent value="combat">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              <StatBadge icon={<Crosshair className="size-3.5" />} label="总击杀" value={totalKills} />
              <StatBadge icon={<Crosshair className="size-3.5" />} label="场均击杀" value={(totalKills / n).toFixed(1)} />
              <StatBadge icon={<Swords className="size-3.5" />} label="KDA" value={((totalKills + totalAssists) / Math.max(n - wins, 1)).toFixed(2)} />
              <StatBadge icon={<Heart className="size-3.5" />} label="总助攻" value={totalAssists} />
              <StatBadge icon={<Zap className="size-3.5" />} label="总伤害" value={Math.round(totalDamage)} />
              <StatBadge icon={<Zap className="size-3.5" />} label="场均伤害" value={Math.round(totalDamage / n)} />
              <StatBadge icon={<Trophy className="size-3.5" />} label="吃鸡" value={wins} />
              <StatBadge icon={<Target className="size-3.5" />} label="前10" value={top10s} />
              <StatBadge icon={<Heart className="size-3.5" />} label="总救援" value={totalRevives} />
              <StatBadge icon={<Heart className="size-3.5" />} label="总治疗" value={totalHeals} />
            </div>
          </TabsContent>
          <TabsContent value="weapon">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              <StatBadge icon={<Skull className="size-3.5" />} label="总击倒" value={totalDBNOs} />
              <StatBadge icon={<Skull className="size-3.5" />} label="场均击倒" value={(totalDBNOs / n).toFixed(1)} />
              <StatBadge icon={<Crosshair className="size-3.5" />} label="总爆头" value={totalHeadshot} />
              <StatBadge icon={<Target className="size-3.5" />} label="爆头率" value={`${(totalHeadshot / (totalKills || 1) * 100).toFixed(0)}%`} />
              <StatBadge icon={<Swords className="size-3.5" />} label="最远击杀" value={`${totalLongest.toFixed(0)}m`} />
              <StatBadge icon={<Zap className="size-3.5" />} label="总能量" value={totalBoosts} />
              <StatBadge icon={<Plus className="size-3.5" />} label="场均武器" value={(all.reduce((a, b) => a + (b.weaponsAcquired ?? 0), 0) / n).toFixed(1)} />
            </div>
          </TabsContent>
          <TabsContent value="survival">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              <StatBadge icon={<Clock className="size-3.5" />} label="平均生存" value={`${(totalSurvive / n / 60).toFixed(0)} min`} />
              <StatBadge icon={<Footprints className="size-3.5" />} label="步行" value={`${(totalWalk / 1000).toFixed(1)} km`} />
              <StatBadge icon={<Car className="size-3.5" />} label="载具" value={`${(totalRide / 1000).toFixed(1)} km`} />
              <StatBadge icon={<Waves className="size-3.5" />} label="游泳" value={`${(totalSwim / 1000).toFixed(1)} km`} />
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function PlayerPage() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <PlayerPageContent />
    </Suspense>
  )
}

function PlayerPageContent() {
  const searchParams = useSearchParams()
  const urlName = searchParams.get("name") || ""
  const urlPlatform = searchParams.get("platform") || "steam"
  const [playerName, setPlayerName] = useState(urlName)
  const [platform, setPlatform] = useState(urlPlatform)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [playerData, setPlayerData] = useState<{ player: PUBGPlayer; banInfo: { banned: boolean; banType: string | null } } | null>(null)
  const [matches, setMatches] = useState<MatchResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)

  // 浏览器端用相对路径（走 nginx），SSR 用完整地址
  const API_BASE = typeof window !== 'undefined' ? '' : 'http://localhost:8001'

  // 从 URL 参数自动搜索（首次挂载时）
  useEffect(() => {
    if (!urlName) return
    // 直接用 urlName/urlPlatform，不依赖 handleSearch 闭包
    const fetchPlayer = async () => {
      setLoading(true); setError(null); setNotFound(false); setPlayerData(null); setMatches([]); setHasSearched(true)
      try {
        const searchRes = await fetch(`${API_BASE}/api/pubg/player/search?name=${encodeURIComponent(urlName)}&platform=${urlPlatform}`)
        if (!searchRes.ok) {
          if (searchRes.status === 404) { setNotFound(true); setLoading(false); return }
          const errBody = await searchRes.json().catch(() => ({}))
          throw new Error(errBody.error || `请求失败 (${searchRes.status})`)
        }
        const searchData: PlayerSearchResponse = await searchRes.json()
        const players = searchData.player?.data
        if (!players || players.length === 0) { setNotFound(true); setLoading(false); return }
        const player = players[0]
        const banInfo = searchData.banInfo ?? { banned: false, banType: null }
        setPlayerData({ player, banInfo })
        const matchIds = (player.relationships?.matches?.data ?? []).slice(0, 10).map((m: any) => m.id)
        if (matchIds.length === 0) { setMatches([]); setLoading(false); return }
        const matchRes = await fetch(`${API_BASE}/api/pubg/player/matches?playerId=${player.id}&platform=${urlPlatform}&matchIds=${matchIds.join(",")}`)
        if (!matchRes.ok) {
          const errBody = await matchRes.json().catch(() => ({}))
          throw new Error(errBody.error || "获取比赛记录失败")
        }
        const matchData: MatchesResponse = await matchRes.json()
        setMatches(matchData.matches ?? [])
      } catch (e: any) {
        setError(e.message || "未知错误")
      } finally {
        setLoading(false)
      }
    }
    fetchPlayer()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = useCallback(async () => {
    const name = playerName.trim()
    if (!name) return

    setLoading(true); setError(null); setNotFound(false); setPlayerData(null); setMatches([]); setHasSearched(true)

    try {
      const searchRes = await fetch(`${API_BASE}/api/pubg/player/search?name=${encodeURIComponent(name)}&platform=${platform}`)
      if (!searchRes.ok) {
        if (searchRes.status === 404) { setNotFound(true); setLoading(false); return }
        const errBody = await searchRes.json().catch(() => ({}))
        throw new Error(errBody.error || `请求失败 (${searchRes.status})`)
      }

      const searchData: PlayerSearchResponse = await searchRes.json()
      const players = searchData.player?.data
      if (!players || players.length === 0) { setNotFound(true); setLoading(false); return }

      const player = players[0]
      const banInfo = searchData.banInfo ?? { banned: false, banType: null }
      setPlayerData({ player, banInfo })

      const matchIds = (player.relationships?.matches?.data ?? []).slice(0, 10).map((m: any) => m.id)
      if (matchIds.length === 0) { setMatches([]); setLoading(false); return }

      const matchRes = await fetch(`${API_BASE}/api/pubg/player/matches?playerId=${player.id}&platform=${platform}&matchIds=${matchIds.join(",")}`)
      if (!matchRes.ok) {
        const errBody = await matchRes.json().catch(() => ({}))
        throw new Error(errBody.error || "获取比赛记录失败")
      }

      const matchData: MatchesResponse = await matchRes.json()
      setMatches(matchData.matches ?? [])
    } catch (e: any) {
      setError(e.message || "未知错误")
    } finally {
      setLoading(false)
    }
  }, [playerName, platform])

  const validMatches = matches.filter((m) => m.playerStats && !m.error)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">玩家查询</h1>
        <p className="mt-1 text-sm text-muted-foreground">查询 PUBG 玩家数据，包括赛季统计、战绩与最近比赛记录</p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-(--card-spacing) sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">玩家名称</label>
            <Input placeholder="输入玩家名称..." value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearch() }}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:w-36">
            <label className="text-xs font-medium text-muted-foreground">平台</label>
            <Select value={platform} onValueChange={(v) => setPlatform(v ?? "steam")}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PLATFORMS.map((p) => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSearch} disabled={loading} className="sm:self-end">
            <Search className="size-4" />{loading ? "查询中..." : "搜索"}
          </Button>
        </CardContent>
      </Card>

      {!hasSearched ? <EmptyState />
      : loading ? <LoadingSkeleton />
      : error ? <ErrorState message={error} />
      : notFound ? <NotFoundState name={playerName.trim()} />
      : playerData ? (
        <div className="flex flex-col gap-6">
          <PlayerProfileCard player={playerData.player} banInfo={playerData.banInfo} matchCount={matches.length} />
          {validMatches.length > 0 && (
            <>
              <StyleTagsSection allStats={validMatches.map((m) => m.playerStats!)} />
              <StatsSummary matches={matches} />
            </>
          )}
          <MatchHistorySection matches={matches} />
        </div>
      ) : null}
    </div>
  )
}
