# PUBG 工具站 (PUBG.PLUS Clone) Implementation Plan

> **Goal:** Build a PUBG tools website (类似 pubg.plus) with player stats search, server status, and leaderboard features.

**Architecture:** Next.js 16 App Router + shadcn/ui + Leaflet for maps. All pages are client-rendered SPA-style within the App Router. API Routes proxy to PUBG Official Developer API.

**Tech Stack:** Next.js 16, React 19, TypeScript, shadcn/ui, Tailwind CSS 4, Recharts, Leaflet, i18n (next-intl or manual)

**Project Location:** `/root/.openclaw/workspace/code/pubg-tools/`

---

## Task 1: Create Next.js Project

**Files:**
- Create: Project via `npx create-next-app`
- Configure: `tsconfig.json`, `tailwind.config.ts`, `next.config.ts`

**Steps:**
1. Run create-next-app with TypeScript + Tailwind + App Router
2. Install shadcn/ui
3. Initialize shadcn with components: card, button, input, table, tabs, dialog, badge, select, separator, avatar
4. Configure env.example

## Task 2: Project Structure Setup

**Files:**
- Create: `src/types/pubg.ts` - All PUBG API types
- Create: `src/lib/pubg-api.ts` - Server-side PUBG API client
- Create: `src/lib/utils.ts` - Utility functions
- Create: `.env.local` with PUBG_API_KEY placeholder

## Task 3: Layout + Navigation

**Files:**
- Modify: `src/app/layout.tsx` - Root layout with sidebar
- Create: `src/components/sidebar.tsx` - Navigation sidebar
- Create: `src/components/header.tsx` - Top header with language switcher
- Create: `src/app/globals.css` - Custom styles
- Modify: `src/app/page.tsx` - Landing page

## Task 4: API Routes (Backend Proxy)

**Files:**
- Create: `src/app/api/pubg/player/search/route.ts`
- Create: `src/app/api/pubg/player/[id]/route.ts`
- Create: `src/app/api/pubg/seasons/route.ts`
- Create: `src/app/api/pubg/status/route.ts`
- Create: `src/app/api/pubg/leaderboard/route.ts`

## Task 5: Player Search Page

**Files:**
- Create: `src/app/player/page.tsx` - Player search + results
- Create: `src/components/player-search-bar.tsx` - Search input with platform selector
- Create: `src/components/player-profile.tsx` - Player overview card
- Create: `src/components/season-stats.tsx` - Season statistics table
- Create: `src/components/match-history.tsx` - Recent matches table

## Task 6: Server Status Page

**Files:**
- Create: `src/app/status/page.tsx` - Server status page
- Create: `src/components/server-status-card.tsx`
- Create: `src/components/online-chart.tsx` - Online player trend chart (Recharts)

## Task 7: Leaderboard Page

**Files:**
- Create: `src/app/leaderboard/page.tsx` - Leaderboard with filters
- Create: `src/components/leaderboard-table.tsx`

## Task 8: Map Page (MVP)

**Files:**
- Create: `src/app/map/page.tsx` - Interactive map
- Component: Leaflet map with markers

---

## Implementation Order

1. Project scaffolding (Task 1-2)
2. Layout + Navigation (Task 3) - visually complete structure
3. API Routes (Task 4) - data layer
4. Player Search (Task 5) - core feature
5. Server Status (Task 6) - second feature
6. Leaderboard (Task 7) - third feature
7. Map (Task 8) - optional, if time permits
