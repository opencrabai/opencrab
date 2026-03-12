import { describe, it, expect, beforeEach } from "vitest"
import { useAppStore } from "../lib/store"

describe("App Store", () => {
  beforeEach(() => {
    useAppStore.setState({
      modules: [],
      permissions: [],
      errorLogs: [],
      selectedModule: null,
      isLoading: false,
      notification: null,
    })
  })

  it("should initialize with empty state", () => {
    const state = useAppStore.getState()
    expect(state.modules).toEqual([])
    expect(state.permissions).toEqual([])
    expect(state.errorLogs).toEqual([])
    expect(state.selectedModule).toBeNull()
    expect(state.isLoading).toBe(false)
    expect(state.notification).toBeNull()
  })

  it("should add a module", () => {
    const { addModule } = useAppStore.getState()
    addModule({ name: "test_module", path: "/path/to/module.wasm" })

    const state = useAppStore.getState()
    expect(state.modules).toHaveLength(1)
    expect(state.modules[0]!.name).toBe("test_module")
    expect(state.modules[0]!.path).toBe("/path/to/module.wasm")
  })

  it("should remove a module", () => {
    const { addModule, removeModule } = useAppStore.getState()
    addModule({ name: "test_module", path: "/path/to/module.wasm" })
    addModule({ name: "another_module", path: "/path/to/another.wasm" })

    removeModule("test_module")

    const state = useAppStore.getState()
    expect(state.modules).toHaveLength(1)
    expect(state.modules[0]!.name).toBe("another_module")
  })

  it("should set selected module", () => {
    const { setSelectedModule } = useAppStore.getState()
    setSelectedModule("test_module")

    const state = useAppStore.getState()
    expect(state.selectedModule).toBe("test_module")
  })

  it("should add error log", () => {
    const { addErrorLog } = useAppStore.getState()
    addErrorLog({
      id: "error-1",
      module: "test_module",
      type: "RuntimeError",
      message: "Test error message",
      timestamp: Date.now(),
    })

    const state = useAppStore.getState()
    expect(state.errorLogs).toHaveLength(1)
    expect(state.errorLogs[0]!.module).toBe("test_module")
  })

  it("should clear error logs", () => {
    const { addErrorLog, clearErrorLogs } = useAppStore.getState()
    addErrorLog({
      id: "error-1",
      module: "test_module",
      type: "RuntimeError",
      message: "Test error",
      timestamp: Date.now(),
    })

    clearErrorLogs()

    const state = useAppStore.getState()
    expect(state.errorLogs).toHaveLength(0)
  })

  it("should set notification", () => {
    const { setNotification } = useAppStore.getState()
    setNotification({ type: "success", message: "Operation successful" })

    const state = useAppStore.getState()
    expect(state.notification).toEqual({
      type: "success",
      message: "Operation successful",
    })
  })

  it("should update permission status", () => {
    const { setPermissions, updatePermission } = useAppStore.getState()
    setPermissions([
      { permission: "FsRead", status: "GRANTED", level: "Low", requiresConfirmation: false },
      { permission: "FsWrite", status: "DENIED", level: "Medium", requiresConfirmation: false },
    ])

    updatePermission("FsWrite", "GRANTED")

    const state = useAppStore.getState()
    expect(state.permissions[1]!.status).toBe("GRANTED")
  })

  it("should set loading state", () => {
    const { setLoading } = useAppStore.getState()
    setLoading(true)

    expect(useAppStore.getState().isLoading).toBe(true)

    setLoading(false)
    expect(useAppStore.getState().isLoading).toBe(false)
  })
})
