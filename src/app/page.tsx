"use client"

import { useState, useCallback, useEffect } from "react"
import {
  Search,
  Crosshair,
  Trophy,
  Activity,
  Clock,
  User,
  Shield,
  Zap,
  Footprints,
  Car,
  Waves,
  Heart,
  Skull,
  Swords,
  Target,
  Plus,
  Users,
  Map,
  ChevronDown,
  ChevronUp,
  Info,
  AlertCircle,
  Server,
  Gamepad2,
  ChevronRight,
  Sparkles,
  BarChart3,
  Sword,
  ScrollText,
  Star,
} from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { MAP_NAMES, GAME_MODE_NAMES, PLATFORMS } from "@/types/pubg"
import type { SeasonInfo, MatchSummary, WeaponMastery } from "@/lib/pubg"
import { useLanguage } from "@/i18n/LanguageContext"

// ====== Types ======

interface QueryResult {
  type: "name" | "steamid"
  input: string
  pubg?: { id: string; name: string; banType: string }
  steam?: {
    steamId: string
    personaName: string
    avatarUrl: string
    profileUrl: string
    pubgPlaytimeMinutes: number
    pubgPlaytime2wMinutes: number
    bans: {
      vacBanned: boolean
      numberOfVacBans: number
      daysSinceLastBan: number
      numberOfGameBans: number
      communityBanned: boolean
      economyBan: string
    }
  }
  seasons?: SeasonInfo[]
  normalStats?: {
    seasonId: string
    seasonName: string
    stats: Record<
      string,
      {
        kills: number
        wins: number
        assists: number
        top10s: number
        matches: number
        kda: number
        damageDealt: number
        avgRank: number
        headshotKills: number
        roadKills: number
        teamKills: number
        longestKill: number
        timeSurvived: number
        suicides: number
      }
    >
  }
  rankedStats?: {
    stats: Record<
      string,
      {
        kills: number
        wins: number
        assists: number
        top10s: number
        matches: number
        kda: number
        damageDealt: number
        avgRank: number
        headshotKills: number
        longestKill: number
        timeSurvived: number
        currentTier: { tier: string; subTier: string }
        rankPoints: number
      }
    >
  }
  lifetimeStats?: {
    kills: number
    wins: number
    assists: number
    top10s: number
    matches: number
    kda: number
    damageDealt: number
    avgRank: number
    headshotKills: number
    longestKill: number
    timeSurvived: number
    rankPoints?: number
  }
  survivalMastery?: {
    level: number
    totalXp: number
  }
  weaponMastery?: WeaponMastery[]
  recentMatches?: MatchSummary[]
  clan?: { clanId: string; clanName: string; clanTag: string }
  bestRankPoints?: number
  error?: string
  fromCache: boolean
}

interface ServerStatus {
  pubgStatus: string
  steamOnline: number | null
}

// ====== Helpers ======

function fmtNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M"
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K"
  return n.toLocaleString()
}

function fmtDur(sec: number): string {
  if (!sec) return "—"
  return `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, "0")}`
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function rankCls(rank: number, total: number): string {
  if (!total) return "text-muted-foreground"
  const r = rank / total
  return r <= 0.1
    ? "text-emerald-600"
    : r <= 0.25
      ? "text-cyan-600"
      : r <= 0.5
        ? "text-yellow-600"
        : "text-red-600"
}

function mapName(id?: string): string {
  return MAP_NAMES[id ?? ""] ?? id ?? "Unknown"
}

function modeName(id?: string): string {
  return GAME_MODE_NAMES[id ?? ""] ?? id ?? "—"
}

// ====== Loading Skeleton ======

function LoadingSkeleton() {
  const { t } = useLanguage()
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      {/* Profile skeleton */}
      <Card>
        <CardContent className="pt-6">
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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <div className="h-4 w-16 rounded bg-muted mb-2" />
              <div className="h-8 w-20 rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
      {/* Tabs skeleton */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2 mb-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-9 w-24 rounded-md bg-muted" />
            ))}
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-muted/50" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ====== Empty State ======

function EmptyState({ onSearch }: { onSearch?: () => void }) {
  const { t } = useLanguage()
  return (
    <section className="flex flex-col items-center justify-center py-12 md:py-20 text-center">
      <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-muted/50 ring-1 ring-foreground/10">
        <User className="size-10 text-muted-foreground/60" />
      </div>
      <h2 className="mb-2 text-xl font-semibold text-foreground">{t('home.start_search')}</h2>
      <p className="mb-1 max-w-md text-sm text-muted-foreground">
        Supports {t('profile.player_name')} or Steam64 ID， PUBG stats and match records
      </p>
      <p className="text-xs text-muted-foreground/60">
        e.g.:Mentel-Hoo · Supports Steam / Kakao / XBOX / PSN
      </p>
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
        <div className="flex flex-col items-center gap-2 rounded-xl border p-4">
          <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <ScrollText className="size-5" />
          </div>
          <span className="text-xs font-medium text-muted-foreground">{t('home.tab_overview')}{t('common.info')}</span>
          <span className="text-xs text-muted-foreground/60">{t('profile.steam_nickname')}、{t('common.tier')}、{t('lifetime.title')}</span>
        </div>
        <div className="flex flex-col items-center gap-2 rounded-xl border p-4">
          <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <BarChart3 className="size-5" />
          </div>
          <span className="text-xs font-medium text-muted-foreground">{t('home.tab_stats')}</span>
          <span className="text-xs text-muted-foreground/60">{t('stat.rank_points')}、KD、Avg Stats</span>
        </div>
        <div className="flex flex-col items-center gap-2 rounded-xl border p-4">
          <div className="flex size-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
            <Gamepad2 className="size-5" />
          </div>
          <span className="text-xs font-medium text-muted-foreground">{t('match.title')}</span>
          <span className="text-xs text-muted-foreground/60">{t('match.description')}</span>
        </div>
      </div>
    </section>
  )
}

// ====== Stat Badge ======

function StatBadge({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
}) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5 rounded-lg border bg-card px-2 sm:px-3.5 py-2 sm:py-2.5 shadow-sm">
      <span className="shrink-0 text-muted-foreground">{icon}</span>
      <div className="flex flex-1 items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-sm font-semibold tabular-nums text-foreground">
          {value}
        </span>
      </div>
    </div>
  )
}

// ====== Tier Display ======

function TierBadge({
  tier,
  subTier,
  rankPoints,
}: {
  tier?: string
  subTier?: string
  rankPoints?: number
}) {
  const { t } = useLanguage()
  if (!tier || tier === "Unranked" || tier === "undefined") {
    return (
      <Badge variant="outline" className="text-muted-foreground gap-1">
        <Shield className="size-3" />
        {t('season.unranked')}
      </Badge>
    )
  }
  const tierColors: Record<string, string> = {
    Bronze: "text-amber-700 border-amber-200 bg-amber-50",
    Silver: "text-gray-500 border-gray-200 bg-gray-50",
    Gold: "text-yellow-600 border-yellow-200 bg-yellow-50",
    Platinum: "text-cyan-600 border-cyan-200 bg-cyan-50",
    Diamond: "text-blue-600 border-blue-200 bg-blue-50",
    Master: "text-purple-600 border-purple-200 bg-purple-50",
    Predator: "text-red-600 border-red-200 bg-red-50",
  }
  const color = tierColors[tier] ?? "text-muted-foreground border-border bg-muted/30"

  return (
    <Badge variant="outline" className={`gap-1.5 px-2.5 py-1 ${color}`}>
      <Trophy className="size-3.5" />
      {tier} {subTier}
      {rankPoints != null && rankPoints > 0 && (
        <span className="ml-1 text-xs opacity-75">({rankPoints} RP)</span>
      )}
    </Badge>
  )
}

// ====== Player Profile Card ======

function PlayerProfileCard({
  result,
}: {
  result: QueryResult
}) {
  const { t } = useLanguage()
  const pubg = result.pubg
  const steam = result.steam
  const isBanned = pubg?.banType && pubg.banType !== "Innocent"
  const hasVacBan = steam?.bans?.vacBanned

  return (
    <Card className="overflow-hidden">
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          {/* Avatar */}
          <div className="flex shrink-0 items-center justify-center size-16 rounded-full bg-muted ring-2 ring-foreground/10 overflow-hidden">
            {steam?.avatarUrl ? (
              <img
                src={steam.avatarUrl}
                alt={steam.personaName}
                className="size-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none"
                }}
              />
            ) : (
              <User className="size-8 text-muted-foreground" />
            )}
          </div>

          {/* Info */}
          <div className="flex flex-1 flex-col gap-2 min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-xl font-bold text-foreground">
                {pubg?.name ?? steam?.personaName ?? t('common.unknown')}
              </h2>
              {isBanned ? (
                <Badge variant="destructive" className="gap-1">
                  <Shield className="size-3" />
                  {t('profile.ban_status')}
                </Badge>
              ) : (
                <Badge
                  variant="secondary"
                  className="bg-green-50 text-green-700 border-green-200"
                >
                  <Shield className="size-3" />
                  {t('profile.clean')}
                </Badge>
              )}
              {hasVacBan && (
                <Badge variant="destructive" className="gap-1">
                  <AlertCircle className="size-3" />
                  {t('profile.vac_banned')}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              {result.clan && (
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3.5" />
                  [{result.clan.clanTag}] {result.clan.clanName}
                </span>
              )}
              {result.lifetimeStats && (
                <span className="inline-flex items-center gap-1">
                  <Crosshair className="size-3.5" />
                  {t('stat.kills')} {result.lifetimeStats.kills}
                </span>
              )}
              {result.bestRankPoints != null && result.bestRankPoints > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Trophy className="size-3.5" />
                  {t('stat.best_rank_points')} {result.bestRankPoints} RP
                </span>
              )}
              {result.fromCache && (
                <Badge variant="outline" className="text-xs text-muted-foreground/60">
                  {t('cache.badge')}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ====== Overview Tab (总览) ======

function OverviewTab({ result }: { result: QueryResult }) {
  const { t } = useLanguage()
  const { lifetimeStats, survivalMastery, weaponMastery, steam, rankedStats, bestRankPoints } =
    result
  const topWeapons = (weaponMastery ?? []).slice(0, 5)

  // Get the best ranked mode stats
  const rankedModeEntries = rankedStats?.stats
    ? Object.entries(rankedStats.stats)
    : []
  const bestRankedMode = rankedModeEntries.sort(
    (a, b) => (b[1].rankPoints ?? 0) - (a[1].rankPoints ?? 0)
  )[0]
  const rankedModeData = bestRankedMode?.[1]

  return (
    <div className="flex flex-col gap-5">
      {/* Key stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
              <Crosshair className="size-3.5" />
              {t('stat.kills')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {lifetimeStats ? fmtNumber(lifetimeStats.kills) : "—"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
              <Trophy className="size-3.5" />
              {t('stat.wins')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {lifetimeStats ? fmtNumber(lifetimeStats.wins) : "—"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
              <Zap className="size-3.5" />
              KDA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {lifetimeStats ? lifetimeStats.kda.toFixed(2) : "—"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
              <Activity className="size-3.5" />
              {t('stat.matches')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {lifetimeStats ? fmtNumber(lifetimeStats.matches) : "—"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ranked stats + Survival + Top weapons in a row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        {/* Ranked Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Trophy className="size-4" />
              {t('season.ranked')}
            </CardTitle>
            <CardDescription>{t('overview.section_rank')}</CardDescription>
          </CardHeader>
          <CardContent>
            {rankedModeData ? (
              <div className="flex flex-col gap-3">
                <TierBadge
                  tier={rankedModeData.currentTier?.tier}
                  subTier={rankedModeData.currentTier?.subTier}
                  rankPoints={rankedModeData.rankPoints}
                />
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <StatBadge
                    icon={<Crosshair className="size-3.5" />}
                    label={t('stat.kills')}
                    value={rankedModeData.kills}
                  />
                  <StatBadge
                    icon={<Zap className="size-3.5" />}
                    label={t('stat.damage')}
                    value={Math.round(rankedModeData.damageDealt)}
                  />
                  <StatBadge
                    icon={<Trophy className="size-3.5" />}
                    label={t('stat.wins')}
                    value={rankedModeData.wins}
                  />
                  <StatBadge
                    icon={<Activity className="size-3.5" />}
                    label={t('stat.matches')}
                    value={rankedModeData.matches}
                  />
                </div>
                {bestRankPoints != null && bestRankPoints > 0 && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    {t('stat.best_rank_points')}：{bestRankPoints} RP
                  </div>
                )}
              </div>
            ) : (
              <div className="py-4 text-center text-sm text-muted-foreground">
                <Shield className="mx-auto size-8 mb-2 text-muted-foreground/40" />
                {t('season.no_ranked_data')}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Survival Mastery */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Heart className="size-4" />
              {t('survival.title')}
            </CardTitle>
            <CardDescription>{t('survival.title')}</CardDescription>
          </CardHeader>
          <CardContent>
            {survivalMastery ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-lg font-bold">
                    {survivalMastery.level}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Lv {survivalMastery.level}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      XP {fmtNumber(survivalMastery.totalXp)}
                    </div>
                  </div>
                </div>
                {/* Simple progress bar */}
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{
                      width: `${Math.min((survivalMastery.totalXp % 10000) / 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="py-4 text-center text-sm text-muted-foreground">{t('common.no_data')}</div>
            )}
          </CardContent>
        </Card>

        {/* Top Weapons */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Sword className="size-4" />
              {t('weapon.title')}
            </CardTitle>
            <CardDescription>
              {(weaponMastery ?? []).length > 0
                ? `共 ${weaponMastery!.length} 种`
                : t('weapon.title')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {topWeapons.length > 0 ? (
              <div className="space-y-2">
                {topWeapons.map((w) => (
                  <div
                    key={w.weaponId}
                    className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <Crosshair className="size-3.5 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">
                        {w.weaponName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>Lv.{w.level}</span>
                      <span>{w.totalKills} 杀</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-center text-sm text-muted-foreground">{t('common.no_data')}</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Steam Info */}
      {steam && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Activity className="size-4" />
              Steam {t('common.info')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatBadge
                icon={<Clock className="size-3.5" />}
                label="PUBG Time"
                value={`${Math.round(steam.pubgPlaytimeMinutes / 60)}h`}
              />
              <StatBadge
                icon={<User className="size-3.5" />}
                label={t('profile.steam_nickname')}
                value={steam.personaName}
              />
              <StatBadge
                icon={<Shield className="size-3.5" />}
                label={t('profile.vac_banned')}
                value={steam.bans.vacBanned ? `${steam.bans.numberOfVacBans}次` : t('profile.none')}
              />
              <StatBadge
                icon={<AlertCircle className="size-3.5" />}
                label={t('profile.game_ban')}
                value={steam.bans.numberOfGameBans > 0 ? `${steam.bans.numberOfGameBans}次` : t('profile.none')}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lifetime Stats Detail */}
      {lifetimeStats && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <BarChart3 className="size-4" />
              {t('lifetime.title')}
            </CardTitle>
            <CardDescription>
              {t('season.all_modes')} · {lifetimeStats.matches} matches
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <StatBadge
                icon={<Crosshair className="size-3.5" />}
                label={t('stat.kills')}
                value={fmtNumber(lifetimeStats.kills)}
              />
              <StatBadge
                icon={<Crosshair className="size-3.5" />}
                label={t('stat.kills')}
                value={(lifetimeStats.kills / Math.max(lifetimeStats.matches, 1)).toFixed(1)}
              />
              <StatBadge
                icon={<Zap className="size-3.5" />}
                label={t('stat.damage')}
                value={fmtNumber(Math.round(lifetimeStats.damageDealt))}
              />
              <StatBadge
                icon={<Zap className="size-3.5" />}
                label={t('stat.damage')}
                value={Math.round(lifetimeStats.damageDealt / Math.max(lifetimeStats.matches, 1))}
              />
              <StatBadge
                icon={<Trophy className="size-3.5" />}
                label={t('stat.wins')}
                value={lifetimeStats.wins}
              />
              <StatBadge
                icon={<Target className="size-3.5" />}
                label="前10"
                value={lifetimeStats.top10s}
              />
              <StatBadge
                icon={<Swords className="size-3.5" />}
                label="KDA"
                value={lifetimeStats.kda.toFixed(2)}
              />
              <StatBadge
                icon={<Crosshair className="size-3.5" />}
                label={t('stat.longest_kill')}
                value={`${Math.round(lifetimeStats.longestKill)}m`}
              />
              <StatBadge
                icon={<Skull className="size-3.5" />}
                label={t('stat.headshots')}
                value={lifetimeStats.headshotKills}
              />
              <StatBadge
                icon={<Target className="size-3.5" />}
                label={t('stat.headshot_rate')}
                value={
                  lifetimeStats.kills > 0
                    ? `${((lifetimeStats.headshotKills / lifetimeStats.kills) * 100).toFixed(0)}%`
                    : "0%"
                }
              />
              <StatBadge
                icon={<Activity className="size-3.5" />}
                label={t('stat.avg_rank')}
                value={lifetimeStats.avgRank > 0 ? `#${lifetimeStats.avgRank.toFixed(1)}` : "—"}
              />
              <StatBadge
                icon={<Clock className="size-3.5" />}
                label="K+A"
                value={lifetimeStats.assists}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ====== Season Stats Tab (统计) ======

function SeasonStatsTab({ result }: { result: QueryResult }) {
  const { t } = useLanguage()
  const { normalStats, rankedStats, seasons, bestRankPoints } = result

  if (!normalStats && !rankedStats) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <BarChart3 className="mx-auto size-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-lg font-semibold text-foreground">{t('home.not_found_desc')}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('season.no_data_yet')}
          </p>
        </CardContent>
      </Card>
    )
  }

  // Get all unique modes from both stats
  const allModes = new Set<string>()
  if (normalStats?.stats) Object.keys(normalStats.stats).forEach((m) => allModes.add(m))
  if (rankedStats?.stats) Object.keys(rankedStats.stats).forEach((m) => allModes.add(m))

  const currentSeason = seasons?.find((s) => s.isCurrentSeason)

  return (
    <div className="flex flex-col gap-5">
      {/* Season info */}
      {currentSeason && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Activity className="size-4" />
              {t('season.current')}
            </CardTitle>
            <CardDescription>{currentSeason.displayName}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3 sm:gap-4">
              {bestRankPoints != null && bestRankPoints > 0 && (
                <StatBadge
                  icon={<Trophy className="size-3.5" />}
                  label={`${t('stat.best_rank_points')} RP`}
                  value={bestRankPoints}
                />
              )}
              {normalStats && (
                <StatBadge
                  icon={<BarChart3 className="size-3.5" />}
                  label={t('common.season')}
                  value={normalStats.seasonName}
                />
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Per-mode stats */}
      {Array.from(allModes).map((mode) => {
        const normal = normalStats?.stats?.[mode]
        const ranked = rankedStats?.stats?.[mode]

        if (!normal && !ranked) return null

        return (
          <Card key={mode}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Gamepad2 className="size-4" />
                {modeName(mode)}
              </CardTitle>
              <CardDescription className="flex items-center gap-2">
                {ranked && (
                  <TierBadge
                    tier={ranked.currentTier?.tier}
                    subTier={ranked.currentTier?.subTier}
                    rankPoints={ranked.rankPoints}
                  />
                )}
                {normal && (
                  <span className="text-xs text-muted-foreground/60">
                    {t('season.normal')}
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="normal" className="w-full flex-col">
                <TabsList className="mb-4">
                  <TabsTrigger value="normal" disabled={!normal}>
                    {t('season.normal')}
                  </TabsTrigger>
                  <TabsTrigger value="ranked" disabled={!ranked}>
                    {t('season.ranked')}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="normal">
                  {normal ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 sm:gap-2">
                      <StatBadge
                        icon={<Crosshair className="size-3.5" />}
                        label={t('stat.kills')}
                        value={normal.kills}
                      />
                      <StatBadge
                        icon={<Zap className="size-3.5" />}
                        label={t('stat.damage')}
                        value={Math.round(normal.damageDealt)}
                      />
                      <StatBadge
                        icon={<Activity className="size-3.5" />}
                        label={t('stat.matches')}
                        value={normal.matches}
                      />
                      <StatBadge
                        icon={<Trophy className="size-3.5" />}
                        label={t('stat.wins')}
                        value={normal.wins}
                      />
                      <StatBadge
                        icon={<Target className="size-3.5" />}
                        label="前10"
                        value={normal.top10s}
                      />
                      <StatBadge
                        icon={<Swords className="size-3.5" />}
                        label="KDA"
                        value={normal.kda.toFixed(2)}
                      />
                      <StatBadge
                        icon={<Crosshair className="size-3.5" />}
                        label={t('stat.kills')}
                        value={(normal.kills / Math.max(normal.matches, 1)).toFixed(1)}
                      />
                      <StatBadge
                        icon={<Zap className="size-3.5" />}
                        label={t('stat.damage')}
                        value={Math.round(normal.damageDealt / Math.max(normal.matches, 1))}
                      />
                      <StatBadge
                        icon={<Skull className="size-3.5" />}
                        label={t('stat.headshots')}
                        value={normal.headshotKills}
                      />
                      <StatBadge
                        icon={<Target className="size-3.5" />}
                        label={t('stat.headshot_rate')}
                        value={
                          normal.kills > 0
                            ? `${((normal.headshotKills / normal.kills) * 100).toFixed(0)}%`
                            : "0%"
                        }
                      />
                      <StatBadge
                        icon={<Crosshair className="size-3.5" />}
                        label={t('stat.longest_kill')}
                        value={`${Math.round(normal.longestKill)}m`}
                      />
                      <StatBadge
                        icon={<Activity className="size-3.5" />}
                        label={t('stat.avg_rank')}
                        value={normal.avgRank > 0 ? `#${normal.avgRank.toFixed(1)}` : "—"}
                      />
                    </div>
                  ) : (
                    <div className="py-6 text-center text-sm text-muted-foreground">
                      {t('season.no_normal_data')}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="ranked">
                  {ranked ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 sm:gap-2">
                      <StatBadge
                        icon={<Trophy className="size-3.5" />}
                        label={t('common.tier')}
                        value={`${ranked.currentTier?.tier ?? "—"} ${ranked.currentTier?.subTier ?? ""}`}
                      />
                      <StatBadge
                        icon={<Star className="size-3.5" />}
                        label={t('stat.rank_points')}
                        value={ranked.rankPoints}
                      />
                      <StatBadge
                        icon={<Crosshair className="size-3.5" />}
                        label={t('stat.kills')}
                        value={ranked.kills}
                      />
                      <StatBadge
                        icon={<Zap className="size-3.5" />}
                        label={t('stat.damage')}
                        value={Math.round(ranked.damageDealt)}
                      />
                      <StatBadge
                        icon={<Activity className="size-3.5" />}
                        label={t('stat.matches')}
                        value={ranked.matches}
                      />
                      <StatBadge
                        icon={<Trophy className="size-3.5" />}
                        label={t('stat.wins')}
                        value={ranked.wins}
                      />
                      <StatBadge
                        icon={<Target className="size-3.5" />}
                        label="前10"
                        value={ranked.top10s}
                      />
                      <StatBadge
                        icon={<Swords className="size-3.5" />}
                        label="KDA"
                        value={ranked.kda.toFixed(2)}
                      />
                      <StatBadge
                        icon={<Crosshair className="size-3.5" />}
                        label={t('stat.kills')}
                        value={(ranked.kills / Math.max(ranked.matches, 1)).toFixed(1)}
                      />
                      <StatBadge
                        icon={<Zap className="size-3.5" />}
                        label={t('stat.damage')}
                        value={Math.round(ranked.damageDealt / Math.max(ranked.matches, 1))}
                      />
                      <StatBadge
                        icon={<Crosshair className="size-3.5" />}
                        label={t('stat.longest_kill')}
                        value={`${Math.round(ranked.longestKill)}m`}
                      />
                      <StatBadge
                        icon={<Activity className="size-3.5" />}
                        label={t('stat.avg_rank')}
                        value={ranked.avgRank > 0 ? `#${ranked.avgRank.toFixed(1)}` : "—"}
                      />
                    </div>
                  ) : (
                    <div className="py-6 text-center text-sm text-muted-foreground">
                      {t('season.no_ranked_data')}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// ====== Match History Tab (战绩) ======

function MatchRow({ m }: { m: MatchSummary }) {
  const { t } = useLanguage()
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <TableRow
        className="cursor-pointer hover:bg-muted/50"
        onClick={() => setExpanded(!expanded)}
      >
        <TableCell>
          <button
            className="p-0.5 text-muted-foreground hover:text-foreground transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              setExpanded(!expanded)
            }}
          >
            {expanded ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </button>
        </TableCell>
        <TableCell className="font-medium">{mapName(m.mapName)}</TableCell>
        <TableCell className="text-muted-foreground">
          {modeName(m.gameMode)}
        </TableCell>
        <TableCell className="text-muted-foreground">
          {fmtDate(m.createdAt)}
        </TableCell>
        <TableCell className="text-muted-foreground">
          {fmtDur(m.duration)}
        </TableCell>
        <TableCell
          className={`text-center font-semibold ${rankCls(m.winPlace ?? 99, 100)}`}
        >
          {m.winPlace ? `#${m.winPlace}` : "—"}
        </TableCell>
        <TableCell className="text-center font-medium">{m.kills ?? 0}</TableCell>
        <TableCell className="text-center text-muted-foreground">
          {m.assists ?? 0}
        </TableCell>
        <TableCell className="text-right tabular-nums text-muted-foreground">
          {Math.round(m.damageDealt ?? 0)}
        </TableCell>
      </TableRow>
      {expanded && (
        <TableRow key={`${m.id}-detail`}>
          <TableCell colSpan={9} className="p-0">
            <div className="bg-muted/20 px-3 py-3 sm:px-4 sm:py-4 border-t border-b">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 mb-3">
                <StatBadge
                  icon={<Skull className="size-3.5" />}
                  label={t('stat.dbnos')}
                  value={m.dBNOs ?? 0}
                />
                <StatBadge
                  icon={<Crosshair className="size-3.5" />}
                  label={t('stat.headshots')}
                  value={m.headshotKills ?? 0}
                />
                <StatBadge
                  icon={<Swords className="size-3.5" />}
                  label={t('stat.longest_kill')}
                  value={`${(m.longestKill ?? 0).toFixed(0)}m`}
                />
                <StatBadge
                  icon={<Plus className="size-3.5" />}
                  label={t('stat.weapon_acquired')}
                  value={m.weaponsAcquired ?? 0}
                />
                <StatBadge
                  icon={<Heart className="size-3.5" />}
                  label={t('stat.heals')}
                  value={m.heals ?? 0}
                />
                <StatBadge
                  icon={<Zap className="size-3.5" />}
                  label={t('stat.boosts')}
                  value={m.boosts ?? 0}
                />
                <StatBadge
                  icon={<Footprints className="size-3.5" />}
                  label={t('stat.walk')}
                  value={`${((m.walkDistance ?? 0) / 1000).toFixed(2)}km`}
                />
                <StatBadge
                  icon={<Car className="size-3.5" />}
                  label={t('stat.ride')}
                  value={`${((m.rideDistance ?? 0) / 1000).toFixed(2)}km`}
                />
                {(m.swimDistance ?? 0) > 0 && (
                  <StatBadge
                    icon={<Waves className="size-3.5" />}
                    label={t('stat.swim')}
                    value={`${((m.swimDistance ?? 0) / 1000).toFixed(2)}km`}
                  />
                )}
                <StatBadge
                  icon={<Heart className="size-3.5" />}
                  label={t('stat.revives')}
                  value={m.revives ?? 0}
                />
              </div>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

function MatchHistoryTab({ result }: { result: QueryResult }) {
  const { t } = useLanguage()
  const matches = result.recentMatches ?? []

  if (matches.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <Gamepad2 className="mx-auto size-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-lg font-semibold text-foreground">{t('match.no_matches')}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('match.no_recent')}
          </p>
        </CardContent>
      </Card>
    )
  }

  // Summary stats
  const totalKills = matches.reduce((a, b) => a + (b.kills ?? 0), 0)
  const totalDamage = matches.reduce((a, b) => a + (b.damageDealt ?? 0), 0)
  const wins = matches.filter((m) => m.winPlace === 1).length
  const top10 = matches.filter((m) => m.winPlace && m.winPlace <= 10).length
  const avgRank =
    matches.reduce((a, b) => a + (b.winPlace ?? 99), 0) / matches.length

  return (
    <div className="flex flex-col gap-5">
      {/* Match summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">
              {t('stat.matches')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold tabular-nums">{matches.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">
              {t('stat.kills')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold tabular-nums">{totalKills}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">
              {t('stat.kills')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold tabular-nums">
              {(totalKills / matches.length).toFixed(1)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">
              Winner Winner
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold tabular-nums text-emerald-600">
              {wins}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">
              {t('stat.avg_rank')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold tabular-nums">
              #{avgRank.toFixed(1)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Match table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <Gamepad2 className="size-4" />
            {t('match.title')}
          </CardTitle>
          <CardDescription>
            {t('match.expand_hint')} · Recent {matches.length} 场
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:px-6 sm:pb-6">
          <div className="overflow-x-auto">
            <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>
                  <Map className="mr-1 inline size-3" />
                  Map
                </TableHead>
                <TableHead>{t('common.mode')}</TableHead>
                <TableHead>
                  <Clock className="mr-1 inline size-3" />
                  {t('match.time')}
                </TableHead>
                <TableHead>{t('match.time')}</TableHead>
                <TableHead className="text-center">
                  <Trophy className="mr-1 inline size-3" />
                  {t('match.rank')}
                </TableHead>
                <TableHead className="text-center">
                  <Crosshair className="mr-1 inline size-3" />
                  {t('stat.kills')}
                </TableHead>
                <TableHead className="text-center">
                  <Heart className="mr-1 inline size-3" />
                  {t('stat.assists')}
                </TableHead>
                <TableHead className="text-right">
                  <Zap className="mr-1 inline size-3" />
                  {t('stat.damage')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.map((m) => (
                <MatchRow key={m.id} m={m} />
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ====== Error State ======

function ErrorState({ message }: { message: string }) {
  const { t } = useLanguage()
  return (
    <Card className="py-16 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 mb-3">
        <AlertCircle className="size-6 text-destructive" />
      </div>
      <h3 className="text-lg font-semibold text-destructive">{t('common.server_error')}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
    </Card>
  )
}

// ====== Features Section (在组件内使用 t()) ======

// ====== Main Page ======

export default function HomePage() {
  const [searchValue, setSearchValue] = useState("")
  const [loading, setLoading] = useState(false)
  const { t } = useLanguage()
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<QueryResult | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null)

  const features = [
    { icon: Search, title: t("nav.player_query"), description: `${t("match.title")}、${t("profile.ban_status")}`, color: "bg-blue-50 text-blue-600" },
    { icon: Trophy, title: t("stat.rank_points"), description: `${t("season.current")}${t("common.tier")}、${t("stat.best_rank_points")}`, color: "bg-emerald-50 text-emerald-600" },
    { icon: Activity, title: `Steam ${t("common.info")}`, description: `${t("profile.playtime")}、VAC Status、Steam Profile`, color: "bg-purple-50 text-purple-600" },
    { icon: Sword, title: t("weapon.title"), description: `${t("weapon.level")}、${t("stat.kills")}、${t("weapon.top_weapons")}`, color: "bg-rose-50 text-rose-600" },
    { icon: Heart, title: t("survival.title"), description: `${t("survival.level")}、${t("survival.xp")}、Play Style`, color: "bg-cyan-50 text-cyan-600" },
    { icon: Users, title: t("clan.title"), description: "Clan name, tag, members", color: "bg-orange-50 text-orange-600" },
  ]

  // Fetch server status on mount
  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data: ServerStatus) => setServerStatus(data))
      .catch(() => {})
  }, [])

  const handleSearch = useCallback(async () => {
    const q = searchValue.trim()
    if (!q || q.length < 2) return

    setLoading(true)
    setError(null)
    setResult(null)
    setHasSearched(true)

    try {
      const res = await fetch(`/api/query?q=${encodeURIComponent(q)}`)
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: t('home.request_failed', { code: res.status }) }))
        throw new Error(errBody.error || t('home.request_failed', { code: res.status }))
      }
      const data: QueryResult = await res.json()
      if (data.error) {
        setError(data.error)
      } else {
        setResult(data)
      }
    } catch (e: any) {
      setError(e.message || t('home.unknown_error'))
    } finally {
      setLoading(false)
    }
  }, [searchValue])

  return (
    <div className="flex flex-col gap-4 md:gap-14">
      {/* ── Hero ── */}
      <section className="flex flex-col items-center text-center pt-2 md:pt-10">
        {/* Logo + badge */}
        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
          <Crosshair className="size-3" />
          {t('home.badge')}
        </div>

        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground">
          {t('home.title')}
        </h1>
        <p className="mt-3 max-w-xl text-base text-muted-foreground">
          {t('home.subtitle')}
        </p>

        {/* Search bar */}
        <div className="mt-4 sm:mt-8 flex w-full max-w-xl flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t('home.placeholder')}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch()
              }}
              className="pl-9 h-11"
              disabled={loading}
            />
          </div>
          <Button
            onClick={handleSearch}
            disabled={loading || searchValue.trim().length < 2}
            className="gap-1.5 h-11 px-6 w-full sm:w-auto"
          >
            {loading ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {t('home.searching')}
              </>
            ) : (
              <>
                <Search className="size-4" />
                {t('common.search')}
              </>
            )}
          </Button>
        </div>

        <p className="mt-3 text-xs text-muted-foreground/60">
          {t('home.example')}
        </p>
      </section>

      {/* ── Results Area ── */}
      {hasSearched && (
        <section>
          {loading ? (
            <LoadingSkeleton />
          ) : error ? (
            <ErrorState message={error} />
          ) : result ? (
            <div className="flex flex-col gap-6">
              <PlayerProfileCard result={result} />

              <Tabs defaultValue="overview" className="w-full flex-col">
                <TabsList className="w-full">
                  <TabsTrigger value="overview" className="gap-1.5">
                    <BarChart3 className="size-4" />
                    总览
                  </TabsTrigger>
                  <TabsTrigger value="stats" className="gap-1.5">
                    <Activity className="size-4" />
                    统计
                  </TabsTrigger>
                  <TabsTrigger value="matches" className="gap-1.5">
                    <Gamepad2 className="size-4" />
                    战绩
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="mt-5">
                  <OverviewTab result={result} />
                </TabsContent>

                <TabsContent value="stats" className="mt-5">
                  <SeasonStatsTab result={result} />
                </TabsContent>

                <TabsContent value="matches" className="mt-5">
                  <MatchHistoryTab result={result} />
                </TabsContent>
              </Tabs>
            </div>
          ) : null}
        </section>
      )}

      {/* ── Results from API ── */}
      {!hasSearched && !loading && (
        <>
          {/* ── Server Status ── */}
          {serverStatus && (
            <section className="max-w-2xl mx-auto w-full">
              <Card className="border-dashed">
                <CardContent className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Server className="size-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{t('server.title')}</span>
                    <Badge
                      variant="secondary"
                      className={
                        serverStatus.pubgStatus === t('server.running')
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      }
                    >
                      {serverStatus.pubgStatus}
                    </Badge>
                  </div>
                  {serverStatus.steamOnline != null && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Activity className="size-3.5" />
                      {t('server.steam_online')}：{serverStatus.steamOnline.toLocaleString()}
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          )}

          {/* ── Empty State ── */}
          <EmptyState />

          {/* ── Features Section ── */}
          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="size-5 text-muted-foreground" />
                {t('common.info')}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 md:gap-4">
              {features.map((f, i) => {
                const Icon = f.icon
                return (
                  <Card key={i} className="group transition-all duration-150 hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex size-10 items-center justify-center rounded-lg ${f.color}`}
                        >
                          <Icon className="size-5" />
                        </div>
                        <div>
                          <CardTitle className="text-sm">{f.title}</CardTitle>
                          <CardDescription className="text-xs mt-0.5">
                            {f.description}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                )
              })}
            </div>
          </section>
        </>
      )}

      {/* ── Footer ── */}
      <section className="py-8 border-t text-center text-xs text-muted-foreground/50">
        <p>
          PUBG Tools &copy; 2024-2026 &middot; {t('server.non_official')} &middot; {t('server.data_source')} PUBG {t('status.official')} API
        </p>
        {result?.fromCache && (
          <p className="mt-1 text-[10px] text-muted-foreground/30">
            * {t('server.cache_note')}
          </p>
        )}
      </section>
    </div>
  )
}
