"use client"

import { useState } from "react"
import { ModuleInfo } from "@/lib/types"
import { Play, Trash2, FileCode, Clock, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@workspace/ui/components/button"

interface ModuleCardProps {
  module: ModuleInfo
  isSelected: boolean
  onSelect: () => void
  onCall: (functionName: string) => void
  onRemove: () => void
  isLoading: boolean
}

export function ModuleCard({
  module,
  isSelected,
  onSelect,
  onCall,
  onRemove,
  isLoading,
}: ModuleCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [functionName, setFunctionName] = useState("main")

  const formatTime = (timestamp?: number) => {
    if (!timestamp) return "Unknown"
    return new Date(timestamp).toLocaleString()
  }

  return (
    <div
      className={`border rounded-lg transition-all ${
        isSelected
          ? "border-blue-500 bg-blue-50 shadow-md"
          : "border-gray-200 bg-white hover:border-gray-300"
      }`}
    >
      <div
        className="p-4 cursor-pointer"
        onClick={() => {
          onSelect()
          setIsExpanded(!isExpanded)
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileCode className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{module.name}</h3>
              <p className="text-xs text-gray-500 truncate max-w-xs">
                {module.path || "No path specified"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {module.loadedAt && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatTime(module.loadedAt)}
              </span>
            )}
            {isExpanded ? (
              <ChevronUp className="h-4 w-4 text-gray-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-400" />
            )}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t px-4 py-3 bg-gray-50 space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={functionName}
              onChange={(e) => setFunctionName(e.target.value)}
              placeholder="Function name"
              className="flex-1 px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button
              size="sm"
              onClick={() => onCall(functionName)}
              disabled={isLoading}
            >
              <Play className="h-4 w-4 mr-1" />
              Run
            </Button>
          </div>

          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation()
                onRemove()
              }}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Remove
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
