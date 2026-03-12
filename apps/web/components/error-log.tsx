"use client"

import { ErrorLog } from "@/lib/types"
import { AlertCircle, Clock, FileCode } from "lucide-react"

interface ErrorLogItemProps {
  log: ErrorLog
}

export function ErrorLogItem({ log }: ErrorLogItemProps) {
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString()
  }

  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "runtime":
        return "text-red-600 bg-red-100"
      case "compile":
        return "text-orange-600 bg-orange-100"
      case "permission":
        return "text-yellow-600 bg-yellow-100"
      default:
        return "text-gray-600 bg-gray-100"
    }
  }

  return (
    <div className="border-l-4 border-red-500 bg-red-50 p-3 rounded-r-lg space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <span className={`text-xs px-2 py-0.5 rounded ${getTypeColor(log.type)}`}>
            {log.type}
          </span>
        </div>
        <span className="text-xs text-gray-500 flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {formatTime(log.timestamp)}
        </span>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <FileCode className="h-4 w-4 text-gray-400" />
        <span className="font-medium text-gray-700">{log.module}</span>
      </div>

      <p className="text-sm text-gray-800 break-words">{log.message}</p>

      {log.stack && (
        <details className="text-xs">
          <summary className="cursor-pointer text-gray-500 hover:text-gray-700">
            Stack trace
          </summary>
          <pre className="mt-2 p-2 bg-gray-100 rounded overflow-x-auto text-gray-600">
            {log.stack}
          </pre>
        </details>
      )}
    </div>
  )
}

interface ErrorLogListProps {
  logs: ErrorLog[]
  onClear: () => void
}

export function ErrorLogList({ logs, onClear }: ErrorLogListProps) {
  if (logs.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <AlertCircle className="h-12 w-12 mx-auto mb-2 text-gray-300" />
        <p>No errors recorded</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{logs.length} error(s)</span>
        <button
          onClick={onClear}
          className="text-xs text-red-600 hover:text-red-700"
        >
          Clear all
        </button>
      </div>
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {logs.map((log) => (
          <ErrorLogItem key={log.id} log={log} />
        ))}
      </div>
    </div>
  )
}
