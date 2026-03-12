import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      const modules = await invoke<string[]>("list_modules")
      return NextResponse.json({ modules: modules.map(name => ({ name, path: "" })) })
    }

    return NextResponse.json({
      modules: [
        { name: "example_module", path: "/data/modules/example_module.wasm", loadedAt: Date.now() - 3600000 },
        { name: "test_module", path: "/data/modules/test_module.wasm", loadedAt: Date.now() - 7200000 },
        { name: "data_processor", path: "/data/modules/data_processor.wasm", loadedAt: Date.now() - 1800000 },
      ],
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, path } = body

    if (!name || !path) {
      return NextResponse.json({ error: "Missing name or path" }, { status: 400 })
    }

    if (typeof window !== "undefined" && "__TAURI__" in window) {
      const { invoke } = await import("@tauri-apps/api/tauri")
      const result = await invoke<string>("load_module", { name, path })
      return NextResponse.json({ success: true, message: result })
    }

    return NextResponse.json({
      success: true,
      message: `Module ${name} loaded successfully`,
      module: { name, path, loadedAt: Date.now() },
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
