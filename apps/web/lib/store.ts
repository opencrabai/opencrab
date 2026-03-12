import { create } from "zustand"
import { devtools, persist } from "zustand/middleware"
import { ModuleInfo, PermissionStatus, ErrorLog } from "@/lib/types"
import { Language } from "@/lib/i18n"

interface AppState {
  modules: ModuleInfo[]
  permissions: PermissionStatus[]
  errorLogs: ErrorLog[]
  selectedModule: string | null
  isLoading: boolean
  notification: { type: "success" | "error" | "info" | "warning"; message: string } | null
  language: Language
  theme: "light" | "dark" | "system"

  setModules: (modules: ModuleInfo[]) => void
  addModule: (module: ModuleInfo) => void
  removeModule: (name: string) => void
  setPermissions: (permissions: PermissionStatus[]) => void
  updatePermission: (permission: string, status: PermissionStatus["status"]) => void
  setErrorLogs: (logs: ErrorLog[]) => void
  addErrorLog: (log: ErrorLog) => void
  clearErrorLogs: () => void
  setSelectedModule: (name: string | null) => void
  setLoading: (loading: boolean) => void
  setNotification: (notification: { type: "success" | "error" | "info" | "warning"; message: string } | null) => void
  setLanguage: (language: Language) => void
  setTheme: (theme: "light" | "dark" | "system") => void
}

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set) => ({
        modules: [],
        permissions: [],
        errorLogs: [],
        selectedModule: null,
        isLoading: false,
        notification: null,
        language: "en",
        theme: "system",

        setModules: (modules) => set({ modules }),
        addModule: (module) => set((state) => ({ modules: [...state.modules, module] })),
        removeModule: (name) => set((state) => ({ modules: state.modules.filter((m) => m.name !== name) })),
        setPermissions: (permissions) => set({ permissions }),
        updatePermission: (permission, status) =>
          set((state) => ({
            permissions: state.permissions.map((p) =>
              p.permission === permission ? { ...p, status } : p
            ),
          })),
        setErrorLogs: (logs) => set({ errorLogs: logs }),
        addErrorLog: (log) => set((state) => ({ errorLogs: [...state.errorLogs, log] })),
        clearErrorLogs: () => set({ errorLogs: [] }),
        setSelectedModule: (name) => set({ selectedModule: name }),
        setLoading: (loading) => set({ isLoading: loading }),
        setNotification: (notification) => set({ notification }),
        setLanguage: (language) => set({ language }),
        setTheme: (theme) => set({ theme }),
      }),
      {
        name: "opencrab-storage",
        partialize: (state) => ({
          modules: state.modules,
          selectedModule: state.selectedModule,
          language: state.language,
          theme: state.theme,
        }),
      }
    ),
    { name: "OpenCrab Store" }
  )
)

export const useStore = useAppStore
