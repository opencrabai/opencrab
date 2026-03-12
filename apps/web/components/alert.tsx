import React from "react"
import { AlertCircle, CheckCircle, Info, XCircle, X } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

type AlertType = "success" | "error" | "warning" | "info"

interface AlertProps {
  type: AlertType
  title?: string
  message: string
  onClose?: () => void
  className?: string
}

const alertStyles: Record<AlertType, { bg: string; border: string; icon: React.ReactNode }> = {
  success: {
    bg: "bg-green-50",
    border: "border-green-200",
    icon: <CheckCircle className="h-5 w-5 text-green-600" />,
  },
  error: {
    bg: "bg-red-50",
    border: "border-red-200",
    icon: <XCircle className="h-5 w-5 text-red-600" />,
  },
  warning: {
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    icon: <AlertCircle className="h-5 w-5 text-yellow-600" />,
  },
  info: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: <Info className="h-5 w-5 text-blue-600" />,
  },
}

export function Alert({ type, title, message, onClose, className }: AlertProps) {
  const styles = alertStyles[type]

  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        styles.bg,
        styles.border,
        className
      )}
      role="alert"
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">{styles.icon}</div>
        <div className="flex-1">
          {title && (
            <h3 className="mb-1 font-semibold text-gray-900">{title}</h3>
          )}
          <p className="text-sm text-gray-700">{message}</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
