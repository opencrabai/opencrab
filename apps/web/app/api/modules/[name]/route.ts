import { NextRequest, NextResponse } from "next/server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params

  try {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      const info = await invoke("get_module_info", { name })
      return NextResponse.json(info)
    }

    return NextResponse.json({
      name,
      current_version: "0.1642000000.abc12345",
      versions: [
        {
          version: "0.1642000000.abc12345",
          hash: "abc12345def67890abc12345def67890abc12345def67890abc12345def67890",
          created_at: Math.floor(Date.now() / 1000) - 3600,
          description: "Fixed memory leak in data processing",
          wasm_path: "/data/versions/example_module/0.1642000000.abc12345/module.wasm",
        },
        {
          version: "0.1641000000.xyz98765",
          hash: "xyz98765abc12345xyz98765abc12345xyz98765abc12345xyz98765abc12345",
          created_at: Math.floor(Date.now() / 1000) - 86400,
          description: "Initial version",
          wasm_path: "/data/versions/example_module/0.1641000000.xyz98765/module.wasm",
        },
      ],
      created_at: Math.floor(Date.now() / 1000) - 86400,
      updated_at: Math.floor(Date.now() / 1000) - 3600,
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params

  try {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      await invoke("unload_module", { name })
    }

    return NextResponse.json({ success: true, message: `Module ${name} unloaded` })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
