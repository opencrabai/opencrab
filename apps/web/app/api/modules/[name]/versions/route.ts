import { NextRequest, NextResponse } from "next/server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params

  try {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      const versions = await invoke("list_versions", { name })
      return NextResponse.json(versions)
    }

    return NextResponse.json([
      {
        version: "0.1642000000.abc12345",
        hash: "abc12345def67890abc12345def67890abc12345def67890abc12345def67890",
        created_at: Math.floor(Date.now() / 1000) - 3600,
        description: "Fixed memory leak",
        wasm_path: "/data/versions/module/0.1642000000.abc12345/module.wasm",
      },
      {
        version: "0.1641000000.xyz98765",
        hash: "xyz98765abc12345xyz98765abc12345xyz98765abc12345xyz98765abc12345",
        created_at: Math.floor(Date.now() / 1000) - 86400,
        description: "Initial version",
        wasm_path: "/data/versions/module/0.1641000000.xyz98765/module.wasm",
      },
    ])
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
