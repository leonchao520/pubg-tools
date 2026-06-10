"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Search,
  History,
  Users,
  CheckCircle2,
  XCircle,
  User,
  Star,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

// ─── Types ───────────────────────────────────────────────────────────────────

interface HistoryLog {
  id: number
  input: string
  type: "name" | "steam" | "unknown"
  success: boolean
  createdAt: string
}

interface RecentPlayer {
  name: string
  steamId: string
  favorite: boolean
  queriedAt: string
}

interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

interface HistoryStats {
  totalAll: number
  totalSuccess: number
  totalName: number
  totalSteam: number
}

interface HistoryResponse {
  logs: HistoryLog[]
  recentPlayers: RecentPlayer[]
  pagination: Pagination
  stats: HistoryStats
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function fmtRelativeTime(iso: string): string {
  const now = Date.now()
  const diff = now - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return "刚刚"
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} 天前`
  return fmtDate(iso)
}

function typeLabel(type: string): string {
  switch (type) {
    case "name":
      return "玩家名称"
    case "steam":
      return "Steam64 ID"
    default:
      return "未知"
  }
}

// ─── Stats Card Grid ─────────────────────────────────────────────────────────

function StatsCards({ stats }: { stats: HistoryStats }) {
  const successRate =
    stats.totalAll > 0 ? ((stats.totalSuccess / stats.totalAll) * 100).toFixed(1) : "0.0"

  const items = [
    {
      icon: <FileText className="size-4" />,
      label: "总查询次数",
      value: stats.totalAll.toLocaleString(),
      color: "text-blue-600 bg-blue-50",
    },
    {
      icon: <CheckCircle2 className="size-4" />,
      label: "成功次数",
      value: stats.totalSuccess.toLocaleString(),
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      icon: <AlertCircle className="size-4" />,
      label: "成功率",
      value: `${successRate}%`,
      color: stats.totalSuccess / Math.max(stats.totalAll, 1) > 0.8
        ? "text-emerald-600 bg-emerald-50"
        : "text-yellow-600 bg-yellow-50",
    },
    {
      icon: <User className="size-4" />,
      label: "名称查询",
      value: stats.totalName.toLocaleString(),
      color: "text-cyan-600 bg-cyan-50",
    },
    {
      icon: <User className="size-4" />,
      label: "SteamID 查询",
      value: stats.totalSteam.toLocaleString(),
      color: "text-purple-600 bg-purple-50",
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {items.map((item, i) => (
        <Card key={i}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-2">
              <div
                className={cn(
                  "flex size-7 items-center justify-center rounded-md",
                  item.color
                )}
              >
                {item.icon}
              </div>
              <span className="text-xs text-muted-foreground">{item.label}</span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {item.value}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ─── History List Table ──────────────────────────────────────────────────────

function HistoryTable({
  logs,
  loading,
}: {
  logs: HistoryLog[]
  loading: boolean
}) {
  if (loading) {
    return (
      <div className="flex flex-col gap-3 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-12 rounded-lg bg-muted/50" />
        ))}
      </div>
    )
  }

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted/50">
          <History className="size-7 text-muted-foreground/60" />
        </div>
        <h3 className="mb-1 text-lg font-semibold text-foreground">暂无查询记录</h3>
        <p className="text-sm text-muted-foreground">
          当你查询玩家信息时，记录会显示在这里
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[180px]">时间</TableHead>
            <TableHead>查询内容</TableHead>
            <TableHead className="w-[100px]">类型</TableHead>
            <TableHead className="w-[80px] text-center">状态</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                <span title={fmtDate(log.createdAt)}>
                  {fmtRelativeTime(log.createdAt)}
                </span>
              </TableCell>
              <TableCell className="font-mono text-sm">{log.input}</TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs",
                    log.type === "name"
                      ? "border-cyan-200 text-cyan-700 bg-cyan-50"
                      : log.type === "steam"
                        ? "border-purple-200 text-purple-700 bg-purple-50"
                        : "border-gray-200 text-muted-foreground bg-muted/30"
                  )}
                >
                  {typeLabel(log.type)}
                </Badge>
              </TableCell>
              <TableCell className="text-center">
                {log.success ? (
                  <CheckCircle2 className="inline-block size-4 text-emerald-500" />
                ) : (
                  <XCircle className="inline-block size-4 text-red-400" />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

// ─── Pagination ──────────────────────────────────────────────────────────────

function PaginationBar({
  pagination,
  onPageChange,
}: {
  pagination: Pagination
  onPageChange: (page: number) => void
}) {
  const { page, totalPages, total } = pagination

  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between pt-4">
      <p className="text-sm text-muted-foreground">
        共 {total.toLocaleString()} 条记录，第 {page}/{totalPages} 页
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
          上一页
        </Button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
          // Show pages around current page
          let pageNum: number
          if (totalPages <= 5) {
            pageNum = i + 1
          } else if (page <= 3) {
            pageNum = i + 1
          } else if (page >= totalPages - 2) {
            pageNum = totalPages - 4 + i
          } else {
            pageNum = page - 2 + i
          }
          return (
            <Button
              key={pageNum}
              variant={pageNum === page ? "default" : "outline"}
              size="sm"
              className="min-w-9"
              onClick={() => onPageChange(pageNum)}
            >
              {pageNum}
            </Button>
          )
        })}
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          下一页
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}

// ─── Recent Players ──────────────────────────────────────────────────────────

function RecentPlayersList({
  players,
  onQuery,
}: {
  players: RecentPlayer[]
  onQuery: (name: string) => void
}) {
  if (players.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="size-4" />
          最近查询的玩家
        </CardTitle>
        <CardDescription>点击玩家名称可快速重新查询</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {players.map((player, i) => (
            <Button
              key={player.steamId || i}
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => onQuery(player.name)}
            >
              <User className="size-3.5 text-muted-foreground" />
              <span>{player.name}</span>
              {player.favorite && (
                <Star className="size-3 fill-yellow-400 text-yellow-400" />
              )}
              <span className="text-[10px] text-muted-foreground ml-1">
                {fmtRelativeTime(player.queriedAt)}
              </span>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function HistoryPage() {
  const [logs, setLogs] = useState<HistoryLog[]>([])
  const [recentPlayers, setRecentPlayers] = useState<RecentPlayer[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  })
  const [stats, setStats] = useState<HistoryStats>({
    totalAll: 0,
    totalSuccess: 0,
    totalName: 0,
    totalSteam: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")

  // ─── Fetch data ──────────────────────────────────────────────────────────

  const fetchHistory = useCallback(
    async (page: number, q: string, type: string) => {
      setLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams()
        params.set("page", String(page))
        if (q.trim()) params.set("q", q.trim())
        if (type !== "all") params.set("type", type)

        const res = await fetch(`/api/history?${params.toString()}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data: HistoryResponse = await res.json()

        setLogs(data.logs)
        setRecentPlayers(data.recentPlayers)
        setPagination(data.pagination)
        setStats(data.stats)
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败")
        setLogs([])
      } finally {
        setLoading(false)
      }
    },
    []
  )

  // ─── Initial load ────────────────────────────────────────────────────────

  useEffect(() => {
    fetchHistory(1, "", "all")
  }, [fetchHistory])

  // ─── Handlers ────────────────────────────────────────────────────────────

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchQuery(searchInput)
    fetchHistory(1, searchInput, typeFilter)
  }

  const handlePageChange = (page: number) => {
    fetchHistory(page, searchQuery, typeFilter)
  }

  const handleTypeChange = (value: string) => {
    setTypeFilter(value)
    fetchHistory(1, searchQuery, value)
  }

  const handleQueryPlayer = (name: string) => {
    setSearchInput(name)
    setSearchQuery(name)
    fetchHistory(1, name, typeFilter)
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <History className="size-6" />
          查询历史
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          查看所有的查询记录、统计信息和最近查询的玩家
        </p>
      </div>

      {/* Stats Summary */}
      {!loading && !error && stats.totalAll > 0 && <StatsCards stats={stats} />}

      {/* Search and Filter Bar */}
      <form onSubmit={handleSearch} className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="搜索查询记录…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={(v) => v !== null && handleTypeChange(v)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="查询类型" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部类型</SelectItem>
            <SelectItem value="name">玩家名称</SelectItem>
            <SelectItem value="steam">Steam ID</SelectItem>
          </SelectContent>
        </Select>
        <Button type="submit" disabled={loading}>
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Search className="size-4" />
          )}
          搜索
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setSearchInput("")
            setSearchQuery("")
            setTypeFilter("all")
            fetchHistory(1, "", "all")
          }}
        >
          <RefreshCw className="size-4" />
          重置
        </Button>
      </form>

      {/* Recent Players */}
      {!loading && !error && recentPlayers.length > 0 && (
        <RecentPlayersList players={recentPlayers} onQuery={handleQueryPlayer} />
      )}

      {/* Error State */}
      {error && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-red-50">
              <AlertCircle className="size-6 text-red-500" />
            </div>
            <p className="text-sm text-red-600 mb-1">加载失败</p>
            <p className="text-xs text-muted-foreground mb-4">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchHistory(1, searchQuery, typeFilter)}
            >
              <RefreshCw className="size-3.5 mr-1.5" />
              重试
            </Button>
          </CardContent>
        </Card>
      )}

      {/* History List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4" />
            查询记录
            {!loading && (
              <span className="text-xs font-normal text-muted-foreground ml-auto">
                {pagination.total.toLocaleString()} 条记录
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <HistoryTable logs={logs} loading={loading} />
          <PaginationBar pagination={pagination} onPageChange={handlePageChange} />
        </CardContent>
      </Card>
    </div>
  )
}
