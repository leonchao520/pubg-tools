'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search,
  Map,
  Trophy,
  Activity,
  Video,
  Package,
  Info,
  Menu,
  X,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const NAV_ITEMS = [
  { href: '/', label: '首页', labelEn: 'Home', icon: null },
  { href: '/player', label: '玩家查询', labelEn: 'Player', icon: Search },
  { href: '/map', label: '游戏地图', labelEn: 'Map', icon: Map },
  { href: '/leaderboard', label: '竞技排行', labelEn: 'Leaderboard', icon: Trophy },
  { href: '/replay', label: '对局回放', labelEn: 'Replay', icon: Video },
  { href: '/status', label: '服务器状态', labelEn: 'Status', icon: Activity },
  { href: '/hideout', label: '开箱模拟', labelEn: 'Hideout', icon: Package },
  { href: '/about', label: '关于', labelEn: 'About', icon: Info },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<'zh' | 'en'>('zh');

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const t = (zh: string, en: string) => lang === 'zh' ? zh : en;

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed top-4 left-4 z-50 md:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-background border shadow-sm"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-64 bg-background border-r flex flex-col transition-transform duration-200',
          'md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b">
          <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
              P
            </div>
            <span className="font-bold text-lg">PUBG Tools</span>
          </Link>
          <button
            onClick={() => setOpen(false)}
            className="md:hidden p-1 hover:bg-accent rounded"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-colors',
                  active
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                {item.icon && <item.icon className="h-4 w-4" />}
                <span>{t(item.label, item.labelEn)}</span>
                {active && <ChevronRight className="h-3.5 w-3.5 ml-auto" />}
              </Link>
            );
          })}

          {/* Friend link */}
          <a
            href="https://pubgmap.top/map"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-4 py-2.5 mx-2 mt-2 rounded-lg text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ExternalLink className="h-4 w-4" />
            <span>{t('全点位互动地图', 'Interactive Map')}</span>
          </a>
        </nav>

        {/* Language switcher + footer */}
        <div className="border-t p-4 space-y-2">
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">Language:</span>
            <button
              onClick={() => setLang('zh')}
              className={cn(
                'text-xs px-2 py-0.5 rounded',
                lang === 'zh' ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground'
              )}
            >
              中文
            </button>
            <button
              onClick={() => setLang('en')}
              className={cn(
                'text-xs px-2 py-0.5 rounded',
                lang === 'en' ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground'
              )}
            >
              English
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground/60">
            © 2024-2026 PUBG Tools
          </p>
        </div>
      </aside>
    </>
  );
}
