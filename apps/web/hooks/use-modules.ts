import { useCallback, useEffect } from "react"
import { useAppStore } from "@/lib/store"
import { tauriApi } from "@/lib/tauri"
import { ModuleInfo, ErrorLog } from "@/lib/types"

export function useModules() {
  const {
    modules,
    selectedModule,
    isLoading,
    setModules,
    addModule,
    setSelectedModule,
    setLoading,
    setNotification,
  } = useAppStore()

  const refreshModules = useCallback(async () => {
    try {
      setLoading(true)
      const names = await tauriApi.listModules()
      const moduleList: ModuleInfo[] = names.map((name) => ({
        name,
        path: "",
        loadedAt: Date.now(),
      }))
      setModules(moduleList)
    } catch (error) {
      setNotification({
        type: "error",
        message: `Failed to list modules: ${error}`,
      })
    } finally {
      setLoading(false)
    }
  }, [setModules, setLoading, setNotification])

  const loadModule = useCallback(
    async (name: string, path: string) => {
      try {
        setLoading(true)
        const result = await tauriApi.loadModule(name, path)
        addModule({ name, path, loadedAt: Date.now() })
        setNotification({ type: "success", message: result })
        return true
      } catch (error) {
        setNotification({
          type: "error",
          message: `Failed to load module: ${error}`,
        })
        return false
      } finally {
        setLoading(false)
      }
    },
    [addModule, setLoading, setNotification]
  )

  const callModule = useCallback(
    async (moduleName: string, functionName: string = "main") => {
      try {
        setLoading(true)
        const startTime = Date.now()
        const result = await tauriApi.callModule(moduleName, functionName)
        const duration = Date.now() - startTime
        setNotification({
          type: "success",
          message: `Module executed in ${duration}ms: ${result}`,
        })
        return { success: true, result, duration }
      } catch (error) {
        setNotification({
          type: "error",
          message: `Module call failed: ${error}`,
        })
        return { success: false, error: String(error) }
      } finally {
        setLoading(false)
      }
    },
    [setLoading, setNotification]
  )

  useEffect(() => {
    refreshModules()
  }, [refreshModules])

  return {
    modules,
    selectedModule,
    isLoading,
    refreshModules,
    loadModule,
    callModule,
    selectModule: setSelectedModule,
  }
}

export function useErrorLogs() {
  const { errorLogs, setErrorLogs, addErrorLog, clearErrorLogs, setNotification } =
    useAppStore()

  const fetchErrorLogs = useCallback(
    async (moduleName?: string) => {
      try {
        const logs = await tauriApi.getErrorLogs(moduleName)
        const parsedLogs: ErrorLog[] = logs.map((log, index) => {
          const parts = log.split("|")
          return {
            id: `error-${index}-${Date.now()}`,
            module: parts[0] || "unknown",
            type: parts[1] || "unknown",
            message: parts.slice(2).join("|") || log,
            timestamp: Date.now(),
          }
        })
        setErrorLogs(parsedLogs)
      } catch (error) {
        setNotification({
          type: "error",
          message: `Failed to fetch error logs: ${error}`,
        })
      }
    },
    [setErrorLogs, setNotification]
  )

  return {
    errorLogs,
    fetchErrorLogs,
    addErrorLog,
    clearErrorLogs,
  }
}

export function usePermissions() {
  const {
    permissions,
    setPermissions,
    updatePermission,
    isLoading,
    setLoading,
    setNotification,
  } = useAppStore()

  const permissionNames = ["FsRead", "FsWrite", "ProcessExec", "SystemModify"] as const

  const permissionConfigs = {
    FsRead: { level: "Low" as const, requiresConfirmation: false },
    FsWrite: { level: "Medium" as const, requiresConfirmation: false },
    ProcessExec: { level: "High" as const, requiresConfirmation: true },
    SystemModify: { level: "Critical" as const, requiresConfirmation: true },
  }

  const fetchPermissions = useCallback(async () => {
    try {
      setLoading(true)
      const statuses = await Promise.all(
        permissionNames.map(async (name) => {
          const status = await tauriApi.getPermissionStatus(name)
          return {
            permission: name,
            status: status as "GRANTED" | "DENIED" | "NEEDS_APPROVAL",
            level: permissionConfigs[name].level,
            requiresConfirmation: permissionConfigs[name].requiresConfirmation,
          }
        })
      )
      setPermissions(statuses)
    } catch (error) {
      setNotification({
        type: "error",
        message: `Failed to fetch permissions: ${error}`,
      })
    } finally {
      setLoading(false)
    }
  }, [setPermissions, setLoading, setNotification])

  const togglePermission = useCallback(
    async (permission: string, currentStatus: string) => {
      try {
        setLoading(true)
        if (currentStatus === "GRANTED") {
          await tauriApi.revokePermission(permission)
          updatePermission(permission, "DENIED")
          setNotification({
            type: "info",
            message: `Permission ${permission} revoked`,
          })
        } else {
          await tauriApi.grantPermission(permission)
          updatePermission(permission, "GRANTED")
          setNotification({
            type: "success",
            message: `Permission ${permission} granted`,
          })
        }
      } catch (error) {
        setNotification({
          type: "error",
          message: `Failed to toggle permission: ${error}`,
        })
      } finally {
        setLoading(false)
      }
    },
    [updatePermission, setLoading, setNotification]
  )

  return {
    permissions,
    isLoading,
    fetchPermissions,
    togglePermission,
  }
}
