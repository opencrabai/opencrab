import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { ErrorLogItem, ErrorLogList } from "../components/error-log"
import { ErrorLog } from "../lib/types"

describe("ErrorLogItem", () => {
  const mockLog: ErrorLog = {
    id: "error-1",
    module: "test_module",
    type: "RuntimeError",
    message: "Test error message",
    timestamp: Date.now(),
  }

  it("should render error log item", () => {
    render(<ErrorLogItem log={mockLog} />)

    expect(screen.getByText("test_module")).toBeInTheDocument()
    expect(screen.getByText("Test error message")).toBeInTheDocument()
    expect(screen.getByText("RuntimeError")).toBeInTheDocument()
  })

  it("should render stack trace when available", () => {
    const logWithStack = {
      ...mockLog,
      stack: "Error at line 1\nError at line 2",
    }

    render(<ErrorLogItem log={logWithStack} />)

    expect(screen.getByText("Stack trace")).toBeInTheDocument()
  })

  it("should apply correct type colors", () => {
    const runtimeLog = { ...mockLog, type: "runtime" }
    const { rerender } = render(<ErrorLogItem log={runtimeLog} />)
    expect(screen.getByText("runtime")).toHaveClass("text-red-600")

    const compileLog = { ...mockLog, type: "compile" }
    rerender(<ErrorLogItem log={compileLog} />)
    expect(screen.getByText("compile")).toHaveClass("text-orange-600")

    const permissionLog = { ...mockLog, type: "permission" }
    rerender(<ErrorLogItem log={permissionLog} />)
    expect(screen.getByText("permission")).toHaveClass("text-yellow-600")
  })
})

describe("ErrorLogList", () => {
  const mockLogs: ErrorLog[] = [
    {
      id: "error-1",
      module: "module1",
      type: "RuntimeError",
      message: "Error 1",
      timestamp: Date.now(),
    },
    {
      id: "error-2",
      module: "module2",
      type: "CompileError",
      message: "Error 2",
      timestamp: Date.now(),
    },
  ]

  it("should render empty state when no logs", () => {
    render(<ErrorLogList logs={[]} onClear={() => {}} />)
    expect(screen.getByText("No errors recorded")).toBeInTheDocument()
  })

  it("should render list of error logs", () => {
    render(<ErrorLogList logs={mockLogs} onClear={() => {}} />)

    expect(screen.getByText("module1")).toBeInTheDocument()
    expect(screen.getByText("module2")).toBeInTheDocument()
    expect(screen.getByText("2 error(s)")).toBeInTheDocument()
  })

  it("should call onClear when clear button clicked", () => {
    const onClear = vi.fn()
    render(<ErrorLogList logs={mockLogs} onClear={onClear} />)

    screen.getByText("Clear all").click()
    expect(onClear).toHaveBeenCalled()
  })
})

import { vi } from "vitest"
