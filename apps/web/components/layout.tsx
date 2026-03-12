"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Home,
  FileCode,
  Shield,
  MessageSquare,
  Settings,
  Activity,
  Download,
  Store,
  Bug,
  BarChart3,
  Code,
  Terminal,
  Zap,
  BookOpen,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { useI18n } from "@/hooks/use-i18n"

export function Sidebar() {
  const pathname = usePathname()
  const { t, language } = useI18n()

  const navItems = [
    { href: "/", label: t('nav.home'), icon: Home, key: 'home' },
    { href: "/modules", label: t('nav.modules'), icon: FileCode, key: 'modules' },
    { href: "/market", label: t('nav.market'), icon: Store, key: 'market' },
    { href: "/editor", label: t('nav.editor'), icon: Code, key: 'editor' },
    { href: "/debug", label: t('nav.debug'), icon: Bug, key: 'debug' },
    { href: "/benchmark", label: t('nav.benchmark'), icon: BarChart3, key: 'benchmark' },
    { href: "/logs", label: t('nav.logs'), icon: Terminal, key: 'logs' },
    { href: "/analytics", label: t('nav.analytics'), icon: Activity, key: 'analytics' },
    { href: "/evolution", label: t('nav.evolution') || 'Evolution', icon: Zap, key: 'evolution' },
    { href: "/knowledge", label: t('nav.knowledge') || 'Knowledge', icon: BookOpen, key: 'knowledge' },
    { href: "/permissions", label: t('nav.permissions'), icon: Shield, key: 'permissions' },
    { href: "/chat", label: t('nav.chat'), icon: MessageSquare, key: 'chat' },
    { href: "/updates", label: t('nav.updates'), icon: Download, key: 'updates' },
    { href: "/settings", label: t('nav.settings'), icon: Settings, key: 'settings' },
  ]

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 border-r bg-gray-50 p-4">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900">{t('app.title')}</h1>
        <p className="text-xs text-gray-500">{t('app.subtitle')}</p>
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                  : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive && "text-blue-600")} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="absolute bottom-4 left-4 right-4">
        <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg text-xs text-gray-500">
          <p>Version: 0.1.0</p>
          <p>Language: {language.toUpperCase()}</p>
        </div>
      </div>
    </aside>
  )
}
