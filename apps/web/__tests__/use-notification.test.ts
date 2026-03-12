import { describe, it, expect, vi, beforeEach } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { useNotification, useLocalStorage } from "../hooks/use-notification"

describe("useNotification", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("should show notification and auto-clear after duration", () => {
    const { result } = renderHook(() => useNotification())

    act(() => {
      result.current.showNotification("success", "Test message", 5000)
    })

    expect(result.current.notification).toEqual({
      type: "success",
      message: "Test message",
    })

    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(result.current.notification).toBeNull()
  })

  it("should clear notification manually", () => {
    const { result } = renderHook(() => useNotification())

    act(() => {
      result.current.showNotification("error", "Error message", 0)
    })

    expect(result.current.notification).not.toBeNull()

    act(() => {
      result.current.clearNotification()
    })

    expect(result.current.notification).toBeNull()
  })
})

describe("useLocalStorage", () => {
  const localStorageMock = (() => {
    let store: Record<string, string> = {}
    return {
      getItem: vi.fn((key: string) => store[key] || null),
      setItem: vi.fn((key: string, value: string) => {
        store[key] = value
      }),
      removeItem: vi.fn((key: string) => {
        delete store[key]
      }),
      clear: vi.fn(() => {
        store = {}
      }),
    }
  })()

  beforeEach(() => {
    Object.defineProperty(window, "localStorage", { value: localStorageMock })
    localStorageMock.clear()
  })

  it("should return initial value when localStorage is empty", () => {
    const { result } = renderHook(() => useLocalStorage("test-key", "initial"))

    expect(result.current[0]).toBe("initial")
  })

  it("should return stored value", () => {
    localStorageMock.setItem("test-key", JSON.stringify("stored"))

    const { result } = renderHook(() => useLocalStorage("test-key", "initial"))

    expect(result.current[0]).toBe("stored")
  })

  it("should update localStorage when value changes", () => {
    const { result } = renderHook(() => useLocalStorage("test-key", "initial"))

    act(() => {
      result.current[1]("new value")
    })

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      "test-key",
      JSON.stringify("new value")
    )
  })
})

import { afterEach } from "vitest"
