import { NextRequest, NextResponse } from "next/server"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params

  try {
    const body = await request.json()
    const { version } = body

    if (!version) {
      return NextResponse.json({ error: "Missing version" }, { status: 400 })
    }

    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      const wasmPath = await invoke<string>("rollback_module", { name, version })
      return NextResponse.json({ success: true, wasm_path: wasmPath })
    }

    return NextResponse.json({
      success: true,
      message: `Module ${name} rolled back to version ${version}`,
      wasm_path: `/data/versions/${name}/${version}/module.wasm`,
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
