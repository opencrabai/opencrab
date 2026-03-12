"use client"

import { useState, useEffect } from "react"
import { Button } from "@workspace/ui/components/button"
import { History, RotateCcw, Trash2, Clock, Hash, FileCode, ChevronDown, ChevronUp } from "lucide-react"

interface ModuleVersion {
  version: string
  hash: string
  created_at: number
  description?: string
  wasm_path: string
}

interface ModuleVersionInfo {
  name: string
  current_version: string
  versions: ModuleVersion[]
  created_at: number
  updated_at: number
}

interface ModuleVersionManagerProps {
  moduleName: string
  onRollback?: (version: string) => void
  onDelete?: (version: string) => void
}

export function ModuleVersionManager({
  moduleName,
  onRollback,
  onDelete,
}: ModuleVersionManagerProps) {
  const [versionInfo, setVersionInfo] = useState<ModuleVersionInfo | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null)

  useEffect(() => {
    fetchVersionInfo()
  }, [moduleName])

  const fetchVersionInfo = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/modules/${moduleName}/versions`)
      if (response.ok) {
        const data = await response.json()
        setVersionInfo(data)
      }
    } catch (error) {
      console.error("Failed to fetch version info:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRollback = async (version: string) => {
    if (!confirm(`Are you sure you want to rollback to version ${version}?`)) {
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/modules/${moduleName}/rollback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version }),
      })

      if (response.ok) {
        await fetchVersionInfo()
        onRollback?.(version)
      }
    } catch (error) {
      console.error("Failed to rollback:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (version: string) => {
    if (!confirm(`Are you sure you want to delete version ${version}?`)) {
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/modules/${moduleName}/versions/${version}`, {
        method: "DELETE",
      })

      if (response.ok) {
        await fetchVersionInfo()
        onDelete?.(version)
      }
    } catch (error) {
      console.error("Failed to delete version:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const formatTime = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString()
  }

  const truncateHash = (hash: string) => {
    return hash.substring(0, 8) + "..." + hash.substring(hash.length - 8)
  }

  if (!versionInfo || versionInfo.versions.length <= 1) {
    return null
  }

  return (
    <div className="border rounded-lg bg-white">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
      >
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-gray-500" />
          <span className="font-medium">Version History</span>
          <span className="text-sm text-gray-500">
            ({versionInfo.versions.length} versions)
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="border-t divide-y">
          {versionInfo.versions.map((version) => {
            const isCurrent = version.version === versionInfo.current_version

            return (
              <div
                key={version.version}
                className={`p-4 ${isCurrent ? "bg-blue-50" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <FileCode className="h-4 w-4 text-gray-400" />
                      <span className="font-mono text-sm font-medium">
                        {version.version}
                      </span>
                      {isCurrent && (
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                          Current
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(version.created_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Hash className="h-3 w-3" />
                        {truncateHash(version.hash)}
                      </span>
                    </div>

                    {version.description && (
                      <p className="text-sm text-gray-600">{version.description}</p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {!isCurrent && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRollback(version.version)}
                          disabled={isLoading}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />
                          Rollback
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(version.version)}
                          disabled={isLoading}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function VersionComparison({
  moduleName,
  version1,
  version2,
}: {
  moduleName: string
  version1: string
  version2: string
}) {
  const [diff, setDiff] = useState<{
    hash_changed: boolean
    time_diff_seconds: number
  } | null>(null)

  useEffect(() => {
    const fetchDiff = async () => {
      try {
        const response = await fetch(
          `/api/modules/${moduleName}/compare?v1=${version1}&v2=${version2}`
        )
        if (response.ok) {
          const data = await response.json()
          setDiff(data)
        }
      } catch (error) {
        console.error("Failed to compare versions:", error)
      }
    }

    if (version1 && version2) {
      fetchDiff()
    }
  }, [moduleName, version1, version2])

  if (!diff) return null

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m ${seconds % 60}s`
  }

  return (
    <div className="border rounded-lg p-4 bg-gray-50">
      <h4 className="font-medium mb-3">Version Comparison</h4>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-gray-500">Version 1:</span>
          <span className="ml-2 font-mono">{version1}</span>
        </div>
        <div>
          <span className="text-gray-500">Version 2:</span>
          <span className="ml-2 font-mono">{version2}</span>
        </div>
        <div>
          <span className="text-gray-500">Code Changed:</span>
          <span
            className={`ml-2 ${
              diff.hash_changed ? "text-orange-600" : "text-green-600"
            }`}
          >
            {diff.hash_changed ? "Yes" : "No"}
          </span>
        </div>
        <div>
          <span className="text-gray-500">Time Difference:</span>
          <span className="ml-2">{formatDuration(diff.time_diff_seconds)}</span>
        </div>
      </div>
    </div>
  )
}
