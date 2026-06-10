// API 客户端 — 调后端服务
// 生产环境通过 nginx /api/ 代理，开发环境直连 localhost:8001

const DEV_API = 'http://localhost:8001';

// 浏览器端用相对路径（走 nginx），Node/SSR 端用完整地址
const isBrowser = typeof window !== 'undefined';
const API_BASE = process.env.NEXT_PUBLIC_API_URL || (isBrowser ? '' : DEV_API);

export const api = {
  baseUrl: API_BASE,

  async searchPlayer(name: string, platform = 'steam') {
    const res = await fetch(
      `${API_BASE}/api/pubg/player/search?name=${encodeURIComponent(name)}&platform=${platform}`
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  },

  async getPlayerMatches(playerId: string, matchIds: string[], platform = 'steam') {
    const ids = matchIds.slice(0, 10).join(',');
    const res = await fetch(
      `${API_BASE}/api/pubg/player/matches?playerId=${playerId}&matchIds=${ids}&platform=${platform}`
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  },
};
