import { NextRequest, NextResponse } from "next/server"

interface ModuleListing {
  id: string
  name: string
  description: string
  author: string
  version: string
  downloads: number
  stars: number
  tags: string[]
  published_at: string
  updated_at: string
  readme_url?: string
  wasm_url: string
  category: string
}

const mockModules: ModuleListing[] = [
  {
    id: "json-parser",
    name: "JSON Parser",
    description: "High-performance JSON parsing and serialization module with streaming support",
    author: "opencrab",
    version: "1.2.0",
    downloads: 15420,
    stars: 342,
    tags: ["json", "parser", "serialization"],
    published_at: "2024-01-15",
    updated_at: "2024-03-10",
    wasm_url: "https://market.opencrab.io/modules/json-parser.wasm",
    category: "data-processing",
  },
  {
    id: "http-client",
    name: "HTTP Client",
    description: "Async HTTP client with connection pooling, retries, and middleware support",
    author: "community",
    version: "2.0.1",
    downloads: 12350,
    stars: 256,
    tags: ["http", "networking", "async"],
    published_at: "2024-02-01",
    updated_at: "2024-03-08",
    wasm_url: "https://market.opencrab.io/modules/http-client.wasm",
    category: "networking",
  },
  {
    id: "crypto-utils",
    name: "Crypto Utils",
    description: "Cryptographic utilities including hashing, encryption, and key generation",
    author: "security-team",
    version: "1.0.5",
    downloads: 8920,
    stars: 189,
    tags: ["crypto", "security", "hashing"],
    published_at: "2024-01-20",
    updated_at: "2024-03-05",
    wasm_url: "https://market.opencrab.io/modules/crypto-utils.wasm",
    category: "security",
  },
  {
    id: "llm-connector",
    name: "LLM Connector",
    description: "Connect to various LLM providers with unified API and streaming support",
    author: "ai-team",
    version: "0.9.0",
    downloads: 6780,
    stars: 421,
    tags: ["llm", "ai", "openai", "anthropic"],
    published_at: "2024-02-15",
    updated_at: "2024-03-12",
    wasm_url: "https://market.opencrab.io/modules/llm-connector.wasm",
    category: "ai-ml",
  },
  {
    id: "file-watcher",
    name: "File Watcher",
    description: "Monitor file system changes with configurable patterns and event handlers",
    author: "community",
    version: "1.1.2",
    downloads: 5430,
    stars: 98,
    tags: ["filesystem", "watcher", "events"],
    published_at: "2024-01-25",
    updated_at: "2024-03-01",
    wasm_url: "https://market.opencrab.io/modules/file-watcher.wasm",
    category: "utilities",
  },
  {
    id: "database-connector",
    name: "Database Connector",
    description: "Multi-database connector supporting PostgreSQL, MySQL, and SQLite",
    author: "data-team",
    version: "1.3.0",
    downloads: 4560,
    stars: 167,
    tags: ["database", "sql", "postgresql", "mysql"],
    published_at: "2024-02-10",
    updated_at: "2024-03-09",
    wasm_url: "https://market.opencrab.io/modules/database-connector.wasm",
    category: "integration",
  },
  {
    id: "image-processor",
    name: "Image Processor",
    description: "Image manipulation and conversion with support for PNG, JPEG, WebP",
    author: "media-team",
    version: "1.0.0",
    downloads: 3210,
    stars: 145,
    tags: ["image", "processing", "conversion"],
    published_at: "2024-02-20",
    updated_at: "2024-03-07",
    wasm_url: "https://market.opencrab.io/modules/image-processor.wasm",
    category: "data-processing",
  },
  {
    id: "websocket-server",
    name: "WebSocket Server",
    description: "Lightweight WebSocket server implementation with room support",
    author: "networking-team",
    version: "0.8.0",
    downloads: 2890,
    stars: 112,
    tags: ["websocket", "networking", "realtime"],
    published_at: "2024-03-01",
    updated_at: "2024-03-11",
    wasm_url: "https://market.opencrab.io/modules/websocket-server.wasm",
    category: "networking",
  },
]

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const category = searchParams.get("category")
  const sort = searchParams.get("sort") || "downloads"
  const search = searchParams.get("search")

  let filtered = [...mockModules]

  if (category && category !== "all") {
    filtered = filtered.filter((m) => m.category === category)
  }

  if (search) {
    const searchLower = search.toLowerCase()
    filtered = filtered.filter(
      (m) =>
        m.name.toLowerCase().includes(searchLower) ||
        m.description.toLowerCase().includes(searchLower) ||
        m.tags.some((t) => t.toLowerCase().includes(searchLower))
    )
  }

  filtered.sort((a, b) => {
    switch (sort) {
      case "stars":
        return b.stars - a.stars
      case "updated":
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      default:
        return b.downloads - a.downloads
    }
  })

  return NextResponse.json(filtered)
}
