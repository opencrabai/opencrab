"use client"

import { useState, useEffect } from "react"
import { Activity, Cpu, HardDrive, Wifi, AlertTriangle, CheckCircle } from "lucide-react"

interface SystemMetric {
  name: string
  value: number
  unit: string
  status: "good" | "warning" | "critical"
}

interface ModuleStatus {
  name: string
  status: "running" | "stopped" | "error"
  lastActivity: string
  calls: number
  errors: number
}

export default function MonitorPage() {
  const [metrics, setMetrics] = useState<SystemMetric[]>([
    { name: "CPU Usage", value: 23, unit: "%", status: "good" },
    { name: "Memory", value: 512, unit: "MB", status: "good" },
    { name: "Wasm Modules", value: 3, unit: "", status: "good" },
    { name: "Active Calls", value: 0, unit: "", status: "good" },
  ])

  const [modules, setModules] = useState<ModuleStatus[]>([
    { name: "example_module", status: "running", lastActivity: "2 min ago", calls: 15, errors: 0 },
    { name: "test_module", status: "error", lastActivity: "5 min ago", calls: 3, errors: 2 },
  ])

  const [recentEvents, setRecentEvents] = useState([
    { time: "12:34:56", type: "info", message: "Module example_module loaded successfully" },
    { time: "12:33:21", type: "warning", message: "test_module encountered a runtime error" },
    { time: "12:30:00", type: "success", message: "Self-healing process completed" },
    { time: "12:28:15", type: "info", message: "Permission FsWrite granted to example_module" },
  ])

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics((prev) =>
        prev.map((m) => ({
          ...m,
          value: m.name === "CPU Usage" ? Math.random() * 30 + 10 : m.value,
        }))
      )
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Activity className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">System Monitor</h1>
              <p className="text-sm text-gray-500">Real-time system metrics</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          {metrics.map((metric) => (
            <MetricCard key={metric.name} metric={metric} />
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="border rounded-lg bg-white p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Module Status</h2>
            <div className="space-y-3">
              {modules.map((module) => (
                <ModuleStatusRow key={module.name} module={module} />
              ))}
            </div>
          </div>

          <div className="border rounded-lg bg-white p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Recent Events</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {recentEvents.map((event, index) => (
                <EventRow key={index} event={event} />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 border rounded-lg bg-white p-6">
          <h2 className="font-semibold text-gray-900 mb-4">System Health</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <HealthCheckItem
              icon={<Cpu className="h-5 w-5" />}
              title="Runtime"
              status="healthy"
              description="Wasm runtime is operational"
            />
            <HealthCheckItem
              icon={<HardDrive className="h-5 w-5" />}
              title="Storage"
              status="healthy"
              description="Database and file system accessible"
            />
            <HealthCheckItem
              icon={<Wifi className="h-5 w-5" />}
              title="Sidecar"
              status="healthy"
              description="LLM sidecar is connected"
            />
          </div>
        </div>
      </main>
    </div>
  )
}

function MetricCard({ metric }: { metric: SystemMetric }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "good":
        return "text-green-600"
      case "warning":
        return "text-yellow-600"
      case "critical":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  return (
    <div className="border rounded-lg bg-white p-4">
      <p className="text-sm text-gray-500">{metric.name}</p>
      <p className={`text-2xl font-bold ${getStatusColor(metric.status)}`}>
        {typeof metric.value === "number" ? metric.value.toFixed(0) : metric.value}
        <span className="text-sm font-normal ml-1">{metric.unit}</span>
      </p>
    </div>
  )
}

function ModuleStatusRow({ module }: { module: ModuleStatus }) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "running":
        return "bg-green-100 text-green-800"
      case "stopped":
        return "bg-gray-100 text-gray-800"
      case "error":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <div className="flex items-center gap-3">
        <span
          className={`text-xs px-2 py-0.5 rounded font-medium ${getStatusBadge(
            module.status
          )}`}
        >
          {module.status}
        </span>
        <span className="font-medium text-gray-900">{module.name}</span>
      </div>
      <div className="flex items-center gap-4 text-sm text-gray-500">
        <span>{module.calls} calls</span>
        {module.errors > 0 && (
          <span className="text-red-600">{module.errors} errors</span>
        )}
        <span>{module.lastActivity}</span>
      </div>
    </div>
  )
}

function EventRow({ event }: { event: { time: string; type: string; message: string } }) {
  const getTypeStyles = (type: string) => {
    switch (type) {
      case "success":
        return "border-l-green-500 bg-green-50"
      case "warning":
        return "border-l-yellow-500 bg-yellow-50"
      case "error":
        return "border-l-red-500 bg-red-50"
      default:
        return "border-l-blue-500 bg-blue-50"
    }
  }

  return (
    <div className={`border-l-2 p-2 rounded-r ${getTypeStyles(event.type)}`}>
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400 font-mono">{event.time}</span>
        {event.type === "warning" && <AlertTriangle className="h-3 w-3 text-yellow-600" />}
        {event.type === "success" && <CheckCircle className="h-3 w-3 text-green-600" />}
      </div>
      <p className="text-sm text-gray-700">{event.message}</p>
    </div>
  )
}

function HealthCheckItem({
  icon,
  title,
  status,
  description,
}: {
  icon: React.ReactNode
  title: string
  status: "healthy" | "degraded" | "down"
  description: string
}) {
  const statusColors = {
    healthy: "text-green-600 bg-green-100",
    degraded: "text-yellow-600 bg-yellow-100",
    down: "text-red-600 bg-red-100",
  }

  return (
    <div className="flex items-start gap-3 p-3 border rounded-lg">
      <div className={`p-2 rounded-lg ${statusColors[status]}`}>{icon}</div>
      <div>
        <h3 className="font-medium text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
    </div>
  )
}
