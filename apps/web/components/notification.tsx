"use client"

import { useEffect } from "react"
import { useAppStore } from "@/lib/store"
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react"

export function Notification() {
  const { notification, setNotification } = useAppStore()

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [notification, setNotification])

  if (!notification) return null

  const icons = {
    success: <CheckCircle className="h-5 w-5 text-green-500" />,
    error: <AlertCircle className="h-5 w-5 text-red-500" />,
    info: <Info className="h-5 w-5 text-blue-500" />,
    warning: <AlertTriangle className="h-5 w-5 text-yellow-500" />,
  }

  const bgColors = {
    success: "bg-green-50 border-green-200",
    error: "bg-red-50 border-red-200",
    info: "bg-blue-50 border-blue-200",
    warning: "bg-yellow-50 border-yellow-200",
  }

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md animate-in slide-in-from-top-2">
      <div
        className={`flex items-start gap-3 p-4 rounded-lg border shadow-lg ${bgColors[notification.type]}`}
      >
        {icons[notification.type]}
        <p className="flex-1 text-sm font-medium">{notification.message}</p>
        <button
          onClick={() => setNotification(null)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
