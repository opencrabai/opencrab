import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const module = searchParams.get("module")

  try {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      const logs = await invoke<string[]>("get_error_logs", { module })
      return NextResponse.json({ logs })
    }

    return NextResponse.json({
      logs: [
        {
          id: "err-001",
          module: "example_module",
          type: "RuntimeError",
          message: "Memory access out of bounds",
          timestamp: Date.now() - 3600000,
        },
        {
          id: "err-002",
          module: "test_module",
          type: "CompileError",
          message: "Invalid WAT syntax at line 42",
          timestamp: Date.now() - 7200000,
        },
      ],
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      await invoke("clear_error_logs")
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
