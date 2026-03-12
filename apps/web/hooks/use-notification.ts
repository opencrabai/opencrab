import { useEffect, useCallback } from "react"
import { useAppStore } from "@/lib/store"

export function useNotification() {
  const { notification, setNotification } = useAppStore()

  const showNotification = useCallback(
    (
      type: "success" | "error" | "info" | "warning",
      message: string,
      duration: number = 5000
    ) => {
      setNotification({ type, message })
      if (duration > 0) {
        setTimeout(() => {
          setNotification(null)
        }, duration)
      }
    },
    [setNotification]
  )

  const clearNotification = useCallback(() => {
    setNotification(null)
  }, [setNotification])

  useEffect(() => {
    if (notification && notification.message) {
      const timer = setTimeout(() => {
        setNotification(null)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [notification, setNotification])

  return {
    notification,
    showNotification,
    clearNotification,
  }
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const { showNotification } = useNotification()

  const storedValue = useCallback((): T => {
    if (typeof window === "undefined") {
      return initialValue
    }
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      showNotification("error", `Failed to read from localStorage: ${error}`)
      return initialValue
    }
  }, [key, initialValue, showNotification])

  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      try {
        const valueToStore =
          value instanceof Function ? value(storedValue()) : value
        window.localStorage.setItem(key, JSON.stringify(valueToStore))
      } catch (error) {
        showNotification("error", `Failed to write to localStorage: ${error}`)
      }
    },
    [key, storedValue, showNotification]
  )

  return [storedValue, setValue] as const
}

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

import { useState } from "react"
