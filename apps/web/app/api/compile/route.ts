import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code, language } = body

    if (!code) {
      return NextResponse.json(
        { success: false, message: "No code provided" },
        { status: 400 }
      )
    }

    // Simulate compilation
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Basic validation
    const errors: string[] = []
    const warnings: string[] = []

    // Check for common syntax errors
    if (!code.includes("(module")) {
      errors.push("Missing module definition")
    }

    const openParens = (code.match(/\(/g) || []).length
    const closeParens = (code.match(/\)/g) || []).length
    if (openParens !== closeParens) {
      errors.push(`Unbalanced parentheses: ${openParens} open, ${closeParens} close`)
    }

    // Check for unclosed strings
    const quotes = (code.match(/"/g) || []).length
    if (quotes % 2 !== 0) {
      errors.push("Unclosed string literal")
    }

    // Check for common typos
    if (code.includes("funciton")) {
      warnings.push("Possible typo: 'funciton' should be 'function'")
    }

    if (errors.length > 0) {
      return NextResponse.json({
        success: false,
        message: "Compilation failed",
        errors,
        warnings,
      })
    }

    // Simulate successful compilation
    const wasmBytes = Array.from({ length: 256 }, () =>
      Math.floor(Math.random() * 256)
    )

    return NextResponse.json({
      success: true,
      message: "Compilation successful",
      wasmBytes,
      warnings,
      stats: {
        codeSize: code.length,
        lineCount: code.split("\n").length,
        functionCount: (code.match(/\(func/g) || []).length,
        exportCount: (code.match(/\(export/g) || []).length,
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        errors: [String(error)],
      },
      { status: 500 }
    )
  }
}
