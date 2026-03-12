"use client"

import { useState, useEffect } from "react"
import { ErrorStatisticsPanel } from "@/components/error-statistics"
import { Notification } from "@/components/notification"
import { Button } from "@workspace/ui/components/button"
import { BarChart3, RefreshCw, Download, Filter } from "lucide-react"

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<"24h" | "7d" | "30d">("7d")
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsRefreshing(false)
  }

  const handleExport = async () => {
    try {
      const response = await fetch(`/api/errors/export?range=${timeRange}`)
      if (response.ok) {
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `error-report-${timeRange}.json`
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error("Failed to export:", error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Notification />

      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Error Analytics
                </h1>
                <p className="text-sm text-gray-500">
                  Analyze and track error patterns
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 border rounded-lg p-1">
                <button
                  onClick={() => setTimeRange("24h")}
                  className={`px-3 py-1 rounded text-sm ${
                    timeRange === "24h"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  24h
                </button>
                <button
                  onClick={() => setTimeRange("7d")}
                  className={`px-3 py-1 rounded text-sm ${
                    timeRange === "7d"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  7d
                </button>
                <button
                  onClick={() => setTimeRange("30d")}
                  className={`px-3 py-1 rounded text-sm ${
                    timeRange === "30d"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  30d
                </button>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw
                  className={`h-4 w-4 mr-1 ${isRefreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>

              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <ErrorStatisticsPanel />
      </main>
    </div>
  )
}
