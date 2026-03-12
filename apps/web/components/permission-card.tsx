"use client"

import { PermissionStatus } from "@/lib/types"
import { Shield, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react"
import { Button } from "@workspace/ui/components/button"

interface PermissionCardProps {
  permission: PermissionStatus
  onToggle: () => void
  isLoading: boolean
}

export function PermissionCard({
  permission,
  onToggle,
  isLoading,
}: PermissionCardProps) {
  const getRiskColor = (level: string) => {
    switch (level) {
      case "Low":
        return "bg-green-100 text-green-800 border-green-200"
      case "Medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "High":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "Critical":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "GRANTED":
        return <ShieldCheck className="h-5 w-5 text-green-600" />
      case "DENIED":
        return <ShieldX className="h-5 w-5 text-red-600" />
      case "NEEDS_APPROVAL":
        return <ShieldAlert className="h-5 w-5 text-yellow-600" />
      default:
        return <Shield className="h-5 w-5 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "GRANTED":
        return "text-green-600"
      case "DENIED":
        return "text-red-600"
      case "NEEDS_APPROVAL":
        return "text-yellow-600"
      default:
        return "text-gray-600"
    }
  }

  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {getStatusIcon(permission.status)}
          <div>
            <h3 className="font-semibold text-gray-900">{permission.permission}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`text-xs px-2 py-0.5 rounded border ${getRiskColor(
                  permission.level
                )}`}
              >
                {permission.level} Risk
              </span>
              {permission.requiresConfirmation && (
                <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                  ⚠️ Requires Confirmation
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`text-sm font-medium ${getStatusColor(permission.status)}`}
          >
            {permission.status}
          </span>
          <Button
            size="sm"
            variant={permission.status === "GRANTED" ? "destructive" : "default"}
            onClick={onToggle}
            disabled={isLoading}
          >
            {permission.status === "GRANTED" ? "Revoke" : "Grant"}
          </Button>
        </div>
      </div>
    </div>
  )
}

interface PermissionDescriptionProps {
  permission: string
}

export function PermissionDescription({ permission }: PermissionDescriptionProps) {
  const descriptions: Record<string, string> = {
    FsRead: "Allow reading files from the filesystem. This permission is required for modules that need to access file contents.",
    FsWrite: "Allow writing or modifying files. Use with caution as this can modify or delete important data.",
    ProcessExec: "Allow spawning external processes. This is a high-risk permission that can execute system commands.",
    SystemModify: "Allow modifying system settings. This is the highest risk permission and should only be granted to trusted modules.",
  }

  return (
    <p className="text-sm text-gray-600 mt-2">
      {descriptions[permission] || "No description available."}
    </p>
  )
}
