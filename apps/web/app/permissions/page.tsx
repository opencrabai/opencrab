"use client"

import { useEffect } from "react"
import { usePermissions } from "@/hooks/use-modules"
import { PermissionCard, PermissionDescription } from "@/components/permission-card"
import { Notification } from "@/components/notification"
import { Shield, Info } from "lucide-react"

export default function PermissionsPage() {
  const { permissions, isLoading, fetchPermissions, togglePermission } =
    usePermissions()

  useEffect(() => {
    fetchPermissions()
  }, [fetchPermissions])

  return (
    <div className="min-h-screen bg-gray-50">
      <Notification />

      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Shield className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Permission Management
              </h1>
              <p className="text-sm text-gray-500">
                Control access to system resources
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-6 p-4 border rounded-lg bg-blue-50 flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium">About Permissions</p>
            <p className="mt-1">
              Permissions control what modules can do. Higher risk permissions
              require explicit confirmation. Be careful when granting permissions
              to untrusted modules.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {permissions.map((permission) => (
            <div key={permission.permission} className="space-y-1">
              <PermissionCard
                permission={permission}
                onToggle={() => togglePermission(permission.permission, permission.status)}
                isLoading={isLoading}
              />
              <PermissionDescription permission={permission.permission} />
            </div>
          ))}
        </div>

        <div className="mt-8 border-t pt-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Risk Levels
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <RiskLevelCard
              level="Low"
              color="green"
              description="Minimal impact, safe to grant automatically"
              examples={["Reading configuration files", "Accessing cached data"]}
            />
            <RiskLevelCard
              level="Medium"
              color="yellow"
              description="Moderate impact, should be reviewed"
              examples={["Writing log files", "Creating temporary files"]}
            />
            <RiskLevelCard
              level="High"
              color="orange"
              description="Significant impact, requires confirmation"
              examples={["Executing shell commands", "Network requests"]}
            />
            <RiskLevelCard
              level="Critical"
              color="red"
              description="Maximum impact, use with extreme caution"
              examples={["Modifying system settings", "Installing packages"]}
            />
          </div>
        </div>
      </main>
    </div>
  )
}

function RiskLevelCard({
  level,
  color,
  description,
  examples,
}: {
  level: string
  color: string
  description: string
  examples: string[]
}) {
  const colorClasses = {
    green: "border-green-200 bg-green-50",
    yellow: "border-yellow-200 bg-yellow-50",
    orange: "border-orange-200 bg-orange-50",
    red: "border-red-200 bg-red-50",
  }

  const badgeClasses = {
    green: "bg-green-100 text-green-800",
    yellow: "bg-yellow-100 text-yellow-800",
    orange: "bg-orange-100 text-orange-800",
    red: "bg-red-100 text-red-800",
  }

  return (
    <div className={`border rounded-lg p-4 ${colorClasses[color as keyof typeof colorClasses]}`}>
      <div className="flex items-center gap-2 mb-2">
        <span
          className={`text-xs px-2 py-0.5 rounded font-medium ${
            badgeClasses[color as keyof typeof badgeClasses]
          }`}
        >
          {level}
        </span>
      </div>
      <p className="text-sm text-gray-700 mb-2">{description}</p>
      <ul className="text-xs text-gray-600 space-y-1">
        {examples.map((example, index) => (
          <li key={index} className="flex items-center gap-1">
            <span className="h-1 w-1 rounded-full bg-gray-400" />
            {example}
          </li>
        ))}
      </ul>
    </div>
  )
}
