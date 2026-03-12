"use client"

import { useState, useEffect } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Search,
  Download,
  Star,
  Clock,
  User,
  Tag,
  ExternalLink,
  Filter,
  SortAsc,
} from "lucide-react"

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
  category: ModuleCategory
}

type ModuleCategory =
  | "utilities"
  | "data-processing"
  | "networking"
  | "ai-ml"
  | "security"
  | "integration"

const categoryLabels: Record<ModuleCategory, string> = {
  utilities: "Utilities",
  "data-processing": "Data Processing",
  networking: "Networking",
  "ai-ml": "AI & ML",
  security: "Security",
  integration: "Integration",
}

export default function MarketPage() {
  const [modules, setModules] = useState<ModuleListing[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory | "all">("all")
  const [sortBy, setSortBy] = useState<"downloads" | "stars" | "updated">("downloads")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchModules()
  }, [selectedCategory, sortBy])

  const fetchModules = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedCategory !== "all") {
        params.append("category", selectedCategory)
      }
      params.append("sort", sortBy)

      const response = await fetch(`/api/market?${params}`)
      if (response.ok) {
        const data = await response.json()
        setModules(data)
      } else {
        setModules(getMockModules())
      }
    } catch (error) {
      console.error("Failed to fetch modules:", error)
      setModules(getMockModules())
    } finally {
      setIsLoading(false)
    }
  }

  const handleInstall = async (moduleId: string) => {
    try {
      const response = await fetch(`/api/market/${moduleId}/install`, {
        method: "POST",
      })
      if (response.ok) {
        alert("Module installed successfully!")
      }
    } catch (error) {
      console.error("Failed to install module:", error)
    }
  }

  const filteredModules = modules.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Module Market</h1>
              <p className="text-sm text-gray-500">
                Discover and install community modules
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search modules..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value as ModuleCategory | "all")
                }
                className="px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <SortAsc className="h-4 w-4 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "downloads" | "stars" | "updated")
                }
                className="px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="downloads">Most Downloads</option>
                <option value="stars">Most Stars</option>
                <option value="updated">Recently Updated</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-500">Loading modules...</p>
          </div>
        ) : filteredModules.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No modules found</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModules.map((module) => (
              <ModuleCard
                key={module.id}
                module={module}
                onInstall={() => handleInstall(module.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function ModuleCard({
  module,
  onInstall,
}: {
  module: ModuleListing
  onInstall: () => void
}) {
  const [isInstalling, setIsInstalling] = useState(false)

  const handleInstall = async () => {
    setIsInstalling(true)
    await onInstall()
    setIsInstalling(false)
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M"
    if (num >= 1000) return (num / 1000).toFixed(1) + "K"
    return num.toString()
  }

  return (
    <div className="border rounded-lg bg-white p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{module.name}</h3>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <User className="h-3 w-3" />
            {module.author}
          </p>
        </div>
        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800">
          v{module.version}
        </span>
      </div>

      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
        {module.description}
      </p>

      <div className="flex flex-wrap gap-1 mb-3">
        {module.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600"
          >
            {tag}
          </span>
        ))}
        {module.tags.length > 3 && (
          <span className="text-xs text-gray-400">
            +{module.tags.length - 3}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <Download className="h-3 w-3" />
            {formatNumber(module.downloads)}
          </span>
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3" />
            {formatNumber(module.stars)}
          </span>
        </div>
        <span className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {new Date(module.updated_at).toLocaleDateString()}
        </span>
      </div>

      <div className="flex gap-2">
        <Button
          size="sm"
          className="flex-1"
          onClick={handleInstall}
          disabled={isInstalling}
        >
          {isInstalling ? (
            "Installing..."
          ) : (
            <>
              <Download className="h-3 w-3 mr-1" />
              Install
            </>
          )}
        </Button>
        {module.readme_url && (
          <Button size="sm" variant="outline">
            <ExternalLink className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  )
}

function getMockModules(): ModuleListing[] {
  return [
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
  ]
}
