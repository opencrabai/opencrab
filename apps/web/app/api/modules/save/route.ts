import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, content, language } = body

    if (!name || !content) {
      return NextResponse.json(
        { success: false, message: "Missing name or content" },
        { status: 400 }
      )
    }

    // Simulate saving
    await new Promise((resolve) => setTimeout(resolve, 300))

    const timestamp = new Date().toISOString()
    const path = `/data/modules/${name}.${language === "wasm" ? "wasm" : "wat"}`

    return NextResponse.json({
      success: true,
      message: `Module ${name} saved successfully`,
      path,
      savedAt: timestamp,
      size: content.length,
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to save module",
        error: String(error),
      },
      { status: 500 }
    )
  }
}
