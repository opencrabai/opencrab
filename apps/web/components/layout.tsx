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

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/modules", label: "Modules", icon: FileCode },
  { href: "/market", label: "Market", icon: Store },
  { href: "/editor", label: "Editor", icon: Code },
  { href: "/debug", label: "Debug", icon: Bug },
  { href: "/benchmark", label: "Benchmark", icon: BarChart3 },
  { href: "/logs", label: "Logs", icon: Terminal },
  { href: "/analytics", label: "Analytics", icon: Activity },
  { href: "/evolution", label: "Evolution", icon: Zap },
  { href: "/knowledge", label: "Knowledge", icon: BookOpen },
  { href: "/permissions", label: "Permissions", icon: Shield },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/updates", label: "Updates", icon: Download },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 border-r bg-gray-50 p-4">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900">OpenCrab</h1>
        <p className="text-xs text-gray-500">Self-evolving AI runtime</p>
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="absolute bottom-4 left-4 right-4">
        <div className="p-3 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-700 font-medium">System Status</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-gray-600">All systems operational</span>
          </div>
        </div>
      </div>
    </aside>
  )
}

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-64 p-6 bg-white">{children}</main>
    </div>
  )
}
