"use client"

import { useState, useEffect } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Code2,
  Play,
  Save,
  Upload,
  Download,
  Copy,
  Check,
  AlertCircle,
  CheckCircle,
  Loader2,
  FileCode,
  Settings,
} from "lucide-react"

interface EditorTab {
  id: string
  name: string
  content: string
  language: "wat" | "wasm"
  modified: boolean
}

interface CompilationResult {
  success: boolean
  message: string
  wasmBytes?: number[]
  errors?: string[]
  warnings?: string[]
}

const defaultCode = `(module
  ;; Example: Simple add function
  ;; This module exports an "add" function that adds two i32 values
  
  (func $add (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.add
  )
  
  (export "add" (func $add))
)`

const exampleTemplates = [
  {
    name: "Calculator",
    code: `(module
  ;; Calculator module with basic operations
  
  (func $add (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.add
  )
  
  (func $subtract (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.sub
  )
  
  (func $multiply (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.mul
  )
  
  (func $divide (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.div_s
  )
  
  (export "add" (func $add))
  (export "subtract" (func $subtract))
  (export "multiply" (func $multiply))
  (export "divide" (func $divide))
)`,
  },
  {
    name: "Memory Example",
    code: `(module
  ;; Memory operations example
  (memory (export "memory") 1)
  
  ;; Store a value at an offset
  (func $store (export "store") (param $offset i32) (param $value i32)
    local.get $offset
    local.get $value
    i32.store
  )
  
  ;; Load a value from an offset
  (func $load (export "load") (param $offset i32) (result i32)
    local.get $offset
    i32.load
  )
)`,
  },
  {
    name: "Loop Example",
    code: `(module
  ;; Loop and iteration example
  
  ;; Sum numbers from 1 to n
  (func $sum_to_n (export "sum_to_n") (param $n i32) (result i32)
    (local $sum i32)
    (local $i i32)
    
    i32.const 0
    local.set $sum
    
    i32.const 1
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $n
        i32.gt_s
        br_if $break
        
        local.get $sum
        local.get $i
        i32.add
        local.set $sum
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $sum
  )
)`,
  },
]

export default function EditorPage() {
  const [tabs, setTabs] = useState<EditorTab[]>([
    { id: "tab-1", name: "main.wat", content: defaultCode, language: "wat", modified: false },
  ])
  const [activeTab, setActiveTab] = useState<string>("tab-1")
  const [compilationResult, setCompilationResult] = useState<CompilationResult | null>(null)
  const [isCompiling, setIsCompiling] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  const currentTab = tabs.find((t) => t.id === activeTab)

  const updateTabContent = (content: string) => {
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTab ? { ...tab, content, modified: true } : tab
      )
    )
  }

  const compileCode = async () => {
    if (!currentTab) return

    setIsCompiling(true)
    setCompilationResult(null)

    try {
      const response = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: currentTab.content,
          language: currentTab.language,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        setCompilationResult(result)
      } else {
        setCompilationResult({
          success: false,
          message: "Compilation failed",
          errors: ["Failed to connect to compilation server"],
        })
      }
    } catch (error) {
      setCompilationResult({
        success: false,
        message: "Compilation error",
        errors: [String(error)],
      })
    } finally {
      setIsCompiling(false)
    }
  }

  const saveModule = async () => {
    if (!currentTab) return

    setIsSaving(true)

    try {
      const response = await fetch("/api/modules/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: currentTab.name.replace(/\.(wat|wasm)$/, ""),
          content: currentTab.content,
          language: currentTab.language,
        }),
      })

      if (response.ok) {
        setTabs((prev) =>
          prev.map((tab) =>
            tab.id === activeTab ? { ...tab, modified: false } : tab
          )
        )
      }
    } catch (error) {
      console.error("Failed to save:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const loadTemplate = (template: (typeof exampleTemplates)[0]) => {
    updateTabContent(template.code)
    setCompilationResult(null)
  }

  const copyToClipboard = async () => {
    if (!currentTab) return

    await navigator.clipboard.writeText(currentTab.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadFile = () => {
    if (!currentTab) return

    const blob = new Blob([currentTab.content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = currentTab.name
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      const newTab: EditorTab = {
        id: `tab-${Date.now()}`,
        name: file.name,
        content,
        language: file.name.endsWith(".wat") ? "wat" : "wasm",
        modified: false,
      }
      setTabs((prev) => [...prev, newTab])
      setActiveTab(newTab.id)
    }
    reader.readAsText(file)
  }

  const addNewTab = () => {
    const newTab: EditorTab = {
      id: `tab-${Date.now()}`,
      name: `untitled-${tabs.length + 1}.wat`,
      content: defaultCode,
      language: "wat",
      modified: false,
    }
    setTabs((prev) => [...prev, newTab])
    setActiveTab(newTab.id)
  }

  const closeTab = (tabId: string) => {
    if (tabs.length === 1) return

    setTabs((prev) => prev.filter((t) => t.id !== tabId))
    if (activeTab === tabId) {
      setActiveTab(tabs.find((t) => t.id !== tabId)?.id || "")
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Code2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Code Editor</h1>
                <p className="text-sm text-gray-500">
                  Write and compile WebAssembly modules
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={compileCode}
                disabled={isCompiling || !currentTab}
              >
                {isCompiling ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    Compiling...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-1" />
                    Compile
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={saveModule}
                disabled={isSaving || !currentTab?.modified}
              >
                <Save className="h-4 w-4 mr-1" />
                Save
              </Button>
              <Button variant="outline" size="sm" onClick={downloadFile}>
                <Download className="h-4 w-4 mr-1" />
                Download
              </Button>
              <label className="cursor-pointer">
                <Button variant="outline" size="sm" asChild>
                  <span>
                    <Upload className="h-4 w-4 mr-1" />
                    Upload
                  </span>
                </Button>
                <input
                  type="file"
                  accept=".wat,.wasm"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        <aside className="w-64 bg-white border-r p-4 overflow-y-auto">
          <h3 className="font-semibold mb-3">Templates</h3>
          <div className="space-y-2">
            {exampleTemplates.map((template) => (
              <button
                key={template.name}
                onClick={() => loadTemplate(template)}
                className="w-full text-left p-2 rounded border hover:bg-gray-50 text-sm"
              >
                {template.name}
              </button>
            ))}
          </div>

          <h3 className="font-semibold mt-6 mb-3">Syntax Help</h3>
          <div className="space-y-2 text-xs text-gray-600">
            <div>
              <code className="bg-gray-100 px-1 rounded">(module ...)</code>
              <p className="mt-1">Module definition</p>
            </div>
            <div>
              <code className="bg-gray-100 px-1 rounded">(func $name ...)</code>
              <p className="mt-1">Function definition</p>
            </div>
            <div>
              <code className="bg-gray-100 px-1 rounded">(param $name type)</code>
              <p className="mt-1">Parameter declaration</p>
            </div>
            <div>
              <code className="bg-gray-100 px-1 rounded">(result type)</code>
              <p className="mt-1">Return type</p>
            </div>
            <div>
              <code className="bg-gray-100 px-1 rounded">(export "name" ...)</code>
              <p className="mt-1">Export declaration</p>
            </div>
            <div>
              <code className="bg-gray-100 px-1 rounded">local.get $var</code>
              <p className="mt-1">Get local variable</p>
            </div>
            <div>
              <code className="bg-gray-100 px-1 rounded">i32.add</code>
              <p className="mt-1">Integer addition</p>
            </div>
          </div>
        </aside>

        <main className="flex-1 flex flex-col">
          <div className="bg-white border-b">
            <div className="flex items-center">
              {tabs.map((tab) => (
                <div
                  key={tab.id}
                  className={`flex items-center gap-2 px-4 py-2 border-r cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-white border-b-2 border-b-blue-500"
                      : "bg-gray-50 hover:bg-gray-100"
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <FileCode className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">{tab.name}</span>
                  {tab.modified && (
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                  )}
                  {tabs.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        closeTab(tab.id)
                      }}
                      className="text-gray-400 hover:text-gray-600 ml-1"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addNewTab}
                className="px-3 py-2 text-gray-400 hover:text-gray-600"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex-1 flex">
            <div className="flex-1 flex flex-col">
              <div className="flex-1 relative">
                <textarea
                  value={currentTab?.content || ""}
                  onChange={(e) => updateTabContent(e.target.value)}
                  className="w-full h-full p-4 font-mono text-sm resize-none focus:outline-none bg-gray-900 text-gray-100"
                  spellCheck={false}
                  placeholder="Write your WebAssembly Text (WAT) code here..."
                />
                <div className="absolute top-4 right-4 flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="p-2 bg-gray-800 rounded hover:bg-gray-700 text-gray-300"
                    title="Copy to clipboard"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-green-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="h-48 border-t bg-white overflow-y-auto">
                <div className="p-4">
                  <h4 className="font-medium mb-2">Output</h4>
                  {!compilationResult ? (
                    <p className="text-gray-500 text-sm">
                      Click "Compile" to see results
                    </p>
                  ) : compilationResult.success ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        <span className="font-medium">
                          {compilationResult.message}
                        </span>
                      </div>
                      {compilationResult.wasmBytes && (
                        <p className="text-sm text-gray-600">
                          Generated {compilationResult.wasmBytes.length} bytes
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-red-600">
                        <AlertCircle className="h-4 w-4" />
                        <span className="font-medium">
                          {compilationResult.message}
                        </span>
                      </div>
                      {compilationResult.errors && (
                        <div className="space-y-1">
                          {compilationResult.errors.map((error, index) => (
                            <p
                              key={index}
                              className="text-sm text-red-600 font-mono"
                            >
                              {error}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
