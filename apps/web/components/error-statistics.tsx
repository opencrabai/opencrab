"use client"

import { useState, useEffect } from "react"
import {
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
  PieChart,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react"

interface ErrorStatistics {
  total_errors: number
  errors_by_type: Record<string, number>
  errors_by_module: Record<string, number>
  errors_last_24h: number
  errors_last_7d: number
  most_common_errors: CommonError[]
  error_trend: DailyErrorCount[]
  self_healing_success_rate: number
  self_healing_attempts: number
  self_healing_successes: number
}

interface CommonError {
  error_type: string
  message_pattern: string
  count: number
  first_seen: number
  last_seen: number
  affected_modules: string[]
}

interface DailyErrorCount {
  date: string
  count: number
  resolved: number
}

export function ErrorStatisticsPanel() {
  const [stats, setStats] = useState<ErrorStatistics | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchStatistics()
    const interval = setInterval(fetchStatistics, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchStatistics = async () => {
    try {
      const response = await fetch("/api/errors/statistics")
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error("Failed to fetch error statistics:", error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading statistics...
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="p-8 text-center text-gray-500">
        No error statistics available
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-4 gap-4">
        <StatCard
          title="Total Errors"
          value={stats.total_errors}
          icon={<AlertTriangle className="h-5 w-5 text-red-500" />}
          trend={stats.errors_last_24h > 10 ? "up" : "down"}
        />
        <StatCard
          title="Last 24 Hours"
          value={stats.errors_last_24h}
          icon={<Clock className="h-5 w-5 text-orange-500" />}
        />
        <StatCard
          title="Last 7 Days"
          value={stats.errors_last_7d}
          icon={<Activity className="h-5 w-5 text-blue-500" />}
        />
        <StatCard
          title="Self-Healing Rate"
          value={`${(stats.self_healing_success_rate * 100).toFixed(1)}%`}
          icon={<CheckCircle className="h-5 w-5 text-green-500" />}
          subtitle={`${stats.self_healing_successes}/${stats.self_healing_attempts} attempts`}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="border rounded-lg bg-white p-6">
          <div className="flex items-center gap-2 mb-4">
            <PieChart className="h-5 w-5 text-gray-500" />
            <h3 className="font-semibold">Errors by Type</h3>
          </div>
          <ErrorTypeChart data={stats.errors_by_type} />
        </div>

        <div className="border rounded-lg bg-white p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-5 w-5 text-gray-500" />
            <h3 className="font-semibold">Errors by Module</h3>
          </div>
          <ModuleErrorChart data={stats.errors_by_module} />
        </div>
      </div>

      <div className="border rounded-lg bg-white p-6">
        <h3 className="font-semibold mb-4">Most Common Errors</h3>
        <div className="space-y-3">
          {stats.most_common_errors.map((error, index) => (
            <CommonErrorRow key={index} error={error} rank={index + 1} />
          ))}
          {stats.most_common_errors.length === 0 && (
            <p className="text-gray-500 text-center py-4">No errors recorded</p>
          )}
        </div>
      </div>

      {stats.error_trend.length > 0 && (
        <div className="border rounded-lg bg-white p-6">
          <h3 className="font-semibold mb-4">Error Trend (Last 7 Days)</h3>
          <ErrorTrendChart data={stats.error_trend} />
        </div>
      )}
    </div>
  )
}

function StatCard({
  title,
  value,
  icon,
  trend,
  subtitle,
}: {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: "up" | "down"
  subtitle?: string
}) {
  return (
    <div className="border rounded-lg bg-white p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-gray-500">{title}</span>
        <div className="flex items-center gap-1">
          {icon}
          {trend && (
            trend === "up" 
              ? <TrendingUp className="h-4 w-4 text-red-500" />
              : <TrendingDown className="h-4 w-4 text-green-500" />
          )}
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {subtitle && (
        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
      )}
    </div>
  )
}

function ErrorTypeChart({ data }: { data: Record<string, number> }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0)
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])

  if (entries.length === 0) {
    return <p className="text-gray-500 text-center py-8">No data</p>
  }

  return (
    <div className="space-y-2">
      {entries.map(([type, count]) => {
        const percentage = (count / total) * 100
        return (
          <div key={type} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-gray-700">{type}</span>
              <span className="text-gray-500">
                {count} ({percentage.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ModuleErrorChart({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 5)

  if (entries.length === 0) {
    return <p className="text-gray-500 text-center py-8">No data</p>
  }

  return (
    <div className="space-y-3">
      {entries.map(([module, count]) => (
        <div
          key={module}
          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
        >
          <span className="font-medium text-gray-900">{module}</span>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">{count} errors</span>
            <div
              className={`px-2 py-0.5 rounded text-xs font-medium ${
                count > 10
                  ? "bg-red-100 text-red-800"
                  : count > 5
                  ? "bg-orange-100 text-orange-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {count > 10 ? "High" : count > 5 ? "Medium" : "Low"}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function CommonErrorRow({ error, rank }: { error: CommonError; rank: number }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <div className="flex items-center gap-3">
        <span className="text-lg font-bold text-gray-400">#{rank}</span>
        <div>
          <p className="font-medium text-gray-900">{error.error_type}</p>
          <p className="text-xs text-gray-500">
            {error.affected_modules.length} module(s) affected
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-semibold text-gray-900">{error.count}</p>
        <p className="text-xs text-gray-500">occurrences</p>
      </div>
    </div>
  )
}

function ErrorTrendChart({ data }: { data: DailyErrorCount[] }) {
  const maxCount = Math.max(...data.map((d) => d.count), 1)

  return (
    <div className="flex items-end gap-2 h-32">
      {data.map((day, index) => {
        const height = (day.count / maxCount) * 100
        return (
          <div key={index} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full flex flex-col items-center">
              <div
                className="w-full bg-red-200 rounded-t transition-all relative group"
                style={{ height: `${height}%`, minHeight: "4px" }}
              >
                <div
                  className="absolute bottom-full w-full bg-green-300 rounded-t"
                  style={{
                    height: day.resolved > 0 ? `${(day.resolved / maxCount) * 100}%` : "0%",
                  }}
                />
                <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {day.count} errors, {day.resolved} resolved
                </div>
              </div>
            </div>
            <span className="text-xs text-gray-500">{day.date}</span>
          </div>
        )
      })}
    </div>
  )
}
