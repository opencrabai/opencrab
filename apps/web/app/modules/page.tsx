"use client"

import { useState } from "react"
import { useModules, useErrorLogs } from "@/hooks/use-modules"
import { ModuleCard } from "@/components/module-card"
import { ErrorLogList } from "@/components/error-log"
import { Notification } from "@/components/notification"
import { Button } from "@workspace/ui/components/button"
import { Plus, RefreshCw, Package } from "lucide-react"

export default function ModuleManagement() {
  const {
    modules,
    selectedModule,
    isLoading,
    refreshModules,
    loadModule,
    callModule,
    selectModule,
  } = useModules()

  const { errorLogs, fetchErrorLogs, clearErrorLogs } = useErrorLogs()

  const [showAddForm, setShowAddForm] = useState(false)
  const [newModuleName, setNewModuleName] = useState("")
  const [newModulePath, setNewModulePath] = useState("")

  const handleAddModule = async () => {
    if (!newModuleName || !newModulePath) return

    const success = await loadModule(newModuleName, newModulePath)
    if (success) {
      setNewModuleName("")
      setNewModulePath("")
      setShowAddForm(false)
    }
  }

  const handleCallModule = async (moduleName: string, functionName: string) => {
    await callModule(moduleName, functionName)
    await fetchErrorLogs(moduleName)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Notification />

      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Module Management</h1>
            <p className="text-sm text-gray-500">
              Load and manage WebAssembly modules
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={refreshModules}
              disabled={isLoading}
            >
              <RefreshCw
                className={`h-4 w-4 mr-1 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setShowAddForm(!showAddForm)}>
              <Plus className="h-4 w-4 mr-1" />
              Add Module
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {showAddForm && (
          <div className="mb-6 p-4 border rounded-lg bg-white shadow-sm">
            <h3 className="font-semibold mb-3">Add New Module</h3>
            <div className="grid gap-3">
              <input
                type="text"
                placeholder="Module name (e.g., my_module)"
                value={newModuleName}
                onChange={(e) => setNewModuleName(e.target.value)}
                className="px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Module path (e.g., /path/to/module.wasm)"
                value={newModulePath}
                onChange={(e) => setNewModulePath(e.target.value)}
                className="px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-2">
                <Button onClick={handleAddModule} disabled={isLoading}>
                  {isLoading ? "Loading..." : "Load Module"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowAddForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">
                Loaded Modules ({modules.length})
              </h2>
            </div>

            {modules.length === 0 ? (
              <div className="text-center py-12 border rounded-lg bg-white">
                <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500">No modules loaded</p>
                <p className="text-sm text-gray-400 mt-1">
                  Click "Add Module" to load a WebAssembly module
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {modules.map((module) => (
                  <ModuleCard
                    key={module.name}
                    module={module}
                    isSelected={selectedModule === module.name}
                    onSelect={() => selectModule(module.name)}
                    onCall={(fn) => handleCallModule(module.name, fn)}
                    onRemove={() => {}}
                    isLoading={isLoading}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Error Logs</h2>
              {errorLogs.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearErrorLogs}
                  className="text-red-600"
                >
                  Clear
                </Button>
              )}
            </div>

            <div className="border rounded-lg bg-white p-4">
              <ErrorLogList logs={errorLogs} onClear={clearErrorLogs} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
