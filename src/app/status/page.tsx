"use client"

import { useEffect, useState, useCallback } from "react"
import { Wifi, Activity, Users, RefreshCw, WifiOff, Server } from "lucide-react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

// ─── Types ────────────────────────────────────────────────────────────────────

interface StatusData {
  pubgStatus: string
  steamOnline: number | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatNumber(n: number): string {
  return n.toLocaleString("zh-CN")
}

// ─── Auto-refresh Hook ────────────────────────────────────────────────────────

function useAutoRefresh(intervalMs: number, onTick: () => void) {
  const [countdown, setCountdown] = useState(intervalMs / 1000)

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          onTick()
          return intervalMs / 1000
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs])

  return countdown
}

// ─── Page Component ───────────────────────────────────────────────────────────

export default function StatusPage() {
  const [status, setStatus] = useState<StatusData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fetching, setFetching] = useState(false)

  const fetchStatus = useCallback(async () => {
    setFetching(true)
    try {
      const res = await fetch("/api/status")
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: StatusData = await res.json()
      setStatus(data)
      setError(null)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "获取状态失败"
      setError(msg)
    } finally {
      setFetching(false)
    }
  }, [])

  // Initial fetch
  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  const countdown = useAutoRefresh(60_000, fetchStatus)

  const isOnline = status?.pubgStatus === "正常运行"
  const isLoading = !status && !error

  return (
    <div className="flex flex-col gap-6">
      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            PUBG 服务器状态
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            实时查看 PUBG 服务器运行状况与 Steam 在线玩家数
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto rounded-full bg-muted/30 px-3 py-1.5 ring-1 ring-foreground/5">
          <RefreshCw
            className={`size-3.5 text-muted-foreground ${fetching ? "animate-spin" : ""}`}
          />
          <span className="text-xs tabular-nums text-muted-foreground">
            {countdown}s 后刷新
          </span>
        </div>
      </div>

      {/* ── Error state (only show when no data at all) ── */}
      {error && !status && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex items-center gap-3 py-4">
            <WifiOff className="size-5 shrink-0 text-destructive" />
            <div>
              <p className="text-sm font-medium text-destructive">无法获取服务器状态</p>
              <p className="text-xs text-muted-foreground">{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── PUBG Server Status ── */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="size-5 text-emerald-500" />
            ) : (
              <Activity className="size-5 text-yellow-500" />
            )}
            <CardTitle>PUBG 服务器</CardTitle>
          </div>
          <CardDescription>官方游戏服务器当前状态</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center gap-4">
              <div className="size-4 rounded-full bg-muted animate-pulse" />
              <div className="h-7 w-24 rounded bg-muted animate-pulse" />
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex size-4 rounded-full ${
                    isOnline
                      ? "bg-emerald-500 shadow-[0_0_8px_2px_rgba(16,185,129,0.5)]"
                      : status
                        ? "bg-yellow-400 shadow-[0_0_8px_2px_rgba(250,204,21,0.5)]"
                        : "bg-gray-300"
                  }`}
                />
                <span
                  className={`text-lg font-semibold ${
                    isOnline ? "text-emerald-600" : "text-yellow-600"
                  }`}
                >
                  {status?.pubgStatus ?? "—"}
                </span>
              </div>
              {status && (
                <Badge
                  variant="secondary"
                  className={
                    isOnline
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-yellow-50 text-yellow-700 border-yellow-200"
                  }
                >
                  {isOnline ? "正常服务" : "注意"}
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Steam Online Players ── */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="size-5 text-muted-foreground" />
            <CardTitle>Steam 在线玩家</CardTitle>
          </div>
          <CardDescription>当前正在 PUBG 中的 Steam 玩家数量</CardDescription>
        </CardHeader>
        <CardContent>
          {status?.steamOnline != null ? (
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold tabular-nums text-foreground">
                {formatNumber(status.steamOnline)}
              </span>
              <span className="text-lg text-muted-foreground">人</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 py-2">
              <Server className="size-5 text-muted-foreground/40" />
              <span className="text-sm text-muted-foreground">
                {isLoading ? "加载中..." : "暂无数据"}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Footer note ── */}
      <p className="text-center text-xs text-muted-foreground/50">
        数据每 60 秒自动刷新 · 数据来源：PUBG 官方 API & Steam API
      </p>
    </div>
  )
}
