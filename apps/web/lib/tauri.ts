import { invoke } from "@tauri-apps/api/tauri"

export interface ModuleInfo {
  name: string
  path: string
  version?: string
  loadedAt?: number
}

export interface PermissionStatus {
  permission: string
  status: "GRANTED" | "DENIED" | "NEEDS_APPROVAL"
  level: "Low" | "Medium" | "High" | "Critical"
  requiresConfirmation: boolean
}

export interface ErrorLog {
  id: string
  module: string
  type: string
  message: string
  timestamp: string
}

export interface ModuleCallResult {
  success: boolean
  result?: string
  error?: string
  duration?: number
}

export interface SystemInfo {
  version: string
  platform: string
  modulesLoaded: number
  uptime: number
}

export interface UpdateInfo {
  version: string
  current_version: string
  release_date?: string
  release_notes?: string
  download_url?: string
  file_size?: number
}

export interface UpdateStatus {
  checking: boolean
  available: boolean
  downloading: boolean
  downloaded: boolean
  error?: string
  update_info?: UpdateInfo
  progress: number
}

class TauriApiError extends Error {
  constructor(message: string, public code?: string) {
    super(message)
    this.name = "TauriApiError"
  }
}

async function safeInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args)
  } catch (error) {
    if (error instanceof Error) {
      throw new TauriApiError(error.message)
    }
    throw new TauriApiError(String(error))
  }
}

export const tauriApi = {
  async loadModule(name: string, path: string): Promise<string> {
    return safeInvoke<string>("load_module", { name, path })
  },

  async unloadModule(name: string): Promise<string> {
    return safeInvoke<string>("unload_module", { name })
  },

  async callModule(module: string, functionName: string, args?: unknown): Promise<string> {
    return safeInvoke<string>("call_module", { module, function: functionName, args })
  },

  async listModules(): Promise<string[]> {
    return safeInvoke<string[]>("list_modules")
  },

  async getModuleInfo(name: string): Promise<ModuleInfo> {
    return safeInvoke<ModuleInfo>("get_module_info", { name })
  },

  async getPermissionStatus(permission: string): Promise<string> {
    return safeInvoke<string>("get_permission_status", { permission })
  },

  async grantPermission(permission: string): Promise<string> {
    return safeInvoke<string>("grant_permission", { permission })
  },

  async revokePermission(permission: string): Promise<string> {
    return safeInvoke<string>("revoke_permission", { permission })
  },

  async getErrorLogs(module?: string): Promise<string[]> {
    return safeInvoke<string[]>("get_error_logs", { module })
  },

  async clearErrorLogs(): Promise<string> {
    return safeInvoke<string>("clear_error_logs")
  },

  async triggerSelfHealing(module: string, error: string): Promise<string> {
    return safeInvoke<string>("trigger_self_healing", { module, error })
  },

  async getSystemInfo(): Promise<SystemInfo> {
    return safeInvoke<SystemInfo>("get_system_info")
  },

  async openFilePicker(options?: {
    multiple?: boolean
    filters?: { name: string; extensions: string[] }[]
  }): Promise<string | string[] | null> {
    return safeInvoke<string | string[] | null>("open_file_picker", options)
  },

  async saveFile(content: string, defaultPath?: string): Promise<string | null> {
    return safeInvoke<string | null>("save_file", { content, defaultPath })
  },

  async readTextFile(path: string): Promise<string> {
    return safeInvoke<string>("read_text_file", { path })
  },

  async writeTextFile(path: string, content: string): Promise<void> {
    return safeInvoke<void>("write_text_file", { path, content })
  },

  async checkForUpdates(): Promise<UpdateInfo | null> {
    return safeInvoke<UpdateInfo | null>("check_for_updates")
  },

  async getUpdateStatus(): Promise<UpdateStatus> {
    return safeInvoke<UpdateStatus>("get_update_status")
  },

  async downloadUpdate(): Promise<string> {
    return safeInvoke<string>("download_update")
  },

  async installUpdate(updateFile: string): Promise<string> {
    return safeInvoke<string>("install_update", { updateFile })
  },

  async showNotification(title: string, body: string): Promise<string> {
    return safeInvoke<string>("show_notification", { title, body })
  },

  isTauri(): boolean {
    return typeof window !== "undefined" && "__TAURI__" in window
  },
}

export { TauriApiError }
