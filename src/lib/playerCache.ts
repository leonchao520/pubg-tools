/* ─── 玩家数据持久化缓存（绕过 PUBG API 限流） ─── */

import { prisma } from "./db";
import { getCached, setCached } from "./redis";

/** 从 DB 读取玩家扩展缓存（mastery 等 JSON 数据） */
export async function getPlayerCache(playerId: string): Promise<Record<string, any> | null> {
  try {
    const key = `pcache:${playerId}`;
    const raw = await getCached(key);
    if (raw) return JSON.parse(raw as string);

    const record = await prisma.playerCache.findUnique({ where: { playerId } });
    if (record?.data) {
      const data = JSON.parse(record.data);
      await setCached(key, record.data);
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

/** 存入 DB + Redis */
export async function setPlayerCache(playerId: string, data: Record<string, any>) {
  try {
    const json = JSON.stringify(data);
    await setCached(`pcache:${playerId}`, json);
    await prisma.playerCache.upsert({
      where: { playerId },
      create: { playerId, data: json },
      update: { data: json, updatedAt: new Date() },
    }).catch(() => {});
  } catch {}
}
