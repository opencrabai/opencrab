import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const range = searchParams.get("range") || "7d"

  try {
    const mockData = {
      exported_at: new Date().toISOString(),
      range,
      summary: {
        total_errors: 45,
        unique_error_types: 5,
        affected_modules: 3,
      },
      errors: [
        {
          id: "err-001",
          module: "example_module",
          type: "RuntimeError",
          message: "Memory access out of bounds",
          timestamp: Date.now() - 3600000,
          resolved: true,
        },
      ],
    }

    return new Response(JSON.stringify(mockData, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="error-report-${range}.json"`,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
