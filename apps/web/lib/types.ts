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
  timestamp: number
  stack?: string
}

export interface Notification {
  type: "success" | "error" | "info" | "warning"
  message: string
  duration?: number
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: number
}

export interface ModuleCallResult {
  success: boolean
  result?: string
  error?: string
  duration?: number
}
