import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      const stats = await invoke("get_error_statistics")
      return NextResponse.json(stats)
    }

    return NextResponse.json({
      total_errors: 156,
      errors_by_type: {
        RuntimeError: 67,
        CompileError: 34,
        PermissionError: 28,
        MemoryError: 18,
        UnknownError: 9,
      },
      errors_by_module: {
        example_module: 45,
        test_module: 38,
        data_processor: 29,
        http_client: 24,
        file_watcher: 20,
      },
      errors_last_24h: 12,
      errors_last_7d: 45,
      most_common_errors: [
        {
          error_type: "RuntimeError",
          message_pattern: "Memory access out of bounds",
          count: 34,
          first_seen: Date.now() - 86400000 * 7,
          last_seen: Date.now() - 3600000,
          affected_modules: ["example_module", "test_module"],
        },
        {
          error_type: "CompileError",
          message_pattern: "Invalid WAT syntax",
          count: 23,
          first_seen: Date.now() - 86400000 * 5,
          last_seen: Date.now() - 7200000,
          affected_modules: ["data_processor"],
        },
        {
          error_type: "PermissionError",
          message_pattern: "Permission denied",
          count: 18,
          first_seen: Date.now() - 86400000 * 3,
          last_seen: Date.now() - 14400000,
          affected_modules: ["http_client", "file_watcher"],
        },
      ],
      error_trend: [
        { date: "Mon", count: 23, resolved: 18 },
        { date: "Tue", count: 18, resolved: 15 },
        { date: "Wed", count: 31, resolved: 28 },
        { date: "Thu", count: 12, resolved: 10 },
        { date: "Fri", count: 25, resolved: 22 },
        { date: "Sat", count: 8, resolved: 8 },
        { date: "Sun", count: 15, resolved: 12 },
      ],
      self_healing_success_rate: 0.78,
      self_healing_attempts: 45,
      self_healing_successes: 35,
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
