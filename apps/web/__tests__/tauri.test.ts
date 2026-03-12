import { describe, it, expect } from "vitest"
import { TauriApiError } from "../lib/tauri"

describe("TauriApiError", () => {
  it("should create error with message", () => {
    const error = new TauriApiError("Test error")
    expect(error.message).toBe("Test error")
    expect(error.name).toBe("TauriApiError")
  })

  it("should create error with code", () => {
    const error = new TauriApiError("Test error", "ERR_001")
    expect(error.code).toBe("ERR_001")
  })

  it("should be instance of Error", () => {
    const error = new TauriApiError("Test error")
    expect(error).toBeInstanceOf(Error)
  })
})

describe("tauriApi", () => {
  it("should detect Tauri environment", () => {
    const originalWindow = global.window

    Object.defineProperty(global, "window", {
      value: { __TAURI__: {} },
      writable: true,
    })

    const { tauriApi } = require("../lib/tauri")
    expect(tauriApi.isTauri()).toBe(true)

    Object.defineProperty(global, "window", {
      value: {},
      writable: true,
    })
    expect(tauriApi.isTauri()).toBe(false)

    Object.defineProperty(global, "window", {
      value: originalWindow,
      writable: true,
    })
  })
})
